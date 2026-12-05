# Captae 交接文档

2026-11-24 第三轮交接（含收尾修补和最后一轮，版本 0.2.0），2026-11-26 补了公开发布前的改动。2026-11-28 发了 0.3.0、2026-11-30 发了 0.4.0、2026-12-03 发了 0.5.0（见下面「公开发布」「0.4.0 发版前的测试和修复」「0.5.0 发版前的测试和修复」）。下面是真实状态：做了什么、怎么构建和测试、测到什么程度、还有什么没做。
设计和架构看 `docs/DESIGN.md`，界面规范看 `docs/design/README.md`，动效看 `docs/MOTION.md`，多语言看 `docs/I18N.md`，许可证看 `docs/LICENSING.md` 和 `THIRD_PARTY_NOTICES.md`。

## 现在是什么

macOS、Windows、Linux 上的开源下载器（AGPL-3.0-or-later），四块共用一个 Rust 核心库：

- 桌面端（Tauri 2 + React 新界面）：下载、素材库、AI 助手、浏览器插件四页，设置，上手引导，登录窗口。
- 浏览器插件（Chrome 系，MV3）：网页上的下载按钮和清晰度菜单、进度卡片、右键菜单、工具栏面板，可以带上浏览器里的登录状态。
- 命令行 `captae`：浏览器插件的 Native Messaging 宿主、AI 助手用的 MCP 服务器，以及 probe / download / update / engine / status 等命令。
- `skills/captae/SKILL.md`：写给 AI 助手的工具说明。

## 第三轮（2026-11-23 — 11-24）做了什么

- **下载可靠性**：失败都归到 15 个错误码，界面、插件、AI 助手都按错误码给原因和下一步按钮，不再只有一句「读取视频信息失败」；安装包附带 deno（从访达打开时 yt-dlp 找不到 JS 运行时，YouTube 读不了，这是第二轮最主要的失败原因）；
  yt-dlp 换成官方目录版并每天自动更新（官方公钥验签、核对 SHA256、自检通过才切换、坏了自动退回）；跟随系统代理或手动代理；播放列表和多视频帖子让用户选；限流时自动重试；
  读不到公开 YouTube 视频时换一组客户端再试；附带的 ffmpeg 读 https 用系统根证书包；aria2 暂停后能续传；入库前核对（网页、单张图片不再当成视频入库）；付费内容只拿到试看片段算失败；
  认出直播和电台流，「从现在开始录」和「停止并保存」；结束整棵进程树（不再留下孤儿 ffmpeg）；转换、字幕、剪辑、拼接、预设、发给 AI 都能取消，半成品和中间文件会删掉；几种链接先改写成能下的地址。
- **登录和人机验证**：Captae 里的登录窗口（两块 webview、命令白名单、拦截规则、单独的登录存储，做法见 DESIGN 第 5 节）；下载时带 cookies（临时文件，用完就删，YouTube 只在需要时才带）；
  设置里「已登录的网站」和默认关的「也读取浏览器里的登录状态」；插件带浏览器的登录状态（下载、读取信息、发给 AI）。
- **几百个网站实测**：682 条链接、251 个网站，用发布版命令行在模拟安装包、模拟从访达打开的条件下跑，按结果修了 19 类问题（见下面「测试状态」）。
- **新界面**：桌面端从原生 HTML 改成 React 19 + Vite + affectUI 免费组件（原样放在 `apps/desktop/src/components/ui/`）+ Motion + Sonner + Hugeicons Free，第二版设计「轻玻璃」（中性近白、唯一强调色、只给浮在内容上的东西用玻璃，规范在 `docs/design/README.md`）。
  第二轮的原生 HTML 界面（`apps/desktop/ui/`）已删，git 历史里有。演示后端（`?mock`）能在普通浏览器里看全部界面，截图在 `screenshots/`。
- **插件改版**：网页部件和工具栏面板按第二版重做；面板改成 React（源码 `apps/desktop/src/extension-popup/`，构建产物在 `extension/popup/`）；带登录状态的开关按网站记；
  宿主看父进程认出是 16 家浏览器里的哪一家；计划里的 11 项逐项实测通过，B 站开着登录状态真的下完。
- **动效**：全应用按课程和录屏实测评审过一遍，规矩和数值写进 `docs/MOTION.md`，系统「减少动态效果」时每一处都只淡入淡出。
- **其他**：插件或命令行要求打开某条素材 / 某个任务时直接跳过去；AI 调用记录里要登录的失败有「登录 X」；「发给 AI」测试用的不写剪贴板开关；文档、第三方声明、开源检查、打包检查脚本。
- **录直播收尾**：桌面端、插件网页卡片、工具栏面板三处都能「停止并保存」（卡片和面板里「取消录制」先问一句）；最多录多久（AI 助手 `max_minutes` 默认 10 分钟、最多 180，命令行 `--max-minutes`，桌面端不加设置）；
  命令行录制中第一次 Ctrl-C 停止并保存、第二次直接退出，没整理的原始数据保留 7 天、之后启动时自动删（`recordings.rs`，桌面端等着整理的不删）；
  **录过的直播不算「下载过了」**（素材库新加 `live` 列，查重跳过它，插件按钮、菜单、面板都一样，普通视频照旧）。
- **剪贴板提示改成「复制了、1 分钟内打开 Captae 才问」**（11-24 用户提的）：复制那一刻桌面端和插件都不弹；Captae 只看剪贴板的变更次数、拿到焦点时才读一次；
  Captae 没开时插件经宿主记下复制的链接和时间，打开时用；插件网页上的复制卡片和面板里「复制视频链接时问我」开关删了。侧栏「浏览器里发现的」只放最近 3 条视频和声音。做法见 DESIGN 9.1。
  侧栏底部「AI 助手」那一行：原来写连着的 AI 助手的名字，名字很长（`local-agent-mode-captae 等 2 个`）时把「AI 助手」挤没、压到设置按钮上；
  改成只写状态（已连接 / 已连接 N 个 / 未连接 / 已关闭），名字在鼠标停上去的提示里，AI 助手页和上手引导第 4 页照旧写全名。
- **更稳**：失败信息带网站名字（`site`，「登录芒果TV」）；asset 协议从 `$HOME/**` 收窄成按需放行；插件和 Captae 之间一时没回话时多等一会儿，卡片不再误报「Captae 关掉了」、面板「全部下载」不再悄悄漏一条；
  桌面端收到 SIGTERM、SIGHUP、SIGINT 时和 ⌘Q 一样收拾（不再留下孤儿 yt-dlp、ffmpeg、aria2c，不再留下 `control.json`）；暂停着的任务重开几次都还是暂停（以前第二次重开会自己开始下）；
  插件卡片「从现在开始录」不再在 Captae 的下载列表里留一条「这是正在进行的直播」失败任务。
- **打包**：版本 0.2.0；用 Developer ID 证书签名、经过 Apple 公证（app 和 dmg 上都钉着公证结果）；附带的 aria2c 改成在没装 Homebrew 的 Mac 上也能用（见下面「打包」）；
  前端 `@tauri-apps/api` 和 Rust 的 tauri 对齐到 2.11；用 9 月的旧版造数据核对过升级（见「测试状态」）。

前两轮（2026-09-26 交接）做了第一版功能和逐个控件的补齐：三个下载引擎、队列、SQLite 素材库、转换、剪辑、拼接、字幕、预设、「发给 AI」、本地控制接口、MCP 服务器、插件、Skill，打出了第一个 dmg。

## 多语言（2026-11-24 晚，第三轮之后）

- 界面、提示、命令行输出支持 8 种语言：简体中文（原文）、English、繁體中文、日本語、한국어、Deutsch、Español、Français。设置最上面「通用 › 语言」，默认跟随系统（系统语言都不支持时用英文），换了马上生效，不用重开。
  桌面端、命令行、MCP、插件宿主读同一项设置；浏览器插件跟 Captae 实际用的语言，电脑上没有 Captae 时跟浏览器。写法、词表、术语、检查脚本见 `docs/I18N.md`，架构见 DESIGN 第 13 节。
- 只能写一种语言的地方用英文（用户定的）：安装包窗口（标题「Drag Captae to Applications」，快捷方式叫 Applications）、给 AI 看的说明（MCP 的工具说明、错误里的 `next`、`skills/captae/SKILL.md`）、打包配置的 `shortDescription`、各 crate 的 `description`。
  macOS 菜单栏换成自己建的、跟着语言换的菜单（`src-tauri/src/menu.rs`）。
- 词表一共约 2180 句原文（界面 1247、核心库和命令行 701、插件网页部件 232），7 种语言都齐（`python3 scripts/i18n.py check --strict` 通过）。
  英文和其他 6 种语言都是 AI 按 `docs/I18N.md` 的术语表和风格翻译、几种语言之间互相对齐过的，还没请母语的人看过。
- 界面和插件不再拿文字做判断（文字跟着语言变），后端加了几个固定字段：`fail.reason`（`image_post` / `radio`）、`fail.brief`、`job.untitled`、`job.probeAt`，固定代码的错误（`NOT_RECORDING`）。
  `ErrorCode::next_step` 只有英文（给 AI 看），命令行给人看的下一步用 `cli_hint`。
- 另外修了：网页里右键「用 Captae 下载」报错、卡片出不来（`shortUrl` 没有定义，第三轮删复制卡片时连定义一起删了）；字幕翻译的目标改成界面语言（原来写死「中文」，判断「已经是这种语言」也跟着改）。
- 以后加给人看的文字：代码里写中文原文，包上 `t()` / `tr!` / `tr()`，英文词表里加一条（`check` 会查）；其他 6 种语言可以攒一批再翻（`i18n.py export <语言>` 导出、翻好 `import`，再 `tidy`、`quotes`）。没翻的显示英文（繁体中文显示简体原文）。

## Windows / Linux 版（2026-11-24 — 11-25）

- 新增 Windows 10/11 x64（NSIS 安装程序，装给当前用户、不签名）和 Linux x86_64（deb、AppImage，Ubuntu 22.04 上打）版，功能和 macOS 一样，含登录窗口和浏览器插件。
  和 macOS 不一样的地方、为什么这样做，写在 `docs/DESIGN.md` 第 14 节；安装说明在 README；检查规矩在 AGENTS.md。
