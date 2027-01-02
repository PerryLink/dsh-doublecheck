# dsh-doublecheck

[![npm](https://img.shields.io/npm/v/dsh-doublecheck?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-doublecheck)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-doublecheck/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-doublecheck/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/dsh-doublecheck?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-doublecheck)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-doublecheck?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-doublecheck?ref=badge)

**把交付从「自称完成」变成有证据的裁决：需求先拷问，测试先红后绿，交接之前由四阶段门禁给出可交付 / 返工。**
*Delivery quality gate for DeepSeek Harness: grill the requirements, test the implementation, prove the delivery, and gate the handoff with a deliverable/rework decision.*

<!-- automd:compat -->
当前版本 `0.10.3` · DSH `>=0.3.0-rc.4 <0.5.0-0`（已验证 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 社区插件，与 DeepSeek 官方无关 · **简体中文** · [English](README-en.md) · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**27,714**（2026-08-14 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-08-14:2026-12-21/dsh-doublecheck)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

```sh
dsh plugin --profile web add dsh-doublecheck
```

![DeepSeek Harness Web UI 中展开 doublecheck_skills 工具结果卡片的真实截图](docs/assets/dsh-doublecheck-tool-card-2026-12-13.png)

## 简介

`dsh-doublecheck` 由 `doublecheck-grill` 与 `doublecheck-guard` 两个插件行组成，共同监听同一份可重放的持久会话日志。它将 `grill → design → red → green → review → verify` 六阶段工程纪律落成内置技能、模型工具与四阶段交付门禁，让每一次交付结论都基于日志中的真实证据，并输出可直接贴入 PR 的 `gate-report.md` 与供 CI 消费的 `gate-report.json`。

## 快速上手

### 1. 安装插件

```sh
dsh plugin --profile web add dsh-doublecheck
```

安装后 `doublecheck-grill` 与 `doublecheck-guard` 两行随 profile 自动激活。

### 2. 检查实时状态并运行门禁

> **前 5 分钟无焦虑验活卡**：① 默认强度为温和提醒（`intensity: 'remind'`），不会突然卡死普通对话；② 装完后先输入 `/doublecheck status` 即可零副作用验活；③ **Shell 管道避坑**：若在测试命令中使用了管道（如 `npm test | tee log.txt`），请务必先开启 `set -o pipefail`，否则管道退出码会被吞掉导致 Stage 2 误报红灯。

```text
> /doublecheck status
> /gate status
> /gate run
```

如需零配置严格模式（所有门禁开启 `block` 强度并强制覆盖率），可叠加随包附带的覆盖层：

```sh
dsh --profile web --patch ./node_modules/dsh-doublecheck/strict.patch.yml
```


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **需求熔炉（`doublecheck-grill`）**：提供 4 项内置纪律技能（`grill-requirements`、`red-green-tdd`、`delivery-review`、`delivery-proof`）及 `doublecheck_skills`、`doublecheck_spec`、`doublecheck_report` 三个工具，先对齐六维 spec 再开工。
- **纪律守卫（`doublecheck-guard`）**：提供 `remind` / `warn` / `block` 三档强度的需求共识门禁、红/绿测试证据门禁与可选分叉对抗式评审。
- **四阶段交付门禁（`/gate run`）**：依次折叠需求询问（0 模型调用）、测试证据（0 模型调用，识别退出码与覆盖率）、实现一致性（只读分叉评审者）与评审结论（自动复用 `dsh-auto-review` 或本地评审者），任一红灯即判 `rework`。
- **120 字符单行状态投影**：向宿主注册 `doublecheck` 会话投影（`stateVersion: 3`），在微信桥、状态栏等窄屏界面完整展示裁决、红灯数、阶段、测试颜色与编辑数。
- **CI 无损输出**：附带 `doublecheck-gate` CLI，可将 `gate-report.json` 转为 JSON 或 SARIF 2.1.0（退出码 `0`=可交付、`1`=返工、`2`=错误）。

## 工作原理

![dsh-doublecheck 工作原理：从持久会话日志折叠四阶段清单、裁决轨与 gate-report/SARIF 输出](docs/assets/dsh-doublecheck-flow-v5-light.svg)

1. 所有纪律事实（`doublecheck_spec`、`ask_user_question`、shell 测试退出码、`autoReview/verdict` 等）均从持久会话日志重放折叠，恢复或分叉会话后结果完全一致。
2. 需求与测试证据阶段零模型调用；实现一致性与本地评审通过只读预设 `dsh-doublecheck-readonly`（仅 `read` / `glob` / `grep`）启动分叉 subagent。
3. 门禁结果写入 `gate-report.md` 与 `gate-report.json`（仅含计数、id、严重度与裁决，不嵌入会话正文或源码片段）。

## 命令、工具与界面

| 入口 | 类型 | 用途 |
|---|---|---|
| `doublecheck_skills` | 模型工具 | 列出并加载包内 4 项内置纪律技能 |
| `doublecheck_spec` | 模型工具 | 将六维需求 spec 提交到会话日志并写入工作区 `doublecheck-spec.md` |
| `doublecheck_report` | 模型工具 | 汇总纪律证据并生成交付摘要 `doublecheck-report.md` |
| `/doublecheck status\|report\|on\|off` | 斜杠命令 | 查看当前阶段与开关状态、输出折叠报告或切换本会话开关 |
| `/gate status\|run\|config` | 斜杠命令 | 查看清单进度、执行四阶段裁决并落盘报告或查看生效配置 |
| `doublecheck-gate` | CLI | 将 `gate-report.json` 序列化为 JSON 或 SARIF 2.1.0 供 CI 使用 |

## 配置

下表列出最常用的 8 项核心配置；全部 39 项完整参数与默认值见 [docs/configuration.md](docs/configuration.md)。

| 键 | 默认值 | 说明 |
|---|---|---|
| `specFile` | `'doublecheck-spec.md'` | 已提交 spec 的 Markdown 文件名（grill 行） |
| `reportFile` | `'doublecheck-report.md'` | 交付报告的工作区文件名（grill 行） |
| `intensity` | `'remind'` | grill、红/绿与评审门禁执行强度（`remind` / `warn` / `block`） |
| `enableByDefault` | `true` | 无 `/doublecheck on\|off` 记录时的默认主开关 |
| `language` | `'en'` | 注入的提醒、拒绝、评审与门禁文案语言（`en` / `zh`） |
| `modules.adversary` | `false` | 是否在测试变绿后启用分叉对抗式批评者评审 |
| `gate.enabled` | `true` | 门禁面板与回合边界红灯提示主开关 |
| `gate.review.engine` | `'auto'` | `auto` 优先消费 `dsh-auto-review` 裁决记录，否则本地评审；`local` 始终本地评审 |

## 安全边界、权限与已知限制

- **零外联、审计安全**：声明 `filesystem:read`、`filesystem:write`，无外部网络请求。`gate-report.md` / `.json` 仅记录计数、id、严重度与裁决，绝不写入原始源码或会话正文，落盘前经过密钥脱敏。详情见 [PRIVACY.md](PRIVACY.md)。
- **只读评审沙箱**：内置预设 `dsh-doublecheck-readonly` 仅开放 `read`、`glob`、`grep`，不包含写入或终端工具；若宿主无可用预设，评审者以 `unavailable` 显式结算，绝不伪造通过。
- **测试退出码严格校验**：仅认测试运行器自身退出码（支持 `&&` 与显式 `pipefail` 管道；普通 `|`、`;`、`||` 或后台 `&` 不计为绿证据）。
- **活动配置生效时机**：`gate.*` 为 `.volatile()` 设置卡片字段，加载时读取一次，在设置卡片编辑后于下次加载生效。

## 兼容性

- **DeepSeek Harness**：`>=0.3.0-rc.4 <0.5.0-0`（已验证 `0.4.1-alpha.1` PTC 默认模式、`dsh-doublecheck-readonly` 预设注册与 `stateVersion: 3` 投影）。
- **Node.js**：`^24.22.3 || >=26.13.1`。
- **Cordis / Schemastery**：`@deepseek-ai/cordis ^4.3.0`、`@deepseek-ai/schemastery ^3.20.0`。
- **伴生子导出**：支持 `./grill`、`./guard` 与 `./invariant` 按需引用。

## 扩展与进阶

- **CI 门禁集成**：在流水线中运行 `doublecheck-gate --format sarif < gate-report.json`，直接上传 GitHub Code Scanning 或作为 PR 状态检查。
- **自定义需求清单**：通过 `gate.requirements.checklist` 与 `gate.requirements.minConfirmed` 替换或扩展默认的六维必答问题。
- **融合评测报告**：开启 `gate.tests.evalReports.enabled` 可将 `dsh-eval` 输出的 `.eval-reports/report.json` 并入测试证据阶段。

## FAQ

**`gate-report.md` 和 `doublecheck-report.md` 有什么区别？**
`gate-report.md` / `.json` 是面向外部评审与 CI 的审计安全产物，只含计数、id、严重度与裁决，可直接贴进 PR；`doublecheck-report.md` 是面向会话内的交付摘要，会引用 spec 与测试命令，建议仅留在会话内使用。

**测试明明跑通了，为什么测试证据阶段仍未变绿？**
请确认测试命令匹配 `testCommandPatterns`，且未使用未开启 `pipefail` 的管道 `|` 或 `;` 吞掉真实退出码。

**未安装 `dsh-auto-review` 时门禁还能工作吗？**
可以。`gate.review.engine: 'auto'` 会在检测到 `dsh-auto-review` 裁决事件时优先消费，未安装时自动降级为本地只读分叉评审者。

## 生态与互操作

- 搭配 **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)**：作为弱依赖自动消费其持久裁决记录与 `dsh-eval` 评测报告。
- 搭配 **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)**：门禁判定 `rework` 时快速回滚到安全基线后重新迭代。
- 完整 99 个 PerryLink DSH 插件清单见 [docs/family.md](docs/family.md)。

## 开发与许可证

```sh
pnpm install
pnpm run check
pnpm run build
```

变更记录见 [CHANGELOG.md](CHANGELOG.md)。本项目采用 [Apache-2.0](LICENSE) 许可证开源。

<!-- automd:footer -->
<!-- /automd:footer -->

## DSH 兼容性

- 已适配 **DeepSeek Harness `0.4.0-rc.1`**（Cordis 4.x 生命周期与插件契约，`engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`）。
