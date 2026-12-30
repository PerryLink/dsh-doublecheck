/**
 * The discipline guard: dsh-doublecheck's soft enforcement plugin.
 *
 * Two gates compose on the documented `tools/pre-execute` /
 * `tools/post-execute` / `agent/turn-stopping` extension points, both reading
 * their facts from the durable session log alone:
 *
 * - **Grill gate** (`modules.grill`): a vague task with no committed
 *   `doublecheck_spec` may not mutate implementation files.
 * - **Red/green gate** (`modules.tdd`, v0.2): an implementation edit requires
 *   a failing test run on record since the last passing run (the red step);
 *   at turn end, edits without a passing run re-arm the green reminder.
 *   Writing test files is always allowed — that is how the red step happens.
 *
 * The configured `intensity` picks the consequence for both gates:
 *
 * - `remind`: the call proceeds; a reminder rides the call's
 *   `additionalContexts`, so the agent loop records it as a `user/message`
 *   session event (model-visible ⟺ logged).
 * - `warn`: the call is held for human approval through the approval seam
 *   (`ask`); without an approval channel it denies.
 * - `block`: the call is denied with corrective feedback.
 *
 * Resumed and forked sessions enforce identically. The package-internal
 * `doublecheck/reminder` event announces each reaction for observers.
 *
 * @module dsh-doublecheck/guard
 */

import type { Context, Fiber, Volatile } from '@deepseek-ai/cordis'
import { createUserMessage } from '@deepseek-ai/dsh-llm'
import type { Session, SessionEvent, UserMessage } from '@deepseek-ai/dsh-session'
// Type-only side effect: this augmentation is what puts `ctx.settings` on the
// Context type. The old `SettingsProvider` import used to carry it; nothing
// else in this module names a value from the package.
import type {} from '@deepseek-ai/dsh-settings'
import { sessionEvents } from '../session-events.ts'
import type { PostToolDecision, PreToolDecision, ToolExecution } from '@deepseek-ai/dsh-tools'
import z from '@deepseek-ai/schemastery'
import type Schema from '@deepseek-ai/schemastery'
import {
  DEFAULT_MUTATION_TOOLS,
  DEFAULT_TEST_COMMAND_PATTERNS,
  DEFAULT_TEST_FILE_PATTERNS,
  DEFAULT_TEST_TOOL_NAMES,
  compileDetection,
  isTestFilePath,
  mutationTargetPath,
  parseRawArguments,
  type TestRunDetection,
} from '../domain/evidence.ts'
import { emptyDisciplineState, foldDisciplineRange, type DisciplineState } from '../domain/stages.ts'
import { isVagueTask } from '../domain/vagueness.ts'
import type { GuardIntensity } from '../events.ts'
import { noticeSource, noticeSummaryOf, type NoticeSourceShape, type NoticeSummary } from '../events.ts'
import { runAdversaryReview, reviewInjection } from './review.ts'
import type { AdversaryConfig } from './review.ts'
import { PROSE, type ProseLanguage } from './prose.ts'
import { registerReadonlyPreset } from './readonly-preset.ts'
import {
  gateHandler,
  gateInjection,
  GateConfigSchema,
  runGate,
  settleGate,
  validateGateConfig,
  type GateConfig,
} from './gate.ts'
import { countRedChecks, type GateState, type GateVerdict } from '../domain/gate.ts'
import {
  applyDoublecheckEvent,
  emptyDoublecheckState,
  viewDoublecheck,
  type DoublecheckProjectionState,
} from '../domain/projection.ts'
import { doublecheckStateSchema, doublecheckViewSchema, type DoublecheckView } from '../types.ts'
import { installInvariant, PACKAGE_NAME, type InvariantRegistry } from '../invariant.ts'
import { doublecheckHandler, hostStampsIgnorable } from './command.ts'

export const name = 'doublecheck-guard'
export const inject = ['commands']

/**
 * Guard configuration. `intensity` is shared by all three gates; `modules`
 * selects them. The `adversary` module (v0.3) dispatches a forked critic
 * subagent at the turn boundary once the delivery reaches green.
 *
 * Only `gate` is a live field: the delivery gate's checklist is the one block
 * users tune per project, and it is the block this row's settings card edits.
 * Every other knob is ordinary composition config from the profile patch.
 */
