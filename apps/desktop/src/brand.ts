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
  /** 更新说明和安装包（应用里「在网页上看完整说明」、插件面板里「下载安装包」） */
  releases: "https://github.com/wuxie888/Yohoho/releases",
};

const UPSTREAM = "Captae";
const CJK = /[㐀-䶿一-鿿豈-﫿぀-ヿ]/;

/** 整句换掉的几句：定位相关（首次打开第一页、订阅页的说明），各语言都换。键是原项目显示出来的原话 */
const TITLE: Record<string, string> = {
  "zh-CN": "全自动智能视频下载助手",
  "zh-TW": "全自動智慧影片下載助手",
  en: "Your fully automatic, smart video download assistant",
  ja: "全自動のスマート動画ダウンロードアシスタント",
  ko: "전자동 스마트 동영상 다운로드 도우미",
  de: "Dein vollautomatischer, smarter Video-Download-Assistent",
  es: "Tu asistente de descargas de vídeo automático e inteligente",
  fr: "Votre assistant de téléchargement vidéo intelligent et automatique",
};
const COPY: Record<string, string> = {
  "粘贴链接，开始下载": "贴个链接 奶蛙去拿",
  // 首次打开第一页的标题和说明
  "把网上的视频存进 Mac": TITLE["zh-CN"]!,
  "把网上的视频存进电脑": TITLE["zh-CN"]!,
  "把網路上的影片存進 Mac": TITLE["zh-TW"]!,
  "把網路上的影片存進電腦": TITLE["zh-TW"]!,
  "Save videos from the web to your Mac": TITLE.en!,
  "Save videos from the web to your computer": TITLE.en!,
  "Web の動画を Mac に保存": TITLE.ja!,
  "Web の動画をコンピュータに保存": TITLE.ja!,
  "웹의 동영상을 Mac에 저장": TITLE.ko!,
  "웹의 동영상을 컴퓨터에 저장": TITLE.ko!,
  "Videos aus dem Web auf deinem Mac speichern": TITLE.de!,
  "Videos aus dem Web auf deinem Computer speichern": TITLE.de!,
  "Guarda vídeos de la web en tu Mac": TITLE.es!,
  "Guarda vídeos de la web en tu equipo": TITLE.es!,
  "Enregistrez les vidéos du Web sur votre Mac": TITLE.fr!,
  "Enregistrez les vidéos du Web sur votre ordinateur": TITLE.fr!,
  "粘贴一个链接，Captae 挑好清晰度、下载、存成好用的文件。": "复制链接就认出来 不挑也会按最清晰的下 下好自动进素材库",
  "貼上一個連結，Captae 挑好畫質、下載、存成好用的檔案。": "複製連結就認出來 不挑也會按最清晰的下 下好自動進素材庫",
  "Paste a link, and Captae picks the quality, downloads it and saves a file that just works.": "Copy a link and it's picked up. Don't choose, and it grabs the best quality. Finished videos go straight to your Library",
  "リンクをペーストするだけで、Captae が画質を選んでダウンロードし、扱いやすいファイルとして保存します。": "リンクをコピーすれば自動で認識 選ばなくても最高画質で保存 保存した動画は自動でライブラリへ",
  "링크를 붙여넣으면 Captae가 화질을 고르고 다운로드해서 바로 쓸 수 있는 파일로 저장합니다.": "링크를 복사하면 알아서 인식하고 고르지 않아도 최고 화질로 저장해요. 받은 영상은 자동으로 라이브러리에",
  "Setze einen Link ein, und Captae wählt die Qualität, lädt herunter und speichert eine Datei, die einfach funktioniert.": "Link kopieren und er wird erkannt. Ohne Auswahl lädt er die beste Qualität. Fertige Videos landen direkt in der Mediathek",
  "Pega un enlace y Captae elige la calidad, lo descarga y lo guarda en un archivo listo para usar.": "Copia un enlace y lo detecta. Si no eliges, descarga la mejor calidad. Lo descargado va directo a tu Biblioteca",
  "Collez un lien : Captae choisit la qualité, télécharge et enregistre un fichier prêt à l’emploi.": "Copiez un lien, il le repère. Sans choix de votre part, il prend la meilleure qualité. Les vidéos finies vont droit dans la Bibliothèque",
  // 订阅页空着时的说明
  "订阅频道，有新视频时告诉你": "订阅频道 出了新的提醒你 也能自动下好",
  "訂閱頻道，有新影片時告訴你": "訂閱頻道 有新的提醒你 也能自動下好",
  "Subscribe to channels and hear about new videos": "Subscribe to channels to hear about new videos, or have them download on their own",
};

/** 中文、日文的界面文字：末尾不放句号；短句（按钮、标题、标签、提示条、列表里的一行说明，24 个字以内）里的逗号换成空格。长的正文不动 */
const SHORT = 24;
function tidyCjk(s: string): string {
  if (!CJK.test(s)) return s;
  let out = s.endsWith("。") && !s.endsWith("……。") ? s.slice(0, -1) : s;
  if (out.includes("，") && [...out].length <= SHORT) out = out.replace(/，/g, " ");
  return out;
}

/** Yohoho 查更新连的是自己的服务器（tauri.yohoho.conf.json 的 updater），不是原项目说的 GitHub。各语言的原文里换掉这一句 */
const SWAP: [string, string][] = [
  ["只连接 GitHub 查版本", "只连接 Yohoho 的更新服务器查版本"],
  ["只連線 GitHub 查版本", "只連線 Yohoho 的更新伺服器查版本"],
  ["Only contacts GitHub to check the version", "Only contacts the Yohoho update server to check the version"],
  ["バージョンの確認で GitHub に接続するだけで", "バージョンの確認で Yohoho の更新サーバーに接続するだけで"],
  ["버전 확인을 위해 GitHub에만 연결하며", "버전 확인을 위해 Yohoho 업데이트 서버에만 연결하며"],
  ["Verbindet sich nur mit GitHub, um die Version zu prüfen", "Verbindet sich nur mit dem Yohoho-Updateserver, um die Version zu prüfen"],
  ["Solo se conecta a GitHub para comprobar la versión", "Solo se conecta al servidor de actualizaciones de Yohoho para comprobar la versión"],
  ["Se connecte uniquement à GitHub pour vérifier la version", "Se connecte uniquement au serveur de mises à jour de Yohoho pour vérifier la version"],
];

/** 界面文字里的 Captae 换成品牌名。中文和英文之间的空格按品牌名首尾是不是中文来留或去 */
export function brandify(s: string): string {
  if (COPY[s]) return COPY[s];
  s = tidyCjk(s);
  for (const [a, b] of SWAP) if (s.includes(a)) s = s.replace(a, b);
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

/** 演示版（?mock）的后端：回给界面的数据里的 Captae 也换成品牌名（演示数据里的路径、提示是照原项目写的） */
function brandDeep<T>(v: T): T {
  if (typeof v === "string") return (v.includes(UPSTREAM) ? v.replaceAll(UPSTREAM, BRAND.name) : v) as T;
  if (Array.isArray(v)) return v.map(brandDeep) as T;
  if (v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, brandDeep(x)])) as T;
  return v;
}
export function brandMock<E, M extends { invoke: (cmd: string, args?: Record<string, unknown>) => Promise<unknown>; listen: (fn: (ev: E) => void) => () => void }>(m: M): M {
  return {
    ...m,
    invoke: (cmd: string, args?: Record<string, unknown>) => m.invoke(cmd, args).then(brandDeep),
    listen: (fn: (ev: E) => void) => m.listen((ev: E) => fn(brandDeep(ev))),
  };
}
