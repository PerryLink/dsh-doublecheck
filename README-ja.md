# dsh-doublecheck

**「完了しました」を証拠に基づく判定へ：要件を先に深掘りし、テストの Red→Green を証明し、引き渡し前に 4 段階ゲートで deliverable / rework を決定します。**

[简体中文](README.md) · [English](README-en.md) · [繁體中文](README-zh-TW.md) · **日本語** · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

```sh
dsh plugin --profile web add dsh-doublecheck
```

![DSH Web UI 実機スクリーンショット：展開された doublecheck_skills ツール結果カード](docs/assets/dsh-doublecheck-tool-card-2026-12-13.png)

## 概要

`dsh-doublecheck` は `doublecheck-grill` と `doublecheck-guard` の 2 行で構成され、同一の永続セッションログを再生・集約します。`grill → design → red → green → review → verify` の規律を内蔵スキル・ツール・4 段階ゲートに落とし込み、PR に貼れる `gate-report.md` と CI 向け `gate-report.json` を出力します。

## クイックスタート

```sh
dsh plugin --profile web add dsh-doublecheck
```

インストール後、`intensity: 'remind'` で自動有効化されます。`/doublecheck status`・`/gate status`・`/gate run` で動作確認できます（パイプ付きテストでは `set -o pipefail` を有効にしてください）。厳格モードには同梱の `strict.patch.yml` を重ねます。

## 主な機能

- **要件グリル（`doublecheck-grill`）**：4 つの内蔵スキルと `doublecheck_skills`・`doublecheck_spec`・`doublecheck_report` で 6 次元 spec を先に合意。
- **規律ガード（`doublecheck-guard`）**：`remind` / `warn` / `block` の 3 段階で要件合意・Red/Green 証拠・敵対的レビューを制御。
- **4 段階デリバリーゲート（`/gate run`）**：要件確認（モデル呼出 0）・テスト終了コード証拠（モデル呼出 0）・実装整合・レビュー判定を評価し、赤項目があれば `rework` と判定。
- **120 文字単一行投影 & CI 出力**：`stateVersion: 3` セッション投影と `doublecheck-gate` CLI（JSON / SARIF 2.1.0）を提供。

## 動作の仕組み

![dsh-doublecheck ワークフロー](docs/assets/dsh-doublecheck-flow-v5-light.svg)

1. すべての証拠は永続セッションログから再構築されるため、復元・フォーク後も一致します。
2. 実装整合とローカルレビューは読み取り専用プリセット `dsh-doublecheck-readonly`（`read` / `glob` / `grep` のみ）で実行されます。
3. `gate-report.md` / `.json` には件数・ID・重大度・判定のみを記録します。

## コマンド・ツール・UI

| 入口 | 種別 | 用途 |
| --- | --- | --- |
| `doublecheck_skills` | モデルツール | 同梱の 4 つの規律スキルを一覧・読込 |
| `doublecheck_spec` | モデルツール | 6 次元 spec をセッションへ記録し `doublecheck-spec.md` へ保存 |
| `doublecheck_report` | モデルツール | 証拠を集約し `doublecheck-report.md` を生成 |
| `/doublecheck status\|report\|on\|off` | スラッシュコマンド | 状態表示・レポート出力・オンオフ切替 |
| `/gate status\|run\|config` | スラッシュコマンド | チェックリスト確認・4 段階ゲート実行・設定確認 |
| `doublecheck-gate` | CLI | `gate-report.json` を JSON または SARIF 2.1.0 へ変換 |

## 設定

主要 8 キーを抜粋します。全 39 キーは [docs/configuration.md](docs/configuration.md) を参照してください。

| キー | 既定値 | 説明 |
| --- | --- | --- |
| `specFile` | `'doublecheck-spec.md'` | コミット済み spec の Markdown ファイル名 |
| `reportFile` | `'doublecheck-report.md'` | デリバリーレポートのワークスペースファイル名 |
| `intensity` | `'remind'` | ゲート強度（`remind` / `warn` / `block`） |
| `enableByDefault` | `true` | `/doublecheck on\|off` 未指定時の既定スイッチ |
| `language` | `'en'` | 注入メッセージの言語（`en` / `zh`） |
| `modules.adversary` | `false` | テスト通過後にフォーク型敵対レビューを有効にするか |
| `gate.enabled` | `true` | ゲートパネルとターン境界通知の主スイッチ |
| `gate.review.engine` | `'auto'` | `auto` は `dsh-auto-review` を優先利用、未導入時はローカルレビュー |

## セキュリティ境界・権限・既知の制限

- **外部通信ゼロ**：`filesystem:read` と `filesystem:write` のみ宣言。レポートはシークレット除去済みでソース断片を含みません（[PRIVACY.md](PRIVACY.md)）。
- **読み取り専用レビュー**：`dsh-doublecheck-readonly` は `read` / `glob` / `grep` のみ許可。
- **厳格な終了コード検証**：パイプ使用時は `pipefail` が必要です。

## 互換性

DSH `>=0.3.0-rc.4 <0.5.0-0`（`0.4.1-alpha.1` デフォルト PTC 検証済み） · Node `^24.22.3 || >=26.13.1` · サブエクスポート `./grill`・`./guard`・`./invariant`。

## 拡張と応用

- **CI 統合**：`doublecheck-gate --format sarif < gate-report.json` で GitHub Code Scanning へ連携可能。
- **カスタム要件項目**：`gate.requirements.checklist` で 6 次元質問を差し替え可能。

## FAQ

**`gate-report.md` と `doublecheck-report.md` の違いは？**  
`gate-report.md` / `.json` は PR や CI 向けの監査安全フォーマット、`doublecheck-report.md` はセッション内要約です。

**`dsh-auto-review` なしでも動きますか？**  
はい。`gate.review.engine: 'auto'` は自動的にローカル読み取り専用レビューへフォールバックします。

## エコシステムと相互運用

`dsh-auto-review` や `dsh-checkpoint-rewind` と連携します。一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```sh
pnpm install
pnpm run check
pnpm run build
```

変更履歴は [CHANGELOG.md](CHANGELOG.md)、ライセンスは [Apache-2.0](LICENSE) です。

## DSH 互換性

- **DeepSeek Harness `0.4.0-rc.1`** 対応済み（Cordis 4.x、`engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`）。
