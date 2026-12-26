# 商店与 README 图片模板（定稿方向 d1「纸白 · 精排」）

一句话：暖白纸底、近黑字、一抹松针绿；页头一栏左对齐，真实截图占画面主体，标注只用 1px 细线和一行小字。

2026-10-24 从三个备选方向里选定 d1（备选和当时的渲染图留在 `assets/proposals/`，对比见 `assets/proposals/compare.png`），这一目录就是原来的 `assets/templates-d1-paper/`。渲染命令（在仓库根目录运行）：

```bash
node scripts/store/render-assets.mjs            # 全部模板，输出到 assets/store/、assets/readme/
node scripts/store/render-assets.mjs --list     # 只列模板、尺寸和输出路径
node scripts/store/render-assets.mjs --locale all --only readme-hero,readme-reading,readme-hero-mobile,readme-reading-mobile  # 四语 README 正文配图
```

图标：纸白底板上的图标用 `.plate > .icon`，由 `base.css` 用绝对定位 + translate 居中。`.icon` 故意比底板大（图标母版四周有透明边），溢出的 grid / flex 子项用 `place-items:center` 不会居中，会偏向右下（d1 提案图里小宣传图偏了 4px，顶部宣传图偏了 1px），所以别改回 grid 居中。

## 配色

| 色值 | 角色 | OKLCH（L / C） | 对纸底对比度 |
|---|---|---|---|
| `#F4F3EF` | 纸底，所有画面的底色 | 0.964 / 0.005 | — |
| `#1D2320` | 墨色：标题、产品名、正文强调 | 0.249 / 0.010 | 14.4 : 1 |
| `#565C58` | 次级文字：副标题、说明 | 0.468 / 0.010 | 6.2 : 1 |
| `#686C68` | 次要说明：“同一个触发网址”、原理图里的小字 | 0.551 / 0.008 | 4.8 : 1 |
| `#D7D4CB` | 1px 分隔线 | 0.870 / 0.013 | — |
| `#507665` | 唯一强调色（图标左格同色） | 0.532 / 0.051 | 4.6 : 1（白字 5.1 : 1） |
| `#3E5D50` | 松针绿文字 | 0.450 / 0.042 | 6.6 : 1 |

强调色全套只有三种用法：

1. `#507665` 的 1px 线框或箭头（截图上的标注框、拖拽路径、两块截图之间和原理图栏间的箭头）；
2. `#3E5D50` 的文字（截图上方的“① 输入 / ② 回车后”、原理图编号、`_ss` 参数，`_ss` 底下另有 12% 的浅绿底）；
3. 实心 `#507665` 色块，只用在小宣传图左格和顶部宣传图左栏（字反白）。

截图外框：1px `rgba(29,35,32,.13)` 描边，加一层 `0 4px 12px rgba(29,35,32,.06)` 的淡投影，全套一致。没有渐变、发光和紫色、橙色；图标右格的暖雾灰 `#8C8881` 只出现在图标里。

## 字体与字号

只用一个字族：Sarasa UI SC（更纱黑体 UI，拉丁部分是 Inter，中文部分是思源黑体），代码用 Sarasa Fixed SC。字体按字族名经 fontconfig 解析（`fc-match "Sarasa UI SC"`），不写文件路径，也不从网络加载。

字体栈只写 `"Sarasa UI SC", sans-serif`，不再列 Noto 等后备字体：本机没有 Noto Sans CJK SC，换字体会改变字宽和折行，所以不让它悄悄退回。每个模板都加载 `fonts.js`，它在截图前（`window.beforeCapture`）比较字宽，确认 Sarasa UI SC 和 Sarasa Fixed SC 都在；缺任何一个，这张图就报“缺少字体”渲染失败，`render-assets.mjs` 以非零码退出。换机器渲染前先装更纱黑体，用 `fc-match "Sarasa UI SC"` 确认。

