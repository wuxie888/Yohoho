// Yohoho 品牌层的小组件：原项目文件里的钩子只调这里，样式在 brand.css
import { BRAND, clay, mascot, type ClayName, type MascotName } from "./brand";

/** 侧栏左上角：图标 + 字标 */
export function BrandMark() {
  return (
    <span className="yh-mark">
      <img className="yh-mark-icon" src={BRAND.icon} alt="" aria-hidden />
      <img className="yh-mark-word" src={BRAND.wordmark} alt={BRAND.name} />
    </span>
  );
}

/** 软陶图标，尺寸跟原来的单色图标一样由外面给 */
export function Clay({ name, size = 22 }: { name: ClayName; size?: number }) {
  return <img className="yh-clay" src={clay(name)} width={size} height={size} alt="" aria-hidden />;
}

/** 奶蛙表情 */
export function Mascot({ name, size, className }: { name: MascotName; size: number; className?: string }) {
  return <img className={["yh-mascot", className].filter(Boolean).join(" ")} src={mascot(name)} width={size} height={size} alt="" aria-hidden />;
}

/** 进度条最前头踩着下载箭头冲浪的小奶蛙；进度在 0 到 1 之间才出现 */
export function ProgressRider({ v }: { v: number }) {
  if (!(v > 0.02 && v < 0.98)) return null;
  return <img className="yh-rider" src={mascot("rider")} style={{ left: `${v * 100}%` }} alt="" aria-hidden />;
}
