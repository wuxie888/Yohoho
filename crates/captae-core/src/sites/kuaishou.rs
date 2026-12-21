//! 快手：从看不见的网页里读视频信息（下载引擎没有快手的提取器；看不见的网页见 `webpage.rs`，只有桌面端有）。
//!
//! 快手的视频页 `kuaishou.com/short-video/<编号>` 打开后，网页自己向 `/graphql` 请求 `visionVideoDetail`，
//! 回应里的 `photo` 有标题、作者、时长、封面和各档清晰度的 mp4 直链（`videoResource.h264` / `hevc`、`manifest`、`photoUrl`）。
//! 在看不见的网页里打开视频页、接住这份详情，换成 yt-dlp 的信息 JSON，后面选清晰度、下载、转格式、入库照旧走 `--load-info-json`
//! （和 `douyin.rs` 一样的做法，2026-12-06 用真网页实测：不登录也给）。
//! 命令行、AI 助手自己起的进程没有看不见的网页，照旧交给下载引擎（会说「还不支持这种快手链接」，引导用插件）。
//!
//! Yohoho 自己加的站点（原项目没有），登记在 `sites/mod.rs` 的 [`super::registry`] 里，排在抖音后面。

use super::{Cx, Env, Site};
use crate::engine::ytdlp::{info_from_json, Probed};
use crate::errors::{self, ErrorCode, Failure};
use crate::tr;
use crate::tools::Toolbox;
use crate::webpage::{self, Capture, Verdict};
use futures_util::future::BoxFuture;
use serde_json::{json, Map, Value};
use std::time::Duration;

/// 最多打开几次网页
const ATTEMPTS: usize = 2;
/// 每次最多等多久
const PAGE_TIMEOUT: Duration = Duration::from_secs(20);
/// 标题最多多少个字（和抖音一样；完整的文字放在简介里）
const TITLE_CHARS: usize = 72;
/// 网页接住的详情请求
pub const API: &str = "/graphql";

fn host_of(url: &str) -> Option<(String, url::Url)> {
    let u = url::Url::parse(url.trim()).ok()?;
    let h = u.host_str()?.to_ascii_lowercase();
    Some((h, u))
}

fn under(host: &str, d: &str) -> bool {
    host == d || host.ends_with(&format!(".{d}"))
}

fn is_kuaishou(host: &str) -> bool {
    under(host, "kuaishou.com") || under(host, "chenzhongtech.com") || under(host, "gifshow.com")
}

/// 分享短链（`v.kuaishou.com/xxxx`），要联网跟一次跳转才知道是哪个视频
pub fn is_short(url: &str) -> bool {
    host_of(url).is_some_and(|(h, _)| h == "v.kuaishou.com")
}

/// 链接里的视频编号：`kuaishou.com/short-video/<id>`、分享页 `…/fw/photo/<id>`、`?photoId=<id>`
pub fn photo_id(url: &str) -> Option<String> {
    let (h, u) = host_of(url)?;
    if !is_kuaishou(&h) || h == "v.kuaishou.com" || h == "live.kuaishou.com" {
        return None;
    }
    let ok = |s: &str| (s.len() >= 8 && s.len() <= 32 && s.chars().all(|c| c.is_ascii_alphanumeric())).then(|| s.to_string());
    let segs: Vec<&str> = u.path_segments().map(|s| s.filter(|x| !x.is_empty()).collect()).unwrap_or_default();
    let from_path = match segs.as_slice() {
        ["short-video", id, ..] | ["fw", "photo", id, ..] | ["photo", _, id, ..] => ok(id),
        _ => None,
    };
    from_path.or_else(|| u.query_pairs().find(|(k, _)| k == "photoId").and_then(|(_, v)| ok(&v)))
}

/// 这个链接归不归这里管（短链也算：读的时候先跟跳转）
pub fn handles(url: &str) -> bool {
    is_short(url) || photo_id(url).is_some()
}

async fn follow(http: &reqwest::Client, url: &str) -> Option<String> {
    let r = tokio::time::timeout(Duration::from_secs(15), http.get(url).send()).await.ok()?.ok()?;
    Some(r.url().to_string())
}

