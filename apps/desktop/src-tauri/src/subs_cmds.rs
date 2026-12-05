//! 订阅页用的命令（core 的 subs.rs）：都回订阅页要的整份（subs_list 的样子），页面拿到就换上。
//! 后台每 10 分钟看一遍到期的订阅（6 小时查一次），查出新的发 `subs` 事件（侧栏的数字、提示条）。

use super::{e, App, R};
use captae_core::subs;
use serde_json::Value;
use tauri::State;

#[tauri::command]
pub fn subs_list(app: State<App>) -> R<Value> {
    subs::view(&app.core).map_err(e)
}

/// 订阅一个频道、播放列表或播客：要联网读一次列表（异步，不卡窗口）
#[tauri::command]
pub async fn sub_add(app: State<'_, App>, url: String, mode: Option<String>, fmt: Option<String>) -> R<Value> {
    subs::add(&app.core, &url, mode.as_deref().unwrap_or("notify"), fmt.as_deref().unwrap_or("best")).await.map_err(e)?;
    // 也发一次 subs 事件：别的页面（侧栏）跟着更新。窗口在后台时 WebKit 会把页面的脚本停住，
    // 读频道要好几秒，回复到了也要等页面被叫醒才处理（「现在查一遍」有事件，所以没碰到）；发个事件页面就醒了
    subs::tell(&app.core, vec![]);
    subs::view(&app.core).map_err(e)
}

#[tauri::command]
pub fn sub_update(app: State<App>, id: i64, mode: Option<String>, fmt: Option<String>) -> R<Value> {
    subs::update(&app.core, id, mode.as_deref(), fmt.as_deref()).map_err(e)?;
    subs::view(&app.core).map_err(e)
}

#[tauri::command]
pub fn sub_remove(app: State<App>, id: i64) -> R<Value> {
    subs::remove(&app.core, id).map_err(e)?;
    subs::view(&app.core).map_err(e)
}

/// 「现在查一遍」：全部订阅都查（一个一个来）。只提醒的查出新的照样发事件弹提示条；
/// 回复里多一个 `checked`（查了几个、几个新的、几个没查成），页面据此说一句
#[tauri::command]
pub async fn sub_check(app: State<'_, App>, id: Option<i64>) -> R<Value> {
    let ids = match id {
        Some(i) => vec![i],
        None => subs::view(&app.core).map_err(e)?["subs"].as_array().map(|l| l.iter().filter_map(|s| s["id"].as_i64()).collect()).unwrap_or_default(),
    };
    let (news, checked) = subs::check_many(&app.core, &ids).await;
    subs::tell(&app.core, news);
    let mut v = subs::view(&app.core).map_err(e)?;
    v["checked"] = serde_json::to_value(checked).unwrap_or_default();
    Ok(v)
}

/// 订阅页上对一条做的事：download / skip / new
#[tauri::command]
pub fn sub_item(app: State<App>, id: i64, act: String) -> R<Value> {
    subs::item_act(&app.core, id, &act).map_err(e)?;
    subs::view(&app.core).map_err(e)
}

/// 后台定时查：启动 60 秒后看一遍到期的，之后每 10 分钟看一遍（每个订阅 6 小时到期，到期时间各不相同，不会一起打网站）。
/// 一开始先对一遍账（队列已经恢复好了）：上次加进下载、但队列里没有了的条目改回新的，任务编号换成这次的
pub fn schedule(core: captae_core::Core) {
    subs::reconcile(&core);
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(std::time::Duration::from_secs(60)).await;
        loop {
            if let Ok(ids) = subs::due(&core) {
                if !ids.is_empty() {
                    let (news, _) = subs::check_many(&core, &ids).await;
                    subs::tell(&core, news);
                }
            }
            tokio::time::sleep(std::time::Duration::from_secs(600)).await;
        }
    });
}
