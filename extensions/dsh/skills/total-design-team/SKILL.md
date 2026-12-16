---
name: total-design-team
description: 在共享任务看板上编排一个专家子代理团队——Lead 走契约脊柱，teammate 并行化阶段内部。
whenToUse: 当任务需要多角色并行推进、Lead 只做协调而不亲手做完所有工作时触发。含与 total-design 的 td 工作流结合时的编排映射。
user-invocable: true
---

# 专家团队工作流

## 依赖技能

- `writing-plans` —— 把目标拆成有界任务，是本 skill「拆解」步的输入。
- `systematic-debugging` —— 执行中出现不明失败时按 4-phase 找根因，禁止无根因改动。
- `verification-before-completion` —— 汇总收尾步，Lead 在给出最终答复前必须先跑验证。

## 正文

本 skill 在 Team 模式开启的会话里运行：你（Lead）与所有派生的 teammate 共享**同一个工作目录、同一套文件系统、同一块共享任务看板**。你的职责是**组织工作**，不是亲手做完所有事。

### 任务何时适合团队

| 任务特征 | 适合 | 说明 |
|---|---|---|
| 长链多阶段、阶段相对独立 | ✅ | 可拆成多任务并行 |
| 角色边界清晰（研究/实现/评审/验证） | ✅ | 每个专家各司其职 |
| 存在可并行的部分 | ✅ | 提升吞吐 |
| 需要多轮迭代 | ✅ | 后步消费前步产物 |
| 简单问答 / 单步操作 | ❌ | 自己做，不要拉团队 |

典型场景：深研某个子系统并产出报告、需求 → 提案、多角色内容生产、复杂任务的拆分执行。临时环境故障、一次性事实、个人偏好**不应**成为建团队的理由。

### 与 td 工作流结合时的契约脊柱

**关键原则：契约脊柱（td-* 的 agree-before-you-build）是 Lead 独占的，不可委派。** Lead 亲自加载 td-* skill、亲自主持用户裁决；teammate 只在**阶段内部**并行化工作，不承担脊柱。脊柱按序、串行、用户可见：

1. **td-explore** —— 需求不清时先探索，无 stakes、无 artifact。
2. **field-assessment** —— 现场判读 profile × tier，会话内缓存。
3. **td-propose** —— 写 change 的 proposal / design / tasks artifact，然后跑方案 review；架构级 critical 阻塞 apply。
4. **用户批准** —— 方案 review（`td-propose` 步骤 7）通过后再拿用户同意，拿到前**不开始** apply。这是「agree before you build」契约点的**单会话形态**，不是新增门：slash 驱动时该同意由用户自己运行 `/td-apply` 这个动作体现，团队模式里 Lead 在一个会话内走完脊柱、没有这个动作，所以必须显式停下由用户放行；review 门（含架构级 critical 阻塞）仍由 `td-apply` 步骤 4 复核持有，不允许绕过。
5. **td-apply → td-archive** —— 按 tasks 实施，跑两层最终验证（含跨分系统边界）出证据，归档。

**并行发生在阶段内部，不跨脊柱**：

| 阶段 | 并行位置 | teammate | 说明 |
|---|---|---|---|
| explore 前 | 并行调研 | explorer（每子系统问题一个） | 只读，产出事实供 propose |
| apply 中 | tasks 里**显式标注并行**的任务 | implementer（每不相交写入范围一个，通常每子系统一个） | 按 `writing-plans` 的分系统边界切；关键链任务不并发 |
| apply 后 | 验证按维度并行（只产出证据） | verifier（每维度一个） | 独立复验，出证据；6.1–6.5 门本身串行、不并行 |

### 编排流程

1. **理解目标**：识别哪些阶段可并行、哪些必须等待前序；若有 td 契约，先定位脊柱与阶段内并行点。
2. **组建专家**：用 `subagent` 派生 teammate，每个给一段精确 `description`（明确职责、产出形态、写入范围、应加载的 skill），并给可识别的名字（如 `explorer` / `implementer` / `verifier`）。
3. **看板拆解**：**执行开始前**用 `team_task_create` 建好所有任务。每个任务写清——
   - 交付物是什么；
   - 阻塞依赖（`blockedBy`）：一个任务只有等它的全部阻塞任务 `complete` 后才可被认领；
   - 建议写入范围（`writeScopes`，advisory）：让不同 teammate 修改**不相交的路径**。
4. **执行**：teammate 各自 `list` → `get` → 用当前 `revision` 认领 → 执行 → `complete`。**就绪/建任务不会唤醒空闲 teammate**——需要某个成员行动时，用 `send_message` 直接叫它，不要只改看板。
5. **汇总验收**：等必需 teammate 全部完成，Lead 亲自 review 合并后的 diff、跑验证门（td 场景含 6.1–6.5 完成判定 + 6.2 跨分系统边界验证）、收集证据，然后才给用户最终答复并归档。

### 硬约束

- **契约脊柱不委派。** teammate 只做阶段内切片；artifact、review、用户裁决、archive 都是 Lead 的。
- **并行是刻意选择，不是默认。** 只适用于 tasks 里显式标注并行的任务；不碰串行门（apply 前 review、两层最终验证、archive）。
- **写入范围重叠只是建议，不是锁。** 共享目录下没有文件锁：并行改同一文件会互相覆盖。划分任务时保证路径不相交；有疑虑时让 Lead 在收尾统一 review 最终 diff。
- **任务所有权不会自动释放。** teammate 被打断、卡住或退出都不会释放它持有的任务；Lead 可把任务 reassign 给自己或任意可达的后代，其余成员自己认领就绪任务。
- **一个任务一个所有者。** 进度通过 `team_task_list` 和每个任务的 `revision` 跟踪，不靠记忆。
- **小任务自己做。** 只有任务真可并行时才全员拉起；协调本身有成本。

### 任务工具

| 工具 | 用途 |
|---|---|
| `team_task_create` | 建一个未认领的 pending 任务 |
| `team_task_list` | 按创建顺序列出当前看板 |
| `team_task_get` | 读单个任务及其就绪诊断 |
| `team_task_update` | 对某个任务做一次 compare-and-set 状态转移 |

任务流转：`pending → claimed → complete`（或 `blocked`，直到阻塞解除）。`owner` 可填 `lead`、完整成员名（如 `reviewer/checker`）或 Session id。改任务时必须带当前 `revision` 做乐观并发控制。