/// 桌面端读快手视频。不是快手的视频链接、没有看不见的网页（命令行）时返回 None，交给下载引擎
pub async fn probe(cx: &Cx<'_>, url: &str) -> Option<Result<Probed, Failure>> {
    let (http, note) = (cx.http, cx.req.note);
    if !handles(url) {
        return None;
    }
    let reader = webpage::reader()?;
    let landed = if is_short(url) { follow(http, url).await? } else { url.to_string() };
    let id = photo_id(&landed)?;
    let page = format!("https://www.kuaishou.com/short-video/{id}");
    tracing::info!("快手 {id}：下载引擎读不了，从看不见的网页里读（{page}）");
    let mut last: Option<String> = None;
    for n in 1..=ATTEMPTS {
        let want = id.clone();
        let judge = Box::new(move |api: &str, body: &str| {
            if !api.contains(API) || !body.contains("visionVideoDetail") || !body.contains(&want) {
                return Verdict::Wait;
            }
            Verdict::Take
        });
        let seen = match reader.capture(Capture { url: page.clone(), timeout: PAGE_TIMEOUT, judge }).await {
            Ok(s) => s,
            Err(e) => {
                tracing::warn!("快手 {id}：看不见的网页打不开：{e:#}");
                return None;
            }
        };
        if let Some(body) = seen.taken {
            let detail: Value = match serde_json::from_str(&body) {
                Ok(v) => v,
                Err(e) => return Some(Err(errors::by_code(ErrorCode::Unknown, &page, format!("kuaishou page: bad visionVideoDetail JSON: {e}")))),
            };
            return Some(to_info(&detail, &page).map(|raw| Probed::Video { info: info_from_json(&raw), raw, playlist: None, extra: vec![] }));
        }
        last = seen.last.or(last);
        if n < ATTEMPTS {
            note(tr!("快手网页这次没给出视频信息，重新打开再试一次"));
        }
    }
    let raw = format!("kuaishou page: no visionVideoDetail after {ATTEMPTS} tries (last: {}): {page}", last.as_deref().map(|s| s.chars().take(120).collect::<String>()).unwrap_or_else(|| "no response".into()));
    Some(Err(errors::by_code(ErrorCode::NeedVerify, &page, raw)))
}

fn s<'a>(v: &'a Value, path: &[&str]) -> Option<&'a str> {
    path.iter().try_fold(v, |v, k| v.get(*k))?.as_str().filter(|x| !x.is_empty())
}

fn n(v: &Value, path: &[&str]) -> Option<f64> {
    path.iter().try_fold(v, |v, k| v.get(*k))?.as_f64()
}

/// 标题：文案里第一个话题（#…）、@ 之前的部分，太长截断
fn title_of(caption: &str, id: &str) -> String {
    let mut prev: Option<char> = None;
    let mut cut = caption.len();
    for (i, c) in caption.char_indices() {
        if (c == '#' || c == '@') && !prev.is_some_and(|p| p.is_ascii_alphanumeric()) {
            cut = i;
            break;
        }
        prev = Some(c);
    }
    let t = caption[..cut].split_whitespace().collect::<Vec<_>>().join(" ");
    let t = t.trim();
    let t = if t.is_empty() { caption.trim() } else { t };
    let t = if t.is_empty() { id } else { t };
    if t.chars().count() > TITLE_CHARS {
        format!("{}...", t.chars().take(TITLE_CHARS - 3).collect::<String>())
    } else {
        t.to_string()
    }
}

