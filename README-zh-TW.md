# dsh-doublecheck

**把交付從「自稱完成」變成有證據的裁決：需求先拷問，測試先紅後綠，交接之前由四階段門禁給出可交付 / 返工。**

[简体中文](README.md) · [English](README-en.md) · **繁體中文** · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-doublecheck
```

![DSH Web UI 實拍截圖：展開的 doublecheck_skills 工具結果卡片](docs/assets/dsh-doublecheck-tool-card-2026-12-13.png)

## 簡介

`dsh-doublecheck` 由 `doublecheck-grill` 與 `doublecheck-guard` 兩個外掛行組成，共同監聽同一份可重放的持久會話日誌。它將 `grill → design → red → green → review → verify` 六階段工程紀律落成內建技能、模型工具與四階段交付門禁，輸出可直接貼入 PR 的 `gate-report.md` 與供 CI 消費的 `gate-report.json`。

## 快速上手

```sh
dsh plugin --profile web add dsh-doublecheck
```

安裝後 `doublecheck-grill` 與 `doublecheck-guard` 自動啟用（預設 `intensity: 'remind'`）。輸入 `/doublecheck status`、`/gate status` 與 `/gate run` 即可驗活；若測試命令含管線 `|`，請先開啟 `set -o pipefail`。如需嚴格模式，可疊加隨包附帶的 `strict.patch.yml`。

## 核心能力

- **需求熔爐（`doublecheck-grill`）**：提供 4 項內建紀律技能與 `doublecheck_skills`、`doublecheck_spec`、`doublecheck_report` 三個工具，先對齊六維 spec 再開工。
- **紀律守衛（`doublecheck-guard`）**：提供 `remind` / `warn` / `block` 三檔強度的需求共識門禁、紅/綠測試證據門禁與可選分叉對抗式評審。
- **四階段交付門禁（`/gate run`）**：依序摺疊需求確認（0 模型呼叫）、測試證據（0 模型呼叫）、實作一致性與評審結論，任一紅燈即判 `rework`。
- **120 字元單行狀態投影與 CI 輸出**：註冊 `stateVersion: 3` 會話投影，並附帶 `doublecheck-gate` CLI 輸出 JSON 或 SARIF 2.1.0。

## 工作原理

![dsh-doublecheck 工作原理](docs/assets/dsh-doublecheck-flow-v5-light.svg)

1. 所有紀律事實皆從持久會話日誌重放摺疊，恢復或分叉會話後結果完全一致。
2. 需求與測試證據階段零模型呼叫；實作一致性與本機評審使用唯讀預設 `dsh-doublecheck-readonly`（僅 `read` / `glob` / `grep`）。
3. 門禁結果寫入 `gate-report.md` 與 `gate-report.json`（僅含計數、id、嚴重度與裁決）。

## 命令、工具與界面

| 入口 | 類型 | 用途 |
| --- | --- | --- |
| `doublecheck_skills` | 模型工具 | 列出並載入包內 4 項內建紀律技能 |
| `doublecheck_spec` | 模型工具 | 將六維需求 spec 提交至會話日誌並寫入 `doublecheck-spec.md` |
| `doublecheck_report` | 模型工具 | 彙整紀律證據並產生 `doublecheck-report.md` |
| `/doublecheck status\|report\|on\|off` | 斜線命令 | 檢視目前階段、輸出報告或切換開關 |
| `/gate status\|run\|config` | 斜線命令 | 檢視清單進度、執行四階段裁決或檢視設定 |
| `doublecheck-gate` | CLI | 將 `gate-report.json` 轉為 JSON 或 SARIF 2.1.0 供 CI 使用 |

## 設定

以下列出 8 項核心設定；完整 39 項參數見 [docs/configuration.md](docs/configuration.md)。

| 鍵 | 預設值 | 說明 |
| --- | --- | --- |
| `specFile` | `'doublecheck-spec.md'` | 已提交 spec 的 Markdown 檔名 |
| `reportFile` | `'doublecheck-report.md'` | 交付報告的工作區檔名 |
| `intensity` | `'remind'` | grill、紅/綠與評審門禁執行強度（`remind` / `warn` / `block`） |
| `enableByDefault` | `true` | 無 `/doublecheck on\|off` 記錄時的預設主開關 |
| `language` | `'en'` | 注入提醒、拒絕與門禁文案語言（`en` / `zh`） |
| `modules.adversary` | `false` | 測試轉綠後是否啟用分叉對抗式評審 |
| `gate.enabled` | `true` | 門禁面板與回合邊界紅燈提示主開關 |
| `gate.review.engine` | `'auto'` | `auto` 優先消費 `dsh-auto-review` 裁決，否則本機評審 |

## 安全邊界、權限與已知限制

- **零外連、審計安全**：聲明 `filesystem:read`、`filesystem:write`，無網路請求；`gate-report.md` / `.json` 落盤前經密鑰脫敏且不含原始碼片段（見 [PRIVACY.md](PRIVACY.md)）。
- **唯讀評審沙盒**：`dsh-doublecheck-readonly` 僅開放 `read`、`glob`、`grep`。
- **嚴格退出碼校驗**：普通管線 `|` 須開啟 `pipefail` 方計為有效測試證據。

## 兼容性

DSH `>=0.3.0-rc.4 <0.5.0-0`（已驗證 `0.4.1-alpha.1` PTC 預設模式） · Node `^24.22.3 || >=26.13.1` · 伴生子匯出 `./grill`、`./guard`、`./invariant`。

## 擴展與進階

- **CI 門禁整合**：執行 `doublecheck-gate --format sarif < gate-report.json` 上傳至 GitHub Code Scanning。
- **自訂需求清單**：透過 `gate.requirements.checklist` 替換或擴展預設六維必答問題。

## FAQ

**`gate-report.md` 與 `doublecheck-report.md` 有何差異？**  
`gate-report.md` / `.json` 僅含計數、id、嚴重度與裁決，適合貼入 PR 與 CI；`doublecheck-report.md` 則包含 spec 與測試命令摘要，建議僅於會話內使用。

**未安裝 `dsh-auto-review` 也能用嗎？**  
可以。`gate.review.engine: 'auto'` 會在未偵測到時自動降級為本機唯讀評審者。

## 生態與互操作

可搭配 `dsh-auto-review`（自動消費其裁決記錄）與 `dsh-checkpoint-rewind`（判 `rework` 時快速回滾）。完整插件清單見 [docs/family.md](docs/family.md)。

## 開發與許可證

```sh
pnpm install
pnpm run check
pnpm run build
```

變更記錄見 [CHANGELOG.md](CHANGELOG.md)，基於 [Apache-2.0](LICENSE) 開源。

## DSH 兼容性

- 已適配 **DeepSeek Harness `0.4.0-rc.1`**（Cordis 4.x 生命週期與外掛契約，`engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`）。
