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

/** 简体中文重写的部分（没写到的沿用原项目的，再换名）
 *  口径：产品叫 Yohoho；不写支持哪些系统（下载列表照实列）；叫法和 App 里一样（素材库、订阅、浏览器插件、AI 助手、清晰度、字幕）；「上千个网站」
 *  标题和按钮里不放逗号句号，要断开就空格 */
const ZH = {
  meta: {
    title: "Yohoho 全自动智能视频下载助手",
    description: "贴个链接挑好清晰度就下 订阅的频道出了新的自动下 装上浏览器插件在网页上直接下 免费开源 不用注册",
  },
  nav: { features: "功能", extension: "浏览器插件", ai: "AI 助手", opensource: "免费开源", download: "免费下载" },
  hero: {
    title: "全自动智能视频下载助手",
    subtitle: "复制链接就认出来 不挑也会按最清晰的下 关注的频道出了新的自动下好",
    primary: "免费下载",
    secondary: "GitHub",
    note: "免费开源 不用注册",
  },
  sites: { lead: "常逛的网站都能下", more: "还有上千个网站" },
  pick: { title: "每档清晰度多大 看清楚再下", body: "贴进链接 每档清晰度多大都列出来 挑一档就开始 不挑的话等几秒按最清晰的下" },
  subs: {
    title: "关注的频道 出了新的就下好",
    body: "订阅 YouTube 和哔哩哔哩的频道 播放列表和播客 Yohoho 开着时每 6 小时查一次 每个订阅可以只提醒 也可以直接下",
  },
  login: { title: "要登录才能看的 登一次就好", body: "网课 高清晰度 收藏夹里的视频 在 Yohoho 里登录一次 以后这个网站直接下" },
  reasons: { title: "下不了 告诉你卡在哪", body: "没登录 要验证 地区看不了 都直接说清楚 旁边放好下一步的按钮", fixed: "已登录 正在接着下" },
  library: { title: "记得一句台词 就能搜到那段", body: "下好的都在素材库 搜一句话 就找到说这句话的那段 剪片段 拼接 加字幕 转格式也在这里" },
  speech: { title: "没字幕的视频 自己转出字幕", body: "讲座 访谈 点一下转出带时间轴的字幕和文字稿 在你自己的设备上转 声音不往外传" },
  live: { title: "正在播的直播 从现在开始录", body: "贴进直播链接 自动认出是直播 点一下开始录 录够了停下 就是一个视频" },
  extension: {
    title: "在网页上直接下载",
    body: "装上浏览器插件 视频旁边就有下载按钮 不用复制链接 Chrome Edge Brave Arc 都能装",
    points: ["视频旁边就有下载按钮", "在网页上挑清晰度", "下完自动进素材库"],
  },
  ai: {
    title: "让 AI 助手替你下视频 找片段",
    body: "Claude Cursor 这些 AI 工具 点一下就连上 让它下视频 找某句台词的片段 转字幕",
    points: ["要用时连上 不用就关", "它做过的每件事都有记录", "都在你自己的设备上做 文件不外传"],
  },
  send: { title: "长视频不想看完 发给 AI 抓重点", body: "点「发给 AI」 文字稿和几张关键画面一起复制好 贴进聊天窗口 问它讲了什么" },
  local: {
    title: "不用注册 视频都在你自己手里",
    body: "打开就能用 下的视频 转出的字幕 搜索记录 都只在你自己的设备上",
    points: ["不用注册账号", "存成常见格式 播放剪辑都顺手", "在本地转文字 声音不外传"],
  },
  opensource: {
    title: "免费 开源",
    body: "所有功能免费 没有广告 没有次数限制 基于开源项目 Captae 改的 代码按 AGPL 公开在 GitHub",
    link: "去 GitHub 看代码",
  },
  final: { title: "下载 Yohoho", subtitle: "Mac 第一次打开时 到「系统设置」的「隐私与安全性」里点「仍要打开」", primary: "免费下载" },
  footer: {
    tagline: "全自动智能视频下载助手 免费开源",
    legal: "只下载你有权保存和使用的内容 遵守网站的规定和当地法律",
    credits: "演示画面来自 Blender 基金会的开放电影《Big Buck Bunny》《Sintel》《Tears of Steel》《Elephants Dream》 按 CC BY 3.0 使用（Elephants Dream 是 CC BY 2.5）© Blender Foundation",
    github: "GitHub",
  },
  a11y: { screenAlt: "Yohoho 的下载页" },
  stack: {
    // 顺序和原项目的窗口一样（挑清晰度、登录、失败原因、素材库、字幕、直播、插件、AI、发给 AI），siteScenes 按原来的位置取
    captions: [
      "点「下载」 挑 1080p 再点「马上开始」",
      "点「登录 YouTube」 登好以后接着下",
      "点开没下成的 看原因和下一步",
      "搜 Sintel 点开找到的视频",
      "切到「字幕」 选「语音转文字」 点「生成字幕」",
      "点「停止并保存」 录到的直播存进「已完成」",
      "在插件里点「下载」 直接交给 Yohoho",
      "选 Cursor 点「一键写入」 确认后就能用",
      "点「发给 AI」 文字稿和关键画面一起复制好",
    ],
    take: "自己点点看",
  },
};