/// `visionVideoDetail` 的回应 → yt-dlp 的信息 JSON
pub fn to_info(detail: &Value, page: &str) -> Result<Value, Failure> {
    let d = detail.get("data").and_then(|x| x.get("visionVideoDetail")).cloned().unwrap_or(Value::Null);
    let Some(p) = d.get("photo").filter(|p| p.is_object()) else {
        return Err(errors::by_code(ErrorCode::Unavailable, page, format!("kuaishou page: visionVideoDetail has no photo (status {}): {page}", n(&d, &["status"]).unwrap_or(-1.0))));
    };
    let id = s(p, &["id"]).map(str::to_string).or_else(|| photo_id(page)).unwrap_or_default();
    let headers = json!({"Referer": "https://www.kuaishou.com/"});
    let mut formats: Vec<Value> = vec![];
    let mut seen: Vec<String> = vec![];
    let mut add = |fid: String, url: &str, vcodec: &str, r: Option<&Value>| {
        if url.is_empty() || seen.iter().any(|u| u == url) {
            return;
        }
        seen.push(url.to_string());
        let mut f = Map::new();
        f.insert("format_id".into(), json!(fid));
        f.insert("url".into(), json!(url));
        f.insert("ext".into(), json!("mp4"));
        f.insert("protocol".into(), json!("https"));
        f.insert("vcodec".into(), json!(vcodec));
        f.insert("acodec".into(), json!("aac"));
        f.insert("http_headers".into(), headers.clone());
        if let Some(r) = r {
            for (k, src) in [("width", "width"), ("height", "height"), ("fps", "frameRate"), ("tbr", "avgBitrate"), ("filesize", "fileSize")] {
                if let Some(x) = n(r, &[src]).filter(|x| *x > 0.0) {
                    f.insert(k.into(), if k == "tbr" || k == "fps" { json!(x) } else { json!(x as u64) });
                }
            }
            if let Some(q) = s(r, &["qualityLabel"]) {
                f.insert("format_note".into(), json!(q));
            }
        }
        formats.push(Value::Object(f));
    };
    // 各档清晰度：H.264 在前（剪辑软件、QuickTime 都能打开），H.265 在后
    for (key, codec, tag) in [("h264", "avc1", "h264"), ("hevc", "hevc", "h265")] {
        let reps = p.get("videoResource").and_then(|v| v.get(key)).and_then(|v| v.get("adaptationSet")).and_then(Value::as_array);
        for set in reps.into_iter().flatten() {
            for r in set.get("representation").and_then(Value::as_array).into_iter().flatten() {
                let label = s(r, &["qualityType"]).map(str::to_string).unwrap_or_else(|| format!("{}", n(r, &["height"]).unwrap_or(0.0)));
                add(format!("{tag}-{label}"), s(r, &["url"]).unwrap_or(""), codec, Some(r));
            }
        }
    }
    for (key, codec, tag) in [("manifest", "avc1", "m264"), ("manifestH265", "hevc", "m265")] {
        let reps = p.get(key).and_then(|v| v.get("adaptationSet")).and_then(Value::as_array);
        for set in reps.into_iter().flatten() {
            for r in set.get("representation").and_then(Value::as_array).into_iter().flatten() {
                let label = s(r, &["qualityType"]).map(str::to_string).unwrap_or_default();
                add(format!("{tag}-{label}"), s(r, &["url"]).unwrap_or(""), codec, Some(r));
            }
        }
    }
    // 兜底：网页播放用的那一条
    if let Some(u) = s(p, &["photoUrl"]) {
        add("play".into(), u, "avc1", None);
    }
    if formats.is_empty() {
        return Err(errors::by_code(ErrorCode::NoMedia, page, format!("kuaishou page: no playable address in visionVideoDetail: {page}")));
    }
    let caption = s(p, &["caption"]).unwrap_or("");
    let author = s(&d, &["author", "name"]);
    let author_id = s(&d, &["author", "id"]);
    let mut info = Map::new();
    info.insert("_type".into(), json!("video"));
    info.insert("id".into(), json!(id));
    info.insert("title".into(), json!(title_of(caption, &id)));
    info.insert("description".into(), json!(caption));
    info.insert("webpage_url".into(), json!(format!("https://www.kuaishou.com/short-video/{id}")));
    info.insert("original_url".into(), json!(page));
    info.insert("webpage_url_domain".into(), json!("kuaishou.com"));
    info.insert("extractor".into(), json!("Kuaishou"));
    info.insert("extractor_key".into(), json!("Kuaishou"));
    info.insert("ext".into(), json!("mp4"));
    info.insert("epoch".into(), json!(crate::util::now_ms() / 1000));
    let best = formats.iter().max_by(|a, b| {
        let h = |f: &Value| f.get("height").and_then(Value::as_u64).unwrap_or(0);
        h(a).cmp(&h(b))
    });
    let opt = [
        ("timestamp", n(p, &["timestamp"]).filter(|t| *t > 0.0).map(|t| json!((t / 1000.0) as i64))),
        ("duration", n(p, &["duration"]).filter(|d| *d > 0.0).map(|d| json!(d / 1000.0))),
        ("uploader", author.map(|x| json!(x))),
        ("channel", author.map(|x| json!(x))),
        ("uploader_id", author_id.map(|x| json!(x))),
        ("uploader_url", author_id.map(|x| json!(format!("https://www.kuaishou.com/profile/{x}")))),
        ("thumbnail", s(p, &["coverUrl"]).map(|x| json!(x))),
        ("width", best.and_then(|f| f.get("width")).cloned()),
        ("height", best.and_then(|f| f.get("height")).cloned()),
        ("like_count", n(p, &["realLikeCount"]).map(|x| json!(x as u64))),
    ];
    for (k, x) in opt {
        if let Some(x) = x {
            info.insert(k.into(), x);
        }
    }
    info.insert("formats".into(), Value::Array(formats));
    Ok(Value::Object(info))
}

