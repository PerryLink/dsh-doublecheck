# dsh-doublecheck

[![npm](https://img.shields.io/npm/v/dsh-doublecheck?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-doublecheck)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-doublecheck/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-doublecheck/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/dsh-doublecheck?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-doublecheck)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-doublecheck?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-doublecheck?ref=badge)

**Turn "it's done" into an evidence-backed verdict: grill the requirements first, prove the test red then green, and let a four-phase gate settle deliverable or rework before the handoff.**
*Delivery quality gate for DeepSeek Harness: grill the requirements, test the implementation, prove the delivery, and gate the handoff with a deliverable/rework decision.*

<!-- automd:compat -->
Current version `0.10.3` · DSH `>=0.3.0-rc.4 <0.5.0-0` (verified `v0.3.0-rc.4`) · Node `>=24.9.0 <25 || >=26.13.1` · Apache-2.0 · Community plugin, unaffiliated with DeepSeek · [简体中文](README.md) · **English** · [繁體中文](README-zh-TW.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **27,714** (2026-08-14 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-08-14:2026-12-21/dsh-doublecheck); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

```sh
dsh plugin --profile web add dsh-doublecheck
```

![Real DSH Web UI screenshot showing the expanded doublecheck_skills tool-result card](docs/assets/dsh-doublecheck-tool-card-2026-12-13.png)

## Overview

`dsh-doublecheck` ships two coordinated plugin rows—`doublecheck-grill` and `doublecheck-guard`—reading the same replayable persistent session log. It turns the `grill → design → red → green → review → verify` discipline loop into bundled skills, model tools, and a four-phase delivery gate that emits PR-ready `gate-report.md` and CI-ready `gate-report.json`.

## Quick Start

### 1. Install the plugin

```sh
dsh plugin --profile web add dsh-doublecheck
```

Both `doublecheck-grill` and `doublecheck-guard` activate automatically with the profile.

### 2. Inspect live state and run the gate

```text
> /doublecheck status
> /gate status
> /gate run
```

For zero-config strict mode (`block` intensity on every gate plus required coverage), layer the bundled overlay patch:

```sh
dsh --profile web --patch ./node_modules/dsh-doublecheck/strict.patch.yml
```

> **First-5-Minute Verification**:
> - **Quick check**: Run `/doublecheck status` and `/gate status` in chat right after restarting — both should respond immediately with 0 model calls.
> - **Stage 2 shell-pipeline gotcha**: If your test command pipes output (e.g., `pnpm test | tee test.log`), enable `set -o pipefail` (bash/zsh) so a failing test doesn't get masked as exit code `0`.
> - **Intensity**: Defaults to non-blocking reminders; apply `strict.patch.yml` only when you want hard `block` enforcement.

## Core Capabilities

- **Requirements Grill (`doublecheck-grill`)**: Bundles four discipline skills (`grill-requirements`, `red-green-tdd`, `delivery-review`, `delivery-proof`) and three tools (`doublecheck_skills`, `doublecheck_spec`, `doublecheck_report`) to lock down a six-dimension spec before coding.
- **Discipline Guard (`doublecheck-guard`)**: Enforces requirements consensus, red/green test evidence, and optional forked adversarial review at `remind`, `warn`, or `block` intensity.
- **Four-Phase Delivery Gate (`/gate run`)**: Folds requirements interrogation (0 model calls), test evidence (0 model calls, exit code + coverage), implementation consistency (read-only forked reviewer), and review conclusion (`dsh-auto-review` or local reviewer) into a deterministic `deliverable` or `rework` verdict.
- **120-Char Bounded Status Projection**: Exposes the `doublecheck` session projection (`stateVersion: 3`) as a single bounded line that renders intact in chat bridges and compact status bars.
- **Lossless CI Serialization**: Includes the `doublecheck-gate` CLI to convert `gate-report.json` into JSON or SARIF 2.1.0 (exit `0` deliverable, `1` rework, `2` error).

## How It Works

![dsh-doublecheck architecture: persistent session log folding into four-phase checklist, verdict rail, and gate-report/SARIF output](docs/assets/dsh-doublecheck-flow-v5-light.svg)

1. All discipline facts (`doublecheck_spec`, `ask_user_question`, shell test exit codes, `autoReview/verdict`) are folded purely from the persistent session log, so resuming or forking yields identical verdicts.
2. Requirements and test evidence require zero model calls; consistency and local review spawn read-only forked subagents via the bundled `dsh-doublecheck-readonly` preset (`read`, `glob`, `grep` only).
3. Verdicts write `gate-report.md` and `gate-report.json` containing only counts, IDs, severities, and verdicts—never raw session text or source snippets.

## Commands, Tools & UI

| Surface | Kind | Purpose |
|---|---|---|
| `doublecheck_skills` | Model tool | List and load the four bundled discipline skills |
| `doublecheck_spec` | Model tool | Commit the six-dimension spec to the session log and `doublecheck-spec.md` |
| `doublecheck_report` | Model tool | Fold discipline evidence into `doublecheck-report.md` |
| `/doublecheck status\|report\|on\|off` | Slash command | Inspect stage/toggles, render folded report, or toggle per-session enforcement |
| `/gate status\|run\|config` | Slash command | Inspect live checklist, run the four-phase gate, or print effective config |
| `doublecheck-gate` | CLI | Serialize `gate-report.json` to JSON or SARIF 2.1.0 for CI pipelines |

## Configuration

The table below lists the 8 most common settings. See [docs/configuration.md](docs/configuration.md) for all 39 keys and defaults.

| Key | Default | Description |
|---|---|---|
| `specFile` | `'doublecheck-spec.md'` | Workspace Markdown filename for the committed spec (grill row) |
| `reportFile` | `'doublecheck-report.md'` | Workspace filename for the delivery summary (grill row) |
| `intensity` | `'remind'` | Enforcement intensity for grill, red/green, and review gates (`remind` / `warn` / `block`) |
| `enableByDefault` | `true` | Default toggle for sessions without an explicit `/doublecheck on\|off` override |
| `language` | `'en'` | Language for injected reminders, rejections, and gate copy (`en` / `zh`) |
| `modules.adversary` | `false` | Launch a forked adversarial critic after green tests |
| `gate.enabled` | `true` | Master toggle for the gate panel and turn-boundary red-item hints |
| `gate.review.engine` | `'auto'` | `auto` consumes `dsh-auto-review` verdicts when present, else local reviewer; `local` always uses local |

## Security Boundaries, Permissions & Known Limitations

- **Zero Network, Audit-Safe Reports**: Declares `filesystem:read` and `filesystem:write` with zero outbound network calls. `gate-report.md` and `gate-report.json` record only counts, IDs, severities, and verdicts with secret redaction before storage. See [PRIVACY.md](PRIVACY.md).
- **Read-Only Reviewer Sandbox**: The bundled `dsh-doublecheck-readonly` preset exposes only `read`, `glob`, and `grep`. If no preset is available on the host, reviewers settle as `unavailable` rather than fabricating a pass.
- **Strict Test Exit-Code Rules**: Only direct runner exit codes count as green (`&&` and explicit `pipefail` pipelines are accepted; unguarded `|`, `;`, `||`, and `&` are ignored).
- **Volatile Settings Reload**: The `gate.*` block is marked `.volatile()` for Settings card editing and is read on load (edits apply on next load).

## Compatibility

- **DeepSeek Harness**: `>=0.3.0-rc.4 <0.5.0-0` (verified `dsh-doublecheck-readonly` preset and `stateVersion: 3` projection).
- **Node.js**: `>=24.9.0 <25 || >=26.13.1`.
- **Cordis / Schemastery**: `@deepseek-ai/cordis ^4.0.5-alpha.1 || ^4.2.0-alpha.3`, `@deepseek-ai/schemastery ^3.18.5-alpha.1 || ^3.20.0-alpha.3`.
- **Subpath Exports**: Supports `./grill`, `./guard`, and `./invariant`.

## Extensions & Advanced Usage

- **CI Gate Integration**: Run `doublecheck-gate --format sarif < gate-report.json` to upload SARIF 2.1.0 results to GitHub Code Scanning or gate pull requests by exit code.
- **Custom Requirements Checklist**: Override `gate.requirements.checklist` and `gate.requirements.minConfirmed` to match your team's mandatory sign-off criteria.
- **Eval Report Ingestion**: Enable `gate.tests.evalReports.enabled` to fold `.eval-reports/report.json` from `dsh-eval` into the test-evidence phase.

## FAQ

**How does `gate-report.md` differ from `doublecheck-report.md`?**
`gate-report.md` / `.json` is an audit-safe artifact containing only counts, IDs, severities, and verdicts—safe to paste into PRs and CI. `doublecheck-report.md` is a session-facing summary that cites your spec and test commands and should stay inside the session.

**My tests passed—why is the test-evidence phase still red?**
Verify that your command matches `testCommandPatterns` and does not mask the runner's exit code behind an unguarded pipe (`|`), `;`, or `||` without `pipefail`.

**Does `/gate run` work without `dsh-auto-review` installed?**
Yes. With `gate.review.engine: 'auto'`, it consumes `dsh-auto-review` verdicts when present and falls back to the local read-only forked reviewer otherwise.

## Ecosystem & Interoperability

- Pair with **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** to automatically ingest persisted review verdicts and `dsh-eval` reports.
- Pair with **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** to roll back cleanly when `/gate run` returns `rework`.
- See [docs/family.md](docs/family.md) for the full 99-plugin PerryLink DSH catalog.

## Development & License

```sh
pnpm install
pnpm run check
pnpm run build
```

See [CHANGELOG.md](CHANGELOG.md) for release history. Licensed under [Apache-2.0](LICENSE).

<!-- automd:footer -->
<!-- /automd:footer -->

## DSH Compatibility

- Verified compatible with **DeepSeek Harness `0.4.0-rc.1`** (Cordis 4.x lifecycle & plugin contract, `engines.dsh`: `>=0.3.0-rc.4 <0.5.0-0`).
