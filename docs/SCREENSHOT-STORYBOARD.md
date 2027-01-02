# dsh-doublecheck Screenshot Storyboard

本文件规划 `dsh-doublecheck` 在 DSH Web GUI 中的真实界面截屏分镜与脱敏规范。既有实拍资产（`docs/assets/dsh-doublecheck-tool-card-2026-12-13.png`、`docs/assets/dsh-doublecheck-flow-v5-light.svg`、`docs/assets/dsh-doublecheck-demo.gif` 等）全部保留，后续如需在 DSH `0.4.x` 补拍新版本实拍图，统一落盘至 `C:\dshcap\dsh-doublecheck\` 并经脱敏核验后再替换或新增。

## 拍摄环境与脱敏要求

- 分辨率：`1440×900`（标准 16:10 桌面视口），亮色与暗色主题各 1 套。
- 宿主机环境：DSH Web GUI `0.4.1-alpha.1+`（PTC 默认模式），独立示例仓库。
- 脱敏检查：隐藏个人路径、令牌、邮箱与非公开业务仓库名；需求与测试日志均使用开源示例项目。

## 分镜清单

| 编号 | 输出文件名（`C:\dshcap\dsh-doublecheck\`） | 画面焦点 | 操作步骤 |
| --- | --- | --- | --- |
| S1 | `01-doublecheck-skills-card.png` | `doublecheck_skills` 展开工具卡片 | 在会话中调用 `doublecheck_skills`，展示 4 项内置纪律技能列表与状态 |
| S2 | `02-gate-status-projection.png` | `/gate status` 与 120 字符单行投影 | 运行 `/gate status`，展示四阶段清单进度与红/绿测试证据状态 |
| S3 | `03-gate-run-report.png` | `/gate run` 裁决结果与 `gate-report.md` | 运行 `/gate run` 展示 `deliverable` / `rework` 裁决与审计安全报告摘要 |
