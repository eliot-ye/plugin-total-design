# Caller Impact 实测与 scope 升级回路

> `td-apply` 步骤 4 Caller Impact 实测子节的判据文件——进入任务实施前，复核方案 review 结论通过后执行。触发条件、四类变更点定义与边界裁定见 `td-apply/references/change-point-classes.md`（单一事实源）。

## 一、Caller Impact 实测（任务实施前的闸门）

**触发**：是否主动实测由本文件第三节 tier 分层判定——tier-large 无条件实测；tier-medium 满足信号才实测；tier-small 默认跳过（不给小改动加流程开销）。触发条件未命中本身不构成跳过依据：tier 门判为需实测时必做。

**执行（实测为主——caller 清单由引用搜索实测产出，不由人工预判清单充当）**：

1. 对 proposal 标注的每个变更点，用符号引用搜索 / 调用方追踪 / 文本 grep 类工具实测 caller，产出 caller 清单（file:line + 调用形式）。
2. 逐 caller 确认兼容（签名匹配 / 返回值未被消费 / 装配点已接 / 语义不变），记录确认结论。
3. 实测发现 proposal 未标注的 caller，或与已知 caller 的预判结论冲突 → 补做兼容确认，或经步骤 5 的 apply 全局必停通道上报「超出当前 change scope」——不得静默跳过。

## 二、scope 升级回路（实测发现超 scope 时，C1）

实测发现 proposal 未标注的 caller 且命中 `td-apply/references/change-point-classes.md` 的更高档触发条件（触碰 ①③ 类高危变更点 / 跨分系统数超出原判 / 含"偏离既有架构"）→ **不得静默沿用原 scope 档位**，按以下五步执行：

1. **重判 change-scope**：判据见 `td-propose` 步骤 7 的 `references/change-scope-criteria.md`（单一事实源），按当前实测到的真实影响面重新判读。
2. **升级则更新锚点行**：proposal.md 影响评估节的 `change-scope:` 锚点行改写为新档位（锚点行是判据的投影，投影更新 ≠ 引入第二判据源）。
3. **留 `Ruling:` 记账**：为什么升级、命中哪条更高档触发条件、升级前后档位变化——记在 tasks.md 对应任务验证证据附注（`Ruling:` 形态见 `constraints` 的 `references/human-in-loop.md`）。
4. **重触发对应新 scope 档位的方案 review**：调 `requesting-review` 的方案 review（§5），按新 scope 查 `requesting-review` 的 `references/proposal-review-checklist.md` 对应节（档位与节的对应关系以 `requesting-review` 的 `references/proposal-review.md`「change-scope 分层」表为准）；**升级触发 review 判出 critical → 阻塞实施**，按 `requesting-review` 的 Verdict 分级语义处理。
5. **触发既有验证证据重跑**：scope 升级扩了影响面，升级前的既有验证（change-level / 跨分系统边界）按 `verification-before-completion` 的「之前测过」条视为失效，重跑受影响边界的验证，全绿才继续实施。

## 三、tier 分层

（本层是实测层，预判标注见 `td-propose` 步骤 6.c 的 caller impact 分析节）

- `tier-large` = 硬闸门：无条件实测；caller 清单 + 逐 caller 结论未产出，不进入任务实施。
- `tier-medium` = 信号触发：满足任一信号则强制实测（变更点命中四类变更点任一类 / proposal 对某已知 caller 标注"需适配" / 方案 review 对 caller 影响提出疑问）；纯内部实现细节且无信号 → 可跳过并在 tasks.md 记录理由。
- `tier-small` = 提醒：默认跳过。

caller 清单与结论记录到 tasks.md（对应任务的验证证据或单独附注）。

**注意**：tier-small 项目里若实测真发现了超 scope 的未标注 caller，仍走本文件第二节升级回路——**tier 门控制"要不要主动实测"，不控制"实测发现问题时怎么办"**（后者是 change-scope 轴，与 tier 正交）。