- 打包：`scripts/build-release-windows.ps1`（在 Windows 上）、`scripts/build-release-linux.sh`（在 Ubuntu 22.04 上），各自最后跑 `check-bundle-windows.ps1` / `check-bundle-linux.sh`。
  本机只能交叉检查 Windows 编译（`cargo check --target x86_64-pc-windows-gnu`）、在 Docker 的 Ubuntu 22.04 里跑 Linux 测试。
- 实测：在 Devin 的 Windows Server 2022、Ubuntu 22.04 虚拟机上打包、安装、逐项实测了 6 轮，按结果修了二十多处（yt-dlp 在 Windows 上丢全角字符、WebKitGTK 放不了 asset 协议的视频、
  Chrome 给插件宿主的 `DBUS_SESSION_BUS_ADDRESS=disabled:`、登录后读到正在关的 webview、识别脚本写死 `/dev/null`、PyAV 19 不兼容……）。最后一轮全部通过：
  下载（直链、下载引擎、全角文件名）、暂停 / 取消 / 退出不留孤儿进程、录直播停止并保存、素材库播放 / 转换 / 剪辑 / 字幕、语音识别安装和转文字、剪贴板提示、
  Chrome / Edge 插件（宿主登记、网页按钮、工具栏面板、插件拉起 Captae）、登录窗口 10 项（含 Google 登录页不被拦）、系统代理、yt-dlp 自动更新、MCP、安装和卸载。
  截图、录屏和每轮记录在维护者本机 `work/winlinux/runs/func/`。
- 已知做不到 / 没测的：Windows 11 悬停最大化按钮出贴靠布局（Win+Z 能用）；标题条右键没有系统菜单；Linux 固定三个窗口按钮在右边；
  Windows 上 Chrome / Edge 的登录状态读不了（app-bound 加密，设置里写明，可选 Firefox）；Flatpak / Snap 版浏览器的插件要用户放宽沙盒；
  YouTube、B 站在 Devin 的机器上被人机验证和地区限制拦，没在 Windows / Linux 上真的下过；ARM 版没有安装包。
- 主目录新加的 `crates/captae-core/src/engine/remux.rs` 有三个测试把结果和本机 ffmpeg 精确比对（起点差 0.2 毫秒也算不过）：
  Mac 上的 ffmpeg 8.0 能过，Linux 容器里的 ffmpeg 4.4、9.0 和 GitHub 的 macOS 机器上各有不过的；2026-11-26 `ts_h264_aac` 改成起点允许差 2 毫秒（CI 上差 0.22 毫秒），另外两个照旧，在别的 ffmpeg 版本上不过时照这样改。

## 存网页、复刻整站、用 AI 复刻（2026-11-28，分支 `page-capture`）

起因：用户看了 open-design（nexu-io/open-design）的网页剪藏插件和 web-clone 技能，要 Captae 的插件也能把网页存下来、把整个网站复刻下来，
复刻不好的时候经本机的 magpie 调模型重写。三块都参考了它们的思路，代码没有复制。计划和过程记录在维护者本机 `work/page-capture/`（`PLAN.md`、测试脚本、`out/` 里的截图和结果）。

- **存网页**：右键「把这个网页存下来」、工具栏面板「这个网页」卡片右边「存下 › 存成网页」。整个网页定格成一个 .html（样式、图片、字体、视频和 canvas 当时的画面都在文件里，
  网页自己的脚本全部去掉），断网用哪个浏览器都能打开。Captae 开着就放进素材库（新的素材种类 `page`，文件在「文稿 › Captae」），没开就存到浏览器的下载文件夹。
  代码 `extension/lib/snapshot.js`、`content.js` 的 `savePage`、`crates/captae-core/src/web.rs`。
- **复刻整站**：右键「复刻整站…」、面板「存下 › 复刻整站…」（要 Captae 开着）。开一个录制窗口，用 Chrome 的调试接口把打开网页时的每个请求原样录下来（可以连同链接到的同站网页，最多 30 页），
  放进素材库（新的素材种类 `site`，一个文件夹）；打开时 Captae 在本机起回放服务，Service Worker 按录下的回答，原网站的脚本照样运行、断网也行。
  代码 `extension/lib/clone.js`、`crates/captae-core/src/site.rs`。插件 manifest 加了 `debugger` 权限，录的时候浏览器顶上有「正在调试」的横条。
- **用 AI 复刻成可改的工程**：插件页 `popup/ai.html`（源码 `apps/desktop/src/extension-popup/ai/`），只在找得到本机 magpie 时出现。选复刻过的网站、哪一页、magpie 里的模型，
  模型照录下的整页截图和网页大纲（`extension/lib/outline.js`）写 `index.html` + `styles.css`，写进复刻文件夹的 `project/`，截图和原网页对照，差得多就再改，最多 3 轮。
  用的是 magpie 里配的模型额度。素材库里有工程的整站可以预览、在访达中显示。
- 素材库顶栏多一个「网页」分段（`page` 和 `site` 一起，查询时 `kind: web`）；AI 助手的 `library_query` 也认 `page`、`site`、`web`。做法见 DESIGN 第 8 节「存网页」「复刻整站」「用 AI 复刻」。
- 测试：
  - 存网页：本机测试网页 20 多种情况全对；apple.com、anthropic.com、openai.com、aside.com、hark.com、ambi.ai、reddit.com 各存一次、断网打开和原网页对照，第一屏一样，没有页面报错，文件 2–16 MB。
  - 复刻整站：本机测试网站 21 项全过（接口数据、POST、跨域脚本和图片、懒加载、跳转、三页互相链接、没录的页、统计地址被挡）；anthropic.com、aside.com、ambi.ai、hark.com、apple.com
    录下来断网回放，网站自己的脚本都在运行，没有页面报错，回放的页没有请求漏到网上。openai.com 在无界面的测试浏览器里第二次访问一律给人机验证页，没能录成（见下面「要真人做的」）。
  - 用 AI 复刻：本机测试网站一轮就和原网页对上（差 0%）；aside.com 见 `work/page-capture/out/ai-*.json`。用的是 magpie 里的 `claude/claude-sonnet-5-5`。
  - 都是用测试版（标识 `app.captae.dev.page`、测试数据目录、窗口藏着）走的插件 → 宿主 → 桌面端 → 素材库，没有碰正在用的 Captae 和浏览器。
    `cargo test`、Windows 交叉编译检查、`tsc`、`i18n.py check --strict`、素材库演示构建的 47 + 11 项检查都通过。
- 要真人在真浏览器里做的：碰到 Cloudflare 人机验证的网站（openai.com）复刻一次，在录制窗口里完成验证，看它接着录下来；在自己的 Chrome 里装插件把三个功能走一遍
  （录制窗口、「正在调试」横条、AI 复刻截图时会闪一下的小窗口）。
- 已知做不到：存网页存不下还没滚到的、无限滚动的下半截和关着的 Shadow DOM；复刻整站回放不了 WebSocket、别的网站的 iframe（挡掉）、依赖当前时间或登录后实时数据的内容、
  没录到的交互、录完关窗时还没下完的请求（视频边放边读的、机器很忙时一次几百个并发请求里最后几个）和超过 50 MB 的视频；AI 复刻只做一页、只出静态 HTML / CSS，WebGL、视频只能放封面或色块。
- 发版前审查修的（2026-11-28，分支 `t3/fix-page-capture`，做法都写进了 DESIGN 第 3、8 节）：
  - 宿主读到坏消息（半个 emoji 写成的 `\ud83d` 转义、超过 8 MB）不再整个退出：回一条错误、接着读下一条；插件交出去的字符串先 `toWellFormed`、按码点截；旧版录的清单照样打得开。
  - 复刻整站收尾没成（录的时候 Captae 退出、更新重启了）不删录到的：卡片「还没放进素材库」，「打开 Captae 并放进素材库」重交、「不要了」才删，没人管的一天后由宿主删。
    放进素材库改成桌面端先回话、后台挪文件、插件每秒再问（同一个会话问几次都回同一个编号），保存位置在另一块盘上、要复制很久也不会被 120 秒超时判成失败。
    存网页交给 Captae 没成、改存下载文件夹时删暂存；取消以后才到的块不再把暂存建回来。
  - 插件查重（「这个视频下载过了」）不认存下的网页、复刻的整站。
  - 回放服务加访问令牌：入口地址换 HttpOnly、SameSite=Strict 的 cookie，不带的一律 403（这台电脑上别的程序、别的账号读不到录下的私密页面）。
    素材库「在浏览器中打开」「预览 AI 复刻的工程」、插件的「打开」、AI 复刻页都改成带令牌的地址。
  - 再跑「用 AI 复刻」时已有的 `project/` 整个移进废纸篓（页面上先说一句），不再不打招呼清空。
  - 录同站网页不跟退出、注销、退订、删除这类链接（路径、参数、链接文字一起看，MediaWiki、phpBB 的写法也拦）。
  - 录下的文件名避开 Windows 保留设备名（`nul.js` → `_nul.js`）。magpie 地址只写端口时宿主不再崩，IPv6 地址加方括号。
  - 素材库「打开定格版」按真有的文件给，第一页没存成就不出这个按钮。
  - 回放里的视频放得出来了（原来 mp4、webm 都是 MEDIA_ERR_SRC_NOT_SUPPORTED）：Service Worker 转 Range，回放服务按 Range 回 206 + Content-Range。
  - 实测（测试版标识 `app.captae.dev.fixpage`、测试数据目录、窗口藏着，Chrome for Testing 无界面，AI 复刻只连本机的假 magpie）：脚本和记录在维护者本机 `work/fix-page-capture/`。

## 网页上的原生下载按钮、帖子对应、字幕（2026-11-28，分支 `native-buttons`）

计划、设计稿、每一步的测试结果在维护者本机 `work/native-buttons/`（`PLAN.md`、`design/`、`test/`）。做法写在 DESIGN 第 6、8 节，动效在 MOTION 配方 l。

- **按钮放进网站自己的那一排**：YouTube（看视频页点赞左边、Shorts 右边那一列）、X（操作栏书签和分享之间，视频帖和图片帖）、小红书（互动栏评论和分享之间，视频和图文笔记）、B 站（转发后面）、
  TikTok、抖音、Instagram、Facebook（视频旁边那一列分享下面；Instagram 帖子下面那一排分享后面）。样子照旁边的按钮，有它的视频不再出浮动按钮组；找不到那一排时浮动按钮组照旧。
  按钮上显示「下载过了」和进度环。工具栏面板的开关改叫「在网页上显示下载按钮」（两种按钮一起管）。
