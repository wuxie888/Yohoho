//! MCP 的提示词模板（prompts）和资源（resources），2026-11-30，参考 sdown 的「拉片角色」。
//!
//! sdown 是 Captae 自己去调本机的 claude / codex 跑拉片（花用户的订阅额度、权限放得很开）；这里反过来：
//! Captae 只提供几个看视频用的模板，由用户自己的 AI 来跑，它先用 `share_video`、`get_cues` 拿文字稿和关键帧，再分析，Captae 不花额度。
//! 模板只问看图、读字幕答得出来的（看不到声音、听不到配乐，不问剪辑节奏、配乐进出这类它只能编的）。给 AI 看的文字只写英文（docs/I18N.md 第 1 节）。
//!
//! 资源：
//! - `captae://share/<目录>/context.md`、`…/transcript.srt`：最近 20 次「发给 AI」生成的材料（数据目录 `shares/` 下，share.rs 写的）
//! - `captae://asset/{asset_id}/cues`（模板）：某条素材的逐句字幕，读的时候走 `get_cues` 工具（单独关掉了这个工具就读不了，调用记录里也看得到）
//!
//! AI 访问关掉时模板和资源都是空的；`share_video` 关掉时不列「发给 AI」的材料，`get_cues` 关掉时没有逐句字幕的模板。

use crate::agent;
use crate::config::{Paths, Settings};
use serde_json::{json, Value};

/// 一个模板：名字、给 AI 客户端显示的标题、说明、要不要额外参数、正文（{target} 换成「哪条视频、怎么拿材料」那一段）
struct Prompt {
    name: &'static str,
    title: &'static str,
    description: &'static str,
    extra: Option<(&'static str, &'static str)>,
    body: &'static str,
}

const PROMPTS: &[Prompt] = &[
    Prompt {
        name: "analyze_shots",
        title: "Study the shots of a video",
        description: "Look at a video's key frames and transcript and describe how it is shot: framing, camera, light and color, composition and recurring visuals, with timestamps.",
        extra: None,
        body: "Study how this video is shot. {target}\n\nThen describe, citing the time (mm:ss) of the frame or line each point comes from:\n\
- Shot sizes and framing (wide, medium, close-up; where subjects sit in the frame)\n\
- Camera position and angle in each frame\n\
- Light and color: time of day, contrast, palette, how it changes\n\
- Composition and recurring visual motifs\n\n\
Only describe what the frames and transcript show. The key frames are a handful of moments picked across the video, not neighbouring frames, so don't infer camera movement between them. You can't hear the audio or see every cut, so don't comment on music, sound design or exact cutting rhythm. Answer in the user's language.",
    },
    Prompt {
        name: "structure",
        title: "Outline a video's structure",
        description: "Break a video into its parts with start and end times from the subtitles: how it opens, what each section does, how it ends.",
        extra: None,
        body: "Outline the structure of this video. {target}\n\nThen give:\n\
- The opening: what happens in the first 30 seconds and how it gets attention\n\
- Each section with its start and end time (from the subtitle lines), a one-line summary and what it is there for\n\
- How it ends, and any call to action\n\n\
Use the subtitle timestamps for every time you give. Where there are no subtitles, say so instead of guessing. Answer in the user's language.",
    },
    Prompt {
        name: "key_points",
        title: "Key points and quotes",
        description: "Summarize what a video says, with timestamps, and pick quotes worth keeping word for word.",
        extra: None,
        body: "Summarize what this video says. {target}\n\nThen give:\n\
- The key points or arguments in order, each with the time it starts\n\
- 3 to 8 quotes worth keeping, word for word from the subtitles, each with its start and end time\n\
- Names, terms and numbers mentioned, with the time they come up\n\n\
Quote only lines that are in the subtitles. Answer in the user's language.",
    },
    Prompt {
        name: "find_clips",
        title: "Find moments to clip",
        description: "Find self-contained moments that would work as short clips, with start and end times on subtitle line boundaries, ready to cut with trim.",
        extra: Some(("goal", "What the clips are for, such as “funny moments” or “one clip per topic” (optional)")),
        body: "Find moments in this video that would work as short clips{goal}. {target}\n\nThen list 3 to 8 moments. For each one:\n\
- Start and end in seconds, taken from the start of the first subtitle line and the end of the last one, so no sentence is cut in half\n\
- Its length, and one line on why it works on its own\n\n\
Then ask the user which ones to cut. For the ones they pick, call trim with the item's asset_id, start and end (about half a second wider on each side). Answer in the user's language.",
    },
];

