// Yohoho 的官网品牌层：和 App 一样，原项目的官网代码（main.tsx、stack.tsx、copy.ts……）基本不动，只在几处留钩子调这里。
// - 名字：导航和页脚的「Captae」换成 Yohoho 的字标（SiteName）
// - 文案：简体中文按 Yohoho 的口吻重写（ZH），其他语言沿用原项目的译文、只把 Captae 换成 Yohoho（brandCopy）
// - 功能窗口：先按用户定的顺序放「挑清晰度」「订阅」「浏览器插件」，后面接原项目其余几个（siteScenes）；订阅这个窗口是 Yohoho 加的
// - 下载：不问 GitHub，读 Yohoho 更新服务器上的 latest.json（fetchYohohoRelease）
// 配色、字体在 yohoho-site.css（叠在 site.css 后面）。文案、窗口、下载在 yohoho-core.ts（Node 里也要读，不能导入图片）。
import type { ReactNode } from "react";
import { BRAND } from "@/brand";
import { SiteIcon } from "@/parts";
import { t } from "@/i18n";
import { lang, slugOf } from "./i18n";
import icon from "./img/icon.png";
export { brandCopy, siteScenes, fetchYohohoRelease } from "./yohoho-core";

/* ---------------- 名字 ---------------- */

export function SiteName({ h = 22 }: { h?: number }) {
  return <img className="yh-site-wm" src={BRAND.wordmark} alt={BRAND.name} style={{ height: h }} />;
}



/** 首屏标题上面的 App 图标（定稿的草帽船长奶蛙） */
export function HeroIcon() {
  return <img className="yh-hero-icon site-in" src={icon} alt="" width={112} height={112} style={{ "--d": "0ms" } as React.CSSProperties} />;
}

/* ---------------- 支持的网站 ---------------- */

// 原项目的图标里没有快手和小红书，这两个用 Simple Icons 的（CC0），在 img/sites
const SITE_SVGS = import.meta.glob<string>("./img/sites/*.svg", { eager: true, query: "?url", import: "default" });

/** 首屏下面那一排：中文先放国内的，其他语言先放海外的 */
export function siteList(): [string, string][] {
  const cn = lang().startsWith("zh");
  const tw = lang() === "zh-TW";
  const home: [string, string][] = [
    ["bilibili", t("哔哩哔哩")],
    ["douyin", t("抖音")],
    ["kuaishou", cn ? "快手" : "Kuaishou"],
    ["xiaohongshu", tw ? "小紅書" : cn ? "小红书" : "RedNote"],
  ];
  const world: [string, string][] = [["youtube", "YouTube"], ["x", "X"], ["instagram", "Instagram"], ["tiktok", "TikTok"]];
  return cn ? [...home, ...world] : [...world, ...home];
}

export function SiteMark({ site, size = 16 }: { site: string; size?: number }) {
  const u = SITE_SVGS[`./img/sites/${site}.svg`];
  return u ? <img className="cp-site-ico" src={u} alt="" width={size} height={size} /> : <SiteIcon site={site} size={size} />;
}

/* ---------------- 窄屏导览：加上订阅那一站，顺序和宽屏一样 ---------------- */

const SHOTS = import.meta.glob<string>("./img/shots/*/*.jpg", { eager: true, query: "?url", import: "default" });
const shot = (name: string) => SHOTS[`./img/shots/${slugOf(lang())}/${name}.jpg`] ?? SHOTS[`./img/shots/en/${name}.jpg`];

/** 订阅页的两块真截图：新出的两集、订阅的频道 */
function SubsArt(): ReactNode {
  return (
    <div className="yh-subs-art">
      <img className="feed" src={shot("subs-feed")} alt="" />
      <img className="chan" src={shot("subs-chan")} alt="" />
    </div>
  );
}

type TourLike = { id: string; anchor?: string; kicker: string; title: string; body: string; Art: (p: never) => ReactNode };
export function tourScenes<S extends TourLike>(list: S[], subs: { kicker: string; title: string; body: string }): S[] {
  const all = [...list, { id: "subs", ...subs, Art: SubsArt } as unknown as S];
  const first = ["pick", "subs", "extension"];
  return [...first.map((id) => all.find((s) => s.id === id)!).filter(Boolean), ...all.filter((s) => !first.includes(s.id))];
}

/* ---------------- 演示窗口：先放截图，停下滚动再加载 ---------------- */

// 每个窗口第一眼的截图（scripts/yohoho-site-shots.cjs 用演示版拍的，各语言一套），iframe 加载出来之前垫在底下，快速滚过时也不会是空白窗口
const POSTERS = import.meta.glob<string>("./img/posters/*/*.jpg", { eager: true, query: "?url", import: "default" });
export function posterOf(id: string): { backgroundImage?: string } {
  const u = POSTERS[`./img/posters/${slugOf(lang())}/${id}.jpg`] ?? POSTERS[`./img/posters/en/${id}.jpg`];
  return u ? { backgroundImage: `url(${u})` } : {};
}

// 演示窗口是一整份 App，和官网在同一个线程上启动：正在滚的时候不加载，停下 180ms 以后再加载，滚动不会被它打断
let lastScroll = 0;
if (typeof window !== "undefined") addEventListener("scroll", () => (lastScroll = performance.now()), { passive: true });
export const scrollIdle = () => performance.now() - lastScroll > 180;