| 位置 | 字号 / 行高 | 字重 |
|---|---|---|
| 商店截图标题 | 40 / 48 | 600 |
| 商店截图副标题（标题正下方一行） | 20 / 28 | 400 |
| 截图上方标注（① 输入 等） | 13 / 16 | 600 |
| 截图 5 两行说明 | 20、16 | 600、400 |
| 顶部宣传图标题 | 54 / 68 | 600 |
| 顶部宣传图产品名、说明 | 26、21 | 600、400 |
| 小宣传图产品名、标签 | 46 / 44、22 | 700、600 |
| README 桌面版（CSS 尺寸，2 倍输出） | 21、22 | 600 |
| README 窄屏版（CSS 尺寸，3 倍输出） | 20、17 | 600 |
| README 原理图（CSS 尺寸，2 倍输出） | 16、14、13、11.5 | 600、400 |

## 版式

- 商店截图（1280×800）：页头一栏，标题和副标题都左对齐 x=48，副标题在标题正下方；截图上缘统一在 y=148，左右边距 48，全部向下出血。出血的切口都落在两行字之间的空白里，或者正好是窗口下沿（截图 2、3 的四块截图高 652 恰好等于整窗高 1500 × 0.435），不切半行字。各图的切口行号写在模板注释里。
- 截图 1：整窗，左右各裁掉 8px 窗口边，缩放 0.497，分屏中缝落在画布中线 640。
- 截图 2、3：同一套版式。左 432 宽是操作的那一刻（地址栏下拉 / 拖拽中），右 704 宽是结果分屏（DuckDuckGo 整个窗格加 Bing 的 logo 和搜索框），两块缩放相同（0.435），中间 48 的间距里一条 1px 箭头。截图上方的边距里用 13px 松针绿字写“① 输入 / ② 回车后”“① 拖到标签栏 / ② 松手后”，左缘对齐各自的截图，不压在截图上。截图 3 左块里另有 1px 细框（选中的文字、标签栏上的拖拽影像）和一条细拖拽路径。
- 截图 4：只放设置页“搜索引擎”一张卡片，缩放 0.819，五个预置引擎都能读清；去掉了原来压在上面的“添加到 Chrome”卡片（一张图只讲一件事，触发网址留给截图 5 和原理图）。
- 截图 5：顶部一条“同一个触发网址”，下面上下两行对照，左栏 48–280 写说明，截图从 312 起。两张截图缩放相同（0.39）：上面是分屏两个窗格的上部，下面是普通 DuckDuckGo 结果页、向下出血；下图只有上图一半宽，正好是“一个引擎”和“两个引擎”的差别。
- 小宣传图（440×280）：像图标一样分两格，左格松针绿放图标，右格纸白放产品名和“双引擎分屏搜索”。缩到 220×140 时图标、名字和标签都能认出。
- 顶部宣传图（1400×560）：左栏 0–480 铺松针绿，品牌、两行标题、一行说明都反白；图标放在纸白圆角底板上（图标左格也是松针绿）。右侧整窗截图 528–1352，左右窗框完整、右边距 48，下沿正好落在画布底边。
- README 桌面版两张图共用 `readme.css`，画布 880×344，输出 1760×688。顶部 70px 放标注，浏览器左右各留 20px，保留原生分屏中缝，底边落在原图 y=783 的行间。四语固定取 `raw/en/` 英文实拍，搜索词和引擎名沿用实景，选词与结果标注按语言翻译。
- `readme-hero` 用 `omnibox-result-split.png`，从同一搜索词分别指向 DuckDuckGo 和 Bing。`readme-reading` 用 `reading.png`，在标注中放大原文选区（269,420,165,37），箭头指向查询结果。
- 窄屏版共用 `readme-mobile.css`，画布宽 360px，左右各留 12px。搜索对比保留上方的分屏全貌，下方分别截取 DuckDuckGo 的结果标题和 Bing 的摘要。边读边查截取原文选区及 Bing 的结果标题。两个小方格中，绿色一格指示原窗口中的位置。
- 四语 README 用 `<picture>` 在视口宽度不超过 640px 时选择 `-mobile.png`，其余显示桌面版。点图可看桌面版。整段用 `<p>` 包住，以免 GitHub 把分行的 `<source>` 和 `<img>` 拆开。
- README 原理图（留档，正文未引用）：三栏等宽 229、栏间距 72；每栏顶上一条 1px 墨线，编号是松针绿数字（这里确实是先后顺序）；栏间是一行 4 字标注（拼出网址 / 扩展接管）加 1px 箭头；每栏只有一行说明，三栏说明在同一条线上；第 3 栏只取 DuckDuckGo 窗格和 Bing 页头；底部通栏一句降级说明。

