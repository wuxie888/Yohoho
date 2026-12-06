// Yohoho 官网品牌层里不碰图片的部分：vite.site.config.ts 在 Node 里直接读 copy.ts 和 release.ts，这里不能导入 @/ 下面的东西
// （名字、更新服务器和 brand.ts 里的要一致）。说明见 yohoho.tsx。
import type { Release } from "./release";

const NAME = "Yohoho";
const RELEASES_PAGE = "https://github.com/wuxie888/Yohoho/releases";

/* ---------------- 文案 ---------------- */

/** 把一份文案里所有字符串的 Captae 换成 Yohoho */
function deep<T>(v: T): T {
  if (typeof v === "string") return v.replaceAll("Captae", NAME) as T;
  if (Array.isArray(v)) return v.map(deep) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) as T;
  return v;
}

/** 简体中文重写的部分（没写到的沿用原项目的，再换名）。标题里不放逗号句号，要断开就空格 */
const ZH = {
  meta: {
    title: "Yohoho 看上哪个 贴过来",
    description: "Mac 上的视频下载工具 贴个链接挑好清晰度就存下来 还能订阅频道 用浏览器插件顺手下载",
  },
  nav: { features: "功能", extension: "浏览器插件", ai: "交给 AI", opensource: "免费开源", download: "下载 Mac 版" },
  hero: {
    eyebrow: "",
    title: "看上哪个 贴过来",
    subtitle: "贴个链接 挑好清晰度 Yohoho 替你存进 Mac",
    primary: "下载 Mac 版",
    secondary: "GitHub",
    note: "免费 开源 不用注册",
  },
  sites: { lead: "常逛的网站都能下", more: "还有一千多个" },
  pick: { kicker: "", title: "每一档多大 看清楚再下", body: "贴进链接 每档清晰度占多大都列出来 挑一档就开始 不挑的话几秒后按最清楚的下" },
  subs: {
    kicker: "",
    title: "关注的频道 出了新的就下好",
    body: "订阅 YouTube 和 B站的频道 播放列表 还有播客 Yohoho 开着时每 6 小时看一眼 每个订阅可以选只提醒还是直接下",
  },
  login: { kicker: "", title: "要登录才能看的 登一次就好", body: "网课 高画质 收藏夹里的视频 在 Yohoho 里登录一次 以后同一个网站直接下" },
  reasons: { kicker: "", title: "下不了 告诉你卡在哪", body: "没登录 要验证 地区看不了 都直接说清楚 旁边放好下一步的按钮" },
  library: { kicker: "", title: "记得一句台词 就能搜到那段", body: "下好的都在素材库 搜一句话就找到说这句话的片段 剪辑 拼接 加字幕 转格式也在这里" },
  speech: { kicker: "", title: "没字幕的视频 自己转成文字", body: "讲座 访谈 点一下转出带时间轴的字幕和文字稿 全在你的 Mac 上做 声音不往外传" },
  live: { kicker: "", title: "正在播的直播 从现在开始录", body: "贴进直播链接自动认出来 点一下开始录 录够了停下就是一个视频" },
  extension: {
    kicker: "",
    title: "刷网页看到了 旁边点一下",
    body: "装上浏览器插件 视频旁边直接出下载按钮 不用复制链接 Chrome Edge Brave Arc 都能装",
    points: ["视频旁边就有按钮", "在网页上挑清晰度", "下完自动进素材库"],
  },
  ai: {
    kicker: "",
    title: "让 AI 替你下视频 找素材",
    body: "Claude Cursor 这些 点一下就连上 让它下视频 找台词 转字幕",
    points: ["用的时候连上 不用就关", "它做过的事都有记录", "都在你的 Mac 上做 文件不外传"],
  },
  send: { kicker: "", title: "长视频不想看完 发给 AI 抓重点", body: "点「发给 AI」 文字稿和几张关键画面一起复制好 贴进聊天窗口问它讲了什么" },
  local: {
    kicker: "",
    title: "不用注册 视频都在你自己的 Mac 上",
    body: "打开就能用 下的视频 转出的字幕 搜索记录 都只在你的 Mac 上",
    points: ["不用注册账号", "存成通用格式 播放剪辑都顺手", "在 Mac 上转文字 声音不外传"],
  },
  opensource: {
    kicker: "",
    title: "免费 开源",
    body: "所有功能免费 没有广告 没有次数限制 基于开源的 Captae 改造 代码按 AGPL 公开在 GitHub 上",
    link: "去 GitHub 看代码",
  },
  final: { kicker: "", title: "下一个看上的 贴过来", subtitle: "Apple 芯片的 Mac 第一次打开要到 系统设置 › 隐私与安全性 点「仍要打开」", primary: "下载 Mac 版" },
  footer: { tagline: "Mac 上的视频下载工具" },
  stack: {
    // 顺序和原项目的窗口一样（挑清晰度、登录、失败原因、素材库、字幕、直播、插件、AI、发给 AI），siteScenes 按原来的位置取
    captions: [
      "点「下载」 挑 1080p 再点「马上开始」",
      "点「登录 YouTube」 登好以后接着下",
      "一条条点开没下成的 看原因和下一步",
      "搜 Sintel 点开找到的视频看详情",
      "切到「字幕」 选「语音转文字」 点「生成字幕」",
      "点「停止并保存」 录到的直播存进「已完成」",
      "在插件列表里点「下载」 直接交给 Yohoho",
      "选 Cursor 点「一键写入」 确认以后就能用",
      "点「发给 AI」 文字稿和关键画面一起复制好",
    ],
    take: "自己点点看",
  },
};