- **帖子和视频精确对应**：每个网站一个站点模块（`extension/lib/sites/`），视频一律按它认出来的帖子交给 Captae，不用标签页的网址；菜单打开时拿下载引擎读回的编号（`ProbeInfo.id`）比一次，
  对不上、认不出都不下并说明。验收：Aside 里登录过的真网页上，YouTube、B 站、X（视频帖 38 条帖子、图片帖 11 条）、小红书、TikTok、Instagram、Facebook、抖音都对上，没有一条下错。
  注意：只有 X 是真的拿两个来源的编号比（封面里的媒体编号 vs 帖子地址）；别的网站交出去的地址和比对用的是同一个编号，靠的是认帖子认得准，见下一节和 DESIGN 第 8 节。
- **YouTube（和别的 yt-dlp 读得到字幕的网站）直接下字幕**：菜单里的「字幕」一节，只下那一条、存成 SRT；设置里填了「AI 模型」时多一条「翻译成（界面语言）」。桌面端下载页列着这些字幕任务。
  素材库「生成字幕」取网站字幕也改成先读列表、只下一条（原来一次要三种语言的全部变体，YouTube 常回 429）。
- **小红书图文、X 图片帖下原图**：菜单「全部 N 张原图」（打成 zip）和单独一张，存到浏览器的下载文件夹。小红书原图是 HEIC 时换成同尺寸的 JPEG。
- 另外修了：小红书、抖音的播放器一直改时间文字，插件扫不到新出现的视频（弹窗里没有按钮组）；菜单开着时按 Esc 会把小红书的笔记弹窗也关掉；B 站老视频的菜单列出 1×1 的「封面图」。
- **测试**：`cargo test -p captae-core` 全过、`captae-desktop` 全过、Windows 交叉检查通过；测试浏览器（Chrome for Testing + 开发版插件 + 开发版宿主，测试版 Captae 标识 `app.captae.dev.nb`、数据 `work/tmp/nb-home`）里
  M0–M4 的测试见 `work/native-buttons/test/out/final.log`。
- **登录过的浏览器里实测**：在 Aside 里临时换成开发版插件（测完换回正式版）看了 X、Instagram、Facebook、B 站、YouTube、小红书、抖音，按钮都在分享旁边、认的帖子对（只看、没下载）。
  抖音弹窗里的视频要配合 4bcfc52（桌面端在看不见的网页里读抖音）才读得到清晰度，测试版里实测通过。
- **没测到 / 没做的**：B 站的 CC、AI 字幕（要登录；AI 字幕的代码 `ai-zh` 的处理只有单元测试，见下一节）；TikTok 在 Aside 里没登录，登录后的推荐流没看；Facebook 信息流里的视频帖子还是浮动按钮组；X 一条帖子几个视频、
  实况图的视频没碰到；「在访达中显示」字幕只测了拒绝那一半（真点会在屏幕上打开访达）。其他 6 种语言的译文还没补（`i18n.py check --strict` 发版前要齐）。

## 原生下载按钮的发版前修复（2026-11-28，分支 `fix-native-buttons`）

上一节那块做了独立审查，修了 8 条。测试脚本、截图、记录在维护者本机 `work/fix-native-buttons/test/`（测试版标识 `app.captae.dev.fnb`、数据 `work/tmp/fnb-home`）。

1. **多视频帖子「发给 AI」**：原来比对过也还是交整条帖子，下载任务停在「选条目」，一定失败、还留下一条任务。现在插件把认出来的那一个带过去（`ShareOpts.playlist_item`），
   操作栏的按钮（管整条帖子）菜单里不给「发给 AI」，认不出是哪一个不发；Captae 那边没带第几个、读回列表时取消那条任务、说明原因。
2. **除了 X，别的网站「对不上就不下」不起作用**（地址和比对用同一个编号）：改成认不准就当认不出。Instagram、Facebook 的 Reels 按网址认时要正中、网址稳定 0.7 秒、在播，再比时长；
   Facebook Reels 和信息流那一排 Reels 从视频自己身上取编号（`data-video-id`、包着视频的链接）；Facebook 信息流只认帖子头上的链接；Instagram 信息流帖子里有两个不同编号时认不出；
   TikTok 那一列不在格子里、正中那一格还没稳定时菜单说「视频还在切换」。哪些网站比编号、哪些靠认帖子写在 DESIGN 第 8 节。
3. **Linux 上中文长标题的字幕存不下**：`safe_name` 同时按 150 字节截（不切开一个字），拼后缀再用 `fit_name` 截一次。
4. **B 站 AI 字幕**（`ai-zh`）显示成「ai（ZH）」、排序和「翻译成」出错：取语言前去掉 `ai-`，算自动生成。
5. **B 站 av 号地址永远「没对上」**：av 号按公开的换算算出 BV 号再比。
6. **Instagram 原声页认成「audio」**：编号后面不能再跟一段路径，排除 `audio` 这类。
7. **原生按钮 busy 在深色底上看不见**：进度环的点和底圈跟着按钮的字色。
8. **字幕任务快结束时闪「正在翻译字幕…」**：任务自己报说明（`TaskStatus.note`），界面照着显示。

- **测试**：`cargo test -p captae-core` 全过（加了多视频发给 AI、文件名字节、B 站 AI 字幕、字幕任务说明的测试）；Windows 交叉检查通过；Docker 的 Ubuntu 22.04 里核心库单元测试 273 过、2 个没过（`engine::remux` 的 `fmp4_segments`、`fmp4_separate_audio`，容器里 apt 的 ffmpeg 4.4.2 的问题，改之前的代码一样没过），这次加的 6 个都过；`node --test scripts/test-extension.mjs`（新加，站点模块的规则）全过；
  `i18n.py check --strict` 通过。测试浏览器里作者的 M1 6/6、M2 14/15（没过的是小红书图文笔记那一步脚本点不到信息流封面，和原来一样）、M3 9/9、M4 15/15；
  针对性检查 `fix_checks.py`：B 站 av 号页（改之前没对上、改之后对上）、本机模拟的 X 多视频帖子（x.com 指到本机 HTTPS 测试页 + 假的 yt-dlp，只下第 2 个、整理好；读不出不发；不带第几个时 Captae 报原因、不留任务）、
  字幕任务说明、深色底 busy（YouTube、X、TikTok 改之前改之后截图对照，`out/fix-dark-compare.png`）、TikTok 推荐流刚换视频就点。
- **Aside 里登录过的真网页**（只注进站点模块、不点下载，自己开的标签页用完关掉，`aside_owner.py`）：Instagram Reels 快速往下滑 91 次读取，改之前认错 1 次、改之后 0 次（刚滑的那一下认不出，稳定后认对）；
  Facebook Reels 改之后 160 次全对（编号取自 `data-video-id`）；Facebook 信息流那一排 Reels 改之前认错 1 个、改之后 0 个（下载引擎读回的时长和网页上的一致）；
  Instagram 原声页改之前认成「audio」、改之后认不出；TikTok 推荐流（Aside 里 TikTok 没登录，点它自己的「观看下一个视频」换）换完 0.09–0.72 秒标「还在切换」、之后对上，没有认错。

## 素材库分类（2026-11-28，分支 `library-categories`）

- 用户提的：素材库太乱，接 AI 模型分类，用户自己填密钥（BYOK）。调研、实验和两次真模型整理的结果在维护者本机 `work/library-categories/`（`RESEARCH.md`、`live-run-1.md`、`live-run-2.md`）。
- 做了什么（做法见 DESIGN 6.1）：每条素材最多一个分类，外加 AI 标签；素材库顶栏「用 AI 整理」→ 说明发什么、发给谁 → 整理 → 看结果、改名、合并、不要某一类 → 确认才写库；
  侧栏多了「分类」一组（最多 8 个，加「未分类」），筛选菜单、详情「信息」、多选工具条里都能放进分类；新下载的自动放进已有的分类，转换、剪辑出来的跟着原素材；
  用户亲手放的 AI 不再动。设置里原来的「字幕翻译」改成「AI 模型」一组（预设、测试连接、能不能看图、两个开关），字幕翻译和分类共用；密钥挪到 `secrets.json`（600），界面拿不到。
  AI 助手多了 `library_categories`、`library_set_category`，`library_query` 能按分类筛。
- 测试：`cargo test -p captae-core` 251 个单元测试全过（分类的增删改、合并、旧库加列、AI 标签、密钥文件、模型接口的各种回复、整理和归类的整个流程用假的 OpenAI 兼容服务测）；
  DeepSeek `deepseek-flash` 整理维护者真素材库的副本两次（共约 0.008 美元），第二次 45 条分成 5 类、没有留在未分类的；演示构建上点过一遍、截图（`work/library-categories/shots/`），没有页面报错。
- PR #1 自动审查（Codex、Devin）的意见逐条看过（11-28）：确认一次写进一个事务、出错时整理结果还留着；迟到的归类结果和分类核对后再写，分类编号不重复用；归类、提分类的回复格式不对算失败，不清掉原来的分类；模型多给的类只要前面的；看图测试按 `color` 判断；地址换成另一家时密钥清掉；整理前的说明写上会发字幕开头；不加密的远程地址给提示；下载页移除失败的任务时删掉下到一半的文件。不是问题的几条（服务器文件名带路径、恢复队列中途退出、HLS 不写偏移的字节范围）在代码里有处理。
  新加的两句界面文字只有英文译文，其余 6 种语言等发版前统一补（`i18n.py check --strict` 现在不过）。
- 没做的：真窗口里没看过；7 种语言的译文是 AI 翻的；从 X 时间线下的视频入库时标题是「主页 / X」、帖子文字没存（插件那边的事，影响搜索和分类，没在这一轮做）；
  手机端（`apps/ios`、`apps/android`）的素材库还没有分类（`captae-remote` 的 `/v1/library` 没加分类参数）。

## 只下一段（2026-11-29，GitHub issue #4）