/// 「哪条视频、怎么拿材料」那一段。cues：get_cues 开着（关着时不让它调，用 share_video 文字稿里的时间）
fn target(args: &Value, cues: bool) -> Option<String> {
    let id = args.get("asset_id").and_then(|v| v.as_i64().or_else(|| v.as_str().and_then(|s| s.trim().parse().ok())));
    let url = args.get("url").and_then(Value::as_str).map(str::trim).filter(|s| !s.is_empty());
    match (id, url) {
        (Some(id), _) => Some(if cues {
            format!("The video is item {id} in the user's Captae library. First call share_video with asset_id {id} to get its transcript and key frames (open the frame images), and get_cues with asset_id {id} for the subtitle lines with their times.")
        } else {
            format!("The video is item {id} in the user's Captae library. First call share_video with asset_id {id} to get its transcript (with times) and key frames (open the frame images).")
        }),
        (None, Some(u)) => Some(if cues {
            format!("The video is at {u}. First call share_video with this url to download it and get its transcript and key frames (open the frame images); it returns an asset_id, then call get_cues with that asset_id for the subtitle lines with their times.")
        } else {
            format!("The video is at {u}. First call share_video with this url to download it and get its transcript (with times) and key frames (open the frame images).")
        }),
        _ => None,
    }
}

fn prompts_on(s: &Settings) -> bool {
    s.mcp_on && !agent::tool_off(s, "share_video")
}

/// prompts/list
pub fn prompts_list(s: &Settings) -> Value {
    if !prompts_on(s) {
        return json!({"prompts": []});
    }
    let list: Vec<Value> = PROMPTS
        .iter()
        .map(|p| {
            let mut a = vec![
                json!({"name": "asset_id", "description": "ID of a library item (from library_query or search_cues). Give this or url", "required": false}),
                json!({"name": "url", "description": "Link to a video that isn't in the library yet. Give this or asset_id", "required": false}),
            ];
            if let Some((n, d)) = p.extra {
                a.push(json!({"name": n, "description": d, "required": false}));
            }
            json!({"name": p.name, "title": p.title, "description": p.description, "arguments": a})
        })
        .collect();
    json!({"prompts": list})
}

/// prompts/get。参数不对时回 JSON-RPC 的 -32602
pub fn prompt_get(s: &Settings, params: &Value) -> Result<Value, (i64, String)> {
    if !s.mcp_on {
        return Err((-32602, "Captae's AI access is turned off".into()));
    }
    if !prompts_on(s) {
        return Err((-32602, "Prompts aren't available: share_video is turned off in Captae".into()));
    }
    let name = params.get("name").and_then(Value::as_str).unwrap_or("");
    let p = PROMPTS.iter().find(|p| p.name == name).ok_or_else(|| (-32602, format!("Unknown prompt: {name}")))?;
    let args = params.get("arguments").cloned().unwrap_or(json!({}));
    let t = target(&args, !agent::tool_off(s, "get_cues")).ok_or_else(|| (-32602, "Give asset_id or url".to_string()))?;
    let goal = args.get("goal").and_then(Value::as_str).map(str::trim).filter(|g| !g.is_empty()).map(|g| format!(" ({g})")).unwrap_or_default();
    let mut text = p.body.replace("{target}", &t).replace("{goal}", &goal);
    // trim 关掉了：不让它去剪，只问用户要哪几段
    if agent::tool_off(s, "trim") {
        if let Some(i) = text.find("Then ask the user which ones to cut.") {
            text = format!("{}Then ask the user which ones they want. Answer in the user's language.", &text[..i]);
        }
    }
    Ok(json!({"description": p.description, "messages": [{"role": "user", "content": {"type": "text", "text": text}}]}))
}

const SHARE_FILES: [(&str, &str); 2] = [("context.md", "text/markdown"), ("transcript.srt", "application/x-subrip")];

/// MCP 规范里「资源找不到」的错误码
const NOT_FOUND: i64 = -32002;

/// URI 里的一段：字母、数字和 -._~ 原样，别的按 UTF-8 写成 %XX（目录名里有空格、中文、#，客户端按 URL 解析时会改写，读回来就对不上）
fn enc(s: &str) -> String {
    s.bytes().map(|b| if b.is_ascii_alphanumeric() || b"-._~".contains(&b) { (b as char).to_string() } else { format!("%{b:02X}") }).collect()
}

/// enc 的反过来；不是合法的 %XX 或解出来不是 UTF-8 时 None
fn dec(s: &str) -> Option<String> {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' {
            let h = std::str::from_utf8(b.get(i + 1..i + 3)?).ok()?;
            out.push(u8::from_str_radix(h, 16).ok()?);
            i += 3;
        } else {
            out.push(b[i]);
            i += 1;
        }
    }
    String::from_utf8(out).ok()
}

