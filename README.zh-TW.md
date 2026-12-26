# <img src="src/icons/icon-128.png" width="40" height="40" align="top" alt=""> Split Search

[English](README.md) | [简体中文](README.zh-CN.md) | **繁體中文** | [Español](README.es.md)

用 Chrome 的分割畫面比對兩個搜尋引擎的結果，或是在閱讀網頁時查詞、以圖搜圖。

**[安裝擴充功能](https://chromewebstore.google.com/detail/Split%20Search/ebefmgpipceocigodihbbbhdiagmjdak "Chrome 線上應用程式商店")**（Chrome&nbsp;155+）

<p>
  <a href="assets/readme/zh_TW/hero.png">
    <picture>
      <source media="(max-width: 640px)" srcset="assets/readme/zh_TW/hero-mobile.png">
      <img src="assets/readme/zh_TW/hero.png" alt="搜尋 rust ownership，左側是 DuckDuckGo，右側是 Bing">
    </picture>
  </a>
</p>

## 安裝後就能用

**比對結果**　開啟 [DuckDuckGo 的搜尋結果](https://duckduckgo.com/?q=rust+ownership)，點選工具列上的 **Split Search**，再選 **Bing**。用同一個圖示或自訂快速鍵就能切換右側引擎，不必重新輸入。

**邊讀邊查**　在 [Rust 條目](https://en.wikipedia.org/wiki/Rust_(programming_language))中選取 **Graydon Hoare**，按右鍵選擇「在分割畫面中透過 Bing 搜尋…」。原文會留在左側。對有獨立網址的圖片按右鍵，也能以圖搜圖。

<p>
  <a href="assets/readme/zh_TW/reading.png">
    <picture>
      <source media="(max-width: 640px)" srcset="assets/readme/zh_TW/reading-mobile.png">
      <img src="assets/readme/zh_TW/reading.png" alt="左側的維基百科條目中選取了 Graydon Hoare，右側顯示 Bing 搜尋結果">
    </picture>
  </a>
</p>

## 從網址列搜尋

用**搜尋捷徑**切換組合，就能保留原本的預設搜尋引擎。把組合**設為預設**後，直接輸入關鍵字或將文字拖曳到分頁列也能開啟分割畫面，但網址列將不再顯示搜尋建議。

你可以新增自訂搜尋引擎。使用擴充功能的預設組合時，還能依關鍵字或文字種類（如日文假名、韓文）自動切換右側引擎。

<details>
<summary>設定搜尋組合與捷徑</summary>

1. 在擴充功能設定頁的「搜尋組合」選好左右兩側的引擎，依提示授權左側引擎。
2. 到「新增到 Chrome」複製組合網址，點選「開啟 Chrome 搜尋設定」。
3. 在「網站搜尋」旁點選「新增」，填寫名稱與搜尋捷徑（例如 `gb`），將組合網址貼到「以 %s 取代查詢的網址」欄位，再點選「新增」。
4. 在網址列輸入 `gb`，按 Tab，再輸入關鍵字。若要設為預設搜尋，開啟該項目的 ⋮ 選單，選擇「設為預設」。

在無痕視窗、未啟用擴充功能的其他裝置上，或尚未授權左側引擎時，組合網址只會開啟左側引擎的搜尋結果。

</details>

## 隱私權

搜尋字詞、選取的文字與圖片網址只會傳給你選擇的搜尋引擎。Split Search 沒有伺服器，也不含統計分析或廣告。[隱私權政策](https://pine2d.github.io/split-search/privacy)（英文） · [簡體中文版](https://pine2d.github.io/split-search/privacy.zh-CN.html)

<details>
<summary>擴充功能會讀取和儲存哪些資料？</summary>

擴充功能在裝置上讀取組合網址，點選工具列圖示時則會讀取目前分頁的網址。兩者都不會儲存。只有選用擴充功能的右鍵選單項目時，才會讀取選取的文字或圖片網址。查詢紀錄僅暫存於瀏覽器記憶體，關閉瀏覽器就會清除。

</details>

---

<details>
<summary>視窗太窄時怎麼顯示？關閉一側會怎樣？</summary>

視窗寬度不到 **960 像素**時，預設會用相鄰的分頁顯示結果。第二個引擎會在背景開啟，按右鍵查詞或以圖搜圖則會切換到查詢分頁。

「搜尋組合」裡的「關閉一側時，同時關閉另一側」預設為關閉。啟用後，只適用於本次瀏覽階段由 Split Search 開啟的搜尋分割畫面，點選連結後仍有效。右鍵查詢與相鄰分頁各自關閉。

啟用這項設定後，如果剛取消分割畫面就關閉分頁，**另一側仍可能跟著關閉**。

</details>

<details>
<summary>用 ZIP 檔手動安裝或更新</summary>

1. 從 [Releases](https://github.com/pine2D/split-search/releases/latest) 下載 `split-search-<版本>.zip` 並解壓縮。
2. 開啟 `chrome://extensions`，啟用「開發人員模式」，點選「載入未封裝項目」，選擇解壓縮後的資料夾。

更新時將新版解壓縮到**原本的資料夾**，再點選擴充功能卡片上的「重新載入」。若改用其他資料夾，Chrome 會視為新的擴充功能，無法沿用原本的設定。

</details>