用户在 issue #4 里要「片段下载」。做法见 `docs/DESIGN.md` 4.9：桌面端输入框「+」›「只下一段…」填开始、结束时间（不做读完信息后拖把手，用户选的是填时间），AI 助手 `download` 加 `start` / `end` / `precise`，命令行 `--section 1:23-4:56 [--precise]`；插件面板没加。
网页视频用 yt-dlp `--download-sections` 只下这一段，直链和 M3U8 整个下完再截。只下了一段的素材标 `clip`，不算这个链接「下载过了」。
- **测试**：`cargo test -p captae-core`（289 个单元测试 + 端到端，含新加的 `section_download`）、`-p captae-cli`、`-p captae-mobile` 全过；Windows 交叉检查通过；`tsc`、演示构建、`i18n.py check --strict` 通过（8 种语言的词条都补了）。
  Docker 的 Ubuntu 22.04 里核心库单元测试 286 过、2 个没过（还是 `engine::remux` 那两个，容器里 ffmpeg 4.4.2 的问题）；端到端测试在容器里网页那一步过了，直链那一步和原有的 `end_to_end` 一样挂在容器里 apt 的 aria2 1.36 不认 `--no-want-digest-header`（和这次无关）。
  演示构建的截图在 `work/shots/section/`（脚本 `work/clip/test/section_shot.py`）。
- **没做**：插件面板里填时间；手机端导入从电脑传来的片段时不带 `clip` 标记；演示数据的译文表（`mock-i18n.json`，维护者本机用 Gemini 生成）没重新生成，演示版换成别的语言时「只下 …」那几个字还是中文。
- **要在真机上看的**：真窗口里的弹层、真 YouTube 链接只下一段——2026-11-30 在三个平台的真机上都测过了，见「0.4.0 发版前的测试和修复」。

## 登录窗口：通行密钥、密码填充 → 在浏览器里登录（2026-11-29）

用户：「登录页面不支持通行密钥，还有密码填充也有问题」，密码填充是「点密码框什么都不弹」；用户选了「在浏览器里登录」。
原因（DESIGN 5.1 最后一条）：macOS 只给浏览器开放通行密钥和「密码」App 的自动填充，Captae 的内嵌网页修不好。
做法（DESIGN 5.2）：登录窗口工具条加「在浏览器里登录」，Captae 用装了插件的浏览器打开插件的过渡页 `popup/login.html#<令牌>`，
在浏览器里登录好，插件把这个网站的 cookies 交回来写进登录存储（有登录规则的网站自动结束、把主窗口拿到前面；其他网站点「完成」时写）。
改了核心库（`login::Handoff`、本机接口 `/v1/login/*`、宿主 `login-begin` / `login-cookies`、`hello` 的 `caps`）、桌面端（`login.rs`，Windows、Linux 写 cookie 的函数改成正式的）、
工具条（三种样子）、插件后台和新的过渡页，8 种语言的词条、README 中英、DESIGN 5.1 / 5.2 / 11。计划在 `work/login-browser/PLAN.md`。
- **测试**：核心库单元测试 290 过、桌面端 16 过；Windows 交叉检查通过；Docker 的 Ubuntu 22.04 里桌面端编译没有警告、测试 18 过，核心库相关的 48 过；
  `tsc`、演示构建（`&bar=browser|browser-other|noext`，中英德法、最窄窗口，截图 `work/login-browser/shots/`、`overview.png`）、`build:popup`、插件 `node --check` 和 `test-extension.mjs`、`i18n.py check --strict`、`quotes` 都过。
  真窗口：开发版（标识 `app.captae.dev.lb`，不显示窗口、`CAPTAE_TEST_NO_BROWSER`）+ Chrome for Testing（`work/login-browser/t_handoff.py`，12 项全过）：
  插件没来打招呼、哔哩哔哩（浏览器里没登录不动存储 → 种上假 SESSDATA 写进存储并结束、本来就登录着一报到就好）、本机测试网站（点「完成」写进去）、令牌不对、回到这里登录、10 秒没报到、日志里搜不到 cookie 的值；
  `t_cmdline.py`：浏览器开着时命令行和 `open -a` 交来的过渡页地址都能打开。
- **没测到**：真账号（Google 用通行密钥、B 站用密码管理器）在浏览器里登录一次再下载要登录的视频，要维护者自己试；~~真的从 Captae 里用 `open -a` 拉起 Chrome；Windows、Linux 真机~~（2026-11-30 都测过了，见「0.4.0 发版前的测试和修复」）。
- **已知**：Captae 刚打开、插件还没打招呼（最多 1 分钟）时按钮会先说插件没连上；Google 账号的会话 cookie 在 Chrome 里绑设备（DBSC）时，拿到 Captae 里可能用不久。
  窗口里本身还是用不了通行密钥和存好的密码（系统限制），网站先推通行密钥时要自己点「用其他方式登录」或者改走浏览器。

## 0.4.0 发版前的测试和修复（2026-11-30）

用户：「看看自上次更新以来现在有什么更新，之后给它们全面跑一次测试E2E 还有各个平台都要安排上，合并一下，再发一个 release」。
计划和逐步记录在维护者本机 `work/release-0.4.0/PLAN.md`（Devin 说明 `devin/*.md`、回报 `devin/*.out`、证据 `devin/ev-*`、日志 `logs/`）。

- **0.3.0 以后的更新**：aria2 从源码编（issue #3）、只下一段（issue #4）、在浏览器里登录（原来没提交，1250a14）；issue #3 的第二个问题（语音识别模型下不了）没人修——
  macOS 15 的系统 Python 3.9 只装得上 huggingface_hub 1.8.0，它给进度条多传 `name`，修了（19f42ed）。版本号 0.4.0。PR #2（外部贡献者改 README 一个词）CLA 没签，没合。
- **独立审查**（`review/REPORT.md`）：中 3、低 8，修了 9 条（9da81f1）：只下一段「从 0 到超过时长」就是整个视频（原来存进 queue.json 下次打开任务会丢）、
  截不了 / 截失败时整个保存不标片段、浏览器登录写存储先记下原来的、写完回读核对、失败放回去，插件连上级域名的 cookie 一起取，
  迟到的 LOGIN_GONE 不停新一轮，10 秒没报到令牌留着（浏览器冷启动慢），日志不记令牌，弹层两位小数。没改的：Chrome 多个用户资料（发布说明已知情况）、macOS 11 收到更新打不开（发布说明写了）。
- **三个平台真机**（Devin，装正式候选包）：macOS 26.6、Windows Server 2022、Ubuntu 22.04。安装、只下一段（桌面端弹层、直链、M3U8、命令行、MCP）、
  在浏览器里登录（真 Chrome；本机测试网站点「完成」、哔哩哔哩假 SESSDATA 自动带回、回到这里登录、令牌不对、Chrome 关着时拉起；Windows 另测了 Edge）、
  语音识别、直链 / YouTube 下载、暂停继续、退出不留进程、录直播、插件网页按钮（只下一段不算下载过了）、工具栏面板、插件拉起 Captae、素材库转换剪辑、卸载、AppImage。
  WebView2 的 AddOrUpdateCookie、WebKitGTK 的 add_cookie 第一次在真机上跑通。macOS 上 issue #3 那条路（系统 Python 3.9 + huggingface_hub 1.8.0）模型下完、字幕生成成功。
- **真机查出、修了的（15c805f）**，都不是这次新改出来的：
  - Windows 没装微软 VC++ 运行库：`import onnxruntime` 报 DLL load failed，转文字时 ctranslate2 建模型直接崩（access violation，什么都不打印），界面只说「语音识别没有完成」。
    现在装完组件先试运行，起不来不说「可以用了」；转文字失败时 Windows 上再试一次、认出缺运行库给下载地址（装 vcredist140 后要重开 Captae 才好）。
  - 转文字时 stderr 接了管道没人读（警告多了会把进程卡住）：现在一直读，失败带最后一行原因或退出码。
  - Ubuntu 没装 python3-venv：`python3 -m venv` 照样建出没有 pip 的环境（退出码成功），报 No module named pip，装好 python3-venv 后还一直用坏环境。现在查 pip，没有就删环境、提示装 python3-venv。
  - uv 在 ~/.local/bin 放的 python3.12 是链接，用链接建的环境找不到标准库（维护者 Mac 上发现）：建失败时换真路径再建一次。
  - 手动跑的 `crates/captae-core/tests/whisper_live.rs`：真装组件、下 tiny 模型、转一段话。
  - Ubuntu 没装 python3-venv 时 `python3 -m venv` 有时退出码 1、目录留着，「请装 python3-venv」打在 stdout 上（原来只看 stderr，第一次点安装只说「建 Python 环境失败：」）：
    建失败时删目录、stdout 和 stderr 一起看（7f37eff，测试 failed_venv_leaves_nothing_behind 在 Docker 的 Ubuntu 22.04 上跑）。
- **第三轮**（15c805f 的包）：Windows 没装 VC++ 运行库时点安装，提示「缺少微软的 Visual C++ 运行库，装上以后重新打开 Captae 再试」和下载地址，不显示 Ready；
  装 vcredist140、重开后装好，speech.wav 和视频都转出字幕；只下一段、浏览器登录、直链下载冒烟都过。Linux：提示装 python3-venv、装好后一次装上，直链 / 网页下载过。
  Linux 上转文字 Devin 加不进本机文件，改在 Docker 的 Ubuntu 22.04 里用 whisper_live 真装真转过了（Python 3.10.12）。
  Linux 上 L3/L4/L6/L7、暂停继续、插件按钮、AppImage 加载插件没在这一轮真机上测：那台 Chrome「加载已解压」的 GTK 文件框没法自动操作；这些逻辑三个平台共用、
  macOS 和 Windows 真机过了，Linux 自己的部分（add_cookie、打开浏览器）第二轮 L2 过了。
- **测试环境的事**（不是 Captae 的问题）：Devin 有一台 Ubuntu（Xtigervnc + KDE）XTEST 鼠标点不中任何窗口，换了一台；apt 装的正式版 Chrome 158 在那台上装不了解压的插件，改用 Chromium / Chrome for Testing；
  archive.org、Devin 的网速太快，暂停测试改用测试工具里的限速服务（`work/release-0.4.0/devin/kit/captae_test.py slow`）；Blender 的 Big Buck Bunny 直链 404 了。Devin 附件上限约 150 MB 以下，安装包切成 45 MB 一块传。
- **没改的小毛病**：只下一段「开始超过时长」归成 unknown 错误码，命令行「下一步」写「没认出是什么问题」（15 个错误码界面 / 插件 / AI 共用，为这一句加新码牵动大）；
  正式版桌面端编译有 2 条 unused_mut 警告（只在正式版，app_update.rs:405、remote_cmds.rs:26，0.3.0 就有）。
- **还是要维护者自己做的**：真账号（Google 通行密钥、B 站密码管理器）在浏览器里登录一次再下要登录的视频。

## issue #5（烧进画面的中文成了方框）和更新说明（2026-11-30，跟 0.5.0 一起发）

