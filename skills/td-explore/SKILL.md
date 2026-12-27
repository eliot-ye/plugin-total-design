---
name: td-explore
description: 不带 stakes 的思考伙伴，需求不清时的主入口。触发场景：用户说"探索"、"explore"、"先想想"、"帮我想清楚 X"。用户想 build/fix/重构但需求不清时，优先路由到这里
user-invocable: true
argument-hint: <topic or question>
---

# td-explore

不创建 change、不写 artifact，只是**探索**。在用户还不确定要建什么的时候，agent 帮用户想清楚。

## 依赖技能

- `system-engineering`
- `field-assessment`

## 服务的主基调原则

**系统工程主基调第 2 条：总体设计部。** 具体动作：explore 在系统全局立场探索，不创建 change、不落盘 spec（见 Guardrails）；允许矛盾并存、不简化还原（主基调 4）。

## 输入 - 用户想探索的话题、问题、想法

**探索范围限定在本项目内。**

`$ARGUMENTS`

## 步骤

### 1. 激活主基调与配置层

1. **`system-engineering`** — 主基调四条进入上下文。
2. **profile × tier** — 调 `field-assessment` 判读 `$_TD_PROFILE` / `$_TD_TIER`，读表 1 + 表 2。profile 决定 explore 侧重点（greenfield 重候选方向，brownfield 重"动老代码的影响"，maintenance 重"生产稳定性"）。
3. **其余 constraint** — 只读强度值；触发判断归后续步骤。

### 2. 读现场背景（config.yaml context）

执行 `field-assessment` 的 `references/config-context-guidance.md` 引导流程，读 `openspec/config.yaml` 的 `context` 字段作探索现场背景（空则引导填写，用户跳过不阻塞）。

### 3. 读现有 context

- 读项目当前状态（git log、项目清单文件如 package.json / Cargo.toml、目录结构），**同时识别既有架构风格与代码约定**（分系统边界、命名、模块组织、错误处理模式）
- 读相关已有 spec（`openspec/specs/` 下）、已有 change（`openspec/changes/` 下）
- 读 `openspec/todo.md` 的未勾选条目（`- [ ]`）——项目级候选池，作探索的候选方向输入；文件不存在 → 跳过，视为空池

识别出的既有架构与代码约定是候选方向的**隐性约束**：探索出的方向默认遵循既有架构与代码风格（主基调第 1 条"局部动作从整体性能反推"）；不遵循的方向必须显式标注"偏离既有架构/风格"及其理由。

### 4. 头脑风暴（总体设计部工作方式）

explore 阶段不落盘 spec，成果以对话形式交付（见步骤 6）。**工作方式三条（先问想达到什么 / 候选方向探索 / 允许矛盾）、frontier 轮次推进、入队判据（决策与事实分流）、产物要求、先验证为事实、与 `delay-decision` 的连接——全部见 `references/brainstorm-protocol.md`（单一事实源）**。

本节只持三条硬结论：

- **不直接给方案** — 开场问"你想达到什么？现在为什么不行？"，不是"我建议你这样做"。
- **不凑方向** — 每个候选方向给**具体草图**（示例输入→输出、行为片段、1–2 行伪代码），**不给抽象标签**（"稳健/激进方案"）；决策已闭合时输出"没有需要你的决策点，直接继续推进"，不为凑格式生成伪选项。
- **允许矛盾** — 用户说矛盾的话不强行调和，记下来让用户看到；承接链见 `references/brainstorm-protocol.md`。

### 5. 系统工程视角评估

**先判完整性口径，再评五维度**（本判据在 delay-decision 之前——延迟"怎么实现"的决策，不延迟"这个交付物该长成什么形状"的判断；漏判完整性口径是"最小实现交付"的首要来源）：

- **完整形状分流** — 该方向的目标交付物，完整形状是什么（核心路径 + 错误路径 + 边界情况 + 业务规则 + 非功能性约束 + 可配置面 + 该有的测试）？逐项标注：**本轮全做 / 刻意裁剪（裁了哪块、为什么、记入候选方向描述）/ 不适用**。七项口径定义见 `td-propose` 的 `references/proposal-required-sections.md`「完整形状与裁剪记录」（单一事实源）。
  - 判据：裁剪项必须有明确理由（YAGNI / 依赖未就绪 / 用户已另行拍板），**不得默认倒向"先做最小"**——默认最小 = 用户拿到骨架，不是拿到能用的东西。
  - 用户目标态是"完整可用的功能"时，完整性口径 = 完整形状；是"先验证方向"时，完整性口径 = 验证所需的最小切片。拿不准 → 作为决策点问用户，不替用户默认裁剪。
  - 完整性口径标注进候选方向描述——`/td-propose` 的 What Changes / Non-Goal 据此对齐，避免 explore 定了完整形状、propose 却悄悄缩回最小。

对每个候选方向评估五个维度（步骤 4 标注的深化）：影响哪些分系统 / 整体性能预期变化 / 是局部优化还是全局协调 / 局部优化对全局失调的风险 / 可逆性（two-way door / one-way door，`constraints` 的 `references/delay-decision.md` 检查的输入）。

评估侧重按步骤 1 判读的 `$_TD_PROFILE` 调整——各 profile 的特殊规则见 `field-assessment` 的对应变体文件（`references/profile-greenfield.md` / `references/profile-brownfield.md` / `references/profile-maintenance.md`，单一事实源）。

### 6. 总结给用户看

把帮用户理清的内容自然呈现：当前理解（复述问题、确认理解对了）、候选方向（每个标注系统影响）、未解决的矛盾、建议的下一步（通向 propose 或继续探索）。结构可随实际对话调整，但**「条目标号规则」除外**。

**条目标号规则**：凡**需要用户回复**的章节（通常是"候选方向"与"建议的下一步"），章节内条目标号按 `constraints` 的 `references/human-in-loop.md` 的「需用户回复的条目标号规则」执行——带章节前缀编号（如 `a1 / b1`），避免用户回复时无法对应条目。呈现时若引用 `a1` / `b1` 标签，其条目内容必须在同一可见上下文出现（标签定义内容的呈现纪律见 `system-engineering` 的「用户呈现纪律」节）。

### 7. 探索成果落池（可选）

探索产生了用户认可、但暂不立即 propose 的新方向时，问用户："要不要把探索出的候选方向记进 `openspec/todo.md` 待办池？"——落池 = 记为 backlog 候选，等 `/td-propose` 时从池里挑，不占并发。用户同意 → 触发 `todo-pool` 的「落池条目」子流程；拒绝 → 跳过，不强制。

## Guardrails

- 不创建任何 change 文件
- 不修改代码
- 对话中的想法允许矛盾，不急着自洽
- 用户想直接跳到 propose → 提醒："explore 是为了想清楚建什么，跳过可能让你 propose 错方向。但你是 boss，你说跳就跳。"
