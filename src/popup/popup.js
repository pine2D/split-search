// 工具栏弹窗编排：读目标标签 → 归属判定（与 go.html、快捷键共用）→ 显示关键词、左右引擎和切换引擎的按钮；
// 不在分屏中的结果页显示“补成分屏”区（complete.js）。
// 只做 Chrome 原生拆分视图菜单没有的事：切换引擎、补成分屏。互换左右、取消拆分视图用原生菜单。
import { loadConfig } from "../chrome/config-store.js";
import { ownedPair, switchTargetEngine } from "../chrome/engine-switch.js";
import { withPairLock } from "../chrome/pair-lock.js";
import { popupView, targetTabId, popupMode, completeView, resolveSwitchEngine } from "../lib/popup-view.js";
import { matchResultPage } from "../lib/result-match.js";
import { splitWindowType } from "../lib/window-kind.js";
import { showComplete } from "./complete.js";
import { showRuleNote } from "./rule-note.js";
import { buildPairPanes, showIdle, hideIdle, renderShortcut, readSetupState, bindIdle } from "./idle.js";
import { TRIGGER_SUCCESS_KEY } from "../chrome/setup-store.js";
import { normalizeLocalePref } from "../lib/i18n.js";
import { initI18n, applyI18n, setLocale, setI18nText } from "../chrome/i18n.js";
import { safeArgs } from "../lib/safe-error.js";

const $ = (id) => document.getElementById(id);
const log = (...args) => console.error("[split-search]", ...safeArgs(args));

// 目录加载前不得调用 t / setI18nText：渲染都先 await i18nReady
const i18nReady = initI18n().catch(log);
const forcedTabId = targetTabId(location.search);

let renderSeq = 0;
let busy = false; // 正在切换引擎：按钮保持禁用，避免连点发出两次导航

async function targetTab() {
  if (forcedTabId !== null) return chrome.tabs.get(forcedTabId);
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab ?? null;
}

// 返回 { mode, pair, match, cfg, tab, setup }，mode 见 popupMode："pair"（本扩展的一对）、"complete"（补成分屏）、
// "not-ours"（说明与按设置进度分档的引导，见 idle.js；只有这时才读 setup：左侧授权与真实触发记录）；没有目标标签返回 null。不是本扩展的一对时才读窗口（带 populate，区分 PiP）和识别结果页：
// tab.url 只在用户点了图标（activeTab）或引擎已授权时读得到，读不到就识别不出。读取失败照常抛出，由调用方记日志。
async function loadState() {
  const tab = await targetTab();
  if (!tab) return null;
  const cfg = await loadConfig();
  const pair = await ownedPair(tab);
  let windowType = null;
  let match = null;
  if (!pair) {
    windowType = splitWindowType(await chrome.windows.get(tab.windowId, { populate: true }));
    match = matchResultPage(tab.url, cfg);
  }
  const mode = popupMode({ pair, tab, windowType, match, engines: cfg.engines });
  const setup = mode === "not-ours" ? await readSetupState(cfg) : null;
  return { mode, pair, match, cfg, tab, setup };
}
// 归属检查可能清理失效记录；普通渲染也参与锁。切换时用 loadState，避免同锁重入。
const load = () => withPairLock(loadState);

// 引擎名是用户数据，直接写 textContent，并去掉 data-i18n，切换语言时不会被改写；
// 引擎已删除时写“已删除的引擎”文案。
function showEngine(el, engine) {
  el.classList.toggle("placeholder", !engine);
  if (engine) {
    el.textContent = engine.name;
    el.removeAttribute("data-i18n");
    el.removeAttribute("data-i18n-args");
  } else {
    setI18nText(el, "popup_engine_deleted");
  }
}

function showError(key) {
  const el = $("error");
  if (key) setI18nText(el, key);
  el.hidden = !key;
}

function setButtonsDisabled(disabled) {
  for (const b of $("pair").querySelectorAll("#choices button, #rule-revert")) b.disabled = disabled;
}

