// 独立基准：不挂控制台收集器。时间来自页面自身，等待、读回和清场均不计入。
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { EXT_ID } from "../config.mjs";
import { SRC_DIR } from "../ext.mjs";
import { E2E_LOCALE } from "../i18n.mjs";
import { keepSetupDone, setDone } from "./b19.mjs";
import { metrics } from "../screen.mjs";
import { fixWindow, WIN_H, WIN_W } from "./xauto-lib.mjs";
import { checkPairRecords, readRecords } from "./v03-lib.mjs";
import { evalIn, expectPair, findPair, nonce, pageTargets, resetTabs, splitPairs, trigger } from "./util.mjs";

const PREFIX = `chrome-extension://${EXT_ID}/`;
const WARMUP = 3;
const round = x => Math.round(x * 10) / 10;
const check = (ok, why) => { if (!ok) throw new Error(why); };

// 同一提交上也可能有未提交的实验改动，按实际加载的源码目录区分。
function sourceDigest() {
  const hash = createHash("sha256");
  for (const entry of readdirSync(SRC_DIR, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile()).map(e => join(e.parentPath, e.name)).sort()) {
    const data = readFileSync(entry);
    hash.update(entry.slice(SRC_DIR.length)).update("\0" + data.length + "\0").update(data);
  }
  return hash.digest("hex");
}

// 最近秩法。每个样本先取两侧中较晚的时间，再对整组排序。
export function percentiles(values) {
  check(values.length && values.every(v => Number.isFinite(v) && v >= 0), "耗时样本无效");
  const sorted = [...values].sort((a, b) => a - b);
  const at = q => sorted[Math.ceil(q * sorted.length) - 1];
  return { p50: at(0.50), p95: at(0.95), p99: at(0.99) };
}

export function timings(start, pages) {
  check(Number.isFinite(start) && [1, 2].includes(pages.length), "触发时间或页面数无效");
  for (const p of pages) {
    check(Number.isFinite(p.origin) && p.origin >= start && Number.isFinite(p.fcp) && p.fcp > 0, "导航或首绘时间无效");
    check(p.visible && p.correct, "结果页在首绘时不可见、内容错误或未正常加载");
  }
  const nav = Math.max(...pages.map(p => p.origin - start));
  const paint = Math.max(...pages.map(p => p.origin - start + p.fcp));
  return { navMs: round(nav), paintMs: round(paint), tailMs: round(paint - nav) };
}

function summarize(rows) {
  return Object.fromEntries(Object.entries(rows).map(([name, items]) => [name, {
    n: items.length, ...Object.fromEntries(["navMs", "paintMs", "tailMs"].map(k => [k, percentiles(items.map(r => r[k]))])),
  }]));
}

// 只在本地回显页读 Performance API。轮询到结果再读取，不能用 Node 看到标签的时刻代替首绘。
const readPaint = q => `(() => {
  const fcp = performance.getEntriesByName("first-contentful-paint", "paint")[0]?.startTime;
  if (!fcp || document.readyState !== "complete") return null;
  const states = performance.getEntriesByType("visibility-state").filter(e => e.startTime <= fcp);
  return { origin: performance.timeOrigin, fcp, visible: !document.hidden && states.at(-1)?.name === "visible",
    correct: document.querySelector("p")?.textContent === ${JSON.stringify(q)} };
})()`;

async function collectPages(ctx, urls, q, targetId) {
  const limit = Date.now() + 8000;
  while (Date.now() < limit) {
    ctx.signal.throwIfAborted();
    const pages = await pageTargets(ctx.browser);
    const targets = urls.map(url => pages.find(p => p.url === url));
    if (targets.every(Boolean)) {
      check(targets[0].targetId === targetId, "左侧没有复用原标签");
      const data = [];
      for (const p of targets) data.push(await evalIn(ctx, p.targetId, readPaint(q)));
      if (data.every(Boolean)) return data;
    }
    await delay(100, null, { signal: ctx.signal });
  }
  throw new Error("未等到本地结果页首绘");
}

export function verifyLayout(state, baseId, port, q, single, previous) {
  const pairs = splitPairs(state);
  const tab = state.tabs.find(t => t.id === baseId);
  if (single) {
    check(!pairs.length && tab?.url === expectPair(port, q)[0] && tab.status === "complete" &&
      (tab.splitViewId ?? -1) === -1, "单页对照不是原标签上的普通搜索");
    return;
  }
  const pair = findPair(state, port, q);
  check(pairs.length === 1 && pair && pair[0].id === baseId && pair[0].windowId === pair[1].windowId &&
    pair[0].index + 1 === pair[1].index, "搜索没有在原标签上建成预期分屏");
  if (previous) check(pair[1].id === previous[1].id && pair[0].splitViewId === previous[0].splitViewId, "复用时新建了分屏或右侧标签");
  return pair;
}

