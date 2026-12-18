import { test } from "node:test";
import assert from "node:assert/strict";
import { parseArgs } from "../scripts/e2e/args.mjs";
import { renderReport } from "../scripts/e2e/report.mjs";
import { runSteps } from "../scripts/e2e/runner.mjs";
import { STEPS } from "../scripts/e2e/steps/index.mjs";
import { expectPair } from "../scripts/e2e/steps/util.mjs";
import { percentiles, prepareBenchmarkWindow, timings, verifyLayout } from "../scripts/e2e/steps/benchmark.mjs";

test("未启用 xinput 也会备份并归位偏移窗口，读回仍偏移时停止", async () => {
  const bounds = { left: 100, top: 100, width: 1600, height: 1000, windowState: "normal" };
  const screen = { screenX: 0, screenY: 0, outerWidth: 1600, outerHeight: 1000, dpr: 1.5 };
  const saved = [], moved = [];
  const client = { send: async (method, params) => {
    if (method === "Browser.getWindowForTarget") return { windowId: 9, bounds };
    if (method === "Browser.setWindowBounds") moved.push(params.bounds);
  } };
  const ctx = { gx: null, browser: { client, attach: async () => "tab", evaluate: async () => screen } };
  await prepareBenchmarkWindow(ctx, "target", b => saved.push(b));
  assert.deepEqual(saved, [bounds]);
  assert.deepEqual(moved, [{ left: 0, top: 0 }]);
  screen.screenX = 100;
  await assert.rejects(prepareBenchmarkWindow(ctx, "target", () => {}), /位置/);
});

test("基准单独运行，不混入日常 E2E、真实输入或其他显示模式", () => {
  assert(!STEPS.some(s => s.id === "BENCH"));
  const a = parseArgs(["--benchmark"]);
  assert(a.autoOnly && a.noXinput && a.display === "xvfb");
  assert.deepEqual(a.benchmark, { samples: 25, cold: 0 });
  assert.deepEqual(parseArgs(["--cold=3", "--benchmark", "--samples", "0"]).benchmark, { samples: 0, cold: 3 });
  for (const args of [["--samples", "1"], ["--cold", "2"], ["--benchmark", "--headed"],
    ["--benchmark", "--display", "host"], ["--benchmark", "--only=B15"],
    ...["0", "-1", "1.5", "", "1001"].map(n => ["--benchmark", "--samples=" + n])]) {
    assert.throws(() => parseArgs(args), Error, args.join(" "));
  }
});

test("百分位用最近秩，保留慢样本，拒绝缺测", () => {
  const data = Array.from({ length: 100 }, (_, i) => 100 - i);
  assert.deepEqual(percentiles(data), { p50: 50, p95: 95, p99: 99 });
  assert.equal(data[0], 100);
  assert.deepEqual(percentiles([0.5]), { p50: 0.5, p95: 0.5, p99: 0.5 });
  for (const xs of [[], [0, NaN], [-1], [undefined], [Infinity]]) assert.throws(() => percentiles(xs));
});

test("以各自的 timeOrigin 对齐两侧，先开始导航的页面也可能最后绘制", () => {
  const left = { origin: 1080, fcp: 40, visible: true, correct: true };
  const right = { ...left, origin: 1040, fcp: 110 };
  assert.deepEqual(timings(1000, [left, right]), { navMs: 80, paintMs: 150, tailMs: 70 });
  assert.deepEqual(timings(1000, [left]), { navMs: 80, paintMs: 120, tailMs: 40 });
  for (const bad of [{ fcp: 0 }, { origin: 999 }, { visible: false }, { correct: false }, { fcp: Infinity }]) {
    assert.throws(() => timings(1000, [left, { ...right, ...bad }]));
  }
  assert.throws(() => timings(1000, []));
});

test("拒绝错误的单页对照、伪复用、跨窗口、非相邻及错误搜索结果", () => {
  const pair = expectPair(8765, "sample").map((url, i) => ({
    id: i + 1, index: i, windowId: 1, url, status: "complete", splitViewId: 3,
  }));
  const verify = (tabs, single = false, previous) => verifyLayout({ tabs }, 1, 8765, "sample", single, previous);
  assert.deepEqual(verify(pair), pair);
  assert.deepEqual(verify(pair, false, pair), pair);
  assert.equal(verify([{ ...pair[0], splitViewId: -1 }], true), undefined);
  assert.throws(() => verify(pair, true));
  assert.throws(() => verify(pair.map(t => ({ ...t, splitViewId: 7 })), false, pair));
  for (const bad of [{ id: 4 }, { index: 5 }, { windowId: 2 }, { url: "about:blank" }, { status: "loading" }]) {
    assert.throws(() => verify([pair[0], { ...pair[1], ...bad }], false, pair));
  }
});

test("基准成功后原始数字进入 JSON，未附加控制台不报告为零错误", async () => {
  const benchmark = { rows: { new: [{ navMs: 40, paintMs: 65, tailMs: 25 }] } };
  const step = { id: "BENCH", kind: "auto", title: "基准", run: async () => ({ status: "pass", detail: "ok", benchmark }) };
  const results = await runSteps([step], {});
  const { json, md } = renderReport({ results, args: parseArgs(["--benchmark", "--cold=1"]) });
  assert.deepEqual(json.results[0].benchmark, benchmark);
  assert.match(md, /计时期间未采集/);
  assert.doesNotMatch(md, /调试会话让 SW 一直存活/);
});
