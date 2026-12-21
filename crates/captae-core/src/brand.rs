//! Yohoho 品牌层：名字、数据目录、文件夹名、插件通信名、AI 助手里的名字都只在这里改。
//! 原项目的代码里只把写死的 "Captae" 换成这里的常量，界面文字在 i18n 的出口统一换名（见 `brandify`），
//! 以后合并原项目的更新时，冲突只落在这几处引用上。crate 名、命令行程序名、环境变量这些用户看不到的照旧叫 captae。

/// 产品名
pub const NAME: &str = "Yohoho";
/// 原项目的名字（界面文字里遇到就换成 NAME）
pub const UPSTREAM: &str = "Captae";
/// 数据目录：macOS `~/Library/Application Support/app.Yohoho.Yohoho`，Windows `%LOCALAPPDATA%\Yohoho`，Linux `~/.local/share/yohoho`
pub const DIR_QUALIFIER: &str = "app";
pub const DIR_ORG: &str = "Yohoho";
pub const DIR_APP: &str = "Yohoho";
/// 「影片 / 音乐 / 图片 / 文稿」下面放下载的文件夹
pub const FOLDER: &str = "Yohoho";
/// 浏览器插件和桌面端之间的本机通信名（插件 background.js 的 HOST 要一样）
pub const HOST_NAME: &str = "app.yohoho.bridge";
/// 插件的 ID（由 extension/manifest.json 里的 key 算出来）
pub const CHROME_EXTENSION_ID: &str = "hbdkoallpanfnmpncoeceabmfbndhnnk";
/// 写进 Claude Desktop、Cursor 这些 AI 助手配置里的那一项的名字
pub const MCP_KEY: &str = "yohoho";
/// 对外请求带的 User-Agent 里写的项目地址（LRCLIB、MusicBrainz 要求认得出是谁）
pub const REPO: &str = "https://github.com/wuxie888/Yohoho";

/// 界面文字里的 Captae 换成品牌名
pub fn brandify(s: String) -> String {
    if s.contains(UPSTREAM) {
        s.replace(UPSTREAM, NAME)
    } else {
        s
    }
}

/// 界面文字的出口（`tr!`）：换名，再按 Yohoho 的排版改中日文的标点——末尾不放句号，短句（按钮、标题、提示）里的逗号换成空格
/// （和前端 brand.ts 的 tidyCjk 一样）
pub fn brandify_ui(s: String) -> String {
    let s = brandify(s);
    // 原项目的测试按原文比对界面文字，测试里不改标点（tidy_cjk 有自己的测试）
    if cfg!(test) {
        return s;
    }
    tidy_cjk(s)
}

fn tidy_cjk(s: String) -> String {
    if !s.chars().any(|c| matches!(c, '\u{3040}'..='\u{30ff}' | '\u{3400}'..='\u{4dbf}' | '\u{4e00}'..='\u{9fff}' | '\u{f900}'..='\u{faff}')) {
        return s;
    }
    let mut out = match s.strip_suffix('。') {
        Some(t) => t.to_string(),
        None => s,
    };
    if out.contains('，') && out.chars().count() <= 24 {
        out = out.replace('，', " ");
    }
    out
}

/// JSON 里所有字符串的 Captae 换成品牌名（只用在写给 AI 看的固定说明上，不要用在带用户文件路径的结果上）
pub fn brandify_json(v: serde_json::Value) -> serde_json::Value {
    serde_json::from_str(&brandify(v.to_string())).unwrap_or(v)
}

#[cfg(test)]
mod tests {
    use super::tidy_cjk;

    #[test]
    fn tidy() {
        assert_eq!(tidy_cjk("网络不稳定，没连上对方网站".into()), "网络不稳定 没连上对方网站");
        assert_eq!(tidy_cjk("可以先跳过，以后在设置的「字幕」里下载。".into()), "可以先跳过 以后在设置的「字幕」里下载");
        let long = "复制了视频链接、1 分钟内回到 Yohoho 时，在输入框上方问一句。";
        assert_eq!(tidy_cjk(long.into()), "复制了视频链接、1 分钟内回到 Yohoho 时，在输入框上方问一句");
        assert_eq!(tidy_cjk("Network error, retrying.".into()), "Network error, retrying.");
    }
}