/** 订阅窗口下面的旁白小字（各语言） */
const SUBS_CAPTION: Record<string, string> = {
  "zh-CN": "展开 Blender Studio 选「自动下载」 再点一集新出的「下载」",
  en: "Open Blender Studio, choose Auto-download, then download a new episode",
};
const SUBS_TEXT_EN = { kicker: "Subscriptions", title: "New episodes from channels you follow", body: "Subscribe to YouTube and Bilibili channels, playlists and podcasts. While Yohoho is open it checks every 6 hours, and each subscription can just notify you or download right away." };

type AnyCopy = Record<string, unknown>;
/** 这种语言的官网文案：中文用 ZH 盖上去，其他语言换名 */
export function brandCopy<T>(c: T, lang: string): T {
  const base = deep(c) as AnyCopy;
  if (lang !== "zh-CN") return { ...base, subs: SUBS_TEXT_EN } as T;
  const out: AnyCopy = { ...base };
  for (const [k, v] of Object.entries(ZH)) out[k] = typeof v === "object" && !Array.isArray(v) ? { ...(base[k] as AnyCopy), ...v } : v;
  return out as T;
}

/* ---------------- 功能窗口 ---------------- */

type SceneLike = { id: string; page: string; full: boolean; steps: unknown[]; text: () => { kicker: string; title: string; body: string }; caption?: () => string };

/** 先挑清晰度、订阅、浏览器插件，再接原项目其余的；每个窗口的旁白跟着自己走（原项目按下标取，换了顺序会对不上） */
export function siteScenes<S extends SceneLike>(list: S[], copyOf: () => { stack: { captions: string[] } } & AnyCopy, lang: () => string): S[] {
  const withCap = list.map((s, i) => ({ ...s, caption: () => copyOf().stack.captions[i] ?? "" }));
  const subs = {
    id: "subs",
    full: true,
    page: "subs",
    steps: [{ pause: 600 }, { q: ".sb-sub-h", i: 0, after: 700 }, { q: ".sb-sub-set [role=radio]", i: 1, after: 900 }, { q: ".sb-item .sb-act .cp-pill", i: 0 }, { pause: 2200 }],
    text: () => copyOf().subs as { kicker: string; title: string; body: string },
    caption: () => SUBS_CAPTION[lang()] ?? SUBS_CAPTION.en!,
  } as unknown as S;
  const first = ["pick", "subs", "extension"];
  const all = [...withCap, subs];
  return [...first.map((id) => all.find((s) => s.id === id)!).filter(Boolean), ...all.filter((s) => !first.includes(s.id))];
}

/* ---------------- 下载 ---------------- */

const UPDATE_BASE = "https://yohoho.wuxie.space";

/** 读更新服务器上的 latest.json，拼成原项目下载列表要的样子（现在只有 Apple 芯片的 dmg） */
export async function fetchYohohoRelease(init?: RequestInit): Promise<Release | null> {
  try {
    const res = await fetch(`${UPDATE_BASE}/latest.json`, { signal: init?.signal });
    if (!res.ok) return null;
    const j = (await res.json()) as { version?: string; pub_date?: string };
    if (!j.version) return null;
    const name = `${NAME}_${j.version}_aarch64.dmg`;
    const url = `${UPDATE_BASE}/${name}`;
    let size = 0;
    try {
      size = Number((await fetch(url, { method: "HEAD", signal: init?.signal })).headers.get("content-length")) || 0;
    } catch {
      /* 浏览器里问不到大小就不写 */
    }
    return { tag: `v${j.version}`, published: j.pub_date ?? "", page: RELEASES_PAGE, assets: [{ name, size, url }] };
  } catch {
    return null;
  }
}
