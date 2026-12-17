import { test } from "node:test";
import assert from "node:assert/strict";
import { RECORD_PREFIX, recordKey, parseRecord, makeRecords, judgeOwnership, staleMarker } from "../src/lib/split-owner.js";

test("recordKey", () => {
  assert.equal(RECORD_PREFIX, "split:");
  assert.equal(recordKey(3), "split:3");
});
test("parseRecord 拒绝裸数字和缺字段", () => {
  assert.equal(parseRecord(42), null);
  assert.equal(parseRecord({ peer: 2, splitViewId: 7, mode: "split", engine: "ea" }), null); // 缺 query
  assert.deepEqual(parseRecord({ peer: 2, splitViewId: 7, mode: "split", engine: "ea", query: "" }),
    { peer: 2, splitViewId: 7, mode: "split", role: "search", engine: "ea", query: "" });
});
test("parseRecord 拒绝类型不对的字段", () => {
  const ok = { peer: 2, splitViewId: 7, mode: "split", engine: "ea", query: "q" };
  assert.equal(parseRecord(null), null);
  assert.equal(parseRecord({ ...ok, peer: "2" }), null);
  assert.equal(parseRecord({ ...ok, mode: "x" }), null);
  assert.equal(parseRecord({ ...ok, splitViewId: undefined }), null);
});
test("makeRecords 写两个方向", () => {
  assert.deepEqual(makeRecords({ a: 1, b: 2, splitViewId: 7, mode: "split", engineA: "ea", engineB: "eb", query: "q" }), {
    "split:1": { peer: 2, splitViewId: 7, mode: "split", role: "search", engine: "ea", query: "q" },
    "split:2": { peer: 1, splitViewId: 7, mode: "split", role: "search", engine: "eb", query: "q" },
  });
});

const base = { peer: 2, splitViewId: 7, mode: "split", engine: "ea", query: "q" };
test("parseRecord：没有 role 按 search，search 不带 input", () => {
  assert.deepEqual(parseRecord(base), { ...base, role: "search" });
  assert.equal("input" in parseRecord({ ...base, role: "search", input: "text" }), false);
});
test("parseRecord：查询对", () => {
  assert.equal(parseRecord({ ...base, role: "lookup" }), null);               // 缺 input
  assert.equal(parseRecord({ ...base, role: "lookup", input: "video" }), null);
  assert.deepEqual(parseRecord({ ...base, role: "lookup", input: "image" }), { ...base, role: "lookup", input: "image" });
  assert.deepEqual(parseRecord({ ...base, engine: "", role: "page", input: "text" }), { ...base, engine: "", role: "page", input: "text" });
  assert.equal(parseRecord({ ...base, role: "page", input: "text" }), null);  // page 的 engine 必须为空
});
test("parseRecord：未知 role、engine 为空却不是 page", () => {
  assert.equal(parseRecord({ ...base, role: "owner" }), null);
  assert.equal(parseRecord({ ...base, engine: "" }), null);
  assert.equal(parseRecord({ ...base, engine: "", role: "lookup", input: "text" }), null);
});
test("makeRecords：查询对两侧同一个 input", () => {
  assert.deepEqual(makeRecords({ a: 1, b: 2, splitViewId: 7, mode: "split", engineA: "", engineB: "bing",
    query: "x", roleA: "page", roleB: "lookup", input: "text" }), {
    "split:1": { peer: 2, splitViewId: 7, mode: "split", role: "page", input: "text", engine: "", query: "x" },
    "split:2": { peer: 1, splitViewId: 7, mode: "split", role: "lookup", input: "text", engine: "bing", query: "x" },
  });
  const s = makeRecords({ a: 1, b: 2, splitViewId: 7, mode: "split", engineA: "ea", engineB: "eb", query: "q" })["split:1"];
  assert.equal(s.role, "search"); assert.equal("input" in s, false);
});
test("makeRecords：不合法的组合直接抛错，不写出 parseRecord 不认的记录", () => {
  const ok = { a: 1, b: 2, splitViewId: 7, mode: "split", engineA: "", engineB: "bing", query: "x" };
  const bad = [
    { ...ok, roleA: "page", roleB: "lookup" },                          // 查询对缺 input
    { ...ok, roleA: "page", roleB: "lookup", input: "video" },          // input 不认
    { ...ok, engineA: "ea", roleA: "search", roleB: "lookup", input: "text" }, // search 与 lookup 混配
    { ...ok, roleA: "page", roleB: "search", input: "text" },           // page 与 search 混配
    { ...ok, roleA: "page", roleB: "page", input: "text" },             // page 配 page
    { ...ok, engineA: "ea", roleA: "lookup", roleB: "lookup", input: "text" },
    { ...ok, roleA: "owner", roleB: "lookup", input: "text" },          // 未知 role
    { ...ok, engineA: "ea", roleA: "page", roleB: "lookup", input: "text" }, // page 的 engine 必须为空
    { ...ok, engineA: "", roleA: "search", roleB: "search" },           // search 的 engine 不能为空
    { ...ok, engineA: "ea", mode: "x" },                                // mode 不认
    { ...ok, engineA: "ea", a: "1" },                                   // 标签 id 不是整数
  ];
  for (const args of bad) assert.throws(() => makeRecords(args), /invalid split record/, JSON.stringify(args));
  // 合法的组合照常写出，且两条都能被 parseRecord 读回
  for (const args of [{ ...ok, engineA: "ea" }, { ...ok, roleA: "page", roleB: "lookup", input: "image" },
    { ...ok, engineA: "bing", engineB: "", roleA: "lookup", roleB: "page", input: "text" }]) {
    const out = makeRecords(args);
    for (const v of Object.values(out)) assert.notEqual(parseRecord(v), null, JSON.stringify(args));
  }
});
test("staleMarker 保留 role 与 input", () => {
  const r = staleMarker({ ...base, role: "lookup", input: "image" });
  assert.equal(r.role, "lookup"); assert.equal(r.input, "image"); assert.equal(r.splitViewId, -1);
});
const tab = { id: 1, index: 4, windowId: 9, splitViewId: 7 };
const peer = { id: 2, index: 5, windowId: 9, splitViewId: 7 };
const rec = (p, over = {}) => ({ peer: p, splitViewId: 7, mode: "split", engine: "e", query: "q", ...over });