用户：「这个修一下吧。之后从下个版本开始，在应用更新前就可以看到更新内容，更新完后也会显示一下有什么内容吧」；定了跟 0.5.0 一起发、现在只写代码和测试、不在 issue #5 下回复。
提交 8fa7f44、76d4cb9、830bd1d。计划和记录在维护者本机 `work/whats-new/`（`PLAN.md`、截图 `shots/`、Devin 说明和证据 `devin/`、实测脚本 `real-test.py`）。

- **issue #5**：Captae 烧字幕不指定字体，libass 用 Arial，中日韩的字靠系统补字；macOS 上 CoreText 先给系统私有目录的 `PingFangUI.ttc`，libass 打不开，
  有的电脑接着找得到下载好的苹方，有的找不到，字就成了方框。现在 SRT / VTT 里有中日韩文字时直接指定系统自带的字体（做法和字体表见 DESIGN 第 6 节字幕），
  Linux 上系统没装中日韩字体时先报「先装 fonts-noto-cjk」、不烧。三个平台实测（Devin，用 0.4.0 包里的 ffmpeg 手动烧中日韩，不指定 vs 指定）：
  macOS 26.6 原样复现了方框（中文），指定后正常；Windows 不指定也不出方框（DirectWrite 会补），指定后中文用雅黑（原来补成正黑 UI）；
  Ubuntu 没装中日韩字体时两种都是方框，装了 fonts-noto-cjk 后指定的各用各的字形（不指定的中韩都补成日文字形）。Docker 的 Ubuntu 里装字体前后各真烧了一次。
- **更新说明**：每个版本一份 `apps/desktop/release-notes/<版本>.json`（8 种语言）。更新前（「重新打开」前的弹窗、设置 › 关于）显示新版本的说明（来自 latest.json 的 `notes`，发版脚本从这个文件生成）；
  更新后第一次打开弹「已更新到 x」（应用里打包了各版本的说明，跳过的版本也列出来）。做法见 DESIGN 15.3、15.6。
  演示构建截图（中英德日法、最窄窗口）；开发版真后端（`work/whats-new/real-test.py`，假的本机更新服务）4 项过；`i18n.py check --strict` 也查说明文件。
- **发 0.5.0 时要做的**：`apps/desktop/release-notes/0.5.0.json` 里现在是这两条，0.5.0 其他功能做完往里加（8 种语言、条数一样），再照「公开发布」那一节发。
  0.4.0 的 Captae 不认新的说明格式：0.4.0 的用户更新到 0.5.0 时，更新前还是只看到版本号，更新后能看到说明；从 0.5.0 往后的更新，更新前也看得到。
- **待查**（0.4.0 发布后的真更新测试里看到的）：Linux AppImage 上浏览器插件没自己跟到 0.4.0，Devin 手动点了刷新；Windows、macOS 都是自己跟上的，
  插件每分钟才打一次招呼，截图看不出 Devin 等了多久，可能只是没等够。下次有 Linux 真机时装着插件更新一次、等两分钟看看。
  （2026-12-02 0.5.0 发版前 Linux 那台升级后什么都不碰，约 6 分钟自己跟上了：是没等够，不是 bug。）

## 参考 sdown 的几批（2026-11-30）

用户让看 kieranpatel191/sdown（Captae 0.2.0 的 AGPL 分支，只做了 macOS）有什么可以借的。只借思路、代码自己写（sdown 新加的代码没签贡献者协议，拷进来以后换不成 MIT，见 `docs/LICENSING.md`）。
调研、计划、设计稿、每批的实测脚本和记录在维护者本机 `work/sdown-ideas/`（`RESEARCH.md`、`PLAN.md`、`PLAN-DETAIL.md`、`design/`、`test/b*_real.py`）。用户选了下面 8 批，第 6 批（语音识别换 whisper.cpp）不做。

- 第 1 批 下载输入框（1d6b00a）：分享文案里取链接、几条一起下、「素材库里已有」、链接带时间点预填「只下一段」、下完那一行「生成字幕」。
- 第 2 批 逐句字幕（585d26e）：`cues` 表 + FTS5 trigram，搜到字幕里的话列出哪一句、第几秒，剪出这一句、几句拼成一段；MCP `search_cues` / `get_cues`，命令行 `captae cues`。DESIGN 第 6、7 节。
- 第 5 批 MCP 提示词模板和资源（9243c10）：由用户自己的 AI 来跑，Captae 不花额度。DESIGN 第 7 节。
- 第 3 批 拖进来、复制文件（dea42b5、54d5514）：asset 协议只放行拖进来的那几个文件；Linux 上从网页拖链接时主窗口不跳过去（`drag_link::nav_guard`）。
- 第 4 批 双语字幕、显卡编码（ec88504）：DESIGN 第 6 节字幕、「显卡编码」。
- 第 7 批 图集（805e4f7、faa400c）：桌面端下小红书图文、抖音图集，实况图存成苹果的实况照片。DESIGN 4.10。
- 第 9 批 微信视频号（c0327ff）：只做分享链接，借用户在 Captae 里登录的元宝解析，ISAAC64 自己写。解密属于绕过技术保护措施，用户知道后决定要做（`work/channels/RESEARCH.md` 第 6 节）。DESIGN 4.11。
- 第 8 批 订阅（3c54307）：侧栏新的一页，每 6 小时查一次。DESIGN 4.12。
- 测试：每批都在 Mac 隐藏测试版上实测（共 54 项）、Docker Ubuntu、Windows 交叉检查，单独审查过。Devin 在 Windows、Linux 上测过第 3、4、7 批（805e4f7），Linux 拖链接的问题就是那次发现的。
- 测试开关 `CAPTAE_TEST_XHS_ORIGIN`、`CAPTAE_TEST_CHANNELS_ORIGIN`（把小红书、元宝的接口改到本机假服务）只在调试版里（0.5.0 发版前 Windows 打包检查发现原来正式版里也有，改了）。
- 没做的：真的拖出到剪辑软件（三个平台的原生拖拽要另外调研）；⌘K、菜单栏、空闲时自动转写；抖音验证后留 10 分钟详情（会打断验证）。

## 0.5.0 发版前的测试和修复（2026-12-02）

用户：「把我们目前的这些更新总结一下，之后全面跑一次 E2E 测试，之后把现在两个 PR 都合进来，之后发版」。计划和逐步记录在维护者本机 `work/release-0.5.0/PLAN.md`（日志 `logs/`、审查 `review/REPORT.md`、Devin 说明 `devin/`）。
用户定的：Devin 三台都用（候选包 + 发布后真更新）；真账号由用户在看得见的开发版（`work/release-0.5.0/joint.py`，标识 `app.captae.dev.joint`）里登录元宝小号和小红书，我来测。

- **合进来的**：公开仓库 `main` 上维护者改的两次 README（README 英文版同步了徽章和 star 历史图）；外部贡献 PR #7（liuxiaoyusky，B 站完整下载按 8 MiB 分块请求，避开 HTTP 567）、
  PR #9（iF2007，X「做成图片」最多 20 张、填满 / 原比例、记住浅深色，关 issue #8），两位都签了贡献者协议，用合并提交保留作者的提交。做法写进 DESIGN 4.1、第 8 节。
- **独立审查**（`review/REPORT.md`）：高 0、中 3、低 5，都改了（59f3f1f）：X 引用了别的帖子的帖子页上「做成图片」做成被引用的那条（真 X 上确认：主帖第一个帖子链接是引用帖外层那个），
  `postId` 改用站点模块的 `note`；PR #9 补的图按网页顺序、6 路、超过 4 张取 `name=medium`；烧字幕选字体按数量判断，「・」「ー」只算标点（中文译名里一个「・」会选到日文字体、缺简体字）；B 站录直播不分块。
- **打包时查出来的**：
  - 全新的编译目录里 release 编不过：设了 `MACOSX_DEPLOYMENT_TARGET`（12 及以上）时，strip 过的过程宏动态库在 Xcode 27.2 / macOS 27.2 上加载不了（mis-aligned LINKEDIT string pool）。
    主目录的 `target/` 一直复用 11-24 没设部署目标时编的过程宏，所以 0.4.0 没碰上。`Cargo.toml` 加 `[profile.release.build-override] strip = false`（bc29aee）。
  - 正式版里留着两个测试开关（见上一节），Windows 打包检查拦下（c0e5ff6）。
  - 订阅页弹层的提交按钮借用侧栏「订阅」词条，英文是名词（3a726d0）。
- **测试**：本机全套检查（`run-checks.sh`）、Docker Ubuntu 22.04（核心库 345，2 个 `engine::remux` 老问题）、各批实测 54 项和更新说明实测（改成从 0.4.0 升 0.5.0）都在候选分支上重跑过；
  PR #9 在 Chrome for Testing 里对真 X 帖子 11 项（`t_pr9.py`）；PR #7 用候选分支的命令行真下 B 站公开视频三次（这台电脑碰不到 567）。
- **和维护者一起实测**（看得见的开发版 `joint.py`，维护者登录元宝小号）：视频号接口现在回的是新样子 `data.feedInfo`（直接给 H.264 / H.265 地址、没加密），原来的代码只认 `data.object`，
  两条真链接都报「元宝的解析方式变了」；改成新旧都认、取 H.264（3ba8adc），两条都下完、完整解码过。小红书维护者不登录，抖音图集没去验证，这一版这两样没用真账号测过。
- **Devin 三台真机**（候选包，说明和证据在维护者本机 `work/release-0.5.0/devin/`）：每台先装 0.4.0 再盖 0.5.0，「已更新到 0.5.0」只弹一次、数据设置都在；各批新功能、issue #5、PR #7、PR #9、回归、卸载、AppImage 都过了
  （Linux 上界面「只下一段」弹层的时间框、X 操作栏的点击是那台机器的自动化点不准，macOS、Windows 都过）。插件跟着换：Linux 那台什么都不碰约 6 分钟自己跟上，上面「待查」那一条可以划掉。
  查出来、修了的（都不是这一版新改出来的）：
  - Windows 手动运行新版安装程序、选「先卸载旧版」报「Unable to uninstall!」：安装钩子 `stop-helpers.ps1` 把原地运行的旧版 `uninstall.exe` 也结束了。现在跳过自己往上的进程和卸载程序（b40abfa）；
    0.4.0 的卸载程序里还是旧脚本，从 0.4.0 手动升级还会碰上（发布说明写了改选「不卸载」），应用内更新不走这一步。
  - 下到一半退出再继续，保存位置里有同名文件时另起新名字从头下（dfb1f09）；同名的两个直链任务同时在列表里时第二个接着写第一个的半截文件（9bea488）。DESIGN 4.1。
  - 下完写的大小是下载中偏大的预估（YouTube 743 MB 实际 173 MB，dfb1f09）；同一个链接再下一次时 yt-dlp 直接用已有的文件、记录里什么都没写（b40abfa）；重开后暂停的任务写「已下载的 0 MB 会保留」（a14fdee）。

