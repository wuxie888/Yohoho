// Captae 自己的更新在界面上的几处：侧栏的一行（下好了 / 有新版时才出现）、重新打开前的弹窗（新版本有什么 + 会打断的任务）、
// 更新后第一次打开的「已更新到 x」（这一版有什么新内容）。设置里的「关于 Captae」在 dialogs/Settings.tsx。
// 操作在 lib/appUpdate.ts，说明在 lib/releaseNotes.ts，后端在 src-tauri/src/app_update.rs。
// 侧栏这一行一个版本只出现一次（低频）：用 Collapse 展开（高度 270ms / 收起 200ms，减少动效时只淡入淡出，第一次挂载不播），
// 和上面的上手清单同一种出场（docs/MOTION.md 第 1.2、1.5 节）。两个弹窗也是一个版本最多一次，用 affectUI 弹窗自带的进退场（MOTION.md g），不另加动效。
import { CircleArrowUp01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AlertDialog, Dialog } from "@/components/ui/dialog";
import { t } from "@/i18n";
import { announceUpdated, downloadUpdate, interrupted, onUpdateStatus, openRelease, requestRestart, restartNow, setRestartAsk, useRestartAsk } from "@/lib/appUpdate";
import { noteParts, notesSince, upcomingNotes } from "@/lib/releaseNotes";
import { useApp } from "@/lib/store";
import { Collapse, Icon } from "@/parts";

/** 一个版本的说明：一条一行，**粗体** 开头的是小标题 */
export function NoteList({ items }: { items: string[] }) {
  return (
    <ul className="cp-notes">
      {items.map((x, i) => (
        <li key={i}>
          {noteParts(x).map((p, j) => (p.bold ? <b key={j}>{p.text}</b> : <span key={j}>{p.text}</span>))}
        </li>
      ))}
    </ul>
  );
}

/** 侧栏：「更新到 0.3.0 · 重新打开」（下好了）/「有新版本 0.3.0 · 更新」（自动更新关着）。装不了的版本不在这里出现，只在设置里说 */
export function UpdateRow() {
  const st = useApp((s) => s.appUpdate);
  const ready = st?.state === "ready";
  const show = !!st && !st.blocked && !!st.latest && (ready || st.state === "available");
  return (
    <Collapse open={show}>
      <div className="cp-side-update">
        <button className="cp-side-row" onClick={() => (ready ? requestRestart() : void downloadUpdate())}>
          <span className="glyph">
            <Icon icon={CircleArrowUp01Icon} size={15} />
          </span>
          <span className="t">{ready ? t("更新到 {version}", { version: st?.latest ?? "" }) : t("有新版本 {version}", { version: st?.latest ?? "" })}</span>
          <span className="trail">{ready ? t("重新打开§装上新版、重新打开 Captae 的按钮，要短") : t("更新§侧栏里有新版本时右边的按钮，要短")}</span>
        </button>
      </div>
    </Collapse>
  );
}

/** 更新后第一次打开：弹一次（一个进程里只弹一次） */
let whatsNewChecked = false;

/** 挂在窗口上：更新后第一次打开的「已更新到 x」、「下载并更新」下好后接着重新打开、重新打开前的弹窗 */
export function AppUpdateHost() {
  const st = useApp((s) => s.appUpdate);
  const jobs = useApp((s) => s.jobs);
  const open = useRestartAsk();
  const [since, setSince] = useState<{ version: string; items: string[] }[] | null>(null);
  useEffect(() => {
    if (!st) return;
    if (st.updatedFrom && !whatsNewChecked) {
      whatsNewChecked = true;
      const groups = notesSince(st.updatedFrom, st.current);
      // 应用里没有这一版的说明（不该发生）：退回原来的提示条
      if (groups.length) setSince(groups);
      else announceUpdated(st);
    }
    onUpdateStatus(st);
  }, [st]);
  const { downloads, recordings } = interrupted(jobs);
  const coming = upcomingNotes(st?.notes);
  const v = st?.latest ?? "";
  return (
    <>
      <AlertDialog
        className="cp"
        open={open}
        onOpenChange={(o) => !o && setRestartAsk(false)}
        size={coming.length ? "md" : "sm"}
        title={coming.length && v ? t("更新到 {version}", { version: v }) : t("重新打开 Captae 并更新？")}
        description={coming.length ? t("这一版有什么新内容") : undefined}
        confirmLabel={t("重新打开§装上新版、重新打开 Captae 的按钮，要短")}
        cancelLabel={t("以后再说")}
        onConfirm={() => restartNow()}
      >
        {coming.length > 0 && <NoteList items={coming} />}
        {downloads > 0 && <p className="cp-dlg-p">{t("还有{n}个任务在下载，重新打开后会接着下。", { n: downloads })}</p>}
        {recordings > 0 && <p className="cp-dlg-p">{t("正在录的{n}个直播会停止，录到的部分在重新打开后保存好。", { n: recordings })}</p>}
      </AlertDialog>
      {st && (
        <WhatsNew groups={since ?? []} open={!!since} onClose={() => setSince(null)} from={st.updatedFrom ?? ""} current={st.current} />
      )}
    </>
  );
}

/** 更新后第一次打开：「已更新到 x」，这一版（跳过了几版就是这几版，新的在前、按版本分组）有什么新内容 */
function WhatsNew({ groups, open, onClose, from, current }: { groups: { version: string; items: string[] }[]; open: boolean; onClose: () => void; from: string; current: string }) {
  // 关的时候 groups 已经清空：留着上一份，退场动画里内容不跳
  const [shown, setShown] = useState(groups);
  useEffect(() => {
    if (groups.length) setShown(groups);
  }, [groups]);
  const many = shown.length > 1;
  return (
    <Dialog
      className="cp"
      open={open}
      onOpenChange={(o) => !o && onClose()}
      size="md"
      title={t("已更新到 {version}", { version: current })}
      description={many ? t("从 {from} 到 {to} 的新内容", { from, to: current }) : t("这一版有什么新内容")}
      closeLabel={t("关闭")}
      footer={
        <>
          <Button variant="secondary" className="cp-pill" onClick={() => openRelease(current)}>
            {t("在网页上看完整说明")}
          </Button>
          <Button className="cp-pill" data-autofocus onClick={onClose}>
            {t("好的")}
          </Button>
        </>
      }
    >
      {many ? (
        shown.map((g) => (
          <section key={g.version} className="cp-notes-v">
            <h4>{g.version}</h4>
            <NoteList items={g.items} />
          </section>
        ))
      ) : (
        <NoteList items={shown[0]?.items ?? []} />
      )}
    </Dialog>
  );
}
