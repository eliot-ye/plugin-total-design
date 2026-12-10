# WIP 限制

## 服务的主基调原则

**系统工程主基调第 4 条：开放的复杂巨系统。** 复杂巨系统不能并行硬解。同时开太多 change，彼此的相互作用无法被 agent 同时持有——每个 change 都半途而废，整体性能下降。

WIP 提示阈值是**软提示机制**，不是硬阻塞——它提醒用户"有多个 change 只 propose 没 apply/archive"，但不阻断流程。这符合本 plugin"触发式而非强制"的哲学：约束的作用是让风险可见，不是替用户拍板。

## 规则

活跃 change 数的提示阈值按当前 tier 查表 1 的 wip-limit 行取值（表 1 见 `field-assessment/references/strength-matrix.md`）——该值是**提示阈值**，不是闸门。

"活跃"定义：已经 `/td-propose` 但还没 `/td-archive` 的 change。

### 软提示机制

执行规则：

1. **检测**：`/td-propose` 或 `/td-apply` 在前置检查时，读当前活跃 change 数与提示阈值对比。计数用 `openspec list`（只列活跃 change，`archive/` 目录下的不计入——与上文的"活跃"定义一致）。
2. **未达阈值**：继续执行，不提示。
3. **已达阈值（软提示，不阻塞）**：
   - **不阻塞**当前 `/td-propose` 或 `/td-apply`，继续执行后续步骤。
   - 给出一行提醒："当前活跃 <实际数> 个 change（tier-<当前 tier> 提示阈值 <阈值>）。堆积的 change 会摊薄每个 change 得到的注意力——建议先 `/td-archive` 一个。"
   - 有 change 已 propose 但超过 7 天未 apply 时，额外提醒："M 个 change 已 propose 未实施超过 7 天，建议 review 优先级或撤回。"
4. **长期堆积检测**：连续 3 次检测都达阈值 → 在 `/td-system-audit` 报告中列为"长期 WIP 堆积"项，提示用户 review 未完成 change 的优先级。

### 堆积的代价（为什么仍有价值）

软提示不阻塞，但堆积的风险客观存在——提示本身要讲清代价，否则用户会习惯性忽略：

- **注意力摊薄**：N 个活跃 change，每个得到的上下文关注度约 1/N，每个都更容易半途而废。
- **隐性 buffer 压缩**：跨 change 的注意力分散会压缩每个 change 关键链的 buffer（见同目录 `critical-buffer.md` 的「隐性 buffer 压缩」节）。
- **冲突窗口**：多 change 改同一 codebase 时冲突概率随并行数上升（见同目录 `brooks-law.md`）。

### 常见合理化

| 合理化（agent 或用户对自己说的话） | 现实 |
|---|---|
| "这些 change 互不相关，不会互相干扰" | "相互作用无法同时持有"不依赖主观相关性——上下文切换成本、buffer 压缩、冲突窗口都是客观存在（主基调第 4 条） |
| "先开几个，回头立刻 archive" | "立刻"没有控制流保证——堆积的 change 就是给 `/td-system-audit` 留的长期风险项 |
| "提示而已，无视就好" | 忽略提示 = 主动放弃堆积防护；代价在堆积爆发时由用户承担 |

## 触发时机

- 用户想 `/td-propose` 一个新 change，而活跃 change 数已达提示阈值
- 用户想同时推进多个 change
- **`/td-system-audit` 定期检查时**：长期堆积（连续 3 次达阈值）作为审计项呈现

## 触发时 agent 应做的事

执行 `## 规则` 节的「软提示机制」——给提示、说明代价、继续执行，不阻塞、不等待用户决策。

## 不做的事

- 不阻塞用户的 `/td-propose` 或 `/td-apply` 操作
- 不要求用户先确认风险才继续
- 不自动 archive 用户的 change
- 不反复长篇解释——一行提醒 + 一行代价说明即可