/** 其他语言：原项目的译文换名以后，盖掉首屏 下载按钮 页尾几处（不写支持哪些系统，下载列表照实列），加上订阅那一段 */
type Local = {
  meta: { title: string; description: string };
  nav: { ai: string };
  hero: { title: string; subtitle: string; note: string };
  sites: { more: string };
  subs: { title: string; body: string };
  opensource: { body: string };
  final: { title: string; subtitle: string };
  footer: { tagline: string };
  a11y: { screenAlt: string };
  subsCaption: string;
};
const LOCAL: Record<string, Local> = {
  "zh-TW": {
    meta: { title: "Yohoho 全自動智慧影片下載助手", description: "貼個連結挑好畫質就下 訂閱的頻道有新的自動下 裝上瀏覽器擴充功能在網頁上直接下 免費開源 不用註冊" },
    nav: { ai: "AI 助手" },
    hero: { title: "全自動智慧影片下載助手", subtitle: "複製連結就認出來 不挑也會按最清晰的下 關注的頻道有新的自動下好", note: "免費開源 不用註冊" },
    sites: { more: "還有上千個網站" },
    subs: { title: "關注的頻道 有新的就下好", body: "訂閱 YouTube 和嗶哩嗶哩的頻道 播放清單和 Podcast Yohoho 開著時每 6 小時查一次 每個訂閱可以只提醒 也可以直接下" },
    opensource: { body: "所有功能免費 沒有廣告 沒有次數限制 基於開源專案 Captae 改的 程式碼以 AGPL 公開在 GitHub" },
    final: { title: "下載 Yohoho", subtitle: "Mac 第一次打開時 到「系統設定」的「隱私權與安全性」裡點「強制打開」" },
    footer: { tagline: "全自動智慧影片下載助手 免費開源" },
    a11y: { screenAlt: "Yohoho 的下載頁" },
    subsCaption: "展開 Blender Studio 選「自動下載」 再點新的一集「下載」",
  },
  en: {
    meta: { title: "Yohoho · Fully automatic, smart video download assistant", description: "Paste a link, pick a quality and it's saved. Follow channels and get new episodes automatically, or save right from the page with the browser extension. Free, open source, no account." },
    nav: { ai: "AI" },
    hero: { title: "The fully automatic, smart video download assistant", subtitle: "Copy a link and it's picked up. Don't choose, and it grabs the best quality. New uploads from channels you follow download on their own", note: "Free and open source · No account" },
    sites: { more: "and over a thousand more" },
    subs: { title: "New uploads from channels you follow", body: "Subscribe to YouTube and Bilibili channels, playlists and podcasts. While Yohoho is open it checks every 6 hours, and each subscription can either let you know or download right away." },
    opensource: { body: "Every feature is free, with no ads and no limits. Yohoho is built on the open source Captae, and the code is on GitHub under the AGPL." },
    final: { title: "Download Yohoho", subtitle: "On a Mac, the first time you open it, go to System Settings › Privacy & Security and click Open Anyway" },
    footer: { tagline: "Fully automatic, smart video download assistant. Free and open source" },
    a11y: { screenAlt: "Yohoho downloads page" },
    subsCaption: "Open Blender Studio, choose Auto-download, then download a new episode",
  },
  ja: {
    meta: { title: "Yohoho 全自動のスマート動画ダウンロードアシスタント", description: "リンクを貼って画質を選べば保存完了。チャンネルを登録すれば新着も自動で。ブラウザ拡張ならページ上でそのまま保存。無料 オープンソース 登録不要。" },
    nav: { ai: "AI アシスタント" },
    hero: { title: "全自動のスマート動画ダウンロードアシスタント", subtitle: "リンクをコピーすれば自動で認識 選ばなくても最高画質で保存 登録チャンネルの新着も自動でダウンロード", note: "無料 オープンソース 登録不要" },
    sites: { more: "ほか 1000 以上のサイト" },
    subs: { title: "登録したチャンネルの新着を自動で", body: "YouTube やビリビリのチャンネル 再生リスト ポッドキャストを登録できます。Yohoho が開いている間は 6 時間ごとにチェック。通知だけにするか すぐ保存するかは登録ごとに選べます" },
    opensource: { body: "すべての機能が無料で 広告も回数制限もありません。オープンソースの Captae をもとに作られ コードは AGPL で GitHub に公開しています" },
    final: { title: "Yohoho をダウンロード", subtitle: "Mac で初めて開くときは システム設定 › プライバシーとセキュリティ で「このまま開く」をクリック" },
    footer: { tagline: "全自動のスマート動画ダウンロードアシスタント 無料 オープンソース" },
    a11y: { screenAlt: "Yohoho のダウンロード画面" },
    subsCaption: "Blender Studio を開いて「自動ダウンロード」を選び 新着の 1 本を「ダウンロード」",
  },
  ko: {
    meta: { title: "Yohoho 전자동 스마트 동영상 다운로드 도우미", description: "링크를 붙여넣고 화질을 고르면 저장 끝. 채널을 구독하면 새 영상도 자동으로. 브라우저 확장 프로그램으로 페이지에서 바로 저장. 무료 오픈 소스 가입 없음." },
    nav: { ai: "AI 도우미" },
    hero: { title: "전자동 스마트 동영상 다운로드 도우미", subtitle: "링크를 복사하면 알아서 인식 고르지 않아도 최고 화질로 저장 구독한 채널의 새 영상도 자동으로 받아요", note: "무료 오픈 소스 · 가입 없음" },
    sites: { more: "그 밖에 1000개가 넘는 사이트" },
    subs: { title: "구독한 채널의 새 영상을 자동으로", body: "YouTube와 빌리빌리 채널 재생목록 팟캐스트를 구독하세요. Yohoho가 열려 있으면 6시간마다 확인하고 구독마다 알림만 받을지 바로 받을지 고를 수 있어요" },
    opensource: { body: "모든 기능이 무료이고 광고도 횟수 제한도 없어요. 오픈 소스 Captae를 바탕으로 만들었고 코드는 AGPL로 GitHub에 공개되어 있어요" },
    final: { title: "Yohoho 다운로드", subtitle: "Mac에서 처음 열 때는 시스템 설정 › 개인정보 보호 및 보안에서 '그래도 열기'를 누르세요" },
    footer: { tagline: "전자동 스마트 동영상 다운로드 도우미 · 무료 오픈 소스" },
    a11y: { screenAlt: "Yohoho 다운로드 화면" },
    subsCaption: "Blender Studio를 펼치고 '자동 다운로드'를 고른 뒤 새 영상을 '다운로드'",
  },
  de: {
    meta: { title: "Yohoho · Vollautomatischer, smarter Video-Download-Assistent", description: "Link einfügen, Qualität wählen, gespeichert. Kanäle abonnieren und neue Folgen automatisch laden, oder mit der Browser-Erweiterung direkt auf der Seite speichern. Kostenlos, Open Source, ohne Konto." },
    nav: { ai: "KI" },
    hero: { title: "Der vollautomatische, smarte Video-Download-Assistent", subtitle: "Link kopieren und er wird erkannt. Ohne Auswahl lädt er die beste Qualität. Neue Videos deiner Kanäle kommen von selbst", note: "Kostenlos und Open Source · Ohne Konto" },
    sites: { more: "und über tausend weitere" },
    subs: { title: "Neue Videos deiner Kanäle, schon geladen", body: "Abonniere YouTube- und Bilibili-Kanäle, Playlists und Podcasts. Solange Yohoho offen ist, schaut es alle 6 Stunden nach. Pro Abo wählst du: nur Bescheid geben oder gleich laden." },
    opensource: { body: "Alle Funktionen sind kostenlos, ohne Werbung und ohne Limits. Yohoho basiert auf dem Open-Source-Projekt Captae, der Code liegt unter AGPL auf GitHub." },
    final: { title: "Yohoho laden", subtitle: "Auf dem Mac beim ersten Öffnen unter Systemeinstellungen › Datenschutz & Sicherheit auf „Dennoch öffnen“ klicken" },
    footer: { tagline: "Vollautomatischer, smarter Video-Download-Assistent. Kostenlos und Open Source" },
    a11y: { screenAlt: "Yohoho Downloads" },
    subsCaption: "Blender Studio aufklappen, „Automatisch laden“ wählen und eine neue Folge laden",
  },
  es: {
    meta: { title: "Yohoho · Asistente de descargas de vídeo automático e inteligente", description: "Pega un enlace, elige la calidad y listo. Suscríbete a canales para tener lo nuevo automáticamente, o guarda desde la propia página con la extensión del navegador. Gratis, de código abierto y sin registro." },
    nav: { ai: "IA" },
    hero: { title: "El asistente de descargas de vídeo automático e inteligente", subtitle: "Copia un enlace y lo detecta. Si no eliges, descarga la mejor calidad. Lo nuevo de tus canales se descarga solo", note: "Gratis y de código abierto · Sin registro" },
    sites: { more: "y más de mil sitios" },
    subs: { title: "Lo nuevo de tus canales, ya descargado", body: "Suscríbete a canales de YouTube y Bilibili, listas y podcasts. Mientras Yohoho está abierto revisa cada 6 horas, y en cada suscripción eliges si solo avisa o descarga directamente." },
    opensource: { body: "Todas las funciones son gratis, sin anuncios ni límites. Yohoho parte del proyecto de código abierto Captae y su código está en GitHub bajo AGPL." },
    final: { title: "Descarga Yohoho", subtitle: "En Mac, la primera vez ve a Ajustes del Sistema › Privacidad y seguridad y pulsa «Abrir igualmente»" },
    footer: { tagline: "Asistente de descargas de vídeo automático e inteligente. Gratis y de código abierto" },
    a11y: { screenAlt: "Descargas de Yohoho" },
    subsCaption: "Abre Blender Studio, elige Descarga automática y descarga un episodio nuevo",
  },
  fr: {
    meta: { title: "Yohoho · Assistant de téléchargement vidéo intelligent et automatique", description: "Collez un lien, choisissez la qualité, c’est enregistré. Abonnez-vous à des chaînes pour récupérer les nouveautés automatiquement, ou enregistrez depuis la page avec l’extension de navigateur. Gratuit, open source, sans compte." },
    nav: { ai: "IA" },
    hero: { title: "L’assistant de téléchargement vidéo intelligent et automatique", subtitle: "Copiez un lien, il le repère. Sans choix de votre part, il prend la meilleure qualité. Les nouveautés de vos chaînes arrivent toutes seules", note: "Gratuit et open source · Sans compte" },
    sites: { more: "et plus d’un millier d’autres" },
    subs: { title: "Les nouveautés de vos chaînes, déjà téléchargées", body: "Abonnez-vous à des chaînes YouTube et Bilibili, des playlists et des podcasts. Tant que Yohoho est ouvert, il vérifie toutes les 6 heures. Pour chaque abonnement, vous choisissez : être prévenu ou télécharger tout de suite." },
    opensource: { body: "Toutes les fonctions sont gratuites, sans pub ni limite. Yohoho est basé sur le projet open source Captae, son code est sur GitHub sous AGPL." },
    final: { title: "Télécharger Yohoho", subtitle: "Sur Mac, à la première ouverture, allez dans Réglages Système › Confidentialité et sécurité et cliquez sur « Ouvrir quand même »" },
    footer: { tagline: "Assistant de téléchargement vidéo intelligent et automatique. Gratuit et open source" },
    a11y: { screenAlt: "Téléchargements de Yohoho" },
    subsCaption: "Ouvrez Blender Studio, choisissez Téléchargement auto, puis téléchargez un nouvel épisode",
  },
};

