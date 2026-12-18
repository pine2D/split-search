# Split Search

Chrome MV3 扩展：用户在地址栏搜索，或把文字拖到标签栏时，用两个自选搜索引擎打开 Chrome 拆分视图（Split view）。

- 设计文档（spec）：`docs/superpowers/specs/2026-10-23-split-search-design.md`
- 实现计划：`docs/superpowers/plans/2026-10-23-split-search-v0.1.md`

## 目标与方向

**目标（v0.1）**
- G1：地址栏输入关键词、拖拽文字到标签栏，都打开“默认组合”的原生分屏。
- G2：引擎可自定义（增删改、排序），用 URL 模板描述，`%s` 代表关键词。
- G3：可有多个组合，每个组合通过 Chrome 原生“网站搜索”绑定用户自己定的快捷字词。扩展不占用固定关键词。
- G4：设置页提供引导：生成可复制的触发网址，说明如何添加网站搜索、设为默认及副作用。
- G5：优雅降级。没装扩展或扩展没生效（同步到的其他设备、无痕窗口、扩展停用、未授权、引擎 Service Worker 接管导航）时，触发网址就是一次普通的左侧引擎搜索。

**非目标（v0.1 不做）**
- 三个及以上引擎同屏（API 不支持）。
- 无痕窗口内分屏（按 G5 降级）。
- 模式 B：默认引擎保持单一，只有拖拽才分屏。（已取消，任何版本都不做，2026-10-24 用户决定）
- `chrome.omnibox` 关键词和地址栏实时联想。
- 右键菜单、多语言、上架 Chrome 网上应用店（多语言与上架见 v0.2，快捷键见 v0.3，右键菜单见 v0.4，均已实现）。

**反目标（即使能用也算失败）**
- 破坏 Chrome 原生的拖拽搜索或地址栏行为，包括同步到的其他设备和无痕窗口。
- 劫持与本扩展无关的标签或新标签页。
- 使用 iframe，或修改任何网站的响应头。
- 申请 `<all_urls>` 或宽泛 host 权限、申请 `tabs` 权限、为以图搜图引擎申请 host 权限，或把查询词、选中文字、图片网址发给用户所选引擎以外的任何一方、写进 `storage.sync`（它们只进 `storage.session`）。（`web_accessible_resources` 的 `matches` 写 `<all_urls>` 不算权限申请。）
- 读取或保存页面网址、注入内容脚本。按功能分开：② 边读边查、⑧ 以图搜图不读、不存、不发 `pageUrl`/`frameUrl`；⑦ 补成分屏只在用户点工具栏图标时经 activeTab 读当前标签网址（识别结果页和关键词），不保存网址本身。不读页面里除选区和被右键图片网址以外的任何内容，不改动 Chrome 原生右键菜单项。
- 未经允许覆盖用户手动建的分屏里的页面，或用户正在读的网页（② ⑧ 的左侧是任意网页：只有记录确认是本扩展打开的那一侧才允许改写）。
- 任何界面都不提供把一次查询存成规则（“以后这类搜索都用 X”之类）：关键词规则里的词只来自用户在设置页亲手写的输入，弹窗只提供“换回”。

原 v0.1 目标和非目标仅描述当时范围。模式 B 永久取消，不再提议。已实现的后续版本以检出代码为准。任何实现或设计决策前先读[完整参考手册](docs/agent-reference.md)的「目标与方向」及对应章节。手册内路径均相对于仓库根。

## 硬约束（违反任一条视为缺陷）

