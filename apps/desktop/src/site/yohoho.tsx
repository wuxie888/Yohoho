// Yohoho 的官网品牌层：和 App 一样，原项目的官网代码（main.tsx、stack.tsx、copy.ts……）基本不动，只在几处留钩子调这里。
// - 名字：导航和页脚的「Captae」换成 Yohoho 的字标（SiteName）
// - 文案：简体中文按 Yohoho 的口吻重写（ZH），其他语言沿用原项目的译文、只把 Captae 换成 Yohoho（brandCopy）
// - 功能窗口：先按用户定的顺序放「挑清晰度」「订阅」「浏览器插件」，后面接原项目其余几个（siteScenes）；订阅这个窗口是 Yohoho 加的
// - 下载：不问 GitHub，读 Yohoho 更新服务器上的 latest.json（fetchYohohoRelease）
// 配色、字体在 yohoho-site.css（叠在 site.css 后面）。文案、窗口、下载在 yohoho-core.ts（Node 里也要读，不能导入图片）。
import { BRAND } from "@/brand";
export { brandCopy, siteScenes, fetchYohohoRelease } from "./yohoho-core";

/* ---------------- 名字 ---------------- */

export function SiteName({ h = 22 }: { h?: number }) {
  return <img className="yh-site-wm" src={BRAND.wordmark} alt={BRAND.name} style={{ height: h }} />;
}


