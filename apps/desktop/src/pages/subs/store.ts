// 侧栏「订阅」旁边的数字：还没处理的新条目一共几个（订阅页每次拿到列表时更新；打开 Captae 时问一次）
import { useSyncExternalStore } from "react";
import { invoke } from "@/lib/bridge";

let n = 0;
const subs = new Set<() => void>();
export function setSubsNew(x: number) {
  if (x === n) return;
  n = x;
  subs.forEach((f) => f());
}
let asked = false;
export function useSubsNew(): number {
  if (!asked) {
    asked = true;
    invoke<{ subs: { fresh: number }[] }>("subs_list")
      .then((v) => setSubsNew(v.subs.reduce((a, s) => a + s.fresh, 0)))
      .catch(() => undefined);
  }
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => n,
  );
}