/// 快手的站点模块
pub struct Kuaishou;

impl Site for Kuaishou {
    fn key(&self) -> &'static str {
        "kuaishou"
    }

    fn matches(&self, url: &str) -> bool {
        handles(url)
    }

    fn env(&self) -> Env {
        Env::Script
    }

    /// 只有桌面端的看不见的网页能读
    fn ready(&self, _tools: &Toolbox) -> bool {
        webpage::reader().is_some()
    }

    fn probe<'a>(&'a self, cx: &'a Cx<'a>, url: &'a str) -> BoxFuture<'a, Option<Result<Probed, Failure>>> {
        Box::pin(probe(cx, url))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ids() {
        assert_eq!(photo_id("https://www.kuaishou.com/short-video/3xch2cqsz66f9m9?authorId=3xzkpe3vpmugz4i").as_deref(), Some("3xch2cqsz66f9m9"));
        assert_eq!(photo_id("https://v.m.chenzhongtech.com/fw/photo/3xch2cqsz66f9m9?cc=share_copylink").as_deref(), Some("3xch2cqsz66f9m9"));
        assert_eq!(photo_id("https://www.kuaishou.com/new-reco?photoId=3xch2cqsz66f9m9").as_deref(), Some("3xch2cqsz66f9m9"));
        for u in ["https://v.kuaishou.com/AbCd12", "https://live.kuaishou.com/u/abc", "https://www.douyin.com/video/7693510493986868901", "https://www.kuaishou.com/profile/3xzkpe3vpmugz4i"] {
            assert_eq!(photo_id(u), None, "{u}");
        }
        assert!(is_short("https://v.kuaishou.com/AbCd12") && handles("https://v.kuaishou.com/AbCd12"));
        assert!(!handles("https://www.youtube.com/watch?v=x"));
    }

    #[test]
    fn titles() {
        assert_eq!(title_of("有缘不会散 是缘总会圆 #文案", "1"), "有缘不会散 是缘总会圆");
        assert_eq!(title_of("#只有话题", "1"), "#只有话题");
        assert_eq!(title_of("", "3xabc"), "3xabc");
    }

    #[test]
    fn detail_to_info() {
        // 2026-12-06 从快手视频页真实抓到的回应（只留用到的字段）
        let detail = json!({"data": {"visionVideoDetail": {"status": 1, "author": {"id": "3xzkpe3vpmugz4i", "name": "小佳"}, "photo": {
            "id": "3xch2cqsz66f9m9", "duration": 16480, "caption": "有缘不会散 是缘总会圆 #文案", "coverUrl": "https://p2.a.yximgs.com/upic/c.jpg",
            "photoUrl": "https://v.kwaicdn.com/upic/a_b.mp4", "realLikeCount": 247511, "timestamp": 1795969549459u64,
            "videoResource": {
                "h264": {"adaptationSet": [{"representation": [{"url": "https://v.kwaicdn.com/upic/a_b.mp4", "width": 720, "height": 960, "avgBitrate": 997, "frameRate": 25, "fileSize": 2058382, "qualityType": "720p", "qualityLabel": "高清"}]}]},
                "hevc": {"adaptationSet": [{"representation": [{"url": "https://v.kwaicdn.com/bs/a_h265.mp4", "width": 1080, "height": 1440, "avgBitrate": 1200, "fileSize": 2400000, "qualityType": "1080p", "qualityLabel": "超清"}]}]}
            }}}}});
        let info = to_info(&detail, "https://www.kuaishou.com/short-video/3xch2cqsz66f9m9").unwrap();
        assert_eq!(info["title"], "有缘不会散 是缘总会圆");
        assert_eq!(info["uploader"], "小佳");
        assert_eq!(info["duration"], 16.48);
        let fs = info["formats"].as_array().unwrap();
        // photoUrl 和 H.264 那一档是同一个地址，只留一份
        assert_eq!(fs.len(), 2);
        assert_eq!((fs[0]["vcodec"].as_str(), fs[0]["height"].as_u64(), fs[0]["filesize"].as_u64()), (Some("avc1"), Some(960), Some(2058382)));
        assert_eq!(fs[1]["vcodec"], "hevc");
        assert_eq!(fs[0]["http_headers"]["Referer"], "https://www.kuaishou.com/");
        // 视频没了：photo 是 null
        let gone = json!({"data": {"visionVideoDetail": {"status": 3, "photo": null}}});
        assert_eq!(to_info(&gone, "https://www.kuaishou.com/short-video/x").unwrap_err().code, ErrorCode::Unavailable);
    }
}
