// 快捷键轮换：为目标标签选择下一个引擎。纯逻辑，不得引用 chrome。

// 按这一对的 kind 取轮换候选：图片查询对用以图搜图引擎、不看 cycleExclude（它们没有“参与快捷键轮换”开关）；
// 搜索对和文字查询对用文字引擎并跳过 cycleExclude。搜索对还跳过当前左侧引擎 sourceEngineId（左右同一个引擎没有意义）；
// 查询对的 source 是网页，无需排除引擎。
export function cycleCandidates(cfg, kind, sourceEngineId) {
  if (kind === "image") return { engines: cfg.imageEngines, exclude: [] };
  const exclude = kind === "search" && sourceEngineId ? [...cfg.cycleExclude, sourceEngineId] : cfg.cycleExclude;
  return { engines: cfg.engines, exclude };
}

// 跳过已排除的引擎和目标标签的当前引擎，按显示顺序从当前引擎往后找，
// 到末尾回到开头；当前引擎已不在列表里（被删除或隐藏）时取第一个候选；没有候选返回 null。
// 搜索对的左侧由 cycleCandidates 放进 cycleExclude。
export function nextCycleEngine(engines, currentEngineId, cycleExclude = []) {
  const excluded = new Set(cycleExclude);
  const candidates = engines.filter(e => !excluded.has(e.id) && e.id !== currentEngineId);
  if (!candidates.length) return null;
  const at = engines.findIndex(e => e.id === currentEngineId);
  if (at === -1) return candidates[0];
  const after = engines.slice(at + 1).find(e => candidates.includes(e));
  return after ?? candidates[0];
}