/** 订阅窗口下面的旁白小字 */
const subsCaption = (lang: string) => (lang === "zh-CN" ? "展开 Blender Studio 选「自动下载」 再点新的一集「下载」" : (LOCAL[lang] ?? LOCAL.en!).subsCaption);

/** 页尾下载那段的安装提示：Windows 和 Linux 的电脑看到自己的（Mac 和认不出的看 final.subtitle 里 Mac 的那句） */
const TIP: Record<string, { win: string; linux: string }> = {
  "zh-CN": { win: "Windows 弹出蓝色提示时 点「更多信息」再点「仍要运行」", linux: "AppImage 下好后 在属性里勾上「允许作为程序执行」" },
  "zh-TW": { win: "Windows 跳出藍色提示時 點「其他資訊」再點「仍要執行」", linux: "AppImage 下載好後 在內容裡勾選「允許作為程式執行」" },
  en: { win: "If Windows shows a blue warning, click More info, then Run anyway", linux: "After downloading the AppImage, mark it as executable in its properties" },
  ja: { win: "Windows で青い警告が出たら「詳細情報」から「実行」をクリック", linux: "AppImage はプロパティで「プログラムとして実行可能」にチェック" },
  ko: { win: "Windows에서 파란 경고가 뜨면 '추가 정보'를 누르고 '실행'을 누르세요", linux: "AppImage는 속성에서 '프로그램으로 실행 허용'을 켜 주세요" },
  de: { win: "Zeigt Windows eine blaue Warnung, auf „Weitere Informationen“ und dann „Trotzdem ausführen“ klicken", linux: "Die AppImage in den Eigenschaften als ausführbar markieren" },
  es: { win: "Si Windows muestra un aviso azul, pulsa «Más información» y luego «Ejecutar de todas formas»", linux: "Marca la AppImage como ejecutable en sus propiedades" },
  fr: { win: "Si Windows affiche un avertissement bleu, cliquez sur « Informations complémentaires » puis « Exécuter quand même »", linux: "Rendez l’AppImage exécutable dans ses propriétés" },
};