test("judgeOwnership：互指且 splitViewId 一致 → own", () =>
  assert.equal(judgeOwnership({ tab, peer, record: rec(2), peerRecord: rec(1) }), "own"));
test("judgeOwnership：角色配对与 input", () => {
  const j = (r, pr) => judgeOwnership({ tab, peer, record: rec(2, r), peerRecord: rec(1, pr) });
  const page = (input = "text") => ({ role: "page", input, engine: "" });
  const lookup = (input = "text") => ({ role: "lookup", input });
  assert.equal(j(page(), lookup()), "own");
  assert.equal(j(lookup("image"), page("image")), "own");
  assert.equal(j({ role: "search" }, lookup()), "stale");
  assert.equal(j(page(), page()), "stale");
  assert.equal(j(lookup(), lookup()), "stale");
  assert.equal(j(page("text"), lookup("image")), "stale");
  assert.equal(j({}, {}), "own"); // 旧形状两侧都无 role（调用方未经 parseRecord）
  assert.equal(j({ role: "search" }, {}), "own");
});
test("judgeOwnership：splitViewId 变了 → stale，即使对侧是 Google 搜索页", () =>
  assert.equal(judgeOwnership({
    tab, peer: { ...peer, url: "https://www.google.com/search?q=x" },
    record: rec(2, { splitViewId: 6 }), peerRecord: rec(1, { splitViewId: 6 }),
  }), "stale"));
