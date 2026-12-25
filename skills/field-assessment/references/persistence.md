# 判读持久化与重判（.td-state/）

本文件只管"判读结果怎么落盘、什么时候重判"。判据本身在 `identify.md`；强度值与变体文件的读取策略在入口 `field-assessment` 的「如何被引用」节，本节不复述。

快车道（缓存命中）与现判的判读本身都只读不写——写缓存始终在「### 1. 写回缓存」，文件格式见「### 4. profile-tier.yaml 模板」。

### 1. 写回缓存

判读结果写入 `openspec/.td-state/profile-tier.yaml`，跨会话保留。写回前校验三字段齐全（`profile` / `tier` / `judged_at`）——缺字段即写入失败，不落盘半成品：坏缓存会被快车道当真，错值自我确认。

### 2. 重判触发与策略

触发重判的时机（命中即执行下方策略）：

- `/td-archive` 完成后（项目状态可能变化）—— archive 步骤 5.1 已负责触发重判
- `/td-system-audit` 发现 profile/tier 与实际不符
- 用户显式说"项目阶段变了"

**重判策略**：

1. 读 `profile-tier.yaml` 缓存值（文件不存在 → 视为空缓存，跳到步骤 2 现判）。
2. 重跑 `identify.md`「### 1. 判读 profile（三选一，按优先级）」+「### 2. 判读 tier（三选一）」得到新判读结果。
3. 新判读与缓存对比：
   - **一致** → 更新 `judged_at` 时间戳（保持 profile/tier 不变），不提示用户。
   - **不一致** → 覆盖写 `profile-tier.yaml` 为新结果，同步更新 `judge_reason` 字段为新判据（如"greenfield 走到 maintenance，因为已上线 + 有 CI/CD"），由调用方（如 td-archive 5.1）提示用户"项目状态已从 `<old>` 变为 `<new>`"。

重判**不"删缓存文件"**——是"读缓存 → 重判 → 比对 → 按比对结果写回"。

### 3. .td-state/ 约定路径

```
openspec/.td-state/
├── profile-tier.yaml        ← field-assessment 维护：profile/tier 判读缓存 + 触发重判的时间戳
├── archive-counter.yaml     ← td-archive 维护：累计归档计数（system-audit 频率触发用）
├── audit-history.yaml       ← td-system-audit 维护：audit 时间戳序列
└── audits/                  ← td-system-audit 维护：每次完整 audit 报告
```

### 4. profile-tier.yaml 模板

```yaml
profile: <profile-greenfield | profile-brownfield | profile-maintenance>
tier: <tier-small | tier-medium | tier-large>
judged_at: <ISO8601 时间戳>
judge_reason: <一句话判据，如"已上线 + 有真实用户流量 + 有 CI/CD → maintenance；源码文件 260 个 → large">
# 子系统独立定 tier（可选，仅当系统内部有明显分系统边界时）
subsystems:
  - name: <subsystem-A>
    tier: <tier-small | tier-medium | tier-large>
    judge_reason: <一句话判据>
  - name: <subsystem-B>
    tier: <tier-small | tier-medium | tier-large>
    judge_reason: <一句话判据>
```

**文件不存在时的行为**：按现判路径处理，判读完成后创建文件写入结果（写回规则见「### 1. 写回缓存」）。

### 5. 其余持久化文件的模板归属

- `archive-counter.yaml` 模板 → `td-archive` 的 `references/archive-counter-template.md`
- `audit-history.yaml` 模板 → `td-system-audit` 的 `references/audit-history-template.md`