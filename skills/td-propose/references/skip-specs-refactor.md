# 纯重构逃生阀（`skip_specs`）

> `td-propose` 步骤 6.a 纯重构逃生阀的判据文件——纯重构 change 免编 spec delta 的判据、命中后的效果与约束以本文件为准。本条服务系统工程主基调第 4 条（开放的复杂巨系统）：specs 描述可观察行为，行为不变的纯重构不该为它编造 spec delta，否则 spec 与代码脱节、账本无 scenario 可映射。

## 判据（权威）

本 change 若属"重构行为不变的代码 / 重命名 / 移文件 / 提函数 / 删死代码 / 纯 tooling / 纯 docs"——**不改变系统可观察行为**——则无需为它编造 spec delta。判据：**说不出来这次改动让用户看到的系统行为发生了什么变化 → 就是纯重构**（specs 描述行为，行为没变 spec 就不该变）。命中后：

```bash
# 在 change 目录的 .openspec.yaml 顶层（无缩进）加一行
skip_specs: true
```

## 命中本条的效果与约束

- OpenSpec（≥ v1.7.0）会跳过 spec delta 的生成与校验，`openspec status` 把 specs 阶段显示为 `skipped`（视为满足，不算 incomplete），validate 接受零 delta，archive 无需额外 flag 即可归档。
- **只豁免 `specs/` 下的 artifact**——proposal / design / tasks 的结构与校验照跑，tasks.md checkbox 照跑，不因此免检。
- **与 scenario→test 账本的关系**：specs 被跳过 = 没有 scenario 可映射 → **不产出账本**。账本类检查都以"specs artifact 存在且未被跳过"为前提，跳过时按无账本处理，不阻塞。
- **版本门槛**：设此字段前确认 `openspec --version` ≥ 1.7.0；更低版本对该键的处理官方未文档化，命中低版本 → 走常规 propose 流程（照常产出 spec delta），不阻塞。
- ⚠️ **不要与 CLI flag 混淆**：`openspec archive --skip-specs` 是**另一套机制**（显式跳过归档时的 spec 合并步骤），与 `.openspec.yaml` 的 `skip_specs` 字段无关。纯重构 change 设了字段就够，**不要**再传 `--skip-specs` flag——那会跳过本该发生的合并，可能漏同步 delta。
- **若 `specs/` 下已存在 delta 文件**：此时设 `skip_specs: true` 是 validation error（字段与 spec 文件冲突）——先删掉已有 delta 或撤销标记，二选一。

未命中（确有行为变更）→ 照常产出 spec delta，不套用本条。