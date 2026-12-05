//! 从浏览器地址栏、网页上把链接拖进窗口（2026-11-30，参考 sdown）：拖的是哪条链接。
//!
//! Tauri 接管了窗口的系统拖放（拖文件进来要它给的路径），各平台拖链接进来时的样子不一样（看过 wry 0.57 的源码）：
//! - macOS：Tauri 照样发拖放事件，但路径是空的；网页自己收不到 drop。链接在系统的「拖放剪贴板」（NSPasteboardNameDrag）里，
//!   拖的那一刻由拖的那个程序写进去，这里读它。只在 Tauri 说「拖进来一个没有路径的东西」时才读，不碰平常的剪贴板。
//! - Linux：链接当作一条「路径」（`https://…`）跟着事件来，页面自己分得出来，用不着这里。
//! - Windows：不是文件的拖放 wry 直接拒绝，没有事件，网页也收不到。只能拖文件，链接照旧粘贴（docs/DESIGN.md 第 9.2 节）。
//!
//! 另外（2026-11-30，Devin 在 Ubuntu 上真拖实测发现）：Linux 上从网页里（不是地址栏）把链接拖进窗口，Tauri 的拖放事件收不到，
//! WebKitGTK 按默认做法直接把主窗口打开到那个网页。主窗口里的外部链接都是交给系统浏览器开的（openUrl），会跳去别的网站的
//! 只有拖进来的链接：`nav_guard` 拦下这类跳转，交给页面当成拖进来的链接（`captae://drop-link`，DropZone.tsx）开始下载。

/// 主窗口只能停在 Captae 自己的页面上（见文件开头）：要跳去别的 http(s) 网站时拦下，发 `captae://drop-link` 给页面。
/// 别的窗口（登录窗口、看不见的读取网页）有自己的规则，这里不管
pub fn nav_guard<R: tauri::Runtime>() -> tauri::plugin::TauriPlugin<R> {
    use tauri::Emitter;
    tauri::plugin::Builder::new("nav-guard")
        .on_navigation(|webview, url| {
            if webview.label() != "main" || own_page(url) {
                return true;
            }
            if matches!(url.scheme(), "http" | "https") {
                tracing::info!("主窗口要打开 {}：拦下，当成拖进来的链接", url.host_str().unwrap_or(""));
                let _ = webview.emit("captae://drop-link", url.as_str());
            }
            false
        })
        .build()
}

/// Captae 自己的页面：tauri://localhost（macOS、Linux）、http://tauri.localhost（Windows）、asset / ipc 协议、about:blank；
/// 调试版还有前端的开发服务器（localhost）
fn own_page(u: &tauri::Url) -> bool {
    matches!(u.scheme(), "tauri" | "asset" | "ipc" | "about" | "data" | "blob")
        || matches!(u.host_str(), Some("tauri.localhost" | "asset.localhost" | "ipc.localhost"))
        || (cfg!(debug_assertions) && u.host_str() == Some("localhost"))
}

/// 拖进来的那条链接（http / https）；不是链接、读不到时 None。同步命令（主线程上读，NSPasteboard 要在主线程）
#[tauri::command]
pub fn drag_link() -> Option<String> {
    let text = read()?;
    let text: String = text.chars().take(4096).collect();
    captae_core::detect::pick_links(&text).into_iter().next()
}

#[cfg(target_os = "macos")]
fn read() -> Option<String> {
    use objc2_app_kit::{NSPasteboard, NSPasteboardNameDrag, NSPasteboardTypeString, NSPasteboardTypeURL};
    objc2::rc::autoreleasepool(|_| {
        // SAFETY：NSPasteboardNameDrag、NSPasteboardType* 是 AppKit 导出的常量字符串，只读
        let pb = NSPasteboard::pasteboardWithName(unsafe { NSPasteboardNameDrag });
        let s = pb.stringForType(unsafe { NSPasteboardTypeURL }).or_else(|| pb.stringForType(unsafe { NSPasteboardTypeString }))?;
        Some(s.to_string())
    })
}

#[cfg(not(target_os = "macos"))]
fn read() -> Option<String> {
    None
}
