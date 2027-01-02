# Changelog




## [0.10.2] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.10.1] - 2026-12-26

### Changed

- chore: DSH 0.4.x / Cordis 4.x compatibility, Windows test fixes, and CI concurrency guards for the 0.4.0 rollout.

## [0.10.0] - 2026-12-24

### Changed

- feat(compat): align auxiliary adversary routing with DSH 0.4.0 AuxiliaryModel.bindSlot
- fix(compat): probe singular auxiliaryModel key for DSH 0.4.0-alpha.1
- feat(compat): support DSH 0.4.0 text-JSON subagent fallback and auxiliary review model
- feat(ci): add --dossier-md-out Markdown delivery dossier export
- feat(doublecheck): add DeliveryDossier REP v1, compact EvalFeedback (<=1024B), RT-5 rework circuit breaker, and CLI --dossier-out

## [0.9.48] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.9.47] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.9.46] - 2026-12-20

- Add v2 modules, tests and main-entry wiring.

## [0.9.45] - 2026-12-18

### Changed

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the five-language README verification stamps, body interoperability statement and compatibility row. All 17 DSH dev dependencies move to `0.3.0-rc.4`; the toolchain moves to Cordis `4.2.1`, `cordis-plugin-{group,include,loader}` `1.2.1` and Schemastery `3.20.1`.
- CI: the `ci.yml` smoke matrix, `compat.yml` profile matrix and `scripts/check-version-sync.mjs` required list now carry `0.3.0-rc.4` as the current line; `dshWorkshop.compatibility.dshVersions` adds `0.3.0-rc.2`, `0.3.0-rc.3` and `0.3.0-rc.4`. `engines.dsh` stays the single range `>=0.2.2-0 <0.4.0-0` and peer ranges are unchanged.
- Docs: `docs/compatibility.md` records the updated CI matrix and the local aggregate-gate verification. No runtime code change.

## [0.9.44] - 2026-12-15

### Fixed

- Audit follow-ups: test-evidence pipeline hardening, bundled read-only reviewer preset with real-host verification, CI --help and gate-report policy fixes; docs and compatibility ranges aligned with the DSH 0.3.x line.
- Docs: refresh the verified-host row in all five READMEs to `dsh-v0.3.0-rc.1` (2026-12-12). No code/API change.

## [0.9.43] - 2026-12-13

### Changed

- Docs: the five-language README hero is now a **real tool-result-card screenshot** instead of an illustrative banner — `docs/assets/dsh-doublecheck-tool-card-2026-12-13.png`, captured with Playwright from the live DeepSeek Harness `dsh-v0.3.0-rc.1` Web UI rendering a fixture session whose tool result is this package's genuine `doublecheck_skills` output: the catalog of the four bundled discipline skills (delivery-proof, delivery-review, grill-requirements, red-green-tdd) served by its own `skills/` directory. `capture.json` and `screenshots.json` now record the capture as `real: true` together with the session fixture, generation command, selectors, assertions and sha256. README version lines synced to 0.9.43. The generated hero/flow/demo images stay in docs/assets as illustrative mockups. No code/API change.

## [0.9.42] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.9.41] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.9.40] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.9.39] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

### Fixed

- **A stopped or promoted test run is no longer green.** `testOutcome` treated any output without a failure marker as a pass, so a run the human stopped (`[stopped: reason]`) or the host moved to a background job (`[still running after Nms; moved to background job ID]`) was counted as green test evidence. Both now classify as undecidable — the run never settled — and the exit marker is anchored to the final line the host appends (`parseExitStatus` anchors `$` there) instead of the first `[exit code: N]` in the body, so a test that prints `[exit code: 0]` in its own output can no longer overrule the host's trailing `[exit code: 1]`. Timeouts and signal kills stay red; a marker-less finished run keeps its existing pass semantics.
- **Reviewer finding text no longer reaches the gate reports.** The four-phase checklist used to copy the reviewer's `finding.title` / `finding.detail` into `checks[].summary` / `suggestion`, which `gate-report.md` and `gate-report.json` then rendered even though the README promised counts/ids/verdicts only. The report now carries fixed audit strings (`requirement mapping objection`, `review objection`, `[severity] reviewer finding N of M`) and the redacted finding text rides the session-only `GateCheck.evidence` field, which `/gate status` renders and no report, JSON, or SARIF output includes. The READMEs now state per artifact what each file contains: the gate reports stay structural, while `doublecheck-report.md` is the session-facing summary that quotes the spec and the test commands.

- **Load on DSH 0.2.2 again.** `@deepseek-ai/dsh-session-data` and `@deepseek-ai/dsh-session-store` are first published in `0.2.3-alpha.4`, but `engines.dsh` still admitted the `0.2.2` line, and the top-level imports added in 0.9.38 made the plugin fail at load with `ERR_MODULE_NOT_FOUND`. The append-capability probe now imports both modules lazily; a missing module settles the probe as `false` (the process-local switch), which is the same answer the probe already gives on hosts whose append surface ignores `ignorable`. `engines.dsh` now declares the actual supported band `>=0.2.0-0 <0.3.0-0` (the old `<0.4.0-0` also admitted the incompatible 0.3 line), and the `dshWorkshop.compatibility.dshVersions` timeline records `0.2.2-rc.5`. Fixes #24.

### Changed

- **Systemic release hygiene.** `engines.dsh` is now the single tested range `>=0.2.2-0 <0.3.0` — only the two host lines this repository actually installs and exercises (`0.2.2-rc.5`, npm latest, and `0.2.3-alpha.4`, npm alpha); `0.2.0`/`0.2.1` were never tested and are no longer admitted. `engines.node` follows the host: `^24.22.3 || >=26.13.1`, and every CI workflow runs Node 24. `ci.yml`'s smoke job now matrix-tests both host lines (it tested only `0.2.3-alpha.4`), and `release.yml` gains `workflow_dispatch` (guarded to tag refs) as the fallback for tags created by the API. Added `scripts/check-version-sync.mjs` (`check:version`, wired into `check`) and `scripts/check-published.mjs` (`check:published`); the five READMEs, `docs/compatibility.md` and `package.json` now agree on the version and the engine ranges. Peer `@deepseek-ai/dsh-*` ranges are intentionally left as-is (the host only gates on `engines.dsh`); `dsh.capabilities` is unchanged.

## [0.9.38] - 2026-12-05

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.
- Session migration: take `Session` from `@deepseek-ai/dsh-session-store` and build the append-capability probe from `ArraySessionData` + `Session.fromData` (0.2.3 removed `Session.create`); the lifecycle test now creates its live session through `ctx.sessions.prepare` + `enter`/`announce` instead of the removed `ctx.sessions.create`.

