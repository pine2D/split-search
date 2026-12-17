import { loadConfig } from "./chrome/config-store.js";
import { DNR_RULE_ID, buildRedirectRule, leftHosts } from "./lib/dnr-rule.js";
import { installClosePair } from "./chrome/close-pair.js";
import { withPairLock } from "./chrome/pair-lock.js";
import { ownedPair, switchTargetEngine } from "./chrome/engine-switch.js";
import { nextCycleEngine, cycleCandidates } from "./lib/cycle.js";
import { lastSplitWindow } from "./chrome/split-actions.js";
import { rebuildMenus } from "./chrome/menus.js";
import { handleMenuClick } from "./chrome/lookup-actions.js";
import { handleCompleteMessage } from "./chrome/complete-actions.js";
import { serialQueue } from "./lib/serial.js";
import { isRevealSetup } from "./lib/messages.js";
import { safeArgs } from "./lib/safe-error.js";

const log = (...args) => console.error("[split-search]", ...safeArgs(args));

// SW 全局串行链（spec 3.1“SW 里的串行”）：右键查询与 ⑦ 的 complete-split 共用，每次在链上重新判定再执行，
// 两次几乎同时的右键不会都去建分屏；动作再进跨上下文锁，和 go/弹窗/联动关闭互斥。
const swQueue = serialQueue();

async function doRebuild() {
  try {
    const { engines } = await loadConfig();
    const rule = buildRedirectRule(chrome.runtime.id, leftHosts(engines));
    await chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [DNR_RULE_ID],
      addRules: rule ? [rule] : [],
    });
  } catch (err) {
    log("rebuildRules failed", err);
  }
}

// 快捷键：最后聚焦的窗口能分屏、其中的活动标签属于本扩展的一对时，切换到下一个参与轮换的引擎
// （搜索对切换当前右侧，查询对只切换查询结果；图片查询对在以图搜图引擎里轮换，见 cycleCandidates）。
// 最后聚焦的是 PiP（lastSplitWindow 不回退）、不是本扩展的、没有可换的引擎，都什么也不做，也不弹任何东西。
async function cycleTargetEngine() {
  const win = await lastSplitWindow({ fallback: false });
  if (!win) return;
  const [tab] = await chrome.tabs.query({ active: true, windowId: win.id });
  if (!tab) return;
  const cfg = await loadConfig();
  const pair = await ownedPair(tab);
  if (!pair) return;
  const { engines, exclude } = cycleCandidates(cfg, pair.kind, pair.source.engineId);
  const next = nextCycleEngine(engines, pair.target.engineId, exclude);
  if (!next) return;
  await switchTargetEngine(pair, next);
}

// 串行化：后一次重建一定读到最新配置，旧配置不会后写覆盖新配置。
const ruleQueue = serialQueue();
function rebuildRules() {
  return ruleQueue(doRebuild);
}

// 监听器必须在顶层同步注册（MV3 service worker 要求）。
// 右键菜单：安装/重新加载/更新、浏览器启动（界面语言可能变了）和 sync 的任何变化都完整重建（spec 3.6）
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") chrome.runtime.openOptionsPage();
  rebuildRules();
  rebuildMenus();
});
chrome.runtime.onStartup.addListener(() => {
  rebuildRules();
  rebuildMenus();
});
chrome.storage.onChanged.addListener((_changes, areaName) => {
  if (areaName !== "sync") return;
  rebuildRules();
  rebuildMenus();
});
chrome.permissions.onAdded.addListener(rebuildRules);
chrome.permissions.onRemoved.addListener(rebuildRules);
// 点工具栏图标打开 action.default_popup（有弹窗时 action.onClicked 不再触发），设置页从弹窗进入。
// 联动模块顶层注册事件；默认关闭仍清理旧记录，启用时先判定、消费，再发起关闭。
installClosePair(swQueue);
// 返回处理完成的 promise（Chrome 不用这个返回值），测试据此等它跑完
chrome.commands.onCommand.addListener((command) => {
  if (command !== "cycle-right") return undefined;
  return swQueue(() => withPairLock(cycleTargetEngine)).catch(err => log("cycle-right failed", err));
});
// 右键查询（② ⑧）：经 swQueue 串行；同样返回处理完成的 promise 供测试等待
chrome.contextMenus.onClicked.addListener((info, tab) =>
  swQueue(() => withPairLock(() => handleMenuClick(info, tab))).catch(err => log("lookup failed", err)));
// ⑦ 补成分屏（弹窗发来 complete-split）：同样经 swQueue 串行。return true 后用 sendResponse 异步回复，
// 不依赖“监听器返回 Promise”。只有本扩展自己的页面能发进来（没有 onMessageExternal、没有 externally_connectable），
// 发送方和字段在 handleCompleteMessage 里校验。弹窗发给设置页的 reveal-setup 也会送到这里：不回复、不处理，由设置页回复。
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (isRevealSetup(msg)) return undefined;
  swQueue(() => withPairLock(() => handleCompleteMessage(msg, sender))).then(sendResponse, (err) => {
    log("complete-split failed", err);
    sendResponse({ ok: false, code: "split_failed" });
  });
  return true;
});
