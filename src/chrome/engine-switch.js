// 弹窗和快捷键共用。source 保持原样，只有 target 可以切换引擎。
import { inspectTab, writeEngine } from "./split-state.js";
import { expandTemplate } from "../lib/trigger.js";

// 只有确认是本扩展的一对（ownership === "own"）才返回，否则返回 null。
// kind：搜索对是 "search"，查询对取记录的 input（"text" | "image"）。
// 搜索对按当前标签顺序确定 target，原生“互换位置”之后仍切换看得见的右侧。
// 查询对的 target 始终是 lookup，哪怕它在左侧。用户的原网页 page 永远是 source。
// tabs.query 失败照常抛出（inspectTab 的约定），由调用方记日志。
export async function ownedPair(tab) {
  const { ownership, peer, record, peerRecord } = await inspectTab(tab);
  if (ownership !== "own" || !peer || !record || !peerRecord) return null;
  const self = { tabId: tab.id, engineId: record.engine, record };
  const other = { tabId: peer.id, engineId: peerRecord.engine, record: peerRecord };
  const kind = record.role === "search" ? "search" : record.input;
  const selfIsSource = kind === "search" ? tab.index < peer.index : record.role === "page";
  const [source, target] = selfIsSource ? [self, other] : [other, self];
  return { kind, source, target, query: record.query };
}

// 网址与 go.html 首次打开时一样由 expandTemplate 展开（空关键词打开模板的 origin）；
// 只发给用户选的这个引擎。tabs.update 失败照常抛出、不改记录；写记录失败只记日志（writeEngine）。
export async function switchTargetEngine(pair, engine) {
  const { tabId, record } = pair.target;
  await chrome.tabs.update(tabId, { url: expandTemplate(engine.url, pair.query) });
  await writeEngine(tabId, record, engine.id);
}