## 目录

```
crates/captae-core        核心库
crates/captae-cli         命令行 captae
apps/desktop/src-tauri    桌面端 Rust 外壳（Tauri 2）
apps/desktop/src          桌面端界面（React）和插件工具栏面板的源码
extension                 Chrome 插件（工具栏面板是构建产物，提交进仓库，不用构建就能加载）
skills/captae             AI 助手的 Skill
scripts                   build-release.sh（打正式安装包）、fetch-sidecars.sh（准备附带程序）、check-bundle.sh（检查安装包）、gen-licenses.py（汇总依赖许可证）、captae_whisper.py（语音识别）
licenses                  附带程序和第三方组件的许可证、源码地址（打进安装包）
docs                      DESIGN.md、MOTION.md、LICENSING.md，design/（界面规范）
screenshots               新界面的演示版截图
keys                      插件 ID 私钥（不进仓库，见下文）
```

`work/`（计划、实测记录、测试脚本）只在维护者本机，不进仓库。

## 构建和运行

需要 Rust（1.93.1 编译通过）、Node（26 编译通过，构建界面用），跑端到端测试还要本机有 ffmpeg、aria2c、yt-dlp（`brew install ffmpeg aria2 yt-dlp`）。

```
cd apps/desktop && npm ci                     # 第一次：装界面的依赖
cargo test -p captae-core                     # 核心库单元测试 + 端到端
cargo test -p captae-desktop                  # 桌面端：命令白名单、登录窗口规则、路由
cd apps/desktop && npx tsc --noEmit -p .      # 界面类型检查
cd apps/desktop && npm run build:mock         # 演示构建：dist-mock/index.html，浏览器里带 ?mock 打开
cargo run -p captae-cli -- mcp --stdio        # MCP 服务器
```

开发版桌面端**一定要换标识、设测试数据目录**再跑（原因见 DESIGN 第 11 节）：

```
TAURI_CONFIG='{"identifier":"app.captae.dev"}' cargo build -p captae-desktop
CAPTAE_HOME=<测试目录> target/debug/captae-desktop
```

测试数据目录的 `data/settings.json` 写 `{"autoUpdate": false}`。实测「发给 AI」时另设 `CAPTAE_TEST_NO_CLIPBOARD=1`（调试版才有，不写系统剪贴板）；台前调度开着时设 `CAPTAE_TEST_ONTOP=1`。
**在别人正用着的电脑上实测**（测试版的窗口要是浮到屏幕上，会被当成自己的 Captae 来用，第三轮出过一次）：测试版放进 Info.plist 写了 `LSUIElement` 的外壳、编译时让主窗口一开始就隐藏、
一律 `--background` 启动、设 `CAPTAE_TEST_NO_SHOW=1`、不设 `CAPTAE_TEST_ONTOP`、不往 `login-test.json` 写 `{"top": true}`，核对用 `eval.js` 读页面；停的时候用 osascript 正常退出。细节见 DESIGN 第 11 节。

插件：在 `chrome://extensions` 打开开发者模式，「加载已解压的扩展程序」选 `extension/`。插件 ID 由 manifest 里的 `key` 固定为 `docjnhebpmdchlahmhkjladmehlcfkcp`，和宿主清单里的一致。
对应的私钥在 `keys/extension-key.pem`，只有打 .crx 包时才需要；`keys/`、`*.pem` 在 `.gitignore` 里，不要提交。

## 打包

```
cargo install tauri-cli --version "^2.12" --locked   # 只需一次；要 2.12 以上（应用内更新的签名，DESIGN 第 15 节）
scripts/build-release.sh                      # fetch-sidecars.sh → cargo tauri build（.app）→ 有证书时 sign-macos.sh 重签、交给 Apple 公证 → dmgbuild 做 dmg（有证书时也签名、公证）→ check-bundle.sh，编译时去掉本机路径
scripts/render-dmg-background.sh              # 改了安装包窗口的背景页或 layout.json 以后重新截背景图
```

产物在 `target/release/bundle/dmg/`。2026-11-24 18:51 打的最终安装包 `Captae_0.2.0_aarch64.dmg`（Developer ID 签名、Apple 公证）：

- 安装包 153.2 MB，装好约 355 MB（yt-dlp 带的 Python.framework 恢复成符号链接，少了 3 份 14 MB 的副本）；附带 yt-dlp 2026.10.26、deno 2.9.8、ffmpeg / ffprobe 9.0.2（带 libass）、aria2 1.37.0、captae 0.2.0，
  在干净的 PATH、看不到 Homebrew 目录的环境里都跑得出版本，deno 能跑 JS，117 个程序和库的加载路径里没有 Homebrew 的目录。安装包里没有演示数据（前端只嵌了上手引导的四张剧照）、没有调试钩子；
  插件文件夹、`licenses/`、`THIRD_PARTY_NOTICES.md` 和仓库一致。用 `scripts/build-release.sh` 打的，桌面端和命令行里都没有本机主目录的路径（原来各有 1063、744 处）。
- 签名和公证：整个 app 和里面 117 个程序和库都是同一个团队的 Developer ID 签的，开着 hardened runtime、带时间戳；app（打成 zip）和 dmg 各交给 Apple 公证一次，都是 Accepted、0 条提醒，
  公证结果钉在 app 和 dmg 上。`spctl` 对 app 和 dmg 都是 accepted（Notarized Developer ID），Apple 的 `syspolicy_check distribution` 说可以发布。`scripts/check-bundle.sh` 全部通过、提醒 0 条。
- 用包里的命令行（复制出来、设测试数据目录、看不到 Homebrew 的目录）下 YouTube、B 站、直链、本机 M3U8 各一段样片，都成功，用的是包里的 yt-dlp 和 deno；
  另外完整下载两条直链（本机 http、w3schools 的 https 样片），走的是包里的 aria2c，也都成功。
- **11-24 之前打的 0.2.0（09:27 用 Tauri 打的、17:48 本地签名的）有个问题**：附带的 aria2c 在没装 Homebrew 的 Mac 上一启动就退出（它带的 libcrypto 把 OpenSSL 模块目录写死在打包那台电脑的 Homebrew 里），
  https 直链也校验不了证书，直链下载、录电台都用不了。维护者的电脑上装着 Homebrew，原来的检查一直测不出来。18:51 这份修好了，做法见 DESIGN 4.3；检查脚本、回归现在都在看不到 Homebrew 的环境里跑附带程序。
- 打包时 `cargo tauri build` 会核对前端 `@tauri-apps/api` 和 Rust `tauri` 的小版本（现在都是 2.11），不用再加 `--ignore-version-mismatches`。
- 要用 `scripts/build-release.sh` 打包：Rust 默认把源码路径写进程序（依赖在 `~/.cargo/registry/src/<镜像>/` 下），直接 `cargo tauri build` 打出来的程序带着打包人的用户名和用的 crates.io 镜像；
  脚本编译时用 `--remap-path-prefix`（C 代码用 `-ffile-prefix-map`）去掉，`check-bundle.sh` 会检查程序里还有没有主目录的路径。
- 本地签名靠 `tauri.release.conf.json` 的 `bundle.macOS`：`"signingIdentity": "-"` 加 `"hardenedRuntime": false`（理由见 DESIGN 第 12 节）。
- 钥匙串里有「Developer ID Application」证书时，`build-release.sh` 自动用 `scripts/sign-macos.sh` 整个重签（签完在 hardened runtime 下把附带程序都跑一遍）、交给 Apple 公证、钉上结果。
  公证凭据是 `~/.appstoreconnect/private_keys/AuthKey_*.p8` 加 `keys/notary.env` 里的 Issuer ID（`keys/` 不进仓库）。没有证书就照旧只做本地签名，下载的人第一次打开会被系统拦。做法见 DESIGN 第 12 节。
- 安装包窗口（11-24 用户提的）：不再用 Tauri 的 dmg 脚本（AppleScript 排版、要人看着屏幕，0.2.0 第一次打的是默认白窗口），改用 dmgbuild 直接写 `.DS_Store`；
  窗口是轻玻璃加一条开放电影剧照的「胶片」，做法见 DESIGN 第 12 节，`check-bundle.sh` 第 8 项核对。
- 版本号在四处，一起改：`Cargo.toml`（`[workspace.package]`，三个 crate 跟着走，命令行和 MCP 报的版本也是它）、`apps/desktop/src-tauri/tauri.conf.json`（安装包和 Info.plist 的版本）、
  `apps/desktop/package.json`（`package-lock.json` 跟着 npm 更新）、`extension/manifest.json`。

## 测试状态（2026-11-24，macOS / Apple Silicon）

- `cargo test -p captae-core`：208 个单元测试 + 1 个端到端，全过（端到端在装了 ffmpeg、aria2c、yt-dlp 的机器上真的下载、转换、剪辑、拼接、嵌字幕）；`cargo test -p captae-desktop`：8 个全过；`cargo build -p captae-desktop` 没有警告（数字是多语言合并以后的）。
- 界面：`tsc` 没有错；演示构建上下载页检查 34 项、素材库 47 项全过（维护者本机的 Playwright 脚本）。
- 最后一轮实测（测试版都藏着窗口，本机测试网站）：
  - 收到 SIGTERM：直链下载中 0.13 秒退出，aria2c 跟着结束、`control.json` 删了；录本机直播（M3U8 引擎）、yt-dlp 起 ffmpeg 录直播时发 SIGTERM，整棵进程树都结束，下次打开把录到的部分整理好进了素材库。
  - 直播不算「下载过了」：插件在本机直播上录一次以后，按钮、清晰度菜单、工具栏面板、复制链接的提示都不说「下载过了」；同一套测试里普通视频下过以后四处照旧说「下载过了」。
  - 命令行两次 Ctrl-C：M3U8 引擎和 yt-dlp 两条路都打印「原始数据留在 …，7 天后会自动删掉」；时间改到 8 天前以后启动时删了；queue.json 里还等着整理的那份 8 天前的也没删，桌面端打开后整理好了。
  - 旧数据升级：用 9 月的旧版命令行造数据（3 个文件分在影片、音乐、自选文件夹，标签，改过的设置，一个下到一半的任务），新版打开：素材、标签、设置都在，缩略图和文件都能显示，没下完的任务接着下完。
    新版写过以后旧版命令行照样能读、能加标签、能下载；但旧版命令行一下载就会把 `queue.json` 换成它自己的任务（新版暂停着的任务从列表里没了，下到一半的文件还在）。
    旧版在设置里改任何一项会按旧的字段重写 `settings.json`，新版才有的几项（自动更新、代理、读浏览器登录状态）回到默认（读旧版代码得出，旧版桌面端和正式版标识相同，没运行）。
  - 插件回归（Chrome for Testing 无界面 + 测试版）：带登录状态 10/10、录直播 11/11、下载 6/8、面板 9/10；没过的三项都是「窗口从隐藏变成显示」——测试版故意不显示窗口，按接口核对过跳到哪一页、选中哪一条。