export interface Config {
  /** Enforcement strength of the grill, red/green, and review gates. */
  intensity: GuardIntensity
  /** Discipline module switches. */
  modules: {
    grill: boolean
    tdd: boolean
    adversary: boolean
  }
  /** Model route for the adversary critic; null means the main model self-reviews. */
  adversaryModel: string | null
  /** Reasoning effort for the critic route; unset keeps the route's default. */
  adversaryReasoningEffort?: string
  /** Subagent provider name the critic runs on (default `fork`). */
  adversaryProvider: string
  /** Read-only Agent Preset for hosts that use startActivation. */
  adversaryPreset?: string
  /** Maximum structured findings injected into the session. */
  adversaryMaxFindings: number
  /** Tools the critic may call (read-only by default; never mutation tools). */
  adversaryTools: string[]
  /** Hard time budget for one critic run before it settles as unavailable. */
  adversaryTimeoutMs: number
  /** Mutation tool names both gates watch (default `edit`, `write`). */
  guardTools: string[]
  /** Task text longer than this many characters is never treated as vague. */
  vagueTaskMaxChars: number
  /** Inject each gate's reminder at most once per session. */
  remindOnce: boolean
  /** Language of the injected reminder/deny/review prose. */
  language: ProseLanguage
  /** Master switch for sessions without a `doublecheck/state` override. */
  enableByDefault: boolean
  /** Shell tool names that can run tests (default `bash`, `pwsh`). */
  testToolNames: string[]
  /** Regexes a shell command must match to count as a test run. */
  testCommandPatterns: string[]
  /** Regexes identifying test-file paths, exempt from the red gate. */
  testFilePatterns: string[]
  /**
   * The delivery quality gate: the configurable checklist and the panel. A live
   * field on a host that has them, so the block is edited from this row's
   * settings card; on an older host line it stays ordinary composition config
   * and there is no card. Either way it is read through
   * {@link resolveGateBlock}; see {@link apply} for when the value is taken.
   * `| undefined` is the schema alias's shape (see `GateConfigSchema`), not a
   * real state: the block carries a root default.
   */
  gate: Volatile<GateConfig | undefined> | GateConfig
}

/**
 * The gate block as a live Config field where the host has one, else as plain
 * composition config.
 *
 * `.volatile()` first exists in `@deepseek-ai/schemastery` 3.18.3, but the peer
 * band still admits host lines that ship an older one. Detected once, at load:
 * on such a host the block stays ordinary config and the settings card is
 * simply absent — the row must not fail to mount over a missing optional
 * surface.
 */
function gateField(): Schema<GateConfig> {
  const candidate = GateConfigSchema as unknown as { volatile?: () => Schema<GateConfig> }
  return typeof candidate.volatile === 'function' ? candidate.volatile() : GateConfigSchema
}

/**
 * Resolve the guard row's `gate` block from whatever shape the host produced:
 * a `Volatile` reference on a host with live Config fields, the plain resolved
 * object on one without. One build therefore spans the whole peer band.
 * @param value - the resolved `gate` field.
 * @returns the gate configuration block.
 * @throws when the block is absent — the schema carries a root default, so this
 * is a loud guard rather than a supported state.
 */
export function resolveGateBlock(value: Volatile<GateConfig | undefined> | GateConfig): GateConfig {
  const live = value as Volatile<GateConfig | undefined>
  const resolved = typeof live.get === 'function' ? live.get() : value as GateConfig
  if (resolved === undefined) {
    throw new Error('dsh-doublecheck: gate config resolved to undefined; the Schema root default is missing')
  }
  return resolved as GateConfig
}

/**
 * The guard row's Config schema.
 *
 * Deliberately NOT annotated with the `Schema<Config>` alias: a live field's
 * value is a `Volatile` reference, and the alias's output mapping cannot
 * express one (it would demand a plain `GateConfig`). The interface above
 * documents what `apply` reads; this schema is the runtime contract — the same
 * split the harness's own provider rows use (`@deepseek-ai/dsh-llm`'s
 * deepseek row declares `retryPolicy: Volatile<...>` against an un-annotated
 * schema).
 */
export const Config = z.object({
  intensity: z.union(['remind', 'warn', 'block'] as const).default('remind'),
  modules: z.object({
    grill: z.boolean().default(true),
    tdd: z.boolean().default(true),
    adversary: z.boolean().default(false),
  }).default({ grill: true, tdd: true, adversary: false }),
  adversaryModel: z.union([z.string(), z.const(null)]).default(null),
  adversaryReasoningEffort: z.string(),
  adversaryProvider: z.string().min(1).default('fork'),
  adversaryPreset: z.string(),
  adversaryMaxFindings: z.number().default(5),
  adversaryTools: z.array(z.string()).default(['read', 'glob', 'grep']),
  adversaryTimeoutMs: z.number().default(120000),
  guardTools: z.array(z.string()).default([...DEFAULT_MUTATION_TOOLS]),
  vagueTaskMaxChars: z.number().default(200),
  remindOnce: z.boolean().default(true),
  language: z.union(['en', 'zh'] as const).default('en'),
  enableByDefault: z.boolean().default(true),
  testToolNames: z.array(z.string()).default([...DEFAULT_TEST_TOOL_NAMES]),
  testCommandPatterns: z.array(z.string()).default([...DEFAULT_TEST_COMMAND_PATTERNS]),
  testFilePatterns: z.array(z.string()).default([...DEFAULT_TEST_FILE_PATTERNS]),
  gate: gateField(),
})