/** 看网页的电脑是 Windows 还是 Linux（构建时没有 navigator，手机不算） */
function viewerOs(): "win" | "linux" | null {
  if (typeof navigator === "undefined") return null;
  const ua = navigator.userAgent;
  if (/Android|CrOS|iPhone|iPad/i.test(ua)) return null;
  if (/Windows/.test(ua)) return "win";
  if (/Linux|X11/.test(ua)) return "linux";
  return null;
}

type AnyCopy = Record<string, unknown>;
/** 这种语言的官网文案：先换名、去掉各段标题上面的小字和首屏的胶囊标签，再盖上 Yohoho 自己的说法 */
export function brandCopy<T>(c: T, lang: string): T {
  const out: AnyCopy = { ...(deep(c) as AnyCopy) };
  for (const [k, v] of Object.entries(out)) if (v && typeof v === "object" && !Array.isArray(v) && "kicker" in v) out[k] = { ...v, kicker: "" };
  out.hero = { ...(out.hero as AnyCopy), eyebrow: "", secondary: "GitHub" };
  const { subsCaption: _, ...over } = (lang === "zh-CN" ? ZH : (LOCAL[lang] ?? LOCAL.en!)) as AnyCopy;
  for (const [k, v] of Object.entries(over)) out[k] = typeof v === "object" && !Array.isArray(v) ? { ...(out[k] as AnyCopy), ...(v as AnyCopy), ...("kicker" in (out[k] as AnyCopy ?? {}) || k === "subs" ? { kicker: "" } : {}) } : v;
  // 中日韩的标题里不放逗号：换成空格，也免得「、」被挤到下一行开头
  if (/^(zh|ja|ko)/.test(lang))
    for (const [k, v] of Object.entries(out))
      if (v && typeof v === "object" && !Array.isArray(v) && typeof (v as AnyCopy).title === "string")
        out[k] = { ...(v as AnyCopy), title: ((v as AnyCopy).title as string).replace(/\s*[，、,]\s*/g, " ").replace(/[。.]$/, "") };
  const os = viewerOs();
  if (os) out.final = { ...(out.final as AnyCopy), subtitle: (TIP[lang] ?? TIP.en!)[os] };
  return out as T;
}

