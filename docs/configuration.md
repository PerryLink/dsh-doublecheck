# `dsh-doublecheck` 完整配置参考

本页列出 `dsh-doublecheck`（含 `doublecheck-grill` 与 `doublecheck-guard` 两行）的全部 39 个配置项。主 [README.md](../README.md) 仅保留最常用的 8 项核心配置。

> `gate.*` 块在守卫行中标记为 `.volatile()` 活动字段，可在 DSH 设置卡片中编辑并在下次加载时生效。

## 需求熔炉（`doublecheck-grill`）

| 键 | 默认值 | 说明 |
|---|---|---|
| `specFile` | `'doublecheck-spec.md'` | 已提交 spec 的 Markdown 文件名 |
| `reportFile` | `'doublecheck-report.md'` | 交付报告的工作区文件名 |
| `reportVerify` | `true` | 默认运行按维度验证工作流 |
| `verifyProvider` | `'fork'` | 各维度检查器运行的 subagent 提供者 |
| `verifyMode` | `'all'` | `all` = 每个维度一个并行检查器；`single` = 合并检查器 |

## 纪律守卫（`doublecheck-guard`）

| 键 | 默认值 | 说明 |
|---|---|---|
| `intensity` | `'remind'` | grill、红/绿与评审门禁的执行强度（`remind` / `warn` / `block`） |
| `enableByDefault` | `true` | 无 `/doublecheck on\|off` 覆盖记录的会话默认开关 |
| `language` | `'en'` | 注入的提醒/拒绝/评审/门禁文案语言（`en` / `zh`） |
| `guardTools` | `['edit', 'write']` | 门禁监视的修改类工具名 |
| `vagueTaskMaxChars` | `200` | 超过此长度的任务不判定为模糊需求 |
| `remindOnce` | `true` | 每条提醒每会话最多注入一次（跨重启持久） |
| `testToolNames` | `['bash', 'pwsh']` | 计入测试运行的 shell 工具名 |
| `testCommandPatterns` | *(内置主流测试命令正则)* | 识别测试运行的命令模式（pnpm/npm/yarn/bun/pytest/go/cargo/node/deno 等） |
| `testFilePatterns` | *(测试目录、`*.test.*`/`*.spec.*`)* | 识别测试文件的路径模式（始终允许编辑，不受红门禁拦截） |
| `modules.grill` | `true` | 是否启用需求拷问门禁 |
| `modules.tdd` | `true` | 是否启用红/绿测试证据门禁 |
| `modules.adversary` | `false` | 是否在绿色后启用分叉对抗式批评者评审 |
| `adversaryModel` | `null` | 批评者模型路由；`null` = 沿用主模型 |
| `adversaryProvider` | `'fork'` | 批评者 subagent 提供者 |
| `adversaryMaxFindings` | `5` | 注入会话的发现数量上限（1–20） |
| `adversaryTools` | `['read', 'glob', 'grep']` | 批评者只读工具允许列表 |
| `adversaryTimeoutMs` | `120000` | 单次批评者运行超时（毫秒） |

## 四阶段交付门禁（`gate.*` 活动配置块）

| 键 | 默认值 | 说明 |
|---|---|---|
| `gate.enabled` | `true` | 门禁面板与回合边界红灯提示主开关 |
| `gate.planSuggestion` | `true` | 在红灯报告末尾附加计划模式复查建议 |
| `gate.reportFile` | `'gate-report.md'` | 门禁报告的工作区文件名 |
| `gate.requirements.checklist` | *(六个 spec 维度问题)* | 可插拔关键问题清单：`{ id, question, specDimension, required }` |
| `gate.requirements.minConfirmed` | `6` | 必须通过的最少必答问题数 |
| `gate.requirements.interrogateTool` | `'ask_user_question'` | 计为需求询问证据的工具名 |
| `gate.tests.requirePassingRun` | `true` | 最近一次测试运行未通过或缺失即为红灯 |
| `gate.tests.allowFailingRuns` | `0` | 最近一次绿色之后允许的失败运行次数 |
| `gate.tests.requireCoverage` | `false` | 是否要求测试输出包含覆盖率证据 |
| `gate.tests.minCoveragePct` | `80` | 最低覆盖率百分比（0–100） |
| `gate.tests.evalReports.enabled` | `false` | 是否合并 dsh-eval 报告进入测试证据 |
| `gate.tests.evalReports.dir` | `'.eval-reports'` | 评测报告工作区相对目录 |
| `gate.tests.evalReports.file` | `'report.json'` | 目录内报告文件名 |
| `gate.tests.evalReports.required` | `false` | 为 `true` 时缺失评测报告直接亮红灯 |
| `gate.consistency.*` | `provider: 'fork'`, `model: null`, `tools: ['read','glob','grep']`, `timeoutMs: 120000`, `maxFindings: 5` | 本地实现一致性评审者配置 |
| `gate.review.engine` | `'auto'` | `auto` = 优先消费 `dsh-auto-review` 裁决记录，否则本地评审；`local` = 始终本地评审 |
| `gate.review.provider` | `'fork'` | 本地评审者提供者（同 `gate.consistency.*` 参数族） |
