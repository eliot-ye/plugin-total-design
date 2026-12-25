# archive 前置检查（`td-archive` 步骤 2 的判据文件）

> `td-archive` 步骤 2「前置检查」的单一事实源。检查项与"缺一项不放行 archive"的判定以本文件为准。

## tasks 全 done

所有 tasks.md 里的任务都 `[x]` 了吗？未全 done → 不放行 archive。

## verification-before-completion 已跑

含 change-level + 系统级（跨分系统边界，proposal 标注了受影响分系统时）两层验证，缺一层不算完成。

## change 级收尾 review Verdict 检查

`td-apply` 步骤 6.3 是完成判定链的硬步骤，本步复核其结论。读 `openspec/changes/<change-name>/reviews/` 下最新一份 change 级收尾 review 报告的 Verdict 锚点行（落盘约定见 `requesting-review` 的 `references/review-execution.md`「三、报告落盘」节）——`APPROVED` / `APPROVED_WITH_CHANGES` → 放行；`MUST_FIX_CRITICAL` 或无 review 报告（scope-small 的保底抽查也算，不得因 scope-small 跳过本检查）→ **阻塞 archive**，提示用户回 `/td-apply` 步骤 6.3 修复 critical 或补做收尾 review。缺报告且无法回溯（如 apply 跨会话中断未落盘）→ 停下问用户是否重跑 6.3。

## `reviewed-by:` 隔离标注复核

同一份收尾 review 报告，读其 Verdict 锚点行旁的 `reviewed-by:` 行（落盘约定含此行，见 `requesting-review` 第 3 节）——`subagent` / `unisolated-self` 二者必居其一。

- `reviewed-by: subagent` 但报告无对应逐字回传的报告原文支撑（如只写了「已派发 subagent」却无结论、或通篇是作者自评口吻）→ 视同编造 Verdict，**阻塞 archive** 并按 `requesting-review` 的 `references/review-isolation.md`「防编造 gate」节回正。
- `reviewed-by: unisolated-self` 是合法降级（隔离不可得时如实标注），放行——**判据是标注是否如实，不是有没有用 subagent**。
- 缺 `reviewed-by:` 行本身 → 按「无 review 报告」同口径处理（机械可检），阻塞 archive。

## `td-cut:` 砍角标注收敛检查

对本 change 改动过的代码 grep `td-cut:` 标注（约定见 `constraints` 的 `references/delay-decision.md` 的「`td-cut:` 砍角标注」节）——每条标注必须已收敛：已升级实现 / 已进 `openspec/todo.md`（走 `todo-pool`）/ 经用户确认接受为长期现状。未收敛的标注 → 停下问用户归哪类，不接受"留着不管"。