## [0.9.37] - 2026-11-25

### Fixed

- **DSH 0.2.3-alpha.2 compatibility: remove the `@deepseek-ai/dsh-invariants` peer.** That package has no 0.2.3-alpha.2 release — the `invariants` service did not carry over to the alpha line — so the non-optional peer could never resolve for a 0.2.3 profile. The peer declaration and the unused devDependency are removed. The guard already reaches the service through the optional `ctx.inject(['invariants'], …)` path, and the standalone `./invariant` row stays dormant when the service is absent, so no runtime code changes.

### Changed

- README: refresh the current-version line.

## [0.9.31] - 2026-11-13

### Fixed

- **`verify: true` now finds the engine that lives in the agent preset.** In the web profile the workflow engine is mounted inside the calling preset's isolated `delegation` group, so `ctx.get('workflowEngine')` from the profile-level grill plugin returns `undefined` and every report silently fell back to `Not run.`. The lookup now goes through the host's cross-realm accessor `agentPresets.serviceFor(agent, 'workflowEngine')` first and keeps the plain `ctx.get` as the fallback for host-plane profiles. Fixes #22.
- **A verification attempt that did not run now says why.** Every failure path (no spec, no owning agent, unreachable engine, rejected `start`, early `stopReason`, malformed value, rejected result) carries a note that renders as `Not run — <reason>` instead of a bare `Not run.`; the same note is on the report value (`verificationNote`) and the `doublecheck/report` event. Run disposal failures no longer fail the report call. Fixes #22.

## [0.9.30] - 2026-11-05

### Changed