- 几百个网站实测（第一轮 682 条链接、251 个网站，一条海外的移动网络）：「公开、无 DRM、Captae 声称支持」的 204 条，第一次就成功 157 条（77.0%）；
  修完 19 类问题后按同样算法估算 165 条（80.9%），失败里「未知」从 20.1% 降到 0.2%，YouTube 公开链接 19/19（修完只跑了一轮）。
  还失败的 39 条：附带的 yt-dlp 跟不上网站改版 21 条（界面引导用浏览器插件）、要人机验证 9 条、这个网络和网站当时的状态 9 条（限流、地区限制、海外限速）；Captae 自己的问题在这 204 条里没有剩下的。
  离计划的验收标准（第一次就成功 ≥ 95%、YouTube 连测 3 轮 ≥ 98%）还差，见下面「等决定的事」。
- 多语言（演示构建，无界面 Chrome）：中文界面和改之前逐页对比（38 个页面和状态），除了新加的「通用 › 语言」一行、插件面板「拖进 Applications」那句，一字不差；
  8 种语言都没有页面报错，比中文多出来的截断逐个修了（剩下的是读屏用的隐藏文字和本来就省略的长网址）。换语言时设置弹窗不重播进场动画、焦点留在语言那一栏、倒计时圆环按剩下的时间接着走（逐帧核对过）。
  插件网页部件在假 chrome 接口上中英文各走了 33 个状态；命令行用 `CAPTAE_LANG=en` 和中文各跑过一遍。
- 插件：计划里的 11 项在 Chrome for Testing + 测试宿主上逐项实测通过，集成那一轮又回归了 9 轮（B 站开着登录状态真的下完 480p）；后台逻辑另有用假 chrome 接口跑真代码的测试。
- 登录窗口：在开发版真窗口里测过 B 站、X、YouTube、本机测试网站（用假的登录 cookie，没有登录任何真账号）：判断登录成功、关窗、重试、退出、清除、网站那块调不了 Captae 的命令、拦截规则。
- 录直播：本机的直播 HLS、yt-dlp 能认的直播流、电台流三条路都录过、停止并保存过，YouTube 真直播录过一次。

## 没做完、做不了的

- **真窗口里的检查没做完**：最后几轮测试时屏幕一直锁着，真窗口截图没拍成。磨砂玻璃在 WKWebView 里的样子（菜单、右键菜单、小弹层、多选工具条，底下有内容在动时）、
  状态互换 4px 模糊在 120Hz 屏上的观感、素材库用真文件时缩略图淡入、提示条浮在设置弹窗上，要在真窗口里看。无界面浏览器（Playwright 的 WebKit）的截图不画 `backdrop-filter`，代替不了。
- **给真人测试版之前要请人做的**：在登录窗口里登录 YouTube、B 站、X 各一次，下一个要登录的视频（看 Google 在密码那一步拦不拦内嵌窗口）；设置里打开「也读取浏览器里的登录状态」试 Chrome、Safari；
  在自己的浏览器里装插件走一遍。出测试版前想好怎么不碰正在用的 Captae 的数据（备份数据目录，或者用单独的标识）。
- **网站实测**：第二轮全量回归和 YouTube 连测 3 轮还没跑（等定在什么网络下测）。
- **多语言没在真窗口里看过**：换语言在 WKWebView 里的样子、macOS 菜单栏跟着换（只有单元测试）、`CFBundleLocalizations` 让文件选择窗口用对语言，要装上新版才看得到。
- 多语言的小缺口：后端已经生成的文字（下载记录、错误说法、任务标题、通知）按生成那一刻的语言，换语言以后旧的不变；换语言时正显示的提示条会消失（界面整个重新挂一次）；
  macOS 菜单栏里系统自己加的几项（开始听写、表情与符号）跟系统给 Captae 选的语言，在 Captae 里另选语言时不跟着换。手机端（`apps/ios`、`apps/android`）的界面文字不在这次范围里。
- 自己从源码打、没有 Developer ID 证书的包没有公证：第一次打开要到「系统设置 › 隐私与安全性」点「仍要打开」。正式发布的包签名、公证见上面「打包」。
- macOS 只打了 Apple Silicon 的包，Intel Mac 没做。Windows、Linux 见上面「Windows / Linux 版」。Firefox 不做。
- 附带的 aria2c 由 `scripts/fetch-sidecars.sh` 从官方源码包编（和 Linux 版同一组源码包，按 macOS 12.0 编，需要 `brew install pkg-config`）；0.3.0 及以前拷的是 Homebrew 版，只能在 macOS 26 以上运行（issue #3）。ffmpeg 来自 ffmpeg.martin-riedl.de（带 libass；Homebrew 的 ffmpeg 没有 libass）。
- GPL 源码（2026-11-26 定）：每个版本的 Release 页附上 FFmpeg、aria2、yt-dlp 对应版本的源码包，`licenses/README.md` 里「三年内可索取」的书面承诺也保留，兜底 FFmpeg 静态链接的各个库。
- 打赏入口没加。CI 在 `.github/workflows/`：`ci.yml`（核心库测试、界面类型检查、词表、插件面板产物）、`release-winlinux.yml`（手动运行，打 Windows / Linux 包并挂到 Release）、`cla.yml`（贡献者协议）。
- 直播还没开始时（`live_upcoming`）只给出开始时间，没有「开始后自动下载」。
- **抖音视频由桌面端在看不见的网页里读**（2026-11-28，做法见 DESIGN 4.8）：yt-dlp 2026.11.23 的抖音提取器读不了（抖音要网页自己算的签名参数，不带就 403，cookies 多新都一样），
  测试者遇到的「去验证」点「完成」以后照样失败就是这个原因。现在桌面端静音打开视频页、接住网页自己请求到的详情，再交给 yt-dlp 下。macOS 上实测：测试者那条短链、另一个视频，
  同时加、指定和不指定清晰度、本机控制接口读清晰度都通（1080p h264 + aac）。抖音有时拦下网页自己的请求（「Sign Invalid」），会自动重开，3 次都不行才报「要验证」。
  没有桌面端的地方还是读不了：命令行 `captae probe` / `download --sample`、桌面端没开时 MCP 和插件宿主自己读。Windows、Linux 只过了编译，没在真系统上跑。
  以后 yt-dlp 自己修好了抖音，可以去掉 `ytdlp::probe_url` 开头那一句，回到 yt-dlp。
- 微信视频号暂不支持（yt-dlp 没有，视频还有加密）；图片帖（小红书图文、抖音图集、Flickr……）桌面端不下，提示用插件在网页里下。Archive.org 借阅制条目、X 敏感内容推文报「没有视频」（分不清）。
- 插件里「电脑上还没有 Captae」的卡片和面板有「下载 Captae」按钮，打开 GitHub 上最新的 Release。插件没上架商店（Chrome 网上应用店不允许能下载 YouTube 的插件）。
- 系统开了 PAC 自动代理时按直连处理（三个系统都是）。
- 直链下载在服务器不回 Content-Length 时，队列里的大小先显示 0，下起来后才更新。素材库「移到废纸篓」是 6 秒后才真的移（这 6 秒里退出 Captae，文件不动）。
- AI 助手看不到 cookie，但它发起的下载交给桌面端时，和其他任务一样会用 Captae 里登录过的网站的登录状态（设置和上手引导里也是这么写的）。
- 录直播的原始数据保留 7 天：AI 助手在桌面端没开时让 MCP 自己录、录到一半 MCP 进程被关掉，yt-dlp 的中间目录（保存位置下的 `.captae-tmp/…`）没有人记下，不会被自动删（M3U8 引擎的在数据目录里，按名字照样会删）。
  第三轮测试版录的直播在素材库里没有 `live` 标记，照旧算「下载过了」（9 月版不能录直播，用户的数据里没有这种）。
- 命令行把下载交给桌面端、桌面端中途退出时，命令行报的是网络库的原文（`error sending request for url …`），还没换成一句中文说法。
- 旧界面存在 WebKit 本地存储里的小偏好（上手引导看过了、上手清单、侧栏收起），新界面第一次打开时会搬过来（`lib/prefs.ts`）。键名对过：9 月的 0.1.0（提交 ba4b70e）存的是
  `captae2:obSeen`、`captae2:ob`、`captae2:sideOff`，和迁移的一致；真的搬没搬过来要装上新版才看得到（测试版的标识不同、存储也不同）。

## 等决定的事

- 附带的 yt-dlp 已经读不了的网站算不算进「声称支持」的分母（不算的话维护一个「已知读不了」的名单，读取前直接引导用插件）。
  2026-11-26 定：第一次就成功 95% 不拦公开发布，作为以后的目标。
- 图片帖要不要加下载引擎支持（gallery-dl 是 GPL，要单独核对能不能随包分发），还是一直靠插件。
- 下一轮网站回归在什么网络下测（这一轮用的海外移动网络，Vimeo 等被运营商劫持、不少网站有地区限制）。
- 安全扫描：2026-10 那次扫的是 9 月版代码（ba4b70e），现在的代码还没重扫（维护者说以后再跑）。

## 公开发布（2026-11-26 定）

