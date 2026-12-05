// 更新说明（docs/DESIGN.md 15.3）：每个版本一份 apps/desktop/release-notes/<版本>.json，8 种语言，每条一句话，可以用 **粗体** 开头当小标题。
// - 更新前：新版本的说明应用里还没有，从 latest.json 的 notes 来（release-sign-updates.sh 用同一份文件生成，后端原样放在 appUpdate.notes）
// - 更新后第一次打开：应用里打包了所有版本的说明，从更新前的版本之后到现在的都列出来（跳过了中间的版本也看得到）
import { lang, type Lang } from "@/i18n";
import { newerVersion } from "./appUpdate";

/** 一个版本的说明：语言 → 一条条 */
export type Notes = Partial<Record<Lang, string[]>>;
type NotesFile = { version: string; notes: Notes };

const files = import.meta.glob<NotesFile>("../../release-notes/*.json", { eager: true, import: "default" });
let sorted: NotesFile[] | null = null;
/** 应用里打包的各版本说明，新的在前（第一次用到时才排：appUpdate.ts 和这里互相引用，不在模块加载时调它的函数） */
function bundled(): NotesFile[] {
  sorted ??= Object.values(files)
    .filter((f) => typeof f?.version === "string" && !!f.notes && typeof f.notes === "object")
    .sort((a, b) => (newerVersion(a.version, b.version) ? -1 : newerVersion(b.version, a.version) ? 1 : 0));
  return sorted;
}

/** 按界面语言挑一种：繁体中文没有就用简体，其余没有就用英文（和界面文字一样，docs/I18N.md） */
export function pickNotes(n: Notes | null | undefined, l: Lang = lang()): string[] {
  if (!n) return [];
  const order: Lang[] = l === "zh-TW" ? ["zh-TW", "zh-CN", "en"] : l === "en" ? ["en"] : [l, "en"];
  for (const k of order) {
    const v = n[k];
    if (Array.isArray(v)) {
      const items = v.filter((x): x is string => typeof x === "string" && x.trim() !== "");
      if (items.length) return items;
    }
  }
  return [];
}

/** latest.json 的 notes（后端给的原文）→ 各语言的说明。0.4.0 及以前发的是一句「Captae x: 网址」，认不出就是 null */
export function parseNotes(s?: string | null): Notes | null {
  if (!s) return null;
  try {
    const v: unknown = JSON.parse(s);
    if (v && typeof v === "object" && !Array.isArray(v)) return v as Notes;
  } catch {
    /* 不是 JSON：老格式 */
  }
  return null;
}

/** 新版本（还没装）的说明，按界面语言挑好 */
export function upcomingNotes(raw?: string | null): string[] {
  return pickNotes(parseNotes(raw));
}

/** 应用里打包的某一版的说明 */
export function notesOf(version: string): string[] {
  return pickNotes(bundled().find((f) => f.version === version)?.notes);
}

/** 应用里打包的、比 from 新、不比 to 新的各版本说明（新的在前；没有内容的版本跳过） */
export function notesSince(from: string | null | undefined, to: string): { version: string; items: string[] }[] {
  return bundled()
    .filter((f) => (!from || newerVersion(f.version, from)) && !newerVersion(f.version, to))
    .map((f) => ({ version: f.version, items: pickNotes(f.notes) }))
    .filter((g) => g.items.length > 0);
}

/** 一条说明拆成普通文字和 **粗体**（只认这一种写法；按文字渲染，不当 HTML） */
export function noteParts(s: string): { text: string; bold: boolean }[] {
  return s
    .split(/\*\*(.+?)\*\*/)
    .map((text, i) => ({ text, bold: i % 2 === 1 }))
    .filter((p) => p.text !== "");
}