/** Cached per-session guard facts, folded incrementally from the append-only log. */
export interface Snapshot {
  /** The log snapshot this fold last consumed; an append yields a new one. */
  events: readonly SessionEvent[]
  /** Number of events already folded. */
  scanned: number
  /** Latest direct-user task text folded so far. */
  latestUserText: string
  /** `isVagueTask` applied to `latestUserText`. */
  vague: boolean
  /** Seq of the latest direct-user task message, or 0 before any. */
  lastTaskSeq: number
  /** The discipline fold (spec, red/green color, green gate, pending pairs). */
  discipline: DisciplineState
  /** A grill reminder is already on record in the log (durable `remindOnce`). */
  grillReminded: boolean
  /** A red-gate reminder is already on record in the log (durable `remindOnce`). */
  redReminded: boolean
  /** A green-gate reminder is already on record in the log (durable `remindOnce`). */
  greenReminded: boolean
  /** A delivery-report reminder is already on record in the log (durable `remindOnce`). */
  reportReminded: boolean
  /** Seq of the latest `doublecheck-review` source record, or -1 before any. */
  lastReviewSeq: number
  /** Implementation edits folded after {@link lastReviewSeq}. */
  editsAfterReview: number
  /** The latest durable `doublecheck/gate` run, or null before any. */
  lastGate: { seq: number; verdict: GateVerdict; redCount: number } | null
  /** A gate-red notice is already on record in the log (durable `remindOnce`). */
  gateRedReminded: boolean
  /** The last durable `doublecheck/state` switch on record, when one exists. */
  stateEnabled?: boolean
}

/**
 * Install the guard listeners.
 * @param ctx - plugin context; listeners unwind with it.
 * @param config - validated {@link Config}; reserved-module misuse fails loud here.
 */
