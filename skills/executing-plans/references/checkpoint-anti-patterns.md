# Checkpoint 反模式（`executing-plans` 的防自欺清单）

> `executing-plans`「常见合理化」的单一事实源。

| 合理化（agent 对自己说的话） | 现实 |
|---|---|
| "关键链任务做完了，但用户正忙，跳过 checkpoint" | 关键链完成是 checkpoint 的**检查触发**——内务（review/audit/记账）静默做，命中真必停才停车。跳过的是"检查"本身，不是"打扰用户" |
| "这个 checkpoint 内容不多，合并到下一个一起问" | 每个关键链任务完成是一次独立检查——静默内务可以累积，但**命中 one-way door 类真必停绝不能攒到下一个门一起问**，one-way door 要当场纠偏 |
| "任务失败 2 次了，再试一次说不定就过" | 2 次失败=触发 `systematic-debugging` 找根因，不是再蛮干一次（阈值归该 skill）——3 次才回来反思 plan |
| "失败原因我大概知道，不用走 4-phase" | "大概知道"是猜——4-phase 是防猜的，走 `systematic-debugging` |
| "checkpoint 时 review 太重了，这任务风险低" | 静默 checkpoint 里 review 深度由任务风险字段决定（见 `requesting-review` 第 1 节），低风险本就轻且不打断用户——不是跳过的理由；判出 critical 仍显式打断 |
| "估时超了但我觉得能追回来，不用记" | >2x 估时不是独立停车理由，但要留 `Ruling:` 记账（见 `executing-plans` 步骤 1.3），"能追回来"是赌——记账让总体设计部在下一次门看到偏差 |
