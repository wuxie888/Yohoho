// 官网用到的 Yohoho 界面截图，8 种语言各一套，全用演示版拍（和真 App 同一份界面代码，演示数据是开放电影）：
//   img/posters/<语言>/<窗口>.jpg   宽屏每个演示窗口第一眼的画面，iframe 加载出来之前垫在底下（yohoho.tsx 的 posterOf）
//   img/shots/<语言>/{downloads,library,agent,extension}.jpg   窄屏首屏和「界面一览」（原项目的 shots.ts）
//   img/shots/<语言>/popup.jpg      插件工具栏面板，窄屏导览里插件那一站
//   img/shots/<语言>/subs-feed.jpg、subs-chan.jpg   订阅页的新内容和频道列表，窄屏导览里订阅那一站（yohoho.tsx 的 SubsArt）
// 先 npm run build:site（演示版在 dist-site/demo）和 vite build -c vite.popup.config.ts --mode mock（面板演示版在 dist-popup-mock），
// 把 dist-site 放到 http://localhost:8765 上（python3 -m http.server 8765），然后：
//   PLAYWRIGHT=<playwright 模块路径> CHROME=<chrome 可执行文件> node scripts/yohoho-site-shots.cjs [语言…]
const { chromium } = require(process.env.PLAYWRIGHT || "playwright");
const path = require("path");
const fs = require("fs");
const SITE = path.join(__dirname, "../apps/desktop/src/site/img");
const POPUP = path.join(__dirname, "../apps/desktop/dist-popup-mock/index.html");
const LANGS = process.argv.slice(2).length ? process.argv.slice(2) : ["zh-CN", "zh-TW", "en", "ja", "ko", "de", "es", "fr"];
// 窗口和 yohoho-core.ts 的 siteScenes 对应：id、哪一页、演示数据满的还是第一次打开的
const POSTERS = [
  ["pick", "downloads", false], ["subs", "subs", true], ["extension", "extension", true], ["login", "downloads", true],
  ["reasons", "downloads", true], ["library", "library", true], ["speech", "library", true], ["live", "downloads", true],
  ["ai", "agent", true], ["send", "library", true],
];
const SHOTS = [["downloads", "downloads"], ["library", "library"], ["agent", "agent"], ["extension", "extension"]];

(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const shoot = async (url, file, { w, h, dpr, full = false, parts }) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, reducedMotion: "reduce" });
    await ctx.addInitScript(() => { localStorage.setItem("captae3:migrated", "1"); localStorage.setItem("captae3:onboarded", "true"); });
    const p = await ctx.newPage();
    await p.goto(url);
    await p.waitForTimeout(1800);
    if (file) fs.mkdirSync(path.dirname(file), { recursive: true });
    if (parts) for (const [sel, f] of parts) await p.locator(sel).first().screenshot({ path: f, type: "jpeg", quality: 82 });
    else await p.screenshot({ path: file, type: "jpeg", quality: 78, fullPage: full });
    await ctx.close();
  };
  for (const lang of LANGS) {
    const slug = lang.toLowerCase();
    for (const [id, page, full] of POSTERS)
      await shoot(`http://localhost:8765/demo/?${full ? "mock&rec" : "mock=empty"}&tour&lang=${lang}#/${page}`, path.join(SITE, "posters", slug, `${id}.jpg`), { w: 1200, h: 750, dpr: 1.6 });
    for (const [id, page] of SHOTS)
      await shoot(`http://localhost:8765/demo/?mock&rec&tour&lang=${lang}#/${page}`, path.join(SITE, "shots", slug, `${id}.jpg`), { w: 1280, h: 800, dpr: 1.6 });
    await shoot(`file://${POPUP}?mock&still&lang=${lang}`, path.join(SITE, "shots", slug, "popup.jpg"), { w: 372, h: 300, dpr: 2, full: true });
    const dir = path.join(SITE, "shots", slug);
    await shoot(`http://localhost:8765/demo/?mock&rec&tour&lang=${lang}#/subs`, null, { w: 1200, h: 750, dpr: 2, parts: [[".sb-day", path.join(dir, "subs-feed.jpg")], [".sb-subs", path.join(dir, "subs-chan.jpg")]] });
    console.log(lang);
  }
  await b.close();
})();
