# 能力清点（`openspec/specs/` 下已有 baseline 时必做）

**触发条件**：`openspec/specs/` 下已有 baseline 时必做；greenfield 首个 change 的 specs 为空 → 跳过，无既有能力面可对照。

动笔 proposal 前先清点既有能力面，避免与既有 capability 撞名/撞职责的重复项（不暴露会拖到 archive sync 主 spec 才报错）。

**清点动作**：

```bash
openspec list --specs
```

对照本次 change 要建/改的行为，逐项回答三问，结论写进 proposal 的「系统工程影响评估」节"影响哪些分系统"字段下：

1. 本次 change 落在哪个**既有** capability，还是确属**新** capability？
2. 若新增：capability 名是否用 durable behavior 名（如 `user-auth`），而非实现视角名（如 `add-login-endpoint`）？是否与既有 capability 撞名或撞职责？
3. 若修改既有：本次 delta 落在该 capability 的哪些需求/场景？

4. **汇总三段**：已实现（既有能力已满足，勿当新增重复实现）/ 需扩展（第 3 问的 delta 落点）/ 需新增（第 1 问判新且不撞名）。结论写同一字段："需求覆盖度：已实现 X / 需扩展 Y / 需新增 Z"。

判出与既有 capability 撞职责 → 先澄清能力边界再往下写，不带着含糊的 capability 归属进入下一步（撞边界属设计期该改的方案，不是留到 apply/review 才发现的问题）。

**tier 分层**：tier-small 单分系统项目若 specs 下仅一个 capability 且本次明显落在其内，可只在 proposal 一行注明"落在既有 capability `<名>`"，不必展开三问。
