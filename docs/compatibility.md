# Compatibility

Declared compatibility for this plugin, quoted verbatim from `package.json`.
This file keeps no separate version matrix of its own.

## Host (`@deepseek-ai/dsh`) and Node

- `engines.dsh`: `>=0.2.2-0 <0.4.0-0`
- `engines.node`: `^24.22.3 || >=26.13.1`
- `peerDependencies` for DSH packages (grouped by identical range):
  - `>=0.1.2-rc.1 <0.2.0 || >=0.1.5-alpha.1 <0.2.0 || >=0.1.6-0 <0.2.0 || >=0.1.7-0 <0.2.0 || >=0.2.0-0 <0.4.0-0 || >=0.2.1-0 <0.4.0-0 || >=0.2.2-0 <0.4.0-0 || >=0.2.3-0 <0.4.0-0 || >=0.3.0-0 <0.4.0-0` — `@deepseek-ai/dsh-agent`, `@deepseek-ai/dsh-commands`, `@deepseek-ai/dsh-llm`, `@deepseek-ai/dsh-session`, `@deepseek-ai/dsh-session-projection`, `@deepseek-ai/dsh-skill`, `@deepseek-ai/dsh-tools`
  - `>=0.2.3-0 <0.3.0-0 || >=0.3.0-0 <0.4.0-0` — `@deepseek-ai/dsh-session-data`, `@deepseek-ai/dsh-session-store`
- Other peers (not DSH releases): `@deepseek-ai/cordis` `^4.0.5-alpha.1 || ^4.2.0-alpha.3`, `@deepseek-ai/schemastery` `^3.18.5-alpha.1 || ^3.20.0-alpha.3`

## Client / host shape

- `dsh.client`: absent → host-only plugin; no browser client bundle.

## Upgrade policy

- Minor follows the host: this plugin minor tracks the DSH minor line it targets.
- Patch = fixes: patch releases fix bugs/docs and never change the declared host ranges.
- Widening or narrowing a host range ships as a plugin minor.

## Verification

- `pnpm install`
- `pnpm run check` — aggregate gate, declared in `package.json`.
- `pnpm test` — `vitest run`
- The full aggregate `pnpm run check` gate was run locally against the 0.3.0-rc.4
  devDependencies and toolchain on 2026-12-18 (Node 24.22.3).
- The packed tarball was installed into a scratch
  `@deepseek-ai/dsh@0.2.2-rc.5` profile with `autoInstallPeers: false`
  (2026-12-09): both bundle rows mounted, and a keyless headless run reached
  the expected transport abort with no missing-module or missing-export
  error.
- CI matrix-tests the declared release lines: `compat.yml`'s profile job
  installs the packed tarball into scratch profiles on `0.2.2-rc.5`,
  `0.2.3-alpha.4` and `0.3.0-rc.4` (Node 24).

## Known limitations

- The 0.2.2 host line does not publish `@deepseek-ai/dsh-session-data` or
  `@deepseek-ai/dsh-session-store`; the append-capability probe imports them
  lazily and settles as `false` when they are absent, so the plugin loads and
  the `/doublecheck on|off` switch stays process-local there.
- Only the `0.2.2-rc.5` load path was installed and exercised in this pass; no
  other release admitted by the declared range was installed, upgraded or
  downgraded.
- CI matrix-tests the declared release lines (`0.2.2-rc.5`, `0.2.3-alpha.4`,
  `0.3.0-rc.4`), not every release the declared ranges admit.