test("judgeOwnership：对侧记录缺失或没指回 → stale", () => {
  assert.equal(judgeOwnership({ tab, peer, record: rec(2), peerRecord: null }), "stale");
  assert.equal(judgeOwnership({ tab, peer, record: rec(2), peerRecord: rec(9) }), "stale");
});
test("judgeOwnership：记录的 peer 不是当前对侧、或对侧不存在 → stale", () => {
  assert.equal(judgeOwnership({ tab, peer, record: rec(99), peerRecord: rec(1) }), "stale");
  assert.equal(judgeOwnership({ tab, peer: null, record: rec(2), peerRecord: null }), "stale");
});
test("judgeOwnership：split 记录 splitViewId 为 -1 → stale", () => {
  const t = { ...tab, splitViewId: -1 }, p = { ...peer, splitViewId: -1 };
  assert.equal(judgeOwnership({ tab: t, peer: p, record: rec(2, { splitViewId: -1 }), peerRecord: rec(1, { splitViewId: -1 }) }), "stale");
});
test("judgeOwnership：adjacent", () => {
  const adj = (p, over) => rec(p, { mode: "adjacent", splitViewId: -1, ...over });
  const t = { id: 1, index: 4, windowId: 9, splitViewId: -1 };
  const p = { id: 2, index: 5, windowId: 9, splitViewId: -1 };
  const j = (tt, pp) => judgeOwnership({ tab: tt, peer: pp, record: adj(2), peerRecord: adj(1) });
  assert.equal(j(t, p), "own");
  assert.equal(j(t, { ...p, index: 7 }), "stale");
  assert.equal(j(t, { ...p, windowId: 10 }), "stale");
  assert.equal(j({ ...t, index: 5 }, { ...p, index: 4 }), "own");
  assert.equal(j(t, { ...p, splitViewId: 7 }), "stale");
});
test("judgeOwnership：没有记录时，搜索结果页、路径模板和输入框首页都不算本扩展的分屏", () => {
  for (const url of ["https://www.google.com/search?q=x", "https://example.com/wiki/x", "https://chatgpt.com/", "https://claude.ai/new", undefined]) {
    assert.equal(judgeOwnership({ tab, peer: { ...peer, url }, record: null, peerRecord: null }), "none");
  }
  assert.equal(judgeOwnership({ tab, peer: null, record: null, peerRecord: null }), "none");
});
test("judgeOwnership：当前标签无记录但对侧有记录 → stale", () => {
  const url = "https://www.google.com/search?q=x";
  const peerRecord = { peer: tab.id, splitViewId: 3, mode: "split", engine: "bing", query: "x" };
  assert.equal(judgeOwnership({ tab, peer: { ...peer, url }, record: null, peerRecord }), "stale");
  // 对侧记录指向别的标签，同样说明这一对来历不明
  assert.equal(judgeOwnership({ tab, peer: { ...peer, url }, record: null, peerRecord: { ...peerRecord, peer: 999 } }), "stale");
});
test("judgeOwnership：无记录、对侧像 Google 搜索页，但两者不在同一个分屏 → none", () => {
  const url = "https://www.google.com/search?q=x";
  const j = (t, p) => judgeOwnership({ tab: t, peer: { ...p, url }, record: null, peerRecord: null });
  assert.equal(j({ ...tab, splitViewId: -1 }, { ...peer, splitViewId: -1 }), "none");
  assert.equal(j(tab, { ...peer, splitViewId: 8 }), "none");
  assert.equal(j({ ...tab, splitViewId: -1 }, peer), "none");
  assert.equal(j(tab, { ...peer, splitViewId: undefined }), "none");
});

test("judgeOwnership：两条记录的 mode 或 splitViewId 不一致 → stale", () => {
  assert.equal(judgeOwnership({ tab, peer, record: rec(2), peerRecord: rec(1, { splitViewId: 8 }) }), "stale");
  assert.equal(judgeOwnership({ tab, peer, record: rec(2), peerRecord: rec(1, { mode: "adjacent", splitViewId: -1 }) }), "stale");
  const t = { ...tab, splitViewId: -1, index: 4 }, p = { ...peer, splitViewId: -1, index: 5 };
  const adj = (x) => rec(x, { mode: "adjacent", splitViewId: -1 });
  assert.equal(judgeOwnership({ tab: t, peer: p, record: adj(2), peerRecord: rec(1, { splitViewId: -1 }) }), "stale");
});