/* ---------------- 功能窗口 ---------------- */

type SceneLike = { id: string; page: string; full: boolean; steps: unknown[]; text: () => { kicker: string; title: string; body: string }; caption?: () => string };

/** 先订阅（全自动）、挑清晰度、浏览器插件，再接原项目其余的；每个窗口的旁白跟着自己走（原项目按下标取，换了顺序会对不上） */
export function siteScenes<S extends SceneLike>(list: S[], copyOf: () => { stack: { captions: string[] } } & AnyCopy, lang: () => string): S[] {
  const withCap = list.map((s, i) => ({ ...s, caption: () => copyOf().stack.captions[i] ?? "" }));
  const subs = {
    id: "subs",
    full: true,
    page: "subs",
    steps: [{ pause: 600 }, { q: ".sb-sub-h", i: 0, after: 700 }, { q: ".sb-sub-set [role=radio]", i: 1, after: 900 }, { q: ".sb-item .sb-act .cp-pill", i: 0 }, { pause: 2200 }],
    text: () => copyOf().subs as { kicker: string; title: string; body: string },
    caption: () => subsCaption(lang()),
  } as unknown as S;
  const first = ["subs", "pick", "extension"];
  const all = [...withCap, subs];
  return [...first.map((id) => all.find((s) => s.id === id)!).filter(Boolean), ...all.filter((s) => !first.includes(s.id))];
}

