# dsh-doublecheck

把交付从「自称完成」变成有证据的裁决：需求先拷问，测试先红后绿，交接之前由四阶段门禁给出 `deliverable` / `rework` 结论。

## 核心亮点

- **需求熔炉（`doublecheck-grill`）**：内置 4 项工程纪律技能（`grill-requirements`、`red-green-tdd`、`delivery-review`、`delivery-proof`）与 `doublecheck_skills`、`doublecheck_spec`、`doublecheck_report` 三个工具，先对齐六维 spec 再动手。
- **纪律守卫（`doublecheck-guard`）**：支持 `remind` / `warn` / `block` 三档强度，覆盖需求共识、红/绿测试证据与可选分叉对抗式评审。
- **四阶段交付门禁（`/gate run`）**：从持久会话日志重放折叠需求确认、测试退出码证据、实现一致性与评审结论（自动复用 `dsh-auto-review` 或只读本地评审者），任一红灯即判 `rework`。
- **CI 友好与 120 字符单行投影**：随包附带 `doublecheck-gate` CLI，可将审计安全的 `gate-report.json` 转为 JSON 或 SARIF 2.1.0；同时注册 `stateVersion: 3` 单行会话状态投影。

## 快速安装与上手

```sh
dsh plugin --profile web add dsh-doublecheck
```

1. 安装后 `doublecheck-grill` 与 `doublecheck-guard` 随 profile 自动激活，默认温和提醒（`intensity: 'remind'`）。
2. 在会话中运行 `/doublecheck status`、`/gate status` 或 `/gate run` 验活并生成 `gate-report.md` / `gate-report.json`。
3. 如需零配置严格模式，可叠加随包附带的 `strict.patch.yml`。

## 权限与安全边界

- 声明权限：`filesystem:read`、`filesystem:write`；无外部网络请求。
- `gate-report.md` / `.json` 仅包含计数、id、严重度与裁决，不嵌入源码或会话正文，落盘前经过密钥脱敏。
- 本地评审运行于只读预设 `dsh-doublecheck-readonly`（仅 `read` / `glob` / `grep`）；测试证据仅认真实退出码（管道需显式开启 `set -o pipefail`）。

## 兼容性

- DSH `>=0.3.0-rc.4 <0.5.0-0`（已验证 `0.4.1-alpha.1` 默认 PTC 模式）
- Node.js `^24.22.3 || >=26.13.1` · 协议 `harness-profile` · 许可证 `Apache-2.0`
