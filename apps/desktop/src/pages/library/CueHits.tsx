// 搜索时网格上面的「字幕里说到的」：哪些素材的哪几句话里有搜的字，按素材分组，每组最多 3 句（library_cues_search）。
// 点一句：选中这条素材、从那一秒开始播；句子右边「剪出这一句」；勾几句（可以跨素材）「拼成一段」（task_cut_lines）。
// 动效：搜索结果不动画（配方 j：筛选、搜索不动），行的悬停即时（列表行），勾选框和剪刀只在悬停、键盘聚焦、勾上时出现（透明度 120ms ease，同网格卡片的多选圈）。
import { ScissorIcon } from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { t } from "@/i18n";
import { errText, invoke } from "@/lib/bridge";
import { clock } from "@/lib/format";
import { notify } from "@/lib/notify";
import { onEvent } from "@/lib/store";
import { go } from "@/lib/route";
import { Icon, SiteIcon, TipIcon } from "@/parts";
import { Cover } from "./Grid";
import { siteKey, siteName, type Asset } from "./model";

export type CueLine = { start: number; end: number; text: string };
type Group = { asset: Asset; lines: CueLine[]; more: number };
type Result = { total: number; assets: number; groups: Group[] };

/** 一句里搜到的字加粗（不另外上颜色：界面只有一个强调色） */
function Marked({ text, q }: { text: string; q: string }) {
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

const keyOf = (a: Asset, l: CueLine) => `${a.id}:${l.start}`;

export function CueHits({ q, kind, onPlay, onOpen, onCount }: { q: string; kind: string; onPlay: (a: Asset, at: number) => void; onOpen: (a: Asset) => void; onCount?: (n: number) => void }) {
  const [res, setRes] = useState<Result | null>(null);
  const [all, setAll] = useState(false);
  const [picked, setPicked] = useState<Map<string, { a: Asset; l: CueLine }>>(new Map());
  // 只有视频、音频有字幕：类型筛选是图片、网页时不搜
  const off = !!kind && kind !== "video" && kind !== "audio";
  const [tick, setTick] = useState(0);
  // 素材库变了（删了、剪出来一条、生成了字幕）：再问一次，免得列着已经删掉的
  useEffect(() => onEvent("library", () => setTick((n) => n + 1)), []);
  useEffect(() => {
    setAll(false);
    setPicked(new Map());
  }, [q, kind]);
  useEffect(() => {
    if (!q.trim() || off) {
      setRes(null);
      return;
    }
    let live = true;
    invoke<Result>("library_cues_search", { q, per: 3, kind: kind || null })
      .then((r) => live && setRes(r))
      .catch(() => live && setRes(null));
    return () => {
      live = false;
    };
  }, [q, kind, off, tick]);
  useEffect(() => onCount?.(res?.total ?? 0), [res, onCount]);
  if (!res || !res.total) return null;

  const toggle = (a: Asset, l: CueLine) =>
    setPicked((m) => {
      const n = new Map(m);
      const k = keyOf(a, l);
      if (n.has(k)) n.delete(k);
      else n.set(k, { a, l });
      return n;
    });
  /** 剪出来：一句就是一个片段，几句按勾的先后拼成一段。前后各多留 1 秒，精确剪（句子只有几秒，按关键帧切会差好几秒）。
   *  命令要等剪完才回来：点了马上说一声（进度画在第一句那条素材的卡片上），剪好了再说一声、带「查看」 */
  const cut = (L: { a: Asset; l: CueLine }[]) => {
    notify(L.length > 1 ? t("正在拼成一段") : t("正在剪出这一句"), t("进度在素材卡片上，好了以后放在原素材下面"));
    setPicked(new Map());
    invoke<{ assetId: number }>("task_cut_lines", { lines: L.map(({ a, l }) => ({ id: a.id, start: l.start, end: l.end })) })
      .then((r) => notify(t("剪好了"), L.length > 1 ? t("拼成一段 · {n}句", { n: L.length }) : L[0].l.text, { label: t("查看"), run: () => go("library", { asset: r.assetId }) }))
      .catch((e) => notify(t("没剪成"), errText(e)));
  };
  const groups = all ? res.groups : res.groups.slice(0, 4);
  const sel = [...picked.values()];

  return (
    <section className="lib-cues" aria-label={t("字幕里说到的")}>
      <div className="lib-cues-head">
        <span>
          {t("字幕里说到「{q}」的", { q: q.trim() })}
          <b>{t("{n}句", { n: res.total })}</b>
        </span>
        {sel.length > 0 && (
          <span className="end">
            <Button variant="ghost" size="sm" onClick={() => setPicked(new Map())}>
              {t("取消")}
            </Button>
            <Button size="sm" className="cp-pill" icon={<Icon icon={ScissorIcon} size={14} />} onClick={() => cut(sel)}>
              {sel.length > 1 ? t("拼成一段 · {n}句", { n: sel.length }) : t("剪出这一句")}
            </Button>
          </span>
        )}
      </div>
      {groups.map((g) => (
        <div key={g.asset.id} className="lib-cue-group">
          <button className="lib-cue-thumb" aria-label={g.asset.title} onClick={() => onOpen(g.asset)}>
            <Cover a={g.asset} bars={20} />
          </button>
          <div className="lib-cue-body">
            <div className="lib-cue-title">
              <b>{g.asset.title}</b>
              <span>
                <SiteIcon site={siteKey(g.asset)} size={12} />
                {siteName(g.asset)}
              </span>
            </div>
            <ul>
              {g.lines.map((l) => {
                const k = keyOf(g.asset, l);
                const on = picked.has(k);
                return (
                  <li key={k} className="lib-cue-line" data-on={on || undefined}>
                    <Checkbox aria-label={t("选这一句")} checked={on} onChange={() => toggle(g.asset, l)} />
                    <button className="go" onClick={() => onPlay(g.asset, l.start)} title={t("从这里开始播")}>
                      <span className="at">{clock(l.start)}</span>
                      <span className="tx">
                        <Marked text={l.text} q={q.trim()} />
                      </span>
                    </button>
                    <TipIcon size="sm" variant="ghost" icon={ScissorIcon} label={t("剪出这一句")} onClick={() => cut([{ a: g.asset, l }])} />
                  </li>
                );
              })}
            </ul>
            {g.more > 0 && (
              <button className="cp-link lib-cue-more" onClick={() => onOpen(g.asset)}>
                {t("这条里还有{n}句", { n: g.more })}
              </button>
            )}
          </div>
        </div>
      ))}
      {!all && res.groups.length > 4 && (
        <button className="cp-link lib-cue-all" onClick={() => setAll(true)}>
          {t("显示全部{n}个素材", { n: res.assets })}
        </button>
      )}
    </section>
  );
}