test("staleMarker：形状合法、引擎与关键词保留，任何位置关系下都判 stale", () => {
  const m = staleMarker(rec(2, { mode: "adjacent", splitViewId: -1, engine: "ea", query: "w" }));
  assert.deepEqual(m, { peer: 2, splitViewId: -1, mode: "split", engine: "ea", query: "w" });
  assert.deepEqual(parseRecord(m), { ...m, role: "search" });
  const back = staleMarker(rec(1, { mode: "adjacent", splitViewId: -1 }));
  const url = "https://www.google.com/search?q=x";
  const t = { id: 1, index: 4, windowId: 9, splitViewId: -1 }, p = { id: 2, index: 5, windowId: 9, splitViewId: -1, url };
  assert.equal(judgeOwnership({ tab: t, peer: p, record: m, peerRecord: back }), "stale"); // 拖回相邻
  assert.equal(judgeOwnership({ tab: { ...t, splitViewId: 8 }, peer: { ...p, splitViewId: 8 }, record: m, peerRecord: back }), "stale"); // 手动拼成分屏
});

const SEARCH = { peer: 2, splitViewId: 7, mode: "split", role: "search", engine: "ec", query: "q" };
test("parseRecord：search 记录放行合格的 rule、base", () => {
  assert.deepEqual(parseRecord({ ...SEARCH, rule: "r2", base: "eb" }), { ...SEARCH, rule: "r2", base: "eb" });
});
test("parseRecord：rule、base 有一个不合格就两个都丢，记录照常返回", () => {
  for (const extra of [{ rule: "x1", base: "eb" }, { rule: "r2", base: "ec" }, { rule: "r2", base: "BAD!" }, { rule: "r2" },
    { base: "eb" }, { rule: "r0", base: "eb" }, { rule: "r10000", base: "eb" }, { rule: 2, base: "eb" }]) {
    const r = parseRecord({ ...SEARCH, ...extra });
    assert.notEqual(r, null, JSON.stringify(extra));
    assert.equal("rule" in r, false, JSON.stringify(extra));
    assert.equal("base" in r, false, JSON.stringify(extra));
  }
});
test("parseRecord：查询对上的 rule、base 被忽略", () => {
  const lookup = parseRecord({ ...SEARCH, role: "lookup", input: "text", rule: "r2", base: "eb" });
  assert.deepEqual(lookup, { ...SEARCH, role: "lookup", input: "text" });
  const page = parseRecord({ ...SEARCH, engine: "", role: "page", input: "text", rule: "r2", base: "eb" });
  assert.deepEqual(page, { ...SEARCH, engine: "", role: "page", input: "text" });
});
test("makeRecords：autoB 只写进搜索对的 b 一侧", () => {
  const out = makeRecords({ a: 1, b: 2, splitViewId: 7, mode: "split", engineA: "ea", engineB: "ec", query: "q", autoB: { rule: "r2", base: "eb" } });
  assert.deepEqual(out["split:2"], { peer: 1, splitViewId: 7, mode: "split", role: "search", engine: "ec", query: "q", rule: "r2", base: "eb" });
  assert.equal("rule" in out["split:1"], false);
  assert.equal("base" in out["split:1"], false);
  const outA = makeRecords({ a: 1, b: 2, splitViewId: 7, mode: "split", engineA: "ec", engineB: "ea", query: "q", autoA: { rule: "r2", base: "eb" } });
  assert.equal(outA["split:1"].rule, "r2");
  assert.equal("rule" in outA["split:2"], false);
});
test("makeRecords：查询对传 autoB 时两条都不带", () => {
  const out = makeRecords({ a: 1, b: 2, splitViewId: 7, mode: "split", engineA: "", engineB: "ec", query: "q",
    roleA: "page", roleB: "lookup", input: "text", autoB: { rule: "r2", base: "eb" } });
  for (const r of Object.values(out)) {
    assert.equal("rule" in r, false);
    assert.equal("base" in r, false);
  }
});
test("judgeOwnership：带坏 rule/base 的一对仍判 own", () => {
  const tab = { id: 1, index: 0, windowId: 1, splitViewId: 7 };
  const peer = { id: 2, index: 1, windowId: 1, splitViewId: 7 };
  const record = parseRecord({ ...SEARCH, peer: 2, engine: "ea", rule: "bad", base: "eb" });
  const peerRecord = parseRecord({ ...SEARCH, peer: 1, rule: "r2", base: "ec" });
  assert.equal(judgeOwnership({ tab, peer, record, peerRecord }), "own");
});