async function measure(ctx, base, single = false, previous) {
  const q = "bench" + nonce(), urls = expectPair(ctx.port, q);
  const url = single ? urls[0] : trigger(ctx.port, q);
  const start = await evalIn(ctx, base.targetId, `(() => {
    const start = performance.timeOrigin + performance.now();
    location.assign(${JSON.stringify(url)});
    return start;
  })()`);
  await delay(280, null, { signal: ctx.signal });
  const pages = await collectPages(ctx, single ? [urls[0]] : urls, q, base.targetId);
  const sample = timings(start, pages);
  // 冷启动时等首绘后再访问扩展，以免 evalExt 提前重开设置页。
  const pair = verifyLayout(await ctx.ext.state(), base.tabId, ctx.port, q, single, previous);
  if (pair) {
    const records = await readRecords(ctx, pair.map(t => t.id));
    const errors = checkPairRecords(records, ...pair, { mode: "split", splitViewId: pair[0].splitViewId,
      engines: ["ea", "eb"], query: q });
    check(!errors.length, "两侧搜索记录未通过核验");
  }
  return { pair, sample };
}

const hasWorker = ts => ts.some(t => t.type === "service_worker" && t.url === PREFIX + "background.js");
async function waitForIdle(ctx) {
  const { browser, signal } = ctx;
  const before = await browser.targets();
  check(hasWorker(before), "未观察到后台运行，无法确认自然回收");
  for (const page of before.filter(t => t.type === "page" && t.url.startsWith(PREFIX + "options/"))) {
    await browser.client.send("Target.closeTarget", { targetId: page.targetId });
  }
  const limit = Date.now() + 50000;
  while (Date.now() < limit) {
    await delay(2000, null, { signal });
    const targets = await browser.targets();
    if (!hasWorker(targets) && !targets.some(t => t.type === "page" && t.url.startsWith(PREFIX))) return;
  }
  throw new Error("后台或扩展页面仍在运行，不能计为冷启动");
}

// 基准没有启用 xinput，仍须按嵌套显示的规则归位并检查窗口没有被裁切。
export async function prepareBenchmarkWindow(ctx, targetId, remember) {
  await fixWindow({ ...ctx, gx: { nested: "xvfb" } }, targetId, { remember });
  const m = await metrics(ctx.browser, targetId);
  check(m.screenX === 0 && m.screenY === 0 && m.outerWidth === WIN_W && m.outerHeight === WIN_H &&
    m.dpr === 1.5, "测试窗口未匹配 Xvfb 的位置、尺寸或缩放");
  return m;
}

async function runBenchmark(ctx, { samples, cold }, digest) {
  check(!ctx.consoleCollector, "计时不能附加控制台收集器");
  await setDone(ctx, true);
  const base = await resetTabs(ctx);
  const screen = await prepareBenchmarkWindow(ctx, base.targetId);
  const rows = {};
  const add = (name, row) => (rows[name] ??= []).push(row);
  for (let i = -WARMUP; i < samples; i++) {
    ctx.signal.throwIfAborted();
    const control = async () => {
      const { sample } = await measure(ctx, await resetTabs(ctx), true);
      if (i >= 0) add("single", sample);
    };
    if (i % 2 === 0) await control();
    const site = await resetTabs(ctx);
    const created = await measure(ctx, site);
    const reused = await measure(ctx, site, false, created.pair);
    if (i >= 0) { add("new", created.sample); add("reuse", reused.sample); }
    if (i % 2 !== 0) await control();
    if (i >= 0 && (i + 1) % 25 === 0) ctx.log(`热启动已完成 ${i + 1}/${samples} 轮`);
  }
  for (let i = 0; i < cold; i++) {
    const site = await resetTabs(ctx);
    await waitForIdle(ctx);
    add("cold", (await measure(ctx, site)).sample);
    ctx.log(`自然回收后已完成 ${i + 1}/${cold} 轮`);
  }
  check(sourceDigest() === digest, "基准期间源码发生变化，请重新运行");
  const summary = summarize(rows);
  const lines = ["毫秒，按 P50 / P95 / P99 列出，从本地页面发起导航起算"];
  const format = m => [m.p50, m.p95, m.p99].join(" / ");
  for (const [name, s] of Object.entries(summary)) {
    lines.push(`${name} (n=${s.n})  导航 ${format(s.navMs)}  首绘 ${format(s.paintMs)}  导航后 ${format(s.tailMs)}`);
  }
  lines.push("src SHA-256 " + digest);
  return { status: "pass", detail: lines.join("\n"),
    benchmark: { version: 1, sourceSha256: digest, screen, locale: E2E_LOCALE, warmup: WARMUP, summary, rows } };
}

export function benchmarkStep(config) {
  const digest = sourceDigest();
  return {
    id: "BENCH", title: "本地搜索性能基准", kind: "auto", needs: [],
    timeoutExtraMs: config.samples * 5000 + config.cold * 60000,
    run: ctx => keepSetupDone(ctx, () => runBenchmark(ctx, config, digest)),
  };
}