export function apply(ctx: Context, config: Config): void {
  const fiber = (ctx as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
  if (fiber?.isDisposed || fiber?.signal?.aborted) return
  assertPositiveInteger('vagueTaskMaxChars', config.vagueTaskMaxChars)
  assertGuardTools(config.guardTools)
  // The effective gate config: the profile patch's `gate` block, layered over
  // the Schema defaults (the host resolves exactly that order and hands the
  // result over as this live field's value). Read ONCE here, deliberately:
  // `gate.enabled` decides whether the turn-stopping notice is installed at
  // load, so a live swap could not honor it. An edit made through the settings
  // card lands in the profile patch and is picked up on the next load — the
  // same restart-scoped semantics the removed `doublecheck-gate` namespace had
  // (`applies: 'restart'`), minus the separate document that no longer exists.
  //
  // The one assertion in this module: on a host with live Config fields,
  // `Volatile.get()` hands back a deeply readonly snapshot, and every consumer
  // below (the command seam, the four gate phases, the report renderer) takes
  // the hand-written `GateConfig`. Nothing in this package writes the block, so
  // the snapshot's readonly wrapper is dropped once, at this single boundary —
  // and on a host without live fields there is no wrapper to drop.
  const gateConfig = resolveGateBlock(config.gate)
  // Fail loud on an unactable checklist. The host validates the Config schema
  // on every settings write, but this cross-field check (unique, non-empty,
  // in-range checklist ids and the thresholds they bound) is this package's own
  // rule, so it runs here — the write path cannot carry it.
  validateGateConfig(gateConfig)
  // Expose this row's live fields on the settings page. `auto: false` keeps the
  // generated card off: the gate knobs are rendered from the schema by the
  // form owner, and the package ships no custom page. The policy is an effect
  // so it unwinds with the row. Feature-detected: the settings service of a
  // host line without live Config fields has no `configure` at all, and the row
  // must still mount there.
  ctx.inject(['settings'], (child) => {
    const childFiber = (child as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
    if (fiber?.isDisposed || fiber?.signal?.aborted || childFiber?.isDisposed || childFiber?.signal?.aborted) return
    const settings = child.settings as unknown as { configure?: (presentation: { auto?: boolean }, owner: Fiber) => () => void }
    if (typeof settings.configure !== 'function') return
    // Bound: the policy is read off the service instance, and the host's
    // implementation (like this row's stand-in) keeps its state on `this`.
    const configure = settings.configure.bind(settings)
    child.effect(() => configure({ auto: false }, ctx.fiber))
  })
  // Offer a read-only preset for the fork reviewers when the profile has an
  // Agent Preset registry. Registration is optional: an older host or a
  // profile without the registry still mounts the guard, and reviewers then
  // report their preset as unavailable unless one is configured explicitly.
  ctx.inject(['agentPresets'], (presetCtx) => {
    const presetFiber = (presetCtx as unknown as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
    if (fiber?.isDisposed || fiber?.signal?.aborted || presetFiber?.isDisposed || presetFiber?.signal?.aborted) return
    const registry = (presetCtx as unknown as { agentPresets?: unknown }).agentPresets
    const registration = registerReadonlyPreset(registry)
    if (registration === undefined) return
    presetCtx.effect(() => {
      let disposed = false
      let unregister: (() => Promise<void>) | undefined
      void registration.then((dispose) => {
        if (disposed) void dispose()
        else unregister = dispose
      }).catch((error) => {
        presetCtx.logger?.debug?.(`dsh-doublecheck: read-only reviewer preset registration failed: ${String(error)}`)
      })
      return () => {
        disposed = true
        if (unregister !== undefined) void unregister()
      }
    }, 'dsh-doublecheck: read-only reviewer preset')
  })
  if (config.modules.adversary) {
    assertBoundedInteger('adversaryMaxFindings', config.adversaryMaxFindings, 20)
    assertPositiveInteger('adversaryTimeoutMs', config.adversaryTimeoutMs)
    assertNonEmptyNames('adversaryTools', config.adversaryTools)
    // The subagents seam itself is checked at review time, not here: row load
    // order means the provider may simply not have activated yet, and a
    // missing seam then settles as an honest "unavailable" notice.
  }

  const guardToolSet = new Set(config.guardTools)
  // The detection knobs always compile, so a bad regex or an empty name list
  // fails loud at load even when no module consumes them yet (a later
  // `/doublecheck report` and the delivery gate read the same compiled table).
  const detection: TestRunDetection = compileDetection({
    testToolNames: config.testToolNames,
    testCommandPatterns: config.testCommandPatterns,
    guardTools: config.guardTools,
    testFilePatterns: config.testFilePatterns,
  })

  const snapshots = new WeakMap<Session, Snapshot>()
  /** Reminder queued at pre-execute, attached to the same execution at post-execute. */
  const pendingReminders = new WeakMap<ToolExecution, UserMessage>()
  /** Process-local switch overrides written by `/doublecheck on|off` on hosts that cannot store the durable event. */
  const localOverrides = new WeakMap<Session, boolean>()

  /**
   * The effective switch for a session: the local override first, then the
   * durable `doublecheck/state` fold, then the configured default. The fold
   * rides the same incremental snapshot as the discipline facts, so the read
   * costs O(new events) instead of rescanning the log per tool call.
   */
  function doublecheckEnabled(session: Session): boolean {
    return localOverrides.get(session) ?? snapshotOf(session).stateEnabled ?? config.enableByDefault
  }

  const prose = PROSE[config.language]

  /**
   * Fold `events[start..end)` into the snapshot; each event is folded once
   * per session. Beyond the discipline fold, this tracks the durable
   * once-semantics facts: reminder notices and review records ride the log as
   * `user/message` sources, so `remindOnce` and the once-per-green review
   * survive restarts, resumes, and forks without process memory.
   */
  function foldEvents(snapshot: Snapshot, events: readonly SessionEvent[], start: number, end: number): void {
    foldDisciplineRange(snapshot.discipline, events, start, detection)
    for (let index = start; index < end; index += 1) {
      const event = events[index]
      if (event === undefined) continue
      if (event.type === 'user/message') {
        const source = event.data.source as NoticeSourceShape
        const summary = noticeSummaryOf(source)
        if (summary !== undefined) {
          if (summary === 'requirements check') snapshot.grillReminded = true
          else if (summary === 'red/green check') snapshot.redReminded = true
          else if (summary === 'green gate') snapshot.greenReminded = true
          else if (summary === 'delivery report') snapshot.reportReminded = true
        } else if (source.kind === 'doublecheck-review') {
          snapshot.lastReviewSeq = event.seq
          snapshot.editsAfterReview = 0
        } else if (source.kind === 'doublecheck-gate') {
          snapshot.gateRedReminded = true
        } else if (source.kind === 'user') {
          const parts: string[] = []
          for (const block of event.data.content) {
            if (block.type === 'text') parts.push(block.text)
          }
          if (parts.length > 0) {
            snapshot.latestUserText = parts.join('\n')
            snapshot.vague = isVagueTask(snapshot.latestUserText, config)
            snapshot.lastTaskSeq = event.seq
          }
        }
      } else if (event.type === 'doublecheck/state') {
        snapshot.stateEnabled = event.data.enabled
      } else if (event.type === 'doublecheck/gate') {
        const gate = event.data as GateState
        snapshot.lastGate = {
          seq: event.seq,
          verdict: gate.verdict,
          redCount: gate.phases === undefined ? 0 : countRedChecks(Object.values(gate.phases)),
        }
      } else if (event.type === 'tool/call' && event.seq > snapshot.lastReviewSeq) {
        // Implementation edits after the latest review re-arm the adversary
        // trigger for a second review round.
        const args = parseRawArguments(event.data.arguments)
        const path = mutationTargetPath(event.data.name, args, detection)
        if (path !== undefined && !isTestFilePath(path, detection)) {
          snapshot.editsAfterReview += 1
        }
      }
    }
    snapshot.scanned = end
  }

  /** Start a fresh fold over the whole current log. */
  function refold(session: Session, events: readonly SessionEvent[]): Snapshot {
    const snapshot: Snapshot = {
      events,
      scanned: 0,
      latestUserText: '',
      vague: false,
      lastTaskSeq: 0,
      discipline: emptyDisciplineState(),
      grillReminded: false,
      redReminded: false,
      greenReminded: false,
      reportReminded: false,
      lastReviewSeq: -1,
      editsAfterReview: 0,
      lastGate: null,
      gateRedReminded: false,
    }
    foldEvents(snapshot, events, 0, events.length)
    snapshots.set(session, snapshot)
    return snapshot
  }

  /**
   * Fold the session log to its current guard facts. The log is append-only
   * and the event snapshot is an immutable array replaced on each append, so
   * a resumed fold reuses the already-folded prefix: a per-call read costs
   * O(new events) instead of rescanning the whole log.
   */
  function snapshotOf(session: Session): Snapshot {
    const events = sessionEvents(session)
    const cached = snapshots.get(session)
    if (cached !== undefined) {
      if (cached.events === events && events.length === cached.scanned) return cached
      if (events.length < cached.scanned) return refold(session, events)
      foldEvents(cached, events, cached.scanned, events.length)
      cached.events = events
      return cached
    }
    return refold(session, events)
  }

  /** A producer-owned notice message carrying the given prose. */
  function notice(summary: NoticeSummary, text: string): UserMessage {
    return createUserMessage({ content: [{ type: 'text', text }], source: noticeSource(summary) })
  }

  /** The grill reminder for this reaction, or undefined when already reminded. */
  function nextGrillReminder(snapshot: Snapshot): UserMessage | undefined {
    if (config.remindOnce && snapshot.grillReminded) return undefined
    snapshot.grillReminded = true
    return notice('requirements check', prose.grillReminder)
  }

  /** The red-gate reminder for this reaction, or undefined when already reminded. */
  function nextTddRedReminder(snapshot: Snapshot): UserMessage | undefined {
    if (config.remindOnce && snapshot.redReminded) return undefined
    snapshot.redReminded = true
    return notice('red/green check', prose.tddReminder)
  }

  // The session command stays available even when every module is off:
  // `/doublecheck on` is how a disabled session re-enables the gates.
  ctx.commands.register({
    name: 'doublecheck',
    description: 'inspect or switch the dsh-doublecheck discipline gates for this session',
    input: { hint: 'status|report|on|off' },
    handler: doublecheckHandler({
      config,
      snapshotOf,
      detection,
      effectiveEnabled: doublecheckEnabled,
      stampsIgnorable: () => hostStampsIgnorable(ctx.get('sessionData')),
      setLocalOverride: (session, enabled) => localOverrides.set(session, enabled),
    }),
  })

  // The delivery gate panel: `/gate` stays available even when the gate or
  // every discipline module is off — it is the user's inspection surface.
  ctx.commands.register({
    name: 'gate',
    description: 'run the delivery quality gate and report the deliverable/rework decision',
    input: { hint: 'status|run|config' },
    handler: gateHandler({
      config: gateConfig,
      detection,
      prose,
      runGate: (agent, signal) => runGate(ctx, gateConfig, detection, agent, signal, config.language),
      settleGate: async (state, agent, signal) => settleGate(
        ctx,
        gateConfig,
        state,
        agent,
        signal,
        await hostStampsIgnorable(ctx.get('sessionData')),
      ),
      stampsIgnorable: hostStampsIgnorable,
      planMode: ctx.get('planMode') as { get(agent: import('@deepseek-ai/dsh-agent').Agent): { active?: boolean } | undefined } | undefined,
    }),
  })

  // The gate-red turn notice: once per session, a settled rework verdict
  // suggests re-opening the work in plan mode. Installed even when every
  // discipline module is off — the gate panel is advisory, not a gate.
  if (gateConfig.enabled) {
    ctx.on('agent/turn-stopping', async ({ agent }) => {
      if (!doublecheckEnabled(agent.session)) return
      const snapshot = snapshotOf(agent.session)
      if (snapshot.gateRedReminded) return
      const gate = snapshot.lastGate
      if (gate === null || gate.verdict !== 'rework') return
      snapshot.gateRedReminded = true
      const text = prose.gateRedNotice(gate.redCount)
      agent.inject(gateInjection(gate.verdict, gate.redCount, text))
      ctx.emit('doublecheck/reminder', {
        agent,
        session: agent.session,
        intensity: config.intensity,
        gate: 'gate',
        verdict: 'gate-red',
        reminder: text,
      })
    })
  }

  if (!config.modules.grill && !config.modules.tdd && !config.modules.adversary) {
    ctx.logger.info('dsh-doublecheck: all discipline gates disabled; the /doublecheck and /gate commands remain active')
    return
  }

  // The policy gate. Observe-and-decide: the grill gate owns vague,
  // spec-less sessions; the red gate owns implementation edits without a
  // failing test on record. Returning without `next()` for warn/block is the
  // deliberate veto — `remind` always delegates.
  ctx.on('tools/pre-execute', async (exec, next): Promise<PreToolDecision> => {
    if (fiber?.isDisposed || fiber?.signal?.aborted) return next()
    const agent = exec.agent
    if (agent === undefined || !guardToolSet.has(exec.name)) return next()
    if (!doublecheckEnabled(agent.session)) return next()
    const snapshot = snapshotOf(agent.session)

    // Grill gate: first discipline stage wins while it stays unsatisfied.
    // The gate reopens when a new direct-user task arrives after the latest
    // spec commit (seq comparison): a committed spec covers its own task,
    // not follow-up requests the user appended to the session.
    const grillOpen = !snapshot.discipline.hasSpec || snapshot.discipline.specSeq < snapshot.lastTaskSeq
    if (config.modules.grill && grillOpen && snapshot.vague) {
      const reminder = nextGrillReminder(snapshot)
      if (reminder !== undefined) pendingReminders.set(exec, reminder)
      switch (config.intensity) {
        case 'remind': {
          ctx.emit('doublecheck/reminder', {
            agent,
            session: agent.session,
            toolName: exec.name,
            intensity: config.intensity,
            gate: 'grill',
            verdict: 'reminded',
            ...reminder !== undefined ? { reminder: prose.grillReminder } : {},
          })
          return next()
        }
        case 'warn': {
          ctx.emit('doublecheck/reminder', {
            agent,
            session: agent.session,
            toolName: exec.name,
            intensity: config.intensity,
            gate: 'grill',
            verdict: 'held',
          })
          return { kind: 'ask', reason: prose.grillAsk }
        }
        case 'block': {
          ctx.emit('doublecheck/reminder', {
            agent,
            session: agent.session,
            toolName: exec.name,
            intensity: config.intensity,
            gate: 'grill',
            verdict: 'denied',
          })
          return { kind: 'deny', reason: prose.grillDeny }
        }
        /* v8 ignore next -- GuardIntensity is a closed union; a future member must fail compilation here. */
        default:
          return assertNever(config.intensity, 'guard intensity')
      }
    }

    // Red gate: implementation edits need a failing test on record. Writing
    // test files is the red step itself and always delegates, and a call that
    // names no file at all (a custom guard tool with another argument shape)
    // is not an implementation edit either.
    if (config.modules.tdd && snapshot.discipline.color !== 'red') {
      const args = exec.arguments as Record<string, unknown> | undefined
      const path = mutationTargetPath(exec.name, args, detection)
      if (path === undefined || isTestFilePath(path, detection)) return next()
      const reminder = nextTddRedReminder(snapshot)
      if (reminder !== undefined) pendingReminders.set(exec, reminder)
      switch (config.intensity) {
        case 'remind': {
          ctx.emit('doublecheck/reminder', {
            agent,
            session: agent.session,
            toolName: exec.name,
            intensity: config.intensity,
            gate: 'tdd',
            verdict: 'reminded',
            ...reminder !== undefined ? { reminder: prose.tddReminder } : {},
          })
          return next()
        }
        case 'warn': {
          ctx.emit('doublecheck/reminder', {
            agent,
            session: agent.session,
            toolName: exec.name,
            intensity: config.intensity,
            gate: 'tdd',
            verdict: 'held',
          })
          return { kind: 'ask', reason: prose.tddAsk }
        }
        case 'block': {
          ctx.emit('doublecheck/reminder', {
            agent,
            session: agent.session,
            toolName: exec.name,
            intensity: config.intensity,
            gate: 'tdd',
            verdict: 'denied',
          })
          return { kind: 'deny', reason: prose.tddDeny }
        }
        /* v8 ignore next -- GuardIntensity is a closed union; a future member must fail compilation here. */
        default:
          return assertNever(config.intensity, 'guard intensity')
      }
    }

    return next()
  })

  // Observe-and-enrich, never veto: delegate first, then fold the queued
  // reminder onto whatever decision came back. Denied and held calls flow
  // through this same waterfall, so their reminders ride too.
  ctx.on('tools/post-execute', async (exec, _result, next): Promise<PostToolDecision> => {
    if (fiber?.isDisposed || fiber?.signal?.aborted) return next()
    const downstream = await next()
    const reminder = pendingReminders.get(exec)
    if (reminder === undefined) return downstream
    pendingReminders.delete(exec)
    if (downstream.kind === 'block') {
      return {
        kind: 'block',
        feedback: downstream.feedback,
        additionalContexts: prependContext(reminder, downstream.additionalContexts),
      }
    }
    return { ...downstream, additionalContexts: prependContext(reminder, downstream.additionalContexts) }
  })

  // Green gate, delivery gate, and adversary review at the turn boundary.
  // Advisory, not a veto — `agent/turn-stopping` never blocks the close, and
  // a review that cannot run settles as an honest "unavailable" notice. The
  // turn's abort signal cancels the review instead of letting it run out the
  // configured timeout.
  ctx.on('agent/turn-stopping', async ({ agent, signal: turnSignal }) => {
    if (!doublecheckEnabled(agent.session)) return
    const snapshot = snapshotOf(agent.session)
    if (config.modules.tdd && snapshot.discipline.pendingGreen) {
      if (!config.remindOnce || !snapshot.greenReminded) {
        snapshot.greenReminded = true
        const text = config.intensity === 'remind' ? prose.greenReminder : prose.greenReminderStrict
        agent.inject(notice('green gate', text))
        ctx.emit('doublecheck/reminder', {
          agent,
          session: agent.session,
          intensity: config.intensity,
          gate: 'tdd',
          verdict: 'green-pending',
          reminder: text,
        })
      }
    }

    // Delivery gate (advisory): once the loop reaches green and no
    // doublecheck_report is on record, expect the delivery record before
    // completion claims. Requires test-evidence tracking (tdd or adversary),
    // since `green` itself is only known when detection is compiled.
    if (config.modules.tdd || config.modules.adversary) {
      const discipline = snapshot.discipline
      if (discipline.hasSpec && discipline.editCount > 0 && discipline.color === 'green'
        && !discipline.pendingGreen && discipline.stage !== 'verify') {
        if (!config.remindOnce || !snapshot.reportReminded) {
          snapshot.reportReminded = true
          const text = prose.reportExpected
          agent.inject(notice('delivery report', text))
          ctx.emit('doublecheck/reminder', {
            agent,
            session: agent.session,
            intensity: config.intensity,
            gate: 'delivery',
            verdict: 'report-expected',
            reminder: text,
          })
        }
      }
    }

    if (!config.modules.adversary) return
    const discipline = snapshot.discipline
    if (!discipline.hasSpec || discipline.editCount === 0 || discipline.pendingGreen || discipline.color !== 'green') return
    // Once-per-green, durable: a review is due only when implementation
    // edits exist after the latest review record (first review counts every
    // edit). Folded from the log, so resumes and forks re-derive the same.
    if (snapshot.editsAfterReview === 0) return

    const outcome = await runAdversaryReview(ctx, adversaryConfig(config), agent, turnSignal)
    agent.inject(reviewInjection(outcome))
    ctx.emit('doublecheck/review', {
      session: agent.session,
      agent,
      verdict: outcome.verdict,
      findings: outcome.findings,
      text: outcome.text,
    })
    if (outcome.verdict === 'findings' && config.intensity !== 'remind') {
      agent.steer(notice('adversary review', config.intensity === 'block' ? prose.reviewSteerStrict : prose.reviewSteer))
    }
  })

  // The `doublecheck` session projection: folds the same durable discipline
  // facts the guard reads into the wire value a client renders — one bounded
  // status line (`renderDoublecheckLine`), not a JSON object.
  // Activates only when a projection registry is composed.
  ctx.inject(['sessionProjections'], (projectionCtx) => {
    const projFiber = (projectionCtx as unknown as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
    if (fiber?.isDisposed || fiber?.signal?.aborted || projFiber?.isDisposed || projFiber?.signal?.aborted) return
    const registry = projectionCtx.get('sessionProjections') as {
      register(definition: {
        key: 'doublecheck'
        stateSchema: { parse(value: unknown): DoublecheckProjectionState }
        init(): DoublecheckProjectionState
        apply(state: DoublecheckProjectionState, event: SessionEvent): DoublecheckProjectionState
        wire: { viewSchema: { parse(value: unknown): DoublecheckView }; view(state: DoublecheckProjectionState): DoublecheckView }
        stateVersion: number
      }): Promise<{ dispose(): Promise<void> }>
    } | undefined
    if (registry === undefined) return
    // Registration is asynchronous on the 0.2.2 line and returns a ready
    // handle; awaiting it inside the effect keeps the fiber from publishing a
    // half-registered unit. The handle's `dispose()` is the unregistration
    // path and MUST be owned by an effect. Registering without holding it left
    // the old closure live after a config hot-reload: turning `gate` (or any
    // detection knob) off and on again kept judging with the stale
    // definitions — a silent false-safety window, and a hard throw once the
    // state version moved.
    projectionCtx.effect(
      async () => {
        const handle = await registry.register({
          key: 'doublecheck',
          stateSchema: doublecheckStateSchema,
          init: emptyDoublecheckState,
          apply: (state, event) => applyDoublecheckEvent(state, event, detection),
          wire: {
            viewSchema: doublecheckViewSchema,
            view: viewDoublecheck,
          },
          // stateVersion is the persisted-cache invalidation the registry
          // documents, and it IS the backward-compatibility story: the state
          // fields themselves are unchanged and still pass
          // `doublecheckStateSchema`, but a row written at `ver: 2` is
          // discarded on a `ver: 3` unit and the key refolds from `init` over
          // the full log (the host's `restoreFloor` drops to seq 0 on any
          // version mismatch). No migration code, and a pre-upgrade session
          // degrades to a recomputed line instead of a stale one or a crash.
          stateVersion: 3,
        })
        return () => handle.dispose()
      },
      'dsh-doublecheck: projection',
    )
  })

  // The invariant companion, registered from the main plugin so its checks
  // see the live detection knobs. Activates only when an invariant registry
  // is composed. The registry binds its internal effect to the service
  // context and throws on a duplicate package name, so the returned disposer
  // is the only unregistration path: hold it on this inject scope's fiber.
  ctx.inject(['invariants'], (invariantCtx) => {
    const invFiber = (invariantCtx as unknown as { fiber?: { isDisposed?: boolean; signal?: AbortSignal } }).fiber
    if (fiber?.isDisposed || fiber?.signal?.aborted || invFiber?.isDisposed || invFiber?.signal?.aborted) return
    const registry = invariantCtx.get('invariants') as InvariantRegistry | undefined
    if (registry === undefined) return
    invariantCtx.effect(
      () => registry.register(PACKAGE_NAME, installInvariant({ detection: () => detection })),
      'dsh-doublecheck: invariant companion',
    )
  })
}

/** The adversary knobs in the shape the review runner reads. */
function adversaryConfig(config: Config): AdversaryConfig {
  return {
    adversaryProvider: config.adversaryProvider,
    adversaryPreset: config.adversaryPreset,
    adversaryModel: config.adversaryModel ?? null,
    adversaryReasoningEffort: config.adversaryReasoningEffort,
    adversaryMaxFindings: config.adversaryMaxFindings,
    adversaryTools: config.adversaryTools,
    adversaryTimeoutMs: config.adversaryTimeoutMs,
    language: config.language,
  }
}

/** Prepend our reminder while preserving every downstream context's source and metadata. */
function prependContext(ours: UserMessage, theirs: UserMessage[] | undefined): UserMessage[] {
  return [ours, ...theirs ?? []]
}

function assertPositiveInteger(field: string, value: number): void {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`dsh-doublecheck: ${field} must be an integer >= 1`)
  }
}

/** Validate a bounded positive integer knob fail-loud. */
function assertBoundedInteger(field: string, value: number, maximum: number): void {
  assertPositiveInteger(field, value)
  if (value > maximum) {
    throw new Error(`dsh-doublecheck: ${field} must be <= ${maximum}`)
  }
}

/** Validate a name list fail-loud: non-empty, non-empty names, no duplicates. */
function assertNonEmptyNames(field: string, names: string[]): void {
  if (names.length === 0) throw new Error(`dsh-doublecheck: ${field} must not be empty`)
  for (const name of names) {
    if (name.length === 0) throw new Error(`dsh-doublecheck: ${field} must not contain empty names`)
  }
  if (new Set(names).size !== names.length) throw new Error(`dsh-doublecheck: ${field} must not contain duplicates`)
}

/** Validate the guard-tool list fail-loud: non-empty, non-empty names, no duplicates. */
function assertGuardTools(tools: string[]): void {
  if (tools.length === 0) {
    throw new Error('dsh-doublecheck: guardTools must not be empty')
  }
  for (const tool of tools) {
    if (tool.length === 0) {
      throw new Error('dsh-doublecheck: guardTools must not contain empty tool names')
    }
  }
  if (new Set(tools).size !== tools.length) {
    throw new Error('dsh-doublecheck: guardTools must not contain duplicates')
  }
}

/** Closed-union exhaustiveness guard for the intensity switch. */
function assertNever(value: never, subject: string): never {
  throw new Error(`dsh-doublecheck: unknown ${subject} "${String(value)}"`)
}