/// 「发给 AI」的材料目录：最近 20 个（按修改时间）
fn share_dirs(paths: &Paths) -> Vec<(String, std::time::SystemTime)> {
    let Ok(rd) = std::fs::read_dir(&paths.shares) else { return vec![] };
    let mut v: Vec<(String, std::time::SystemTime)> = rd
        .flatten()
        .filter(|e| e.path().is_dir())
        .filter_map(|e| Some((e.file_name().to_str()?.to_string(), e.metadata().and_then(|m| m.modified()).ok()?)))
        .collect();
    v.sort_by(|a, b| b.1.cmp(&a.1));
    v.truncate(20);
    v
}

/// resources/list
pub fn resources_list(s: &Settings, paths: Option<&Paths>) -> Value {
    let mut out = vec![];
    if let (true, Some(p)) = (prompts_on(s), paths) {
        for (dir, _) in share_dirs(p) {
            // 目录名是「毫秒-标题」（share.rs）：标题给人看
            let title = dir.split_once('-').map(|x| x.1).unwrap_or(&dir).to_string();
            for (f, mime) in SHARE_FILES {
                if p.shares.join(&dir).join(f).is_file() {
                    out.push(json!({"uri": format!("captae://share/{}/{f}", enc(&dir)), "name": format!("{dir}/{f}"), "title": format!("{title} · {f}"), "mimeType": mime,
                        "description": "Material Captae prepared when this video was sent to AI (share_video)"}));
                }
            }
        }
    }
    json!({"resources": out})
}

/// resources/templates/list
pub fn templates_list(s: &Settings) -> Value {
    if !s.mcp_on || agent::tool_off(s, "get_cues") {
        return json!({"resourceTemplates": []});
    }
    json!({"resourceTemplates": [{"uriTemplate": "captae://asset/{asset_id}/cues", "name": "cues", "title": "Timed subtitles of a library item", "mimeType": "application/json",
        "description": "Subtitle lines with start and end times in seconds (the same as the get_cues tool)"}]})
}

/// resources/read 里「发给 AI」材料那一种：目录名解码以后要和 shares 下面真有的一个目录完全一样（不拼路径猜：
/// Windows 上「C:」只算一段、拼上去会换成另一个盘），文件只能是那几个，而且是普通文件（符号链接、管道都不读）
pub fn read_share(s: &Settings, paths: Option<&Paths>, uri: &str) -> Option<Result<Value, (i64, String)>> {
    let rest = uri.strip_prefix("captae://share/")?;
    Some((|| {
        if !s.mcp_on {
            return Err((-32602, "Captae's AI access is turned off".to_string()));
        }
        if !prompts_on(s) {
            return Err((-32602, "Not available: share_video is turned off in Captae".to_string()));
        }
        let gone = || (NOT_FOUND, format!("Resource not found: {uri}"));
        let p = paths.ok_or_else(gone)?;
        let (dir, file) = rest.split_once('/').ok_or_else(gone)?;
        let mime = SHARE_FILES.iter().find(|(f, _)| *f == file).map(|x| x.1).ok_or_else(gone)?;
        let dir = dec(dir).ok_or_else(gone)?;
        let real = std::fs::read_dir(&p.shares).ok().into_iter().flatten().flatten().find(|e| e.file_name().to_str() == Some(dir.as_str())).ok_or_else(gone)?;
        let f = real.path().join(file);
        let meta = std::fs::symlink_metadata(&f).map_err(|_| gone())?;
        if !meta.file_type().is_file() || !std::fs::symlink_metadata(real.path()).is_ok_and(|m| m.is_dir()) {
            return Err(gone());
        }
        if meta.len() > 4 * 1024 * 1024 {
            return Err((-32603, "The file is too large to read as a resource".to_string()));
        }
        let text = std::fs::read_to_string(&f).map_err(|e| (-32603, e.to_string()))?;
        Ok(json!({"contents": [{"uri": uri, "mimeType": mime, "text": text}]}))
    })())
}

/// resources/read 里逐句字幕那一种：回要调的工具和参数（调工具在 mcp.rs 里做，要走 backend）
pub fn cues_call(uri: &str) -> Option<Result<i64, (i64, String)>> {
    let rest = uri.strip_prefix("captae://asset/")?;
    Some(rest.strip_suffix("/cues").and_then(|id| id.parse::<i64>().ok()).ok_or((NOT_FOUND, format!("Resource not found: {uri}"))))
}
