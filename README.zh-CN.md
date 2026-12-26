# <img src="src/icons/icon-128.png" width="40" height="40" align="top" alt=""> Split Search

[English](README.md) | **简体中文** | [繁體中文](README.zh-TW.md) | [Español](README.es.md)

在 Chrome 拆分视图中对比两个搜索引擎的结果，或在网页旁边查词、搜图。

**[安装扩展](https://chromewebstore.google.com/detail/Split%20Search/ebefmgpipceocigodihbbbhdiagmjdak "Chrome 应用商店")**（Chrome&nbsp;155+）

<p>
  <a href="assets/readme/hero.png">
    <picture>
      <source media="(max-width: 640px)" srcset="assets/readme/hero-mobile.png">
      <img src="assets/readme/hero.png" alt="搜索 rust ownership，左侧是 DuckDuckGo，右侧是 Bing">
    </picture>
  </a>
</p>

## 装好就能用

**对比结果**　打开 [DuckDuckGo 搜索结果](https://duckduckgo.com/?q=rust+ownership)，点工具栏上的 **Split Search**，选 **Bing**。再点图标或用自设快捷键就能换右侧引擎。

**边读边查**　选中 [Rust 词条](https://en.wikipedia.org/wiki/Rust_(programming_language))里的 **Graydon Hoare**，右键选“在拆分视图中用 Bing 搜索…”。有独立网址的图片也能右键搜图。

<p>
  <a href="assets/readme/reading.png">
    <picture>
      <source media="(max-width: 640px)" srcset="assets/readme/reading-mobile.png">
      <img src="assets/readme/reading.png" alt="左侧的维基百科原文中选中了 Graydon Hoare，右侧显示 Bing 搜索结果">
    </picture>
  </a>
</p>

## 从地址栏搜索

用**快捷字词**切换搜索组合，保留原来的默认搜索引擎。把组合**设为默认选项**后，直接输入搜索词或把文字拖到标签栏也能分屏，但地址栏将不再显示搜索联想。

你可以添加自定义引擎。使用扩展的默认组合时，还能按关键词或文字种类（如日文假名、韩文）自动切换右侧引擎。

<details>
<summary>设置搜索组合和快捷字词</summary>

1. 在扩展设置的“搜索组合”中选好左右引擎，按提示给左侧引擎授权。
2. 到“添加到 Chrome”复制组合网址，点“打开 Chrome 搜索设置”。
3. 在“网站搜索”旁点“添加”，填写名称和快捷字词（如 `gb`），把组合网址粘贴到“网址格式”栏，点“添加”。
4. 在地址栏输入 `gb`，按 Tab，再输入搜索词。要设为默认搜索，打开这条网站搜索的 ⋮ 菜单，选“设为默认选项”。

在无痕式窗口、未启用扩展的其他设备上，或左侧引擎尚未授权时，组合网址只会打开左侧的搜索结果。

</details>

## 隐私

搜索词、所选文字和图片网址只发给你选择的搜索引擎。Split Search 没有服务器，不含统计或广告。[隐私政策](https://pine2d.github.io/split-search/privacy.zh-CN.html)

<details>
<summary>扩展会读取和保存什么？</summary>

扩展会在本地读取组合网址。点工具栏图标时，扩展还会读取当前标签页网址。两种网址都不保存。只有选择扩展的右键菜单项时，才会读取所选文字或图片网址。分屏查询记录只暂存在浏览器内存中，关闭浏览器即清空。

</details>

---

<details>
<summary>窗口较窄时怎么显示？关闭一侧会怎样？</summary>

窗口宽度不足 **960 像素**时，默认改用相邻标签页。第二个引擎在后台打开，右键查词或搜图则直接切到查询标签页。

“搜索组合”里的“关闭一侧时，同时关闭另一侧”默认关闭。开启后，只对本次浏览器会话中由 Split Search 打开的搜索分屏生效，点进链接后仍有效。右键查询和相邻标签页各自关闭。

启用这项设置后，如果刚取消拆分视图就关闭标签页，**另一侧仍可能一起关闭**。

</details>

<details>
<summary>用 ZIP 文件手动安装或更新</summary>

1. 从 [Releases](https://github.com/pine2D/split-search/releases/latest) 下载 `split-search-<版本>.zip` 并解压。
2. 打开 `chrome://extensions`，开启“开发者模式”，点“加载未打包的扩展程序”，选择解压后的文件夹。

更新时把新版解压到**原文件夹**，再点扩展卡片上的“重新加载”。换了文件夹，Chrome 会把它当作新扩展，原有设置无法沿用。

</details>