- `manifest_version: 3`；`minimum_chrome_version: "155"`；`incognito: "not_allowed"`。
- `permissions` 只能是 `["activeTab", "contextMenus", "declarativeNetRequest", "storage"]`（字母序）。禁止 `tabs`，禁止必需的 `host_permissions`。
- `optional_host_permissions: ["https://*/*", "http://*/*"]`。运行时只为引擎的精确 origin（`<origin>/*`）申请。
- `web_accessible_resources: [{ "resources": ["go.html"], "matches": ["<all_urls>"], "use_dynamic_url": true }]`。
- manifest 里固定 `key`（公钥），不得修改：扩展 ID 只由它决定，改了 ID 就变，已有授权和 `storage.sync` 数据都会对不上。不保留私钥：私钥只在自签 `.crx` 时才用得上，本项目走“加载未打包的扩展程序”和 CWS 上传，都不需要。发布包里的 `key` 由 `npm run pack` 处理（去掉或换成商店公钥，见“命令”），源码里的不动。
- 无构建工具、无运行时依赖。`src/lib/` 不得引用 `chrome`。JS 单文件不超过 300 行（`test/` 下的测试文件不受此限）。
- 标记参数名为 `_ss`，值为 `<左id>,<右id>`，要兼容 `%2C`。引擎 id 必须匹配 `/^[a-z0-9-]{1,20}$/`，创建后不可修改；文字引擎与以图搜图引擎共用一个 id 命名空间。
- DNR 规则 id 固定为 `1`。`regexSubstitution` 写死为 `chrome-extension://<chrome.runtime.id>/go.html?u=\0`，不得使用 `runtime.getURL()`。
- 预置引擎（只写在代码里）：`google` Google `https://www.google.com/search?q=%s`；`bing` Bing `https://www.bing.com/search?q=%s`；`ddg` DuckDuckGo `https://duckduckgo.com/?q=%s`；`perplexity` Perplexity `https://www.perplexity.ai/search?q=%s`；`kagi` Kagi `https://kagi.com/search?q=%s`。默认组合为 `["google", "bing"]`。Perplexity 预置带 `leftDiscouraged: true`：它的 Service Worker（Workbox）接管所有 document 导航，DNR 的 main_frame 规则看不到，作左侧时退化为普通搜索（G5）；设置页的引擎列表、默认组合卡片和组合生成器都提示“建议只作右侧”。
- 以图搜图预置（只写在代码里，不能删除）：`lens` Google Lens `https://lens.google.com/uploadbyurl?url=%s`，缺省选用。以图搜图引擎不经过 DNR、不申请任何 host 权限，设置页不显示授权按钮。
- 用户界面文案一律写在 `src/_locales/<语言>/messages.json`（首期 `en`、`zh_CN`、`zh_TW`、`es`），代码和 HTML 里不得出现界面文字。页面经 `src/chrome/i18n.js` 的 `t()` 取文案（按设置页所选语言，默认跟随浏览器），SW 里的右键菜单标题同样经 `t()`；`chrome.i18n.getMessage` 只用于 manifest 的 `__MSG_…__`。`zh_CN` 是源文案，`default_locale` 是 `en`。新增或修改文案时 4 种语言的 key 必须同时补齐（`test/i18n-catalog.test.js` 检查）。唯一允许的 `fetch` 是读取扩展包内的 `_locales`。文案的术语、润色与翻译流程见“## 文案”。
- 日志（`console.info`/`console.error`）不得带标签网址、关键词、关键词规则命中的词、选中文字或图片网址；打印错误对象一律经 `lib/safe-error.js`（`test/log-wiring.test.js` 守着），不直接传 Chrome 的错误对象。
- `storage.local` 只存布尔值 `setupDone`（真实触发是否打开过一对搜索结果，只由 go.html 经 `chrome/setup-store.js` 写），不放查询词、网址或其他数据。`storage.session` 除分屏记录外还有 `setupTryTabs`（“试搜示例”打开的标签 id 数组，最多 50 个）和 `linked:<splitViewId>`（联动关闭许可，值为升序的两个标签 id）；这两类数据都不含网址或关键词。
- 颜色只在 `src/styles/tokens.css` 定义（浅色、深色两段），各界面样式表只用 `var(--…)`（`test/popup-css.test.js` 守着）；图标用 `ui/icons.js` 的内联 SVG，不用 Unicode 字符或 emoji（`test/ui-icons.test.js` 守着）。
- 不使用 iframe，不修改响应头。只有经过用户确认的“本扩展分屏”才允许被覆盖，而且只改写记录确认属于本扩展的那一侧。查询对只改写 `lookup` 一侧。判定归属只核对两侧记录与标签布局，不读取网址。记录缺失或失效时不得复用原分屏。调分屏 API 前窗口必须经 `splitWindowType` 判为 `normal`（读窗口带 `populate: true`）。
- 开发镜像目录：`/mnt/d/APP/Chrome-Extensions/split-search`。之后只用“重新加载”，不要移除后重装。

## 测试纪律

- `src/lib/` 新增逻辑先写 node 测试，再写实现。
- 涉及分屏、DNR、权限的行为，先跑 `npm run e2e`。v0.1 不做 Windows 冒烟（2026-10-24 用户决定跳过；`docs/acceptance-v0.1.md` 第 2 节保留作以后的参考）。WSL 里的 Google Chrome（v0.1 时是 155.0.8059.84，v0.3 起是 156.0.8078.47；v0.3 的事实只在 156 上实测过）经 WSLg 可以验证除“从外部 Windows 应用拖入”（T3b）以外的全部项目，包括真实拖拽、地址栏、右键、授权框；涉及 Windows 环境本身的问题仍以 Windows Chrome 为准。

## 端到端验收