## 待定

- CWS 对截图的建议是“直角、无留白（满版）”。这套方向是纸底留边的排法，截图本身没有满版；如果要严格照建议，需要另做一版让真实截图铺满 1280×800。
- 截图 2、3 的结果分屏只显示到 Bing 窗格的 logo 和搜索框，Bing 一侧的正文被块的右缘截掉；要两侧都完整，就得把整窗缩到约 0.29，字会读不清。
- `assets/raw/` 里地址栏和拖拽两组的结果截图（`omnibox-*.png`、`drag-result-split.png`）2026-10-28 已用预置的 DuckDuckGo ｜ Bing 重拍；其余中文截图没有重拍（宣传截图暂时只做英文）。
- 共用截图里设置页标签仍是 Chrome 生成的灰底“S”图标（`assets/raw/` 拍摄时还没有正式图标）；`assets/raw/en/` 已是正式图标，见 `docs/store/assets-spec.md` 第 1、4 节。

## 多语言（i18n/）

画面里所有要翻译的文字都在 `i18n/<locale>.json`（`zh_CN` 是源语言，另有 `en`、`zh_TW`、`es`，与扩展 v0.2 的 `_locales` 同名）。模板里只留不翻译的东西：产品名 Split Search、引擎名、网址、步骤编号。

- 文件格式：平铺的 `{ "键": "文字" }`，键按图分组（`small.*`、`marquee.*`、`reading.*`、`how.*`、`shot1.*`…`shot5.*`）。所有语言的键集合必须与 `zh_CN.json` 完全相同，`test/store-i18n.test.js` 会检查，模板里用到的 `data-t` 键也必须都在 `zh_CN.json` 里。
- 模板写法：`<h1 data-t="shot1.title"></h1>`，渲染时整段换成文字（纯文本，不解析 HTML）。要和不翻译的部分并排时，把 `data-t` 放在单独的 `<span>` 上，例如 `<h2><b>1</b><span data-t="how.step1"></span></h2>`。
- 换行：值里写 `\n`，渲染时变成 `<br>`（例如 `marquee.title` 的 `"一次搜索，\n两个引擎对比"`）。不要在值里写 `<br>`，会原样显示。
- 字体：`base.css` 按 `<html lang>` 选字族，zh-CN / en / es 用 Sarasa UI SC，zh-TW 用 Sarasa UI TC；`fonts.js` 检查当前语言要用的字族。
- 微调：需要按语言改字号、字距、折行时，建 `i18n/<locale>.css`（有就自动加载），规则用 `:lang()` 限定，例如 `:root:lang(es) .head h1 { font-size: 36px; }`。
- 截图：`assets/raw/<locale>/` 里有同名截图时，这个语言改用它（目前只有 `en`，宣传截图暂时只做英文）。英文截图里选区、拖拽落点、裁切下沿和 `_ss` 网址与中文版不同，模板在对应元素上写 `data-crop-en`、`data-box-en`、`data-d-en`（svg.ann 的路径）、`data-text-en`（文字），`crop.js` 按 `<html data-raw>` 选用，没有就用默认值。
- 检查：渲染时缺键直接报错（不会退回中文）；文字超出所在块、定位容器或画布也报错；会自动折行的元素带 `data-lines="n"`，译文折成超过 n 行同样报错。命令以非零码退出。

```bash
node scripts/store/render-assets.mjs --locale zh_CN   # 默认；store → assets/store/zh_CN/，README → assets/readme/
node scripts/store/render-assets.mjs --locale en      # store → assets/store/en/，README → assets/readme/en/
node scripts/store/render-assets.mjs --locale zh_TW
node scripts/store/render-assets.mjs --locale es
node scripts/store/render-assets.mjs --locale all     # i18n/ 里有 json 的全部语言
```

小宣传图和顶部宣传图在 CWS 不能按语言区分，但这里每种语言都会出一张，上传哪一张提交时再定（见 `docs/store/assets-spec.md`）。
