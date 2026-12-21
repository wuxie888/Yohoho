# Yohoho 改造说明

本仓库基于 [Captae](https://github.com/sol1560/Captae)（AGPL-3.0-or-later）改造，以 Yohoho 品牌发布，所有改动同样遵循 AGPL-3.0-or-later。

## 品牌信息

| 项目 | 值 |
|---|---|
| 名字 | Yohoho（中英文都写 Yohoho） |
| Bundle ID | `app.yohoho.desktop`（开发版用 `app.yohoho.dev`） |
| 数据目录 | macOS `~/Library/Application Support/app.Yohoho.Yohoho`，Windows `%LOCALAPPDATA%\Yohoho`，Linux `~/.local/share/yohoho` |
| 下载文件夹 | 影片 / 音乐 / 图片 / 文稿 › Yohoho |
| 插件通信名 | `app.yohoho.bridge` |
| 插件 ID | `hbdkoallpanfnmpncoeceabmfbndhnnk`（manifest 里的 key；私钥在仓库外面，不进 Git） |
| AI 助手配置里的名字 | `yohoho` |
| 图标 | 草帽船长奶蛙，源文件在品牌目录 `brand/v4/final2/` |

## 怎么改的

原则：原项目的代码尽量不碰。品牌相关的东西集中在几个新文件里，原文件只留很小的钩子，以后合并原项目的更新时冲突只落在这些钩子上。

- **桌面端界面**
  - `apps/desktop/src/brand.ts`：名字、图标、字标、软陶图标、奶蛙表情；`brandify()` 在 i18n 出口把界面文字里的 Captae 换成 Yohoho，`COPY` 整句换掉定位相关的几句（首次打开第一页「全自动智能视频下载助手」、订阅页说明，8 种语言），`tidyCjk` 按 Yohoho 的排版改中日文标点（末尾不放句号，24 个字以内的短句逗号换空格）；Rust 那边是 `brand.rs` 的 `brandify_ui`，规则一样
  - `apps/desktop/src/brand-parts.tsx`：侧栏的图标加字标、软陶图标、奶蛙表情、进度条上的冲浪奶蛙
  - `apps/desktop/src/brand.css`：奶白奶黄配色、圆体标题、更大的圆角、更粗的图标笔画，以及原项目 theme.css 里写死蓝色的几处
  - 钩子：`i18n/index.ts`（tAny 出口）、`main.tsx`（加载样式）、`parts/index.tsx`（logo、进度条）、`shell/Sidebar.tsx`（侧栏标和软陶图标）、`pages/Downloads.tsx`（第一次打开的奶蛙）、`pages/downloads/JobRow.tsx`（失败提示的奶蛙）、`extension-popup/Popup.tsx`
- **Rust**
  - `crates/captae-core/src/brand.rs`：名字、数据目录、文件夹名、插件通信名和 ID、AI 助手配置名；`brandify()` 在 `tr!` 的出口换名
  - 钩子：`i18n.rs`、`config.rs`、`presets.rs`、`native_host.rs`、`mcp.rs`（AI 助手看到的说明和工具清单整份换名）、桌面端几个窗口标题、导出的 Skill
- **应用身份**：`apps/desktop/src-tauri/tauri.yohoho.conf.json` 叠在原项目的 `tauri.conf.json` 上（名字、Bundle ID、窗口、图标、版权、更新地址），图标在 `icons-yohoho/`
- **浏览器插件**：manifest 的名字和 key、`background.js` 的通信名、图标、`lib/brand.js`（网页上按钮里的标、文字换名）、`_locales` 的说明

## Yohoho 自己加的功能和修复

- 快手：`crates/captae-core/src/kuaishou.rs`，桌面端从看不见的网页里读（下载引擎没有快手）
- 西瓜：网页版已经不放视频了，直接说清楚
- 存 MP4 时按会真下的 H.264 格式预估大小（`ytdlp.rs` 的 `estimate_for`）
- Facebook 标题去掉前面的点赞、分享数（`ytdlp.rs` 的 `tidy_title`）
- 下载引擎「Failed to get / Failed to parse」这类报错算「暂时读不了这个网站」
- 插件页一个浏览器都没登记时的说法
- 设置 › 关于：版本号前写 Yohoho；「只连接 GitHub 查版本」各语言都改成连 Yohoho 的更新服务器（`brand.ts` 的 `SWAP`）

这些都不是品牌相关的，可以整理成 PR 交给 Captae 原作者。

## 刻意没改的

- crate 名（captae-core 等）、命令行程序名 `captae`、环境变量 `CAPTAE_HOME` 这些：用户看不到，改了会让合并原项目的更新变得很难
- `README.md`、`docs/`：原项目的文档，Yohoho 的说明写在这里
- 菜单栏图标：Captae 本身没有常驻菜单栏，品牌稿里的菜单栏图标先留着

## 打安装包（macOS）

```sh
scripts/yohoho-release-macos.sh
```

打出来的 dmg 在 `target/release/bundle/dmg/`。现在只做本地签名（没有我们自己的 Developer ID 证书），装的人第一次打开要到「系统设置 › 隐私与安全性」里点「仍要打开」。

## 自动更新

- 更新服务器：`https://yohoho.wuxie.space`（299 服务器上的 `/srv/yohoho`，前门 Caddy 的 `/srv/edge/caddy/sites/yohoho.caddy`），应用每天查一次 `latest.json`
- 更新签名钥匙：私钥 `../keys/updater.key`（仓库外面，密码在钥匙串「Yohoho updater signing key」），公钥写在 `tauri.yohoho.conf.json`。私钥丢了，已经装了的 Yohoho 就再也收不到更新，要备份
- Yohoho 自己的版本号从 1.0.0 开始，写在 `tauri.yohoho.conf.json` 的 `version`，和 Captae 的 0.x 分开
- 发一版：
  1. 改 `tauri.yohoho.conf.json` 的 `version`，写 `apps/desktop/release-notes/<版本>.json`（至少要简体中文）
  2. `scripts/yohoho-release-macos.sh`：打 dmg、更新包，签名，写 `latest.json`
  3. 提交、推到 GitHub，打标签 `v<版本>` 推上去，`gh release create v<版本> <dmg> --target <完整提交号>` 发 Release（先附 dmg）
  4. Windows、Linux：`gh workflow run yohoho-release-winlinux.yml -R wuxie888/Yohoho --ref v<版本> -f tag=v<版本> -f upload=true`，在 GitHub 的机器上打包、装上检查一遍、附到这个 Release（没有 Windows 代码签名，装的人要点「更多信息」→「仍要运行」）
  5. `scripts/yohoho-sign-winlinux.sh v<版本>`：下载 Release 上的 exe、deb、AppImage，和运行日志里的 SHA256 对照，本机签名，写进 `latest.json`
  6. `bibikey run --wait-for-approval --credential 299云服务器 -- scripts/yohoho-publish-update.sh`：先传包和安装包，最后换 `latest.json`
- Windows、Linux 的打包脚本不直接改原项目的：`scripts/yohoho-gen-winlinux.py` 按替换表生成一份到 `target/yohoho-scripts/`（原项目改了脚本、替换表对不上时会停下）
- 测更新：拿上一版的 .app 用 `CAPTAE_HOME=<空目录>` 打开（不碰正式数据），一分钟后会查到新版、在后台下好，设置 › 关于 里点「重新打开」

## 跟原项目（Captae）

- 原项目的更新用 `git merge upstream/<分支>` 合进来，冲突一般只在品牌层和下面这几处 Yohoho 自己的改动
- 快手是 Yohoho 加的站点：`crates/captae-core/src/sites/kuaishou.rs`，登记在 `sites/mod.rs` 的 `registry()` 里（抖音后面）
- 存 MP4 的大小预估 `engine/ytdlp.rs` 的 `estimate_for` 要和原项目的 `MP4_SORT` 同一个先后（原项目改了排序就跟着改）
- 原项目写死 "Captae" 的地方，界面文字靠 `brandify` 换；不走界面文字的（Linux 的 `lib/Captae` 目录、Apple Music 的播放列表名、默认文件夹名、音乐文件里的编码器、对外请求的 User-Agent）改成用 `brand.rs` 的常量。合并以后 `git grep -n '"Captae'` 看一遍新加的
- 原项目新测试里写着 Captae 的期望值改成 Yohoho（界面文字会被换名），源码里的原文不动
- Mac 的打包脚本 `yohoho-release-macos.sh` 是照 `build-release.sh` 抄的，原项目改了最低系统、附带的库时要跟着改（1.0 起最低 macOS 12.3，带 libmpv）
- 1.0 新加的网页版、服务器、手机 App 跟着代码进来了，Yohoho 先不发

## 官网 https://yohoho.wuxie.space

- 原项目的官网换装：版式和真窗口演示都是原项目的，Yohoho 的部分在 `apps/desktop/src/site/yohoho*.ts(x)` 和 `yohoho-site.css`，原文件只留几处钩子
- 文案：`yohoho-core.ts` 的 `ZH`（简体中文全文）、`LOCAL`（其他 7 种语言）、`TIP`（Windows、Linux 的访客看到的安装提示）
- 下载列表读同一个域名下的 `latest.json`（不用 CORS）：Mac 列 dmg，Windows、Linux 列清单里的安装包
- 本地看：`cd apps/desktop && npm run build:site`，再在 `dist-site` 里 `python3 -m http.server 8765`
- 界面变了要重拍截图（宽屏垫底图、窄屏截图、插件面板，8 种语言）：先 `npx vite build -c vite.popup.config.ts --mode mock`，开着上面的 8765，再跑 `scripts/yohoho-site-shots.cjs`
- 服务器：官网和更新文件都由容器 yohoho-dl 发（`/srv/yohoho/www/current` 和 `/srv/yohoho/dl`），配置底稿在 `scripts/yohoho-server/`，改了用 `bibikey run … -- scripts/yohoho-server/setup.sh` 传上去
- 发官网：`npm run build:site` 后 `bibikey run --wait-for-approval --credential 299云服务器 -- scripts/yohoho-publish-site.sh`（传成新的一份再一下子换过去，留最近 3 份）

## 编译和运行（开发版）

```sh
cd apps/desktop && npm ci && npm run build && cd ../..
OVER=$(python3 -c "import json; o=json.load(open('apps/desktop/src-tauri/tauri.yohoho.conf.json')); o['identifier']='app.yohoho.dev'; print(json.dumps(o))")
TAURI_CONFIG="$OVER" cargo build -p captae-desktop -p captae-cli
CAPTAE_HOME=/tmp/yohoho_home target/debug/captae-desktop
```

开发版一定设 `CAPTAE_HOME`，原因见 `docs/DESIGN.md` 第 11 节。

## 合并原项目的更新

```sh
git fetch upstream
git merge upstream/main
# 冲突一般只在上面列的钩子里：保留原项目的改动，再把钩子加回去
cd apps/desktop && npx tsc --noEmit -p . && cd ../..
cargo test -p captae-core --lib && cargo test -p captae-desktop
node --test scripts/test-extension.mjs
```

原项目新加的测试如果断言界面文字里有「Captae」，在 Yohoho 里要改成「Yohoho」（`brandify` 会换掉）。

## 上线前待办

- 每发一版，除了传更新服务器，也在 GitHub 按 `v<版本>` 发 Release 并附上安装包：「在网页上看完整说明」和插件面板的「下载安装包」都指向 Releases（`brand.ts` 的 `BRAND.releases`）。仓库 2026-12-07 已公开
- macOS 打包脚本已经有了（`scripts/yohoho-release-macos.sh`）；Windows、Linux 的打包脚本还是原项目的，要另写
- Apple 开发者账号签名和公证；Windows 安装程序里的名字
