# <img src="src/icons/icon-128.png" width="40" height="40" align="top" alt=""> Split Search

**English** | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-TW.md) | [Español](README.es.md)

Compare results from two search engines in Chrome’s split view, or look up text and images while you read.

**[Install extension](https://chromewebstore.google.com/detail/Split%20Search/ebefmgpipceocigodihbbbhdiagmjdak "Chrome Web Store")** (Chrome&nbsp;155+)

<p>
  <a href="assets/readme/en/hero.png">
    <picture>
      <source media="(max-width: 640px)" srcset="assets/readme/en/hero-mobile.png">
      <img src="assets/readme/en/hero.png" alt="DuckDuckGo and Bing results for “rust ownership” side by side in Chrome">
    </picture>
  </a>
</p>

## Try it now

**Compare results.** Search [DuckDuckGo for rust ownership](https://duckduckgo.com/?q=rust+ownership). Click **Split Search** in the toolbar and choose **Bing**. Use the toolbar or a keyboard shortcut to switch the right-hand engine without retyping.

**Search as you read.** Select **Graydon Hoare** in the [Rust article](https://en.wikipedia.org/wiki/Rust_(programming_language)). Right-click and choose “Search Bing for … in split view”. The article stays on the left. To search by image, right-click an image with its own URL.

<p>
  <a href="assets/readme/en/reading.png">
    <picture>
      <source media="(max-width: 640px)" srcset="assets/readme/en/reading-mobile.png">
      <img src="assets/readme/en/reading.png" alt="Graydon Hoare selected in the Wikipedia article on the left, with Bing results on the right">
    </picture>
  </a>
</p>

## Search from the address bar

Use a **shortcut** for each pair to keep your default search engine. **Make a pair your default** to open both engines when you search directly or drag text to the tab strip. This disables address bar search suggestions.

You can add custom engines. In your default pair, rules can switch the right-hand engine automatically by keyword or writing system.

<details>
<summary>Set up a search pair and shortcut</summary>

1. In Split Search settings, choose two engines under “Search pairs”. Grant access to the left engine if prompted.
2. Under “Add to Chrome”, copy the pair URL and click “Open Chrome search settings”.
3. Click “Add” next to “Site search”. Enter a name and shortcut (e.g. `gb`), paste the URL into “URL with %s in place of query”, then click “Add”.
4. Type `gb` in the address bar, press Tab, and enter your search. To use this pair by default, choose “Make default” from its ⋮ menu.

The pair URL only opens the left engine in Incognito, on devices without the extension, or if you haven’t granted access to that engine.

</details>

## Privacy

Search terms, selected text, and image URLs go only to your chosen engines. Split Search has no servers, analytics, or ads. [Privacy policy](https://pine2d.github.io/split-search/privacy)

<details>
<summary>What does Split Search read and save?</summary>

Split Search reads the pair URL when you search and the active tab’s URL when you click the toolbar icon. It processes both locally without saving them. It reads a selection or image URL only when you use its right-click menu. Queries stay in browser memory until you close Chrome.

</details>

---

<details>
<summary>Narrow windows and closing tabs</summary>

In windows narrower than **960 px**, results open in adjacent tabs by default. The second engine opens in the background. Right-click lookups bring the results tab to the front.

Under “Search pairs”, you can turn on “Close both tabs when you close either side” (off by default). This applies to search splits opened by Split Search this session, even after you follow links. Right-click lookups and adjacent tabs close separately.

With this option on, closing a tab immediately after separating a split view **may still close both tabs**.

</details>

<details>
<summary>Install or update manually from a ZIP file</summary>

1. Download `split-search-<version>.zip` from [Releases](https://github.com/pine2D/split-search/releases/latest) and unzip it.
2. Open `chrome://extensions`, turn on “Developer mode”, click “Load unpacked”, and select the unzipped folder.

Unzip updates into **the same folder**, then click “Reload” on the extension card. Chrome treats a different folder as a new extension with separate settings.

</details>