- 原来的私有仓库改名 `sol1560/Captae-archive` 原样保留（含 `devin/*`、`wip/*` 分支和两个 PR）；公开的 `sol1560/Captae` 只有一个干净的首个提交（旧提交的 LICENSE 是 MIT，不公开）。
- 三个平台一起发：macOS 本机打包、签名、公证；Windows、Linux 用 `release-winlinux.yml` 在 GitHub 的机器上打，检查脚本过了才挂到 Release，安装包不签名（README 写明）。
- 翻译先发 AI 翻的版本，README 写明欢迎纠正。
- 用真账号在登录窗口里登录 YouTube、B 站、X 只能维护者自己做，还没做（见上面「给真人测试版之前要请人做的」）。
- 2026-11-27 发布了 v0.2.0：https://github.com/sol1560/Captae/releases/tag/v0.2.0 （dmg、Windows 安装程序、deb、AppImage、4 个 GPL 源码包、SHA256SUMS.txt）。
  三个平台的检查脚本都通过（Windows 两条提醒是没签名）；CI 通过。
- 2026-11-28 发布了 v0.3.0：https://github.com/sol1560/Captae/releases/tag/v0.3.0 （dmg、Windows 安装程序、deb、AppImage，四个平台的应用内更新包和 `.sig`、`latest.json`，
  4 个 GPL 源码包（附带程序版本没变，沿用 0.2.0 的）、SHA256SUMS.txt）。这一版合进了原生下载按钮、存网页和复刻整站、素材库分类、应用内更新，各自发版前独立审查过、问题修完；
  三个平台的检查脚本都通过（Windows 两条提醒是没签名），CI 通过，`release-sign-updates.sh` 先 `--no-upload` 演练再上传。发版过程记在维护者本机 `work/release-0.3.0/PLAN.md`。
  0.3.0 是第一个带应用内更新的版本：0.2.0 的用户要手动装一次，从 0.3.0 起靠 `keys/updater.key` 签的更新包自己更新（钥匙丢了就再也发不出能装上的更新）。
- 0.3.0 以后、还没发版的（2026-11-29）：macOS 版附带的 aria2c 改成从源码编（issue #3：0.3.0 带的 Homebrew 版只能在 macOS 26 以上运行，15.7.8 上一启动就报 `Symbol not found: _pipe2`）；
  Info.plist 的最低系统从 Tauri 默认的 10.13 改成 12.0（附带的 ffmpeg、deno 本来就要求 12.0）。发下一版时注意：macOS 11 上装着 0.3.0 的人收到应用内更新以后会打不开
  （更新不看系统版本），Release 说明里写一句；aria2 静态链接的库和 Linux 版是同一组，源码地址写在 `licenses/aria2/SOURCE.md`，源码包照旧只附 aria2 本身。
- 2026-11-30 发布了 v0.4.0：https://github.com/sol1560/Captae/releases/tag/v0.4.0 （标签指向 76784d4；dmg、Windows 安装程序、deb、AppImage，四个平台的更新包和 `.sig`、`latest.json`，
  4 个 GPL 源码包（附带程序版本没变，沿用 0.2.0 / 0.3.0 的）、SHA256SUMS.txt，共 15 个文件）。macOS 包用 76784d4 本机打的（公证 0 条提醒、check-bundle 全过），
  Windows / Linux 是 release-winlinux.yml 46388813227 按标签打的（检查都过，Windows 两条提醒是没签名）；`release-sign-updates.sh v0.4.0 --run 46388813227` 先 `--no-upload` 演练再上传，
  三个安装包和 CI 日志的 SHA256 对上、四个签名核对过、SHA256SUMS.txt 和本机逐个核对过。发布说明写了 macOS 11 上装着 0.3.0 的先别更新（最低系统改成 12）。
  测试和修复见上面「0.4.0 发版前的测试和修复」，过程记在维护者本机 `work/release-0.4.0/PLAN.md`。候选分支 `rc/0.4.0` 用完删了。
  发布后 Devin 三台从 0.3.0 真的走了一次应用内更新到 0.4.0（Windows NSIS、Linux AppImage、macOS）：都过；在下的任务接着下（Windows、macOS 测到）、插件跟着换（Windows、macOS 自己跟上，Linux 手动点了刷新，见上面「待查」）。
- 2026-12-03 发布了 v0.5.0（GitHub 记 2026-12-02T18:21:56Z）：https://github.com/sol1560/Captae/releases/tag/v0.5.0 （标签指向 9bea488；dmg、Windows 安装程序、deb、AppImage，四个平台的更新包和 `.sig`、`latest.json`，
  4 个 GPL 源码包（附带程序版本没变，沿用 0.4.0 的）、SHA256SUMS.txt，共 15 个文件）。macOS 包用 9bea488 本机打的（公证 0 条提醒、check-bundle 全过），
  Windows / Linux 是 release-winlinux.yml 46934268723 按标签打的（检查都过，Windows 两条提醒是没签名）；`release-sign-updates.sh v0.5.0 --run 46934268723` 先 `--no-upload` 演练再上传，
  三个安装包和 CI 日志的 SHA256 对上、四个签名核对过、SHA256SUMS.txt 和本机 14 个文件逐个核对过。合进了 PR #7、#9；issue #8 推送合并时没被「Closes #8」自动关，留给维护者决定。
  测试和修复见上面「0.5.0 发版前的测试和修复」，过程记在维护者本机 `work/release-0.5.0/PLAN.md`。候选分支 `rc/0.5.0`、`test/sdown-b1-b7` 用完删了。
  发布后 Devin 三台从 0.4.0 真的走了一次应用内更新到 0.5.0（证据在 `work/release-0.5.0/devin/ev-update-*`）：自己查到新版、后台下好、「重新打开」装上、「已更新到 0.5.0」只弹一次、关于页 0.5.0，三台都过；
  Windows 安装程序静默装完，没有文件占用。更新时在下的任务接着下：Windows（16% 时更新，没点继续就接着下完）、macOS（41%）测到，Linux 那次更新前就快下完了，没测到（Linux 重开接着下在发版前测过）。
  插件跟着换：Windows 约 2 分钟扩展页就是 0.5.0；macOS、Linux 那两台 Chrome 加不上解压的插件（Linux 连最小的测试插件都加不上），只核到插件文件换成了 0.5.0。
  看到但不改的小地方（以前就这样）：`captae --version` 不认（`captae help` 第一行是版本）；超过 1 GiB 的直链下载中总大小按 aria2 的读数算，aria2 只给一位小数（1.1GiB），比真实大小少几个百分点，下完写真实大小。
- 以后在本地分支 `public-main` 上开发（跟踪公开仓库的 `main`）。旧历史在本地 `round3` 等分支和远端 `archive`（`Captae-archive`），不要推到公开仓库。
- 发新版：先写这一版的更新说明 `apps/desktop/release-notes/<版本>.json`（8 种语言，应用里更新前后都显示它，发版脚本没有它就停）→ 改四处版本号 → macOS 用 `scripts/build-release.sh`（也打出应用内更新用的 `.app.tar.gz` 和签名）→ 推标签、建草稿 Release 传 dmg 和源码包 → 手动运行 `release-winlinux.yml`（填标签、勾上传）
  → `scripts/release-sign-updates.sh <标签>`（签 Windows / Linux 的更新签名、生成 `latest.json`、补 `SHA256SUMS.txt`，见 DESIGN 15.6）→ 发布。点「发布」那一刻，装着 0.3.0 以后版本的用户就会收到更新。

## 应用内更新（2026-11-28，0.3.0 起）

- Captae 能在应用里更新自己（macOS、Windows、Linux 的 deb 和 AppImage）：Tauri 官方更新插件，更新地址是 GitHub 上最新 Release 的 `latest.json`，minisign 签名，
  签名里带版本号。做法、界面、发版、测试见 `docs/DESIGN.md` 第 15 节，计划和实测记录在维护者本机 `work/updater/`。
- 跟着做的：tauri 升到 2.12（插件要求）；浏览器插件和宿主跟着 Captae 换版本；AppImage 的插件文件夹拷到数据目录；自带的 yt-dlp 比自动更新装的新时用自带的。
- 签名私钥 `keys/updater.key`（`keys/` 不进仓库），密码在维护者的钥匙串里（服务名「Captae updater signing key」）。**私钥丢了，已经装上的 Captae 再也收不到更新**，要另外备份。
- 0.2.0 没有这个功能：0.2.0 的用户要手动下载一次 0.3.0（README 写明）。
- Devin 三台真机实测（2026-11-28）查出、修了的：Windows 安装钩子一个进程都没结束（安装程序是 32 位的，32 位 PowerShell 读不到 64 位进程的路径），浏览器拉起的插件宿主占着 captae.exe，
  更新装不上；captae.exe 文件属性里没有版本号；点「重新打开」时在下的任务新版里没接着下（Windows 被记成失败，各平台的任务号重新打开后对不上）；
  macOS 更新后新窗口不到前台；deb 在密码框点取消照样装上；AppImage 随带的系统库清单没跟着 Tauri 2.12 重新生成。做法见 DESIGN 14.7、15.2，记录在 `work/updater/PROGRESS.md`。

## 许可证和商业模式（已定）

- Captae 自己的代码用 AGPL-3.0-or-later，见 `LICENSE`（2026-11-26 从 MIT 改过来）。路线图：GitHub 上达到 5000 个 star 开始逐步切换到 MIT，达到 1 万个开始切换到 Unlicense；
  这是长期投入，要重写很多底层的东西（从 GPL / AGPL 项目拿来的只能重写；外部贡献者提 PR 前要先同意 `CONTRIBUTING.md` 里的贡献者协议，允许以后改用更宽松的开源许可证），做法见 `docs/LICENSING.md`「许可证路线图」。界面只用开源的部分：affectUI 免费组件（MIT）、HeroUI 开源版（用到时再加）、Sonner、React Bits 和 BoardUI 的免费部分；付费库只参考，代码不进仓库。
  课程（《Animations on the Web》）只用数值，练习和演示代码不进仓库。
- yt-dlp、ffmpeg、aria2 都只作为子进程调用，GPL 不会传染到 Captae 自己的代码上；安装包里附带它们的二进制，所以附上许可证原文和源码获取方式（`licenses/`、`THIRD_PARTY_NOTICES.md`）。
- 插件没有复制猫抓（cat-catch，GPL-3.0）的代码，以后也不拷（拷进来那一块就换不成 MIT）。cobalt 的代码和名字都没有用。
- 2026-09-26 定的：开源，完全免费，只挂打赏（Buy Me a Coffee 之类）。依据和引用在 `docs/LICENSING.md`。
