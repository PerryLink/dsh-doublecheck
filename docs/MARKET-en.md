# dsh-doublecheck

Turn "it's done" into an evidence-backed verdict: grill the requirements first, prove the test red then green, and let a four-phase gate settle `deliverable` or `rework` before handoff.

## Key Highlights

- **Requirements Grill (`doublecheck-grill`)**: Ships 4 built-in discipline skills (`grill-requirements`, `red-green-tdd`, `delivery-review`, `delivery-proof`) and 3 tools (`doublecheck_skills`, `doublecheck_spec`, `doublecheck_report`) to lock down a six-dimension spec before coding.
- **Discipline Guard (`doublecheck-guard`)**: Configurable `remind` / `warn` / `block` enforcement across requirement alignment, red/green test proof, and optional forked adversarial critique.
- **Four-Phase Delivery Gate (`/gate run`)**: Replays the persisted session log to evaluate requirements, test exit-code proof, implementation alignment, and review verdict (reusing `dsh-auto-review` or a read-only local reviewer); any red item settles as `rework`.
- **CI Output & Single-Line Projection**: Includes `doublecheck-gate` CLI to emit JSON or SARIF 2.1.0 from `gate-report.json`, plus a `stateVersion: 3` 120-char session projection.

## Install & Quick Start

```sh
dsh plugin --profile web add dsh-doublecheck
```

1. Both `doublecheck-grill` and `doublecheck-guard` activate automatically with `intensity: 'remind'` by default.
2. Run `/doublecheck status`, `/gate status`, or `/gate run` to inspect live checklist progress and emit `gate-report.md` / `gate-report.json`.
3. Overlay the bundled `strict.patch.yml` for zero-config `block` enforcement.

## Permissions & Safety Boundaries

- Declared permissions: `filesystem:read`, `filesystem:write`; zero outbound network requests.
- `gate-report.md` / `.json` store counts, IDs, severities, and verdicts only (no source snippets or transcript text) and redact secrets before writing.
- Local review runs under the read-only `dsh-doublecheck-readonly` preset (`read` / `glob` / `grep` only); test pipelines require `set -o pipefail` so exit codes are not masked.

## Compatibility

- DSH `>=0.3.0-rc.4 <0.5.0-0` (verified with `0.4.1-alpha.1` default PTC mode)
- Node.js `^24.22.3 || >=26.13.1` · Protocol `harness-profile` · License `Apache-2.0`
