// Yohoho 品牌层：名字、图标、字标、配色、奶蛙表情都只在这里和 brand.css 里改。
// 原项目的源码里照旧写「Captae」，界面文字在 i18n 的出口（tAny）统一换成这里的名字；
// 需要换图的地方（侧栏导航图标、第一次打开的 logo、失败提示、进度条）只在原文件里留一个很小的钩子，调这里的组件。
// 这样以后合并原项目的更新时，冲突只会落在这几个钩子上。
import iconUrl from "./assets/brand/icon.png";
import wordmarkUrl from "./assets/brand/wordmark.png";

const CLAY = import.meta.glob("./assets/brand/clay/*.png", { eager: true, import: "default" }) as Record<string, string>;
const MASCOT = import.meta.glob("./assets/brand/mascot/*.png", { eager: true, import: "default" }) as Record<string, string>;

/** 彩色软陶图标：只用在代表「东西」的位置（侧栏导航、预设、文件类型），按钮里的操作符号照旧用单色图标 */
export type ClayName = "download" | "library" | "subs" | "agent" | "extension" | "preset" | "video" | "audio" | "image" | "web";
export const clay = (k: ClayName) => CLAY[`./assets/brand/clay/${k}.png`];

/** 穿草帽船长行头的奶蛙：laugh 第一次打开、glance 失败、rider 进度条、sleep 空列表、box 素材库空 */
export type MascotName = "laugh" | "glance" | "rider" | "sleep" | "box";
export const mascot = (k: MascotName) => MASCOT[`./assets/brand/mascot/${k}.png`];

export const BRAND = {
  name: "Yohoho",
  icon: iconUrl,
  wordmark: wordmarkUrl,
};

const UPSTREAM = "Captae";
const CJK = /[㐀-䶿一-鿿豈-﫿぀-ヿ]/;

/** 只改简体中文原文的几句（其他语言的译文还是原项目的，不跟着变） */
const ZH_COPY: Record<string, string> = {
  "粘贴链接，开始下载": "贴个链接 奶蛙去拿",
};

/** 界面文字里的 Captae 换成品牌名。中文和英文之间的空格按品牌名首尾是不是中文来留或去 */
export function brandify(s: string): string {
  if (ZH_COPY[s]) return ZH_COPY[s];
  if (!s.includes(UPSTREAM) || BRAND.name === UPSTREAM) return s;
  const headCjk = CJK.test(BRAND.name[0]);
  const tailCjk = CJK.test(BRAND.name[BRAND.name.length - 1]);
  return s.replace(/(.?)( ?)Captae( ?)(.?)/gsu, (_m, a: string, sp1: string, sp2: string, b: string) => {
    const left = sp1 && headCjk && CJK.test(a) ? "" : sp1;
    const right = sp2 && tailCjk && CJK.test(b) ? "" : sp2;
    return a + left + BRAND.name + right + b;
  });
}

/** 窗口标题等不走 t() 的地方 */
export function applyBrand() {
  if (document.title.includes(UPSTREAM)) document.title = brandify(document.title);
}