function show(state) {
  const mode = state?.mode ?? "not-ours";
  $("not-ours").hidden = mode !== "not-ours";
  $("pair").hidden = mode !== "pair";
  $("complete").hidden = mode !== "complete";
  if (mode === "not-ours") showIdle(state?.cfg ?? null, state?.setup ?? null);
  else hideIdle();
  if (mode === "complete") {
    // 补成之后重绘：这一对已是本扩展的，换成对视图；焦点给第一个换右侧的按钮
    showComplete(completeView(state.match, state.cfg.engines), state.tab, {
      onDone: () => render().then(() => restoreFocus(null)),
    });
  }
  if (mode !== "pair") return;
  const view = popupView(state.pair, state.cfg);

  // 查询对按角色写行标签（“网页”“查询”）和列表标题，不写左右：原生互换位置之后看得见的位置会变；
  // 图片查询没有关键词，第一行也不叫“关键词”
  setI18nText($("left-label"), view.leftIsPage ? "popup_role_page" : "popup_left_label");
  setI18nText($("right-label"), view.leftIsPage ? "popup_role_lookup" : "popup_right_label");
  setI18nText($("query-label"), view.leftIsPage ? "popup_lookup_label" : "popup_query_label");
  setI18nText($("choices-title"), view.leftIsPage ? "popup_lookup_switch_title" : "popup_switch_title");

  const q = $("query");
  q.classList.toggle("placeholder", view.imageHost === null && view.query === "");
  if (view.imageHost !== null) {
    // 图片查询只显示 host，不加载缩略图，也不把完整网址放进悬停提示
    setI18nText(q, "popup_lookup_image", view.imageHost);
    q.removeAttribute("title");
  } else if (view.query === "") {
    setI18nText(q, "popup_empty_query");
    q.removeAttribute("title");
  } else {
    q.textContent = view.query;
    q.title = view.query; // 很长时只显示前几行（popup.css），悬停看完整的关键词
    q.removeAttribute("data-i18n");
    q.removeAttribute("data-i18n-args");
  }
  if (view.leftIsPage) {
    $("left-engine").classList.remove("placeholder");
    setI18nText($("left-engine"), "popup_page_origin");
  } else {
    showEngine($("left-engine"), view.left);
  }
  showEngine($("right-engine"), view.right);

  const list = $("choices");
  list.replaceChildren(...view.choices.map((engine) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn";
    button.textContent = engine.name;
    button.dataset.engine = engine.id;
    button.disabled = busy;
    button.addEventListener("click", () => onSwitch(engine.id));
    const li = document.createElement("li");
    li.append(button);
    return li;
  }));
  // “换回”是唯一的换法时（choices 去掉 base 后为空）不说“没有别的引擎”
  $("no-choices").hidden = view.choices.length > 0 || !!view.auto?.base;
  showRuleNote(view.auto, view.right, onSwitch);
  $("rule-revert").disabled = busy;
}

// 任何读取或显示错误都落到“不是本扩展的拆分视图”，弹窗不会空白。
async function render() {
  const seq = ++renderSeq;
  let state = null;
  try {
    state = await load();
  } catch (err) {
    log("popup: reading the split failed", err);
  }
  if (seq !== renderSeq) return;
  try {
    show(state);
  } catch (err) {
    log("popup: rendering failed", err);
    show(null);
  }
}

// 列表重建会丢掉焦点：还给刚点的引擎；它成了当前引擎、不在列表里了，就给第一个按钮
// （补成分屏没建成对、仍显示“补成分屏”区时，给那一区的第一个按钮）；
// 列表为空或这一对已经不是本扩展的，给“打开设置”（还没设置好、页脚隐藏时给“完成设置”）
function restoreFocus(engineId) {
  const list = !$("pair").hidden ? $("choices") : !$("complete").hidden ? $("complete-choices") : null;
  const buttons = list ? [...list.querySelectorAll("button")] : [];
  const fallback = document.querySelector("footer").hidden ? $("idle-setup-open") : $("open-options");
  (buttons.find((b) => b.dataset.engine === engineId) ?? buttons[0] ?? fallback).focus();
}

// 点击时重新判定一次：弹窗打开期间这一对可能已被拆开或关掉。换完弹窗保持打开并刷新，方便连续切换。
async function onSwitch(engineId) {
  if (busy) return;
  busy = true;
  setButtonsDisabled(true);
  showError(null);
  try {
    const switched = await withPairLock(async () => {
      const state = await loadState();
      const engine = resolveSwitchEngine(state?.pair, state?.cfg, engineId);
      if (!engine) return false;
      await switchTargetEngine(state.pair, engine);
      return true;
    });
    if (!switched) showError("popup_switch_failed");
  } catch (err) {
    log("popup: switching engine failed", err);
    showError("popup_switch_failed");
  } finally {
    busy = false;
    await render();
    restoreFocus(engineId);
  }
}

$("open-options").addEventListener("click", () => {
  Promise.resolve().then(() => chrome.runtime.openOptionsPage()).catch((err) => log("popup: openOptionsPage failed", err));
});

// 设置页改了语言或引擎：跟着切换语言并重绘；首次真实触发成功（storage.local 的 setupDone）或授权变了也重绘（分屏外的档位跟着变）
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && TRIGGER_SUCCESS_KEY in changes) {
    render();
    return;
  }
  if (area !== "sync") return;
  i18nReady
    .then(() => ("uiLocale" in changes ? setLocale(normalizeLocalePref(changes.uiLocale.newValue)).then(() => applyI18n()) : null))
    .catch(log)
    .then(render);
});

chrome.permissions.onAdded.addListener(() => render());
chrome.permissions.onRemoved.addListener(() => render());

try {
  await i18nReady;
  buildPairPanes();
  bindIdle();
  applyI18n();
  await Promise.all([render(), renderShortcut()]);
} finally {
  document.querySelector("main").classList.remove("loading");
}
