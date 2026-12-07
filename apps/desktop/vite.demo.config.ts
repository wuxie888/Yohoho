// Yohoho 官网嵌的演示版（npm run build:demo）：和 npm run build:mock 一样是带演示后端的 App，但不打成单个 HTML，
// 脚本和图片分成文件放在 /demo/ 下面。官网上同时开好几个窗口，单个 HTML（4.6 MB，图片都内嵌）每开一个都要整份重新解析，滚动时会卡；
// 分成文件以后浏览器缓存脚本和图片，后面的窗口开得快。build:mock 照旧给无界面 Chrome 从 file:// 截图用。
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  base: "/demo/",
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  clearScreen: false,
  build: { outDir: "dist-demo", emptyOutDir: true, target: "safari16", chunkSizeWarningLimit: 100_000 },
});