/* ---------------- 下载 ---------------- */

const UPDATE_BASE = "https://yohoho.wuxie.space";

/** 读更新服务器上的 latest.json，拼成原项目下载列表要的样子：Mac 的 dmg（清单里是更新用的 .app.tar.gz，dmg 按版本号拼名字），
 * Windows 的安装程序和 Linux 的 deb、AppImage 直接用清单里的地址（它们本身就是更新包） */
export async function fetchYohohoRelease(init?: RequestInit): Promise<Release | null> {
  try {
    const res = await fetch(`${UPDATE_BASE}/latest.json`, { signal: init?.signal });
    if (!res.ok) return null;
    const j = (await res.json()) as { version?: string; pub_date?: string; platforms?: Record<string, { url?: string }> };
    if (!j.version) return null;
    const urls = [`${UPDATE_BASE}/${NAME}_${j.version}_aarch64.dmg`];
    for (const k of ["windows-x86_64-nsis", "linux-x86_64-deb", "linux-x86_64-appimage"]) {
      const u = j.platforms?.[k]?.url;
      if (u && !urls.includes(u)) urls.push(u);
    }
    const assets = await Promise.all(
      urls.map(async (url) => {
        let size = 0;
        try {
          size = Number((await fetch(url, { method: "HEAD", signal: init?.signal })).headers.get("content-length")) || 0;
        } catch {
          /* 浏览器里问不到大小就不写 */
        }
        return { name: decodeURIComponent(url.slice(url.lastIndexOf("/") + 1)), size, url };
      }),
    );
    return { tag: `v${j.version}`, published: j.pub_date ?? "", page: RELEASES_PAGE, assets };
  } catch {
    return null;
  }
}
