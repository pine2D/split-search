import { test } from "node:test";
import assert from "node:assert/strict";
import { setupView, isRealTrigger, addTryTab, TRY_TABS_MAX } from "../src/lib/setup-state.js";

const view = opts => setupView(opts);

// 工具栏试用一直可用。只有从设置页发起的示例和地址栏触发需要左侧站点授权。
test("首次打开先试用，再选是否配置地址栏；示例等左侧授权", () => {
  assert.deepEqual(view({}).steps, [{ id: "try", state: "needs-grant" }, { id: "add", state: "todo" }]);
});

test("只给左侧授权就能试搜示例", () => {
  assert.deepEqual(view({ leftGranted: true }).steps, [{ id: "try", state: "ready" }, { id: "add", state: "todo" }]);
});

test("曾成功触发且左侧已授权：不显示", () => {
  const v = view({ hasSuccessfulTrigger: true, leftGranted: true });
  assert.equal(v.mode, "hidden");
  assert.deepEqual(v.steps, []);
});

test("本页刚收到首次触发成功的通知：显示确认，不再显示步骤", () => {
  const v = view({ hasSuccessfulTrigger: true, leftGranted: true, showTriggerConfirmation: true });
  assert.equal(v.mode, "done");
  assert.deepEqual(v.steps, []);
});

test("曾成功触发但左侧授权被撤销：重新显示，只有第 1 步", () => {
  for (const showTriggerConfirmation of [false, true]) {
    const v = view({ hasSuccessfulTrigger: true, leftGranted: false, showTriggerConfirmation });
    assert.equal(v.mode, "regrant");
    assert.deepEqual(v.steps, [{ id: "grant", state: "todo" }]);
  }
});

test("缺省字段按“没有”处理", () => {
  assert.equal(setupView({}).mode, "steps");
});

// ---- isRealTrigger：go.html 写入一对搜索记录之后，是否来自真实触发 ----

test("写入一对、两侧和当前标签都不是“试一下”的标签：计入真实触发", () => {
  assert.equal(isRealTrigger({ tryTabs: [], tabIds: [1, 2] }), true);
  assert.equal(isRealTrigger({ tryTabs: [9], tabIds: [1, 2] }), true);
});

test("全新的相邻对（窄窗口）、在旁边新开的一对同样算：只看写入的标签 id", () => {
  // 相邻对与分屏写的都是同一对标签 id；在旁边新开一对时 tabIds 是当前标签加上新的两侧
  assert.equal(isRealTrigger({ tryTabs: [], tabIds: [5, 101] }), true);
  assert.equal(isRealTrigger({ tryTabs: [4], tabIds: [4, 102, 103] }), false);
  assert.equal(isRealTrigger({ tryTabs: [], tabIds: [4, 102, 103] }), true);
});

test("任一侧是“试一下”打开的标签：不算", () => {
  assert.equal(isRealTrigger({ tryTabs: [1], tabIds: [1, 2] }), false);
  assert.equal(isRealTrigger({ tryTabs: [7, 2], tabIds: [1, 2] }), false);
});

test("没有写入一对（tabIds 不足两个或不是整数）、tryTabs 形状不对：按安全的一侧处理", () => {
  assert.equal(isRealTrigger({ tryTabs: [], tabIds: [1] }), false);
  assert.equal(isRealTrigger({ tryTabs: [], tabIds: null }), false);
  assert.equal(isRealTrigger({ tryTabs: [], tabIds: [1, "2"] }), false);
  // 读不出 tryTabs（不是数组）当作空：此时只差“试一下”的排除，标签 id 照样核对
  assert.equal(isRealTrigger({ tryTabs: "x", tabIds: [1, 2] }), true);
  assert.equal(isRealTrigger({}), false);
});

// ---- addTryTab：“试一下”打开的标签 id 追加进 setupTryTabs ----

test("addTryTab：追加、去重、只留最近 max 个；不是数组当作空，不是整数不加", () => {
  assert.deepEqual(addTryTab([], 3), [3]);
  assert.deepEqual(addTryTab([1, 2], 3), [1, 2, 3]);
  assert.deepEqual(addTryTab([1, 3, 2], 3), [1, 2, 3]);
  assert.deepEqual(addTryTab(undefined, 3), [3]);
  assert.deepEqual(addTryTab(["x", 1], 3), [1, 3]);
  assert.deepEqual(addTryTab([1, 2, 3], 4, 3), [2, 3, 4]);
  assert.deepEqual(addTryTab([1], "4"), [1]);
  assert.equal(addTryTab(Array.from({ length: 60 }, (_, i) => i), 99).length, TRY_TABS_MAX);
});
