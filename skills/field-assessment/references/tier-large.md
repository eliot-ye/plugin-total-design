# Tier: Large（大型系统）

本文件是 `field-assessment` tier 维度三变体之一。判读命中 `tier-large` 后读本文件（判据见 `identification-flow.md`「### 3. 判读 tier（三选一）」节，任一成立取最高）。

## 特殊规则

### 1. 总体设计文档必填

large 系统的每个 change，proposal 里必须附"总体设计文档"：

- 这个改动在系统层次里的位置
- 影响的所有分系统
- 与最近 archive 的 change 的关系
- 是否触发跨分系统协调
- 术语表：本 change 引入的新领域概念，逐个给标准名 + 需避免的同义词（沿用 baseline 既有术语与用户原词，不另造同义词、不在中英之间随意切换）；无新概念时写"沿用既有术语，无新增"

没这份文档，不允许 `/td-apply`。

「这份文档」的判定口径：前 4 项缺失任一 → apply 不放行；术语表（第 5 项）填"沿用既有术语，无新增"即视为满足，不以内容多少设门。

### 2. WIP 限制

大系统并行硬解风险最高。提示阈值按表 1 的 wip-limit 行取值（表 1 见 `strength-matrix.md`），达阈值时给最强提示——该值是提示阈值，不阻塞。

若用户达阈值后仍要继续并行，按 `constraints` 的 `references/wip-limit.md` 的「软提示机制」呈现堆积代价，并联动 `brooks-law` 的协调成本提醒与 `critical-buffer` 的 buffer 摊薄评估（human-in-loop 第 6 类通道负责把代价说清，不阻塞）。

### 3. 关键链 buffer

大系统的不确定性最高——集成问题、跨团队协调、生产环境意外。buffer 比例按表 1 的 critical-buffer 行取值。buffer 不是"浪费"，是"必然需要的容量"。

### 4. 周期性 system-audit

大系统的"局部优化制造全局失调"风险最高。`project` scope audit 频率见表 3 的 tier-large project scope 行（表 3 见 `audit-frequency.md`）。

audit 报告里特别关注：

- 最近是否有分系统在做"自己最优但损害邻居"的改动
- 关键链 buffer 是否被压缩
- 是否有"应该触发 human-in-loop 但没触发"的决策

系统有子系统独立定 tier 时，project scope audit 按子系统层次分别审计——执行规则见 `subsystem-tiering.md`。

## 与其他 tier 的切换

- 简化到更低 tier → 切 `tier-medium`（变体文件 `tier-medium.md`）
- 系统拆分成多个独立子系统 → 每个子系统独立定 tier（见 `subsystem-tiering.md`）
- 判据见 `identification-flow.md`「### 3. 判读 tier（三选一）」节（单一事实源）
