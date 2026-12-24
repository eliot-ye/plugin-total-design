# Review 常见合理化（agent 自欺清单）

> `requesting-review` 的防自欺清单。表左是 agent 常对自己说的话，右是现实。

| 合理化（agent 对自己说的话） | 现实 |
|---|---|
| "我自己写的我清楚，不用派 subagent" | 作者上下文自评=既当运动员又当裁判，隔离就是为了打破这个（见 `review-isolation.md`）——必须尝试 subagent |
| "change-scope 是 scope-small，保底抽查，我自评一遍就行" | scope 降的是**查的维度数**，不降**隔离要求**——两者正交。`scope-small` 保底指的是"只查 Spec compliance + 安全红线"，不是"由谁来查"；自评仍只可能是降级形态，须标 `reviewed-by: unisolated-self`，或走 subagent 隔离。拿 scope 小当自评默认路径 = 把隔离要求静默豁免（`td-apply` 步骤 6.3 明写此正交关系） |
| "subagent 派出去了，先按 APPROVED 往下走" | 「已派出」≠「已回传」——没逐字看到报告就不准写 `reviewed-by: subagent`，写 `PENDING_RESULT` 等回传（防编造 gate） |
| "这个 critical 太吹毛求疵了，降成 warning" | 判级由证据位置和触发条件决定，不由"我觉得严不严重"决定——指得出 `file:line` 且说得出触发条件就是 critical |
| "warning 不阻塞，先记着继续" | warning 确实不阻塞，但 critical 不行——先分清这条到底是 warning 还是 critical，别拿 warning 规则豁免 critical |
| "这条缺陷移出 scope 记 todo，不用问用户" | 移出 scope / 降级 / park 等「不处置类」结案是 scope 级决策——review 报告的处置建议 ≠ 用户拍板，agent 自决 = 越权（`constraints` 的 `references/human-in-loop.md` 必停场景）；把建议当已拍板事实去核对，review 就成了越权背书 |
| "这是 spec §X 明确指示的行为，改它违背 spec + YAGNI 排除——不改" | 拿 spec / YAGNI 当权威把 review finding 合法化掉，是 park 的隐蔽形态。spec 确实这么写 → 走「设计回写」改 artifact 再评；spec 没写 → 这条就是该修的 finding。两条路都通，唯独"引用权威然后不改"不通 |
| "review 太慢了，跳过直接 apply" | review 是完成判定链的一环，跳过=未完成——apply 前/收尾前的 review 不可省 |
| "工具 review 报了一堆，都是 nit" | 按严重度映射逐条判，别一锅端——P0/P1 是 critical，混在 nit 里也要捞出来 |
| "架构看起来合理，不用查清单" | 方案 review 查的是高内聚/低耦合/循环依赖/隐式依赖，"看起来"不是判据——过 `proposal-review-checklist.md` |