- `npm run bench` 单独运行[本地搜索性能基准](docs/search-benchmark.md)，沿用以下隔离和恢复流程。计时期间不采集控制台，功能验收仍用 `npm run e2e`。
- 普通验证跑 `npm test`，限制并发可用 `node --test --test-concurrency=1`。涉及分屏、DNR 或授权，先读手册「端到端验收（scripts/e2e）」全文，按其前置条件、自动和人工分步要求执行。使用 Xephyr 引导式验收或 Xvfb 的 `npm run e2e -- --auto-only`。跳过、降级、未具备前置条件或真实失败须分别记录，不得以重试抹掉失败。
- 只用 `~/.cache/split-search-e2e/profile` 隔离目录，启用 `--disable-sync`，不登录 Chrome 账号。严禁读写用户 Chrome 配置及 Windows 配置。若测试目录在用先停下。核对实际加载的是本检出 `src/`，首次安装授权由人完成。未准备好时自动模式必须报错退出。临时切换扩展及修改存储、窗口、快捷键前做快照，退出前恢复，中断遗留由下次启动恢复。
- 直接启动 `/opt/google/chrome/google-chrome`，禁用包装器、不加 `--enable-automation`，正式版忽略 `--load-extension`。用进程级 `FONTCONFIG_FILE` 排除 9P 字体，不动系统字体。确认窗口、焦点、遮挡和落点才允许输入，无法确认就停止。宿主模式要求用户移开鼠标和触摸板。按手册限制现场重建次数。权限弹框不由 CDP 自动点击，使用独立窗口等待或退出。
- Kagi 步骤先核实登录状态，登录期间只查看已有标签的网址，禁止导航。报告、终端和向导页均须遮蔽 token、session、auth、key、code、*_token、*_abuse、exemption 和 Google /sorry/ 的 q 参数。控制台采集会保活 SW，回收后冷启动需另做 Windows 冒烟或手验。
- 命令和发布必须先核对手册「命令」的打包、版本、语言、权限、ZIP 文件集与冒烟清单。源码固定开发公钥，开发 ID 为 `alngkkgnobglnfbhcplhpaflcgfiajnj`。默认 `npm run pack` 仅从副本去除 key，拒绝用开发公钥打商店包。冒烟只操作一次性配置，核对 ID、权限、SW、文案和 DNR，关闭自身浏览器并清理。推送 v* 标签会发布无 key 的 GitHub Release，覆盖附件、推送或商店上传须另获授权。
- 商店信息（2026-10-25 首次提交 v0.2.0）：商店 ID `ebefmgpipceocigodihbbbhdiagmjdak`；商店公钥存在 `~/.config/split-search/cws-public-key.pem`（不进 git，丢了从 CWS 后台“软件包”页重新复制）。首次上传的包不带 key；之后每个版本都用 `npm run pack -- --store-key ~/.config/split-search/cws-public-key.pem --smoke`。

## 文案

适用于所有面向用户的文字：扩展界面（设置页、go.html 出错页）、README、商店详情与隐私政策（`docs/store/`）、宣传图文字（`assets/templates/i18n/*.json`）。v0.2 起支持 en、zh_CN、zh_TW、es（见 `docs/superpowers/specs/2026-10-24-i18n-design.md`），之前界面仍只有简体中文。

- 隐私政策有任何改动，`docs/privacy.md`、`docs/privacy.zh-CN.md`（GitHub Pages 托管副本）必须与 `docs/store/privacy.md` (f) 一起改。
- 术语用 Chrome 官方界面在该语言里的叫法（拆分视图/Split view、地址栏、标签栏、网站搜索、设为默认等），从 `/opt/google/chrome/locales/<语言>.pak` 或 Chrome 官方帮助页核实，不自造译名。
- 产品名所有语言都是 `Split Search`，不翻译、不加本地副标题。
- 写给真实用户看：只讲用户关心的关键点（能做什么、怎么设置、有什么限制、隐私），短句、精炼；不解释实现原理和设计取舍，不加“部分截图里的 X 就是这样来的”之类旁白。细节留给设置页的逐步说明和内部文档（2026-10-24 用户要求，商店详情、README 同样适用）。
- 每种语言按本语言的习惯写，去掉翻译腔和 AI 味，分别过一遍：
  - zh_CN：lieflat-less-ai-tone + humanizer-zh；
  - zh_TW：humanizer-zh，再按台湾用语审校（不得有简体字和大陆用语）；
  - en：humanizer；
  - es：content-l10n 做本地化质检（翻译腔、机器腔），再按母语标准审校（中性国际西语，用 tú）。
- 顺序：中文源文案先润色定稿 → 各语言按市场转写（不逐字直译）→ 每种语言单独润色一轮。改了中文源文案，其他语言跟着重做这一流程。
- 宣传图文字改完要重新出图（`node scripts/store/render-assets.mjs --locale <语言>`，`all` 为全部），渲染器会报出溢出和超行。目前只维护 `en` 的商店截图（2026-10-24 用户决定）：其他语言的图可以重渲，但不上传，`assets/store/zh_TW|es`、`assets/readme/es` 停在旧模板文案上属于有意为之（见 `docs/store/assets-spec.md` 第 4 节）。

## 提交

使用 git-commit skill（Conventional Commits）。提交作者与提交者统一使用 `pine2D <569091+pine2D@users.noreply.github.com>`，不使用真实邮箱。

提交前用 `git var GIT_AUTHOR_IDENT` 和 `git var GIT_COMMITTER_IDENT` 核对有效身份；已有正确配置时直接使用。若需命令级指定，也必须使用上述 noreply 身份，不为提交修改持久 Git 配置。

## 参考索引

[完整手册](docs/agent-reference.md) 保留全部细节。按章节标题检索，规则调整须同步更新两处。

- 行为和数据流见「开发与安装」「机制速览」「搜索分屏联动关闭」「目录与职责」。
- 上线、权限及浏览器测试见「硬约束」「命令」「测试纪律」「端到端验收（scripts/e2e）」。
- 本地化、评审、发布前复查「文案」「提交」「已知事实」。
