// “开始使用”卡的纯逻辑：设置页显示哪几步、每步什么状态；go.html 写入的搜索对是否来自真实触发。
// 不得引用 chrome。

// 工具栏试用无需站点授权。示例和地址栏触发都只需要左侧授权。
// hasSuccessfulTrigger 表示真实触发曾成功建立并记录搜索对，Chrome 中是否设为默认由用户核对。
export function setupView({ leftGranted = false, hasSuccessfulTrigger = false, showTriggerConfirmation = false } = {}) {
  if (hasSuccessfulTrigger && !leftGranted) return { mode: "regrant", steps: [{ id: "grant", state: "todo" }] };
  if (hasSuccessfulTrigger) return { mode: showTriggerConfirmation ? "done" : "hidden", steps: [] };
  return {
    mode: "steps",
    steps: [
      { id: "try", state: leftGranted ? "ready" : "needs-grant" },
      { id: "add", state: "todo" },
    ],
  };
}

// go.html 成功写入搜索对后，排除“试搜示例”。tabIds 包含触发标签和结果对的两侧，
// 触发标签可能就是其中一侧。tryTabs 是 storage.session 的 setupTryTabs。
export function isRealTrigger({ tryTabs, tabIds } = {}) {
  if (!Array.isArray(tabIds) || tabIds.length < 2 || !tabIds.every(Number.isInteger)) return false;
  const tried = Array.isArray(tryTabs) ? tryTabs : [];
  return !tabIds.some(id => tried.includes(id));
}

// setupTryTabs 最多留这么多个（只有标签 id；浏览器关闭即清空，这里只防无限增长）
export const TRY_TABS_MAX = 50;

// 追加一个“试一下”打开的标签 id：去重后放在最后，只留最近 max 个；list 不是数组当作空，非整数项丢掉
export function addTryTab(list, id, max = TRY_TABS_MAX) {
  const ids = (Array.isArray(list) ? list : []).filter(x => Number.isInteger(x) && x !== id);
  if (Number.isInteger(id)) ids.push(id);
  return ids.slice(-max);
}