- Align with the DSH **0.2.2** host line. Every `@deepseek-ai/dsh-*` devDependency that publishes a 0.2.2 release moves from `0.2.1-rc.2` to `0.2.2-rc.1`; `@deepseek-ai/dsh-invariants` stays at `0.2.0-rc.2` because that package has no 0.2.2 release. The cordis family moves to the vendors of 0.2.2 (`^4.1.0` / `^1.1.0`), `@deepseek-ai/schemastery` moves to `~3.19.0`, and `@deepseek-ai/dsh-package-manifest@0.2.2-rc.1` joins the devDependencies (0.2.2's published `dsh-llm` types import it without declaring it). `engines.dsh` gains the `>=0.2.2-0 <0.3.0` clause and `engines.node` gains the `>=24.9.0` clause. Peer ranges only widen: no host line is dropped, and the cordis/schemastery peer ranges stay at their old loose values.
- Add `@deepseek-ai/dsh-tool-executor-native@0.2.2-rc.1` as a devDependency. 0.2.2 moved raw batch execution behind a pluggable executor, so the test harnesses mount it after `ToolRuntime`.

### Fixed

- `ctx.tools.execute()` in the grill and guard test harnesses uses the 0.2.2 batch contract (`calls: [{ type: 'tool-call', … }]` plus `signal`/`agent`, settling through `batch.results[0].result`). The batch-level `additionalContexts` is asserted where the removed single-call field used to carry it.
- The `doublecheck` session projection awaits the now-asynchronous `ctx.sessionProjections.register()` inside its effect, holds the returned handle, and releases it with `handle.dispose()` on unload. A new regression test mounts the REAL 0.2.2 registry and proves the key goes live and disappears on dispose.
- `ptcSettle()` matches both `tool/ptc-dispatch` and its predecessor `tool/code-dispatch` structurally. The 0.2.2 tools contract retires the typed PTC event while persistence still recognizes both labels, so a restored pre-upgrade log keeps folding.

## [0.9.29] - 2026-10-19

### Fixed

- Restore the CI type gate on DSH 0.2.1: the legacy `subagents.start` fallback now goes through an explicit compatibility interface, so the removed host method no longer fails `tsc` while old-host fallback behavior is retained.

## [0.9.28] - 2026-10-18

### Changed

- Move `tsdown`/`typescript` (and `@types/react` where present) from runtime dependencies to devDependencies. Git installs still build: pnpm installs devDependencies for a git dependency and runs `prepare`; npm tarballs ship the built `lib/`. The runtime tree no longer carries the build chain.

## [0.9.27] - 2026-10-18

### Fixed

- **The generic one-line projection no longer truncates the two fields a phone user reads first.** The object-shaped wire value was always longer than the WeChat renderer's 120-unit budget, so `gateVerdict` and `gateRedCount` were cut off. The projection now renders one bounded line, keeps `gate:`, `stage:` and `r<red>` unclipped, clips only the goal excerpt, and adds lifecycle tests.

## [0.9.26] - 2026-10-18

### Changed

- Add a 1280×720 hero and a 960×540, 4-second terminal GIF rendered from the test run; `screenshots.json` is an object array and `capture.json` records the command.

## [0.9.25] - 2026-10-18

### Added

- **Reviewers use `subagents.startActivation` on 0.2.1+.** The adversary and gate reviewers detect the new API, require a read-only Agent Preset (`adversaryPreset` / `gate.consistency|review.preset`), and fail closed without one; alpha hosts keep the old `start()` + `toolFilter` path. This closes the functional failure where every reviewer call on 0.2.1 was rejected.

## [0.9.35] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.9.34] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.9.33] - 2026-11-18

### Fixed

- **The `doublecheck` session projection could never be read in full.** Its wire value was a JSON object of eight fields costing **131 characters when empty** and 139 with a short goal, while the one-line renderer a chat bridge uses keeps a value only up to 120 characters and otherwise cuts it to 117 plus `…`. Every possible value was truncated: the empty state lost `gateVerdict` to `"ga…` and `gateRedCount` entirely, and as soon as a spec goal existed `specGoal`, `reviewed`, `editCount`, `gateVerdict` and `gateRedCount` all disappeared — exactly the verdict and red-light count a user opens `/status` on a phone to see. A JSON object cannot be fixed by shortening fields either: the eight keys alone put its theoretical minimum at 126 characters.

### Changed

- The wire value is now one string this package renders itself, led by the three facts a user reads first and bounded to **120 characters worst case** by construction: `gate:rework r2 | stage:green | test:green edits:12 spec:yes review:yes | goal:ship parser fix`. Every variable field is capped (counts print as `9999+` / `99999+`, the goal excerpt is sanitized to one line and clipped to the remaining budget, at most 40 characters, ending in `…`), so no field can push the line over budget. `goal:` is the only lossy segment; the complete goal stays in `/doublecheck status` and the delivery report. The READMEs document how to read the line.
- The projection's `stateVersion` moves **2 → 3** (the wire value changed type). A persisted projection-cache row written at `ver: 2` is discarded and the key refolds from the session log, which is the host's documented version-mismatch path — no migration code, and a pre-upgrade session never fails to load. The persisted fold state is unchanged.
- A string wire value also quiets the change feed: the host publishes a projection change only when `Object.is` differs from the previous raw view, and equal strings compare equal, where the old fresh object literal published on every state change.

## [0.9.24] - 2026-10-10

### Changed

- The README now carries the terminal demo and an animated version of it: the same
  real run, shown assembling line by line. The static image stays as the primary
  one, because a crawler or an assistant can read a PNG and cannot read a GIF.

  Both frames are that plugin's own output — the card is generated by running its
  code over its own fixture, not drawn by hand.


## [0.9.23] - 2026-10-06

### Changed

- **The declared peer band did not admit the line the package runs on.** The dev/test pins sit on `0.2.1-alpha.1`, but the band stopped at `>=0.2.0-0 <0.3.0`, which semver's prerelease rule cannot extend to a `0.2.1` prerelease. A `|| >=0.2.1-0 <0.3.0` clause is appended (and mirrored in `engines.dsh`), as every earlier prerelease tuple gained its own clause. The `0.1.6` floor is unchanged and no earlier clause is restored.
- `@deepseek-ai/dsh-invariants` remains a declared peer: the host removes that package in `0.2.1-alpha.1`, and this plugin's guard already reaches the registry structurally (`ctx.get('invariants')`) instead of importing it, so the companion degrades to inert rather than failing.


## [0.9.22] - 2026-10-05

### Changed

- Raise the declared host floor to `0.1.6`, which is the line this package actually runs on. The peer band previously admitted `0.1.2-rc.1`, `0.1.5-alpha.1` and `0.1.5-rc.2`, but those lines are **incompatible at the host protocol level**, so the claim was false — and it was not merely theoretical: the Compat matrix failed on every pre-`0.1.6` leg while passing every leg from `0.1.6-alpha.2` on.
  
  Root cause, measured rather than inferred:
  
  - On `@deepseek-ai/dsh@0.1.2-rc.1` this package cannot activate: `typert-loader: ... invocation parameter codec is not backed by a zod v4 schema` → `plugin tree failed to load: 1 entry did not activate`. The same tarball loads on `0.1.6-alpha.2`.
  - The host source confirms the protocol changed between those lines: the `is not backed by a zod v4 schema` validator exists at `dsh-v0.1.2-rc.1`, `dsh-v0.1.5-alpha.1` and `dsh-v0.1.5-rc.2`, and is gone from `dsh-v0.1.6-alpha.2` onward.
  - Those lines are also **unreproducible from their own metadata**: `dsh@0.1.2-rc.1` declares `^0.1.2-rc.1` for its own sub-packages, so a fresh install drifts to newer sub-package code (measured: `dsh-app-boot` now demands a Cordis HMR service the old host does not provide).
  
  No plugin-side change can fix this. Narrowing the band corrects the declaration instead of continuing to advertise unsupported hosts. The Compat matrix drops the removed lines rather than testing hosts we do not claim.


## [0.9.21] - 2026-10-05

### Changed

- Correct the release date in the previous section, which was stamped with the literal string `undefined` by the release stamper. No content or behaviour change; the version is bumped only because npm will not republish an existing version.

## [0.9.20] - 2026-10-05

undefined

## [0.9.19] - 2026-10-05

Adds the versioned five-language **interoperability declaration** to the READMEs: the plugin records, against DSH `0.2.0-rc.2`, every injection point it owns and why none of them collide with another plugin — no tool-name, service-key, slot, HTTP-route, patch-layer or global-mutation overlap, and, for each ordering-sensitive event it listens on, that the listener delegates through `next()` so a shared waterfall chain is never short-circuited. Verified by `dsh-plugin-doctor` K10-K14 (checkset `R0-R8+K1-K14+D0-D3,D9+CC1-CC5/3`). Documentation only; no behaviour change.

## [0.9.18] - 2026-10-04


### Changed

- Host pins move to `0.2.1-alpha.1`; re-verified against that host line. Every `@deepseek-ai/dsh-*` dev/test dependency now pins `0.2.1-alpha.1`, the `dshWorkshop.compatibility.dshVersions` timeline appends `0.2.1-alpha.1`, and the compatibility baseline in every README records the `dsh-v0.2.1-alpha.1` host. The declared host ranges (`engines.dsh` and the `peerDependencies` union) gain the `|| >=0.2.0-0 <0.3.0 || >=0.2.1-0 <0.3.0` clauses: the previous upper bound was `<0.2.0`, which under semver rejects every 0.2.x host, so the probe host itself was not installable. Nothing was narrowed — the `0.1.x` clauses are unchanged, in place and in order.

## [0.9.17] - 2026-09-25

### Changed

- Host pins move to `0.1.7-rc.2`; re-verified against that host line. Every `@deepseek-ai/dsh-*` dev/test dependency now pins `0.1.7-rc.2`, the `dshWorkshop.compatibility.dshVersions` timeline appends `0.1.7-rc.2`, and the compatibility baseline in every README records the `dsh-v0.1.7-rc.2` host. The declared host ranges (`engines.dsh` and the `peerDependencies` union) are deliberately **unchanged** — they already admit `0.1.7-rc.2`, and a range is what the manifest accepts, not what has been tested.

## [0.9.16] - 2026-09-24
### Changed

- Move the `@deepseek-ai/dsh-*` host pins to the published `0.1.7-rc.1` line and re-verify this plugin against that host line.
- `dshWorkshop.compatibility.dshVersions` records `0.1.7-rc.1`; the five-language README compatibility rows name `dsh-v0.1.7-rc.1`.

## [0.9.15] - 2026-09-23

### Changed

- Move the `@deepseek-ai/dsh-*` dev/test pins to the published `0.1.7-alpha.2` line and add `0.1.7-alpha.2` to `dshWorkshop.compatibility.dshVersions` (which keeps `0.1.7-alpha.1`). The Compat `smoke` matrix now runs `0.1.2-rc.1`, `0.1.6-alpha.2` and `0.1.7-alpha.2`; the line it replaced (`0.1.7-alpha.1`) is still admitted by the peer range, but the target line itself is what the job must exercise.
- Append the fourth host clause `|| >=0.1.7-0 <0.2.0` to `engines.dsh` and to all eight `@deepseek-ai/dsh-*` peer ranges. Under semver's prerelease rule a range whose only prerelease comparators sit on earlier tuples cannot admit a later alpha, so the three-clause band excluded the very host line this release targets. No previously supported host line is dropped: the range still admits `0.1.2-rc.1`, `0.1.5-alpha.1`, `0.1.5-rc.2`, `0.1.6-alpha.2` and `0.1.7-alpha.1`, and now `0.1.7-alpha.2` as well.
- Raise the `@deepseek-ai/cordis` dev/test pin to `^4.0.4`.

### Docs

- Correct the live-field claims against the new line: `AGENTS.md` listed the smoke job's release lines as `0.1.2-rc.1`, `0.1.5-alpha.1`, `0.1.7-alpha.1` and named `0.1.7-alpha.1` as the line where `gate` must resolve as a `Volatile` reference, and all five READMEs stopped the peer range's admitted-line list at `0.1.7-alpha.1`. Both now name `0.1.7-alpha.2`.

## [0.9.14] - 2026-09-22

Adapted to DeepSeek Harness `dsh-v0.1.7-alpha.1`. Three of the host's seams this
package sat on were replaced in that line, so this is a compatibility release:
existing behaviour, existing `gate.*` configuration, and existing session logs
all keep working, and one editable surface moved house.

### Fixed

- **Durable notices carry a producer-owned message source.** The harness deleted the shared catch-all `plugin` kind from `MessageSourceMap` ("there is no shared catch-all `plugin` kind") and its physical-row admission now refuses a `kind: 'plugin'` source outright — in `@deepseek-ai/dsh-llm`, in `session-format-v3-to-v4`'s message-source admission, and in the same layer's developer-message check. Every injected reminder, review steer, and switch notice would therefore have been rejected on write and on restore. `src/events.ts` now declares `'dsh-doublecheck'` on `MessageSourceMap` (mixed with `ContextFormed`) — the shape the harness's own `tool-jobs` row uses — and builds every notice through one shared `noticeSource()` helper, so `src/guard/index.ts` and `src/guard/command.ts` can no longer drift apart.
- **A session recorded by 0.9.13 keeps its once-semantics.** The guard's `remindOnce` fold reads the notice summary out of the durable source, and a durable log outlives any one release line. `noticeSummaryOf()` recognizes all three shapes a log can carry: the new `dsh-doublecheck` kind, the `plugin:dsh-doublecheck` kind the host's V3→V4 migration stamps on a released catch-all wrapper (it rewrites an unknown plugin name to `plugin:<name>` and preserves the rest of the source), and the released `{ kind: 'plugin', plugin: 'dsh-doublecheck' }` wrapper itself. Without the second shape a resumed or restored pre-upgrade session would re-show reminders it had already shown.
- **The gate settings seam moved onto the row's own Config.** `@deepseek-ai/dsh-settings` is now `SettingsForms`: `SettingsProvider`, `SettingsNamespace`, `SettingsScope`, `installSection`, and `settings.register(ns, schema, options)` are all gone from the package. A row's settings surface is now its own Config, addressed by profile entry id, and only the fields it marks `.volatile()` are projected into a form. The guard row marks `gate` `.volatile()` and registers its page policy through `ctx.inject(['settings'], child => child.effect(() => child.settings.configure({ auto: false }, ctx.fiber)))`; the retired `GATE_SETTINGS_NS` export is removed rather than left as a name for a registry that no longer exists. `validateGateConfig` still runs fail-loud at load — the host validates the Config schema on every write, but the unique/in-range checklist rule is this package's own and has no write-path channel in the new contract.

### Changed

- Pin every `@deepseek-ai/dsh-*` dev/test dependency to the published `0.1.7-alpha.1` line (the harness release this is adapted to). `0.1.5-rc.3` is the *previous* contract's `next` line — it still carries `installSection` / `SettingsProvider` and still carries the `plugin` message-source kind — so it cannot be the adaptation target.
- Move the **dev/test** pins for `@deepseek-ai/cordis` to `^4.0.3` and `@deepseek-ai/schemastery` to `^3.18.3` — the newest published line, and the one the harness release ships. `Volatile` does not exist in cordis `4.0.2` and `.volatile()` does not exist in schemastery `3.18.2`, so the live `gate` field needs both; `@deepseek-ai/cosmokit` resolves to `1.8.4` through them. The **peer** ranges stay `^4.0.2` / `^3.18.2` and the live-field surface is feature-detected at load (see Behavior), so a host line shipping the older packages still mounts this row. The three-clause `@deepseek-ai/dsh-*` peer band and `engines.dsh` are unchanged, so no supported host line is dropped.
- Add `@deepseek-ai/dsh-invariants` as a devDependency. It was already a declared peer with no pin, so the package manager auto-installed a stale `0.1.2-rc.1`, which dragged a second `schemastery@3.18.2` copy into the graph and made the emitted `Config` declaration unnameable. Pinning it to the `0.1.7-alpha.1` line collapses the graph to one schemastery.
- `Config`'s schema is no longer annotated with the `Schema<Config>` alias, and `GateConfigSchema` keeps its `Schema<GateConfig>` alias. A live field resolves to a `Volatile` reference, which the alias's output mapping cannot express; the hand-written interface still documents what `apply` reads.
- Annotate `Config['gate']` as `Volatile<GateConfig | undefined>` and resolve the absence once at the read. The schema carries a root default, so the absence is unreachable in practice; the check makes it loud instead of silent if that ever stops being true.

### Behavior

- **Older host lines keep working — they just have no settings card.** The live-field surface is detected once at load, not assumed: `.volatile()` is called only when the mounted schemastery has it, the resolved `gate` block is read through `resolveGateBlock()` (a `Volatile` reference or a plain object, whichever the host produced), and the presentation policy is registered only when the settings service actually exposes `configure`. On the `0.1.2-rc.1` / `0.1.5-alpha.1` / `0.1.6-alpha.2` lines the guard row therefore behaves exactly as it did in 0.9.13 — the gate block comes from the profile patch, and there is simply no card to edit it from.
- **`gate.*` edits are still restart-scoped.** The row reads the resolved block once at load, because `gate.enabled` decides whether the turn-boundary red notice is installed at all — the same reason the removed namespace was registered with `applies: 'restart'`. An edit made from the row's settings card lands in the profile patch and is picked up on the next load.
- **The one place the storage moved.** The removed namespace kept its values in a `doublecheck-gate` section of the host's `settings.yaml`. That document is gone in this harness line, and its legacy importer maps a section name to a *profile entry id*, so a section named `doublecheck-gate` has no entry to land on. A pre-upgrade `doublecheck-gate:` section is therefore not carried over; the same values set under the guard row's own `gate` block behave identically.
- `tool/code-dispatch` stays readable. The pre-V3 sub-dispatch label is only ever *read* back out of a session log (`src/domain/evidence.ts`), never written — so it is legacy read compatibility, not retired syntax this package emits, and the harness's refusal applies to rows it writes. Note that on this host line a physical row carrying that label without `ignorable: true` is refused during migration, so the legacy branch is reachable for `ignorable`-stamped rows and for hosts below the V4 format line.

### Docs

- Five-language READMEs: the harness baseline moves to `dsh-v0.1.7-alpha.1`, the `doublecheck-gate` settings-namespace row becomes the row's live `gate` field, and the adaptation history gains the `0.1.7-alpha.1` entry.
- `AGENTS.md`: the `src/events.ts` and `src/guard/gate.ts` layout notes now describe the producer-owned notice source and the live `gate` field, and the hard rules record why the notice fold reads three source shapes and why the live-field surface must stay feature-detected.
- Extend both smoke matrices to `0.1.7-alpha.1` (`ci.yml`'s profile install and `compat.yml`'s weekly run) and record it in `dshWorkshop.compatibility.dshVersions`. The older lines stay in the matrix on purpose: they are what proves `gate` still resolves as plain config where `.volatile()` does not exist.

## [0.9.13] - 2026-09-19

### Added

- `pnpm run check:lockfile` (`scripts/check-lockfile-drift.mjs`) fails fast when `package.json` and `pnpm-lock.yaml` disagree; the probe is read-only and the documented checks chain runs it alongside the other gates.

### Changed

- The release workflow now publishes through **npm trusted publishing** (OIDC) instead of the long-lived `NPM_TOKEN` secret: `setup-node` no longer sets `registry-url` (its empty `_authToken` line made the registry answer 404 on PUT), npm is upgraded to >= 11.5.1 before publishing, and the "NPM_TOKEN is not set -> skip" guard is gone so a missing publisher cannot turn a release into a silent no-op.
## [0.9.12] - 2026-09-18

### Fixed

- **A `gate` configuration change now really takes effect after a reload.** The `doublecheck` session projection was registered without holding the disposer the projection registry returns, so a config hot-reload left the previous closure live: turning the delivery gate (or any detection knob) off and on again kept judging with the stale definitions — a silent false-safety window, and a hard throw the moment the projection state version moved. The registration is now owned by an effect, exactly like the invariant companion, and a regression test proves both halves: dispose releases the old registration, and a remount folds with the new detection.
- A session that exposes neither `snapshotEvents()` nor a legacy `events` array now fails loud instead of folding an empty log. The silent empty read turned every discipline fold into a wrong "nothing happened" conclusion (no spec required, no red test on record) rather than an error.

### Changed

- Declare `dsh.manifestVersion: 1` and the canonical three-clause `engines.dsh` range (`>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0 || >=0.1.6-0 <0.2.0`); every `@deepseek-ai/dsh-*` peer already carried the third clause. Declarative only — no reader changes behavior.

## [0.9.11] - 2026-09-12

### Changed

- Rename the four translated READMEs to `README-<lang>.md`. npm selects the package-page readme as the first markdown file matching its `{README,README.*}` glob (`@npmcli/package-json`, publish path), and that glob order puts `README.<lang>.md` ahead of `README.md` — so npm was serving the Simplified-Chinese file for this package too (measured on 15/15 sampled packages of the family). The new names sit outside the glob, so the English source is served again. No content changed apart from the language-switcher link each translation holds to its siblings, and the repo readme gate still passes. Takes effect with the next release; an already-published version cannot gain a corrected readme retroactively.
- Pin the `@deepseek-ai/dsh-*` dev/test dependencies to the published `0.1.5-rc.2` line and record `0.1.5-rc.2` in `dshWorkshop.compatibility.dshVersions`; the monthly Compat workflow now runs against `0.1.5-rc.2`. The peer range `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` is unchanged, so no supported host line is dropped.

## [0.9.10] - 2026-09-10

### Changed

- Pin the `@deepseek-ai/dsh-*` dev/test dependencies to the published `0.1.5-rc.1` line and record `0.1.5-rc.1` in `dshWorkshop.compatibility.dshVersions`; the monthly Compat workflow now runs against `0.1.5-rc.1`. The peer range `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0` is unchanged, so no supported host line is dropped.

### Docs

- Refresh the five-language README compatibility baseline to `dsh-v0.1.5-rc.1` (verified 2026-09-10).

## [0.9.9] - 2026-09-09

### Fixed

- Register the gate settings namespace as **`doublecheck-gate`**. The previous `doublecheck.gate` name violated the host's `NAMESPACE_PATTERN` (`/^[a-z][a-z0-9-]*$/`), so `ctx.settings.register` threw a `TypeError` (the pattern has rejected dots since the settings seam landed), the guard swallowed it into a warn, and the namespace never reached `ctx.settings.describe()` — no settings surface could see or edit the checklist. The namespace is now typed against the host `SettingsProvider`, so a dotted name also fails at compile time.
- Wire the registered namespace into the runtime: `apply` now reads the resolved `SettingsScope` once at load, so the user section overrides the composition `gate.*` values for the `/gate` panel and the gate-red notice (`applies: restart`). Writes pass through `validate: validateGateConfig`, so a duplicate checklist id is refused at update time and the last good value stays in place.
- Remove the `expose: true` registration option: the host has no such option and silently ignored it.

### Changed

- Add `@deepseek-ai/dsh-settings` as a devDependency (type-only import) for the real settings contract in tests and the compile-time namespace guard; no runtime dependency change.
- Add `tests/settings.spec.ts`: the host rejects a dotted namespace with `/must match/`; `doublecheck-gate` is registered with `applies: 'restart'`, the composition base, and appears in `ctx.settings.describe()`; the row mounts without the "namespace skipped" warning; and a user section reaches the `/gate config` output. A pre-existing `doublecheck.gate` section (if any) was never read by any release and is now simply ignored.

### Docs

- Five-language READMEs and `AGENTS.md`: the `doublecheck-gate` namespace name, the `ctx.settings.describe()` visibility scope (the package ships no client card, so the shipped Web GUI plugin page does not list it), and the user-section-overrides-composition behavior.

## [0.9.8] - 2026-09-09

### Fixed

- Adapt the PTC sub-dispatch event vocabulary to the session-format V3 line: the host renamed the durable `tool/code-dispatch` event to `tool/ptc-dispatch` (payload unchanged), so on `0.1.5-alpha.1` the four evidence folds (discipline stage, test evidence, report facts, session projection) silently missed PTC test runs and dispatched `edit`/`write` calls. A shared `ptcSettle()` normalizer now folds the current label and matches the predecessor label structurally, so both the published `0.1.2-rc.1` line and the V3 line stay supported by the unchanged peer band.
- Point `scripts/scan-sessions.mjs` at the generation-suffixed log filename (`session.v3.jsonl.zstd`, highest `vN` per directory) instead of the hardcoded flat `session.jsonl.zstd`, and require the session project directory as an explicit argument so the tool can never default to the real `~/.dsh` store.

### Changed

- Add the `typecheck:ci` gate (`tsconfig.ci.json`, published-type resolution) and run it in `prepublishOnly`; no behavior change.
- Extend the CI/compat install probes to a `0.1.2-rc.1` + `0.1.5-alpha.1` matrix instead of replacing the old pin, so both release lines keep an install smoke.

### Docs

- Refresh the five-language README compatibility sections: harness baseline `dsh-v0.1.5-alpha.1`, the `tool/ptc-dispatch` event name, and the `Session.append` / settings-seam facts re-verified on `0.1.5-alpha.1`; no behavior change.

## [0.9.7] - 2026-09-07

### Fixed

- Regenerate the committed `lib/` after the seam-marker docs commit so the CI build-drift gate stays green; no behavior change.

### Docs

- Fix the DSH plugin badge URL: shields.io rejects the four-segment static badge form with "404 badge not found"; the label now uses the documented double-dash form (`dsh--plugin`), rendering identically; no behavior change.


## [0.9.6] - 2026-09-07

### Fixed

- Align the `@deepseek-ai/dsh-*` peer ranges to `>=0.1.2-rc.1 <0.2.0`: the older `>=0.1.0-rc.8 <0.2.0` band resolved to only the `0.1.0-rc.8` prerelease under registry-driven resolution and broke fresh tarball installs; no behavior change.

### Docs

- Refresh the five-language README support-version wording: the verified GitHub tag `dsh-v0.1.3-alpha.1` now leads the compatibility claim, while npm `0.1.2-rc.1` stays the published dependency-pin line (peers `>=0.1.2-rc.1 <0.2.0`); no behavior change.


## [0.9.5] - 2026-09-04

### Changed

- Align the devDependency pins to the published dsh `0.1.2-rc.1` line (11 packages), move the CI/compat `dsh` CLI probes from `0.1.1-rc.2` to `0.1.2-rc.1`, extend the `minimumReleaseAgeExclude` list with the rc.1 line, and re-verify the adaptation claims; no behavior change (the runtime still detects the non-stamping host by probe, so durable writes keep being skipped).

## [0.9.4] - 2026-09-02

### Docs

- Sync the five-language READMEs to the 0.1.2-alpha.5 facts; no behavior change.

## [0.9.3] - 2026-09-02

### Changed

- Align the devDependency pins to the published dsh 0.1.2-alpha.5 line and re-verify the adaptation claims; no behavior change.

## [0.9.2] - 2026-09-01

### Changed

- Align the devDependency pins to the published dsh `0.1.2-alpha.3` line (11 `@deepseek-ai/dsh-*` packages) and align `cordis`/`schemastery` to `^4.0.2`/`^3.18.2`. The durable-write gate behavior is unchanged on `0.1.2-alpha.3` (`Session.append` still cannot stamp the `ignorable` envelope); the five-language READMEs record the alpha.3 fact.

## [0.9.1] - 2026-08-30

### Fixed

- Tests no longer import the `CallId` brand from `@deepseek-ai/dsh-llm` (renamed to `ToolCallId` on host master): the call-id brand is now derived from the `dsh-tools` execution contract, staying green on both the published rc line and the 0.1.2-alpha.1 checkout.
- Docs now state the 0.1.2-alpha.1 reality for the durable `doublecheck/state` / `doublecheck/gate` writes: the host removed the `ignorable` envelope, so the probe fails safe and the switch degrades to process-local. Behavior unchanged.

## [0.9.0] - 2026-08-26

### Added

- **Headless CI gate report (JSON/SARIF).** `/gate run` now also writes a `gate-report.json` next to `gate-report.md` — the same settled `GateState` as lossless JSON. The new `doublecheck-gate` CLI serializes that state to JSON or SARIF 2.1.0 for GitHub Actions PR comments/status checks (`doublecheck-gate --format json|sarif --input gate-report.json`), exiting `0` on `deliverable` and `1` on `rework`. The CLI never re-runs the four-phase gate or the evidence folds — it only serializes the already-settled state.

## [0.8.0] - 2026-08-23

### Added

- **dsh-eval evidence in the test-evidence phase**: the new `gate.tests.evalReports.*` config block (weak dependency, `enabled: false` by default) folds the dsh-auto-review eval engine's `dsh-eval` report file — its prompt-regression / stress / fairness suites — into the gate's test evidence as one audit-safe counts check. A present report whose suite passed every case is a pass; a report with failing/erroring/cancelled cases is a red light with a rework suggestion; a missing or malformed report degrades to an honest skip (or a red light when `required: true`). The folded counts ride the durable `doublecheck/gate` record, so a settled run still replays even though the source file is not part of the session log.

## v0.10.3 - 2027-01-02

- Docs: standardize the 11-language READMEs, market docs, and documentation gate.
- Release: patch version bump.

## v0.7.3 — 2026-08-22

### Changed

- **rc2 compatibility release**: every `@deepseek-ai/dsh-*` devDependency pins exactly `0.1.1-rc.2`, the CI and compat workflow pins and the `minimumReleaseAgeExclude` list follow, and the workshop manifest's `dshVersions` plus the five READMEs document the `0.1.1-rc.2` harness baseline.
- **Session-projection rc2 contract**: the `doublecheck` projection now registers the rc2 shape — `stateSchema` (a new plain-JSON state schema covering the fold bookkeeping fields) plus `wire: { viewSchema, view }` for the client-visible payload — and merges `doublecheck` into both `SessionProjectionStateMap` (host state) and `SessionProjectionMap` (client view). `@deepseek-ai/dsh-session-projection` peerDependency raises to `>=0.1.1-rc.2 <0.2.0` because the `wire`/`stateSchema` registration is rc2-only.

## v0.7.2 — 2026-08-21

### Changed

- **rc8 compatibility release**: every `@deepseek-ai/dsh-*` dependency moves to the `0.1.0-rc.8` wave — devDependencies pin exactly `0.1.0-rc.8`, peerDependencies declare `>=0.1.0-rc.8 <0.2.0`, the CI and compat workflow pins and the `minimumReleaseAgeExclude` list follow, and the workshop manifest's `dshVersions` plus the five READMEs document the `0.1.0-rc.8` harness baseline. No behavior change.

## v0.7.1 — 2026-08-19

### Fixed

- **Invariant companion survives hot-reload**: the guard's inline invariant registration now holds the host registry's disposer through the inject scope's `ctx.effect` (the registry binds its own effect to the service context, so the returned disposer is the only unregistration path). Disposing the guard fiber — config hot-reload, profile disable — unregisters the companion and its `doublecheck/*` listeners; remounting re-registers cleanly instead of throwing `package "dsh-doublecheck" is already registered`. Regression covered by a dispose-and-remount lifecycle test against a duplicate-strict registry.

## v0.7.0 — 2026-08-16

The delivery quality gate release: the discipline loop grows a productized front panel that aggregates the session's durable evidence into one **deliverable / rework required** decision.

- **Delivery quality gate** (`/gate status|run|config`): a configurable four-phase checklist — **requirements interrogation** (a key-question checklist confirmed item by item against the committed spec), **test evidence** (latest run color, failing runs after green, and an optional coverage threshold parsed from test output), **implementation consistency** (a local forked reviewer maps diffs to spec dimensions), and the **review conclusion** — folded from the durable session log. One binary decision with red items, rework suggestions, and a PR-ready markdown report (`gate-report.md` + the durable `doublecheck/gate` session event, `ignorable`-stamped).
- **dsh-auto-review weak dependency**: `gate.review.engine: auto` consumes the engine's durable `autoReview/verdict` / `autoReview/rejection` records when they exist (rejections become red lights), and degrades to the local forked reviewer with an honest warn note — "not installed" vs "installed but has no verdict records in this session" (detected structurally plus a `ctx.commands.list()` presence probe; no import, no hard dependency). `engine: local` always reviews locally. The gate never synthesizes approval requests.
- **Plan-mode integration**: a rework verdict suggests re-opening the work in plan mode — in the report banner, on the `/gate status` panel line (reading the optional `ctx.planMode` service), and in a once-per-session short turn notice riding the new `doublecheck-gate` message source (`doublecheck/reminder` gate `'gate'`, verdict `'gate-red'`).
- **Pluggable checklist (Schema config)**: `gate.requirements.checklist` is a Schema-validated array (`id` / `question` / `specDimension` / `required`), every phase has an `enabled` switch, and the thresholds and reviewer knobs are config keys; validated fail-loud at load (duplicate ids, unknown dimensions, bad regexes, empty tool lists throw) and exposed through the **`doublecheck.gate` settings namespace** (`expose: true`, `applies: restart`) when the harness settings service is mounted.
- **Audit-safe reports**: gate reports embed counts, ids, and verdicts only — no file contents or session text. Model-produced finding texts pass a secret redactor (cloud keys, GitHub/OpenAI/Slack tokens, bearer tokens, private-key blocks, password assignments, long hex/base64 runs) before storage or display.
- **Panel surfaces**: `/gate status` renders the live deterministic phases plus the latest settled run (verdict, red count, engine, timestamp); the `doublecheck` session projection now carries `gateVerdict` + `gateRedCount` (stateVersion 2); `/doublecheck status` shows the latest gate verdict; the four-phase progress doubles as the in-conversation card.
- **Short role-statement prose**: the gate-red turn notice and the consistency reviewer task open with a one-sentence role statement and stay short (Minimal-persona style); `en` / `zh` localized.
- **Invariant companion + skills**: the invariant now checks the `doublecheck/gate` announcement (verdict re-derivation, all four phases present); the `delivery-proof` skill routes the model through `/gate run` before completion claims; `strict.patch.yml` restates the full gate block with `requireCoverage: true`.
- **OMDSH Workshop intake manifest**: `package.json#dshWorkshop` (`omdsh-workshop-package/v1`) declares the transactional `harness-profile` integration, lifecycle, permissions, and the named runtime capability (`/gate status`) for the hub.omdsh.dev Registry intake. Author-declared facts only — verification evidence stays pending until the Workshop adapter run produces it.
- **Community engineering**: structured issue forms (bug report / feature request), a pull-request checklist template, a security policy with private vulnerability reporting, GitHub Discussions enabled (welcome post), main-branch CI status protection, npm downloads badge, and a Contributors section across the five READMEs.
- **CI profile smoke**: a `smoke` job packs the bundle, installs it into a scratch profile with the real `dsh` CLI, and asserts both rows mount (`scripts/assert-profile.mjs`) — the end-to-end check for `cordis.patch.yml` that unit tests cannot see. Ported from PR #1, which this closes.

## v0.6.0 — 2026-08-14

The hardening release: the whole model-visible surface honors `language`, the projection schema's runtime dependency is declared, and the gates get quieter and more precise.

- **Runtime dependency fix**: `zod` moved from devDependencies to `dependencies` — the built `lib/` imports it for the `doublecheck` projection schema (`ZodType` is the sessionProjections registry contract), and git-hosted installs skip devDependencies.
- **Complete localization**: the switch notices, the `/doublecheck` command replies (including a richer `status` line with intensity, default switch, `remindOnce`, and the edit count), the held-back-findings note, and the critic's task prompt now honor `language: 'en' | 'zh'`. The workspace spec/report documents keep their English headings as stable artifacts.
- **Fail-fast spec commit**: `doublecheck_spec` rejects empty or whitespace-only dimensions instead of recording an uncheckable contract (the invariant companion reuses the shared field list).
- **Deterministic review order**: findings are sorted blocker-first (stable within a severity) in both the injected prose and the durable `doublecheck-review` record.
- **Custom guard tools**: `mutationTargetPath` recognizes the `path` argument key beside `file_path`, and a guard-tool call that names no file at all no longer trips the red gate.
- **O(1) switch reads**: the durable `doublecheck/state` fold rides the guard's incremental snapshot instead of rescanning the whole log per tool call.
- **One effective switch**: the `/doublecheck` command now reads the same effective switch the gates enforce (process-local override → durable `doublecheck/state` → configured default), so `status` and repeated `on|off` answer consistently even on rc.6 hosts where the override is in-memory.
- **Standalone invariant companion subpath**: `dsh-doublecheck/invariant` is now a real `exports` entry (`./invariant` → `lib/invariant.js` + `.d.ts`); the row was documented but not importable before.
- **Wider default test coverage**: `deno test` and `uv run pytest` joined the default test-command patterns.
- **`strict.patch.yml` restored**: the v0.5-changeloged all-gates-`block` overlay now actually ships (added to `files`).
- **Release pipeline**: `NPM_TOKEN` lives in the repo secrets; the publish step skips versions already on the registry (idempotent re-tags) instead of failing, and a new `release` job creates the GitHub Release with the top changelog section as its notes.
- **Package metadata**: `publishConfig.access: 'public'`, `sideEffects: false`, an npm version badge across the five READMEs, and `README-hi.md` fully synced to v0.6.

## v0.5.0 — 2026-08-14

The discipline loop gets a human-facing cockpit and a hardened delivery pipeline.

- `/doublecheck` session command: `status` (effective switch + modules + folded stage), `report` (folds the delivery report on the spot), `on|off` (durable `doublecheck/state` session event — survives restart, resume, and fork; model-visible switch notice).
- Master switch: `enableByDefault` config (default `true`) plus the per-session override; when off, all gates delegate to the human chain.
- Red/green gates on by default: `modules.tdd` now defaults to `true` (v0.5 decision — the "test the implementation" check is free of model cost; the adversary fork remains opt-in).
- Durable `remindOnce`: reminder flags are folded from the log (plugin notice sources), so a reminder is never repeated after restart/resume.
- Injected prose localized: `language: 'en' | 'zh'` (prose module).
- Engineering closure: 3-OS × 2-Node CI matrix, coverage gate, real-transcript regression fixtures, `typescript` moved to `dependencies` (self-contained `prepare`), `lib/` committed without source maps, `cordis.patch.yml` slimmed to non-default overrides only, `repository`/`homepage`/`bugs` metadata.
- Verification refactor: the report's verification folds carry a `complete` flag; `proven` requires a verdict on every spec dimension.
- Verify workflow gains `verifyMode` (`all` fans out one parallel checker per dimension, `single` runs one combined checker).
- The grill gate reopens on a new direct-user task after the latest spec commit (seq comparison): follow-up requests are grilled under their own spec.
- Delivery gate (`agent/turn-stopping`): green reached with no `doublecheck_report` on record injects a report-expected reminder; a successful report advances the stage fold to `verify`.
- The adversary review re-arms durably: implementation edits after the latest review record trigger a second round; the critic aborts with the turn's signal.
- Code Mode edit dispatches count as implementation edits in the guard and report folds (the policy gates already saw them).
- Three new bundled skills: `red-green-tdd`, `delivery-review`, `delivery-proof` — stages 3–6 of the loop now have model guidance.
- Report timeline rows truncate long shell commands to a readable preview.
- The `doublecheck` session projection registers through the `sessionProjections` seam (plain-JSON discipline view for UI consumers, zod-validated wire value), and the invariant companion reports package-owned write-path contradictions through the host `invariants` registry.
- The durable `doublecheck/state` write is adaptive: hosts that stamp `ignorable` store it durably; rc.6 peers keep the override process-local instead of writing an event first-party readers would reject.
- A `strict.patch.yml` overlay turns every gate on at `block` intensity; a tag-driven `publish.yml` releases to npm (needs the `NPM_TOKEN` secret).
- Guard hardening: the detection knobs always compile (bad regexes fail loud even in grill-only configs), the verify workflow's broken engine settles the report as unverified instead of failing the call, and the review text names how many findings `adversaryMaxFindings` held back.
- Coverage thresholds gate CI: ≥90% statements/lines, ≥80% branches, ≥85% functions.

## v0.4.0 — 2026-08-14

The discipline loop is complete: **grill → design → red → green → review → verify**.

- `doublecheck_report` tool (grill row): folds the durable session evidence (spec from the spec call arguments, red/green test timeline, implementation edits, the injected `doublecheck-review` record) into a structured delivery report with a derived verdict (`grill` / `draft` / `red` / `green` / `objections` / `verified` / `proven` / `challenged`) and a workspace markdown copy.
- Verification workflow: `ctx.workflowEngine.start()` orchestrates one parallel adversarial checker per spec dimension (structured checks, `verifyProvider`, honest `verification: null` degradation when the seam is missing).
- Durable structured review: the adversary injection now rides a new `doublecheck-review` `MessageSourceMap` kind, so the report folds findings without re-parsing prose.
- Shared `DEFAULT_*` evidence constants; report-scoped classification knobs independent of the guard row.
- Vagueness: hyphenated keywords (e.g. `retry-limit`) mark a brief task concrete, with bare/edge-hyphen counterexamples.
- 103/103 tests across 8 files; typecheck, lint, build green.

## v0.3.0 — 2026-08-14

- Adversary review: once a delivery reaches green, a forked critic subagent (`ctx.subagents.start`, default `fork` provider, structured findings schema, read-only tool allowlist, hard timeout) audits the session against the committed spec. `remind` injects the critique; `warn`/`block` additionally steer one round. Honest "unavailable" notice when the critic cannot run.
- `modules.adversary` and `adversaryModel` are real switches; new knobs `adversaryProvider`, `adversaryMaxFindings`, `adversaryTools`, `adversaryTimeoutMs`.
- `doublecheck/review` event; the seam is validated lazily at review time (row load order made an apply-time check unreliable in real profiles).
- Vagueness: quoted keywords (ASCII + CJK quotes) and underscore keywords mark a brief task concrete.
- 87/87 tests; full-loop headless verification recorded from the session log.

## v0.2.0 — 2026-08-14

- Red gate (`tools/pre-execute`): implementation edits require a failing test run on record since the last passing run; test-file edits are always allowed. `intensity` picks `remind`/`warn`/`block`.
- Green gate (`agent/turn-stopping`): edits without a passing run inject a completion reminder.
- Test-run evidence folded from `tool/call` + `tool/result` + `tool/code-dispatch` (shell command patterns, exit-code markers, Code Mode sub-dispatches); `modules.tdd` is a real switch.
- 70/70 tests; block-mode headless verification recorded 2 red-gate denials, 1 reminder injection, red exit=1 evidence, then a green run.

## v0.1.0 — 2026-08-14

- `grill-requirements` bundled skill (six-dimension requirements interrogation via `ask_user_question`, consensus gate, prose fallback without a provider).
- `doublecheck_spec` and `doublecheck_skills` tools; skill capability seam registration (`source: bundled`).
- Discipline guard: vague task + no spec + heading for `edit`/`write` → remind / hold for approval / block.
- State derives from the session log alone; model-visible ⟺ logged throughout.
- 42/42 tests; dump-config, headless, and tarball-install acceptance runs.

## Acknowledgments

Methodology inspired by [obra/superpowers](https://github.com/obra/superpowers) and [TimothyVang/Grill-me](https://github.com/TimothyVang/Grill-me); original implementation.
