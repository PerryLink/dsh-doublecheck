/**
 * Test-run evidence classification for the red/green gates.
 *
 * The durable session log is the only source of truth: a shell tool call
 * (`bash` / `pwsh`, including PTC sub-dispatches) whose command matches the
 * configured test patterns is a test run, and its rendered result text
 * carries the exit facts (`[exit code: N]`, timeout, signal, sandbox-denial
 * markers). A failing run is red evidence; a passing run is green evidence.
 *
 * @module dsh-doublecheck/domain/evidence
 */

import type { SessionEvent } from '@deepseek-ai/dsh-session'

/** Compiled red/green evidence detection knobs. */
export interface TestRunDetection {
  /** Tool names that can execute shell commands. */
  testToolNames: readonly string[]
  /** Regexes a command must match to count as a test run. */
  testCommandPatterns: readonly RegExp[]
  /** Mutation tool names (the targets the red gate watches). */
  mutationTools: readonly string[]
  /** Regexes identifying test-file paths, exempt from the red gate. */
  testFilePatterns: readonly RegExp[]
}

/** Shared defaults: shell tools that can run tests. */
export const DEFAULT_TEST_TOOL_NAMES: readonly string[] = ['bash', 'pwsh']

/** Shared defaults: commands that count as test runs. */
export const DEFAULT_TEST_COMMAND_PATTERNS: readonly string[] = [
  '(?:^|[;&|]\\s*)(?:(?:pnpm|npm|npx|yarn|bun)(?:\\s+(?:run|exec))?\\s+(?:test|vitest|jest|mocha)(?:\\s|$))',
  '(?:^|[;&|]\\s*)(?:(?:pytest|go\\s+test|cargo\\s+test|make\\s+test|ctest)(?:\\s|$))',
  '(?:^|[;&|]\\s*)(?:node\\s+--test(?:\\s|$))',
  '(?:^|[;&|]\\s*)(?:deno\\s+test|uv\\s+run\\s+pytest)(?:\\s|$)',
]

/** Shared defaults: mutation tools and test-file path patterns. */
export const DEFAULT_MUTATION_TOOLS: readonly string[] = ['edit', 'write']

/** Shared defaults: paths that identify test files. */
export const DEFAULT_TEST_FILE_PATTERNS: readonly string[] = [
  '(^|[\\\\/])(tests?|__tests__|specs?)([\\\\/]|$)',
  '\\.(test|spec)\\.[A-Za-z0-9]+$',
]

/** A classified test-run outcome. `undefined` = no usable evidence (infra failure, sandbox denial, background ack). */
export type TestOutcome = 'pass' | 'fail'

/** The raw knobs before regex compilation; invalid patterns fail loud at compile. */
export interface DetectionConfig {
  testToolNames: string[]
  testCommandPatterns: string[]
  guardTools: string[]
  testFilePatterns: string[]
}

/** Background bash/pwsh acknowledgements are not test outcomes. */
const BACKGROUND_ACK = /^started background job \S+/

/** The command never ran: a sandbox denial is not a failing test. */
const SANDBOX_DENIAL = /\[sandbox: [^\]]*denied under [^\]]* mode\]/

const TIMED_OUT = /\[timed out after \d+ms\]/
const KILLED_BY_SIGNAL = /\[killed by signal: [^\]]+\]/

/**
 * A run that never settled: the human stopped it (`[stopped: reason]`), or
 * the host moved the still-running foreground call to a background job
 * (`[still running after Nms; moved to background job ID]`, plus the bare
 * `[promoted …]` spelling). Neither carries an exit status, so neither is a
 * test result — classifying them as green would report a half-run suite as
 * passing. The echoed spellings are matched anywhere in the text on purpose:
 * an output line that happens to quote one is undecidable rather than green.
 */
const STOPPED_OR_PROMOTED = /\[stopped: [^\]]*\]|\[still running after \d+ms; moved to background job [^\]]*\]|\[promoted\b[^\]]*\]/

/**
 * The host appends the exit marker as the final line of a settled run
 * (`parseExitStatus` anchors `$` there) and only appends it on a non-zero
 * exit. The marker is therefore matched at the end of the text, not as the
 * first line that looks like one: a test that prints `[exit code: 0]` in its
 * own output must not overrule the host's trailing `[exit code: 1]`.
 */
const EXIT_CODE = /\[exit code: (\d+)\]$/

/**
 * Compile the detection knobs, rejecting invalid regexes at load time.
 * @param config - the raw string knobs from the guard config.
 * @returns the compiled detection record.
 */
export function compileDetection(config: DetectionConfig): TestRunDetection {
  assertNonEmptyNames('testToolNames', config.testToolNames)
  assertNonEmptyNames('guardTools', config.guardTools)
  return {
    testToolNames: [...config.testToolNames],
    testCommandPatterns: config.testCommandPatterns.map(compilePattern),
    mutationTools: [...config.guardTools],
    testFilePatterns: config.testFilePatterns.map(compilePattern),
  }
}

/** The detection record with every list empty: test-run evidence is ignored. */
export function emptyDetection(): TestRunDetection {
  return {
    testToolNames: [],
    testCommandPatterns: [],
    mutationTools: [],
    testFilePatterns: [],
  }
}

/** The rendered result blocks of a settled sub-dispatch (structural: only the fields the evidence folds read). */
export type PtcContent = ReadonlyArray<{ type?: unknown; text?: unknown; content?: unknown }>

/** One settled PTC sub-dispatch payload, whatever generation names the event. */
export interface PtcSettle {
  /** The dispatched tool name (`bash` / `pwsh` / `edit` / `write` …). */
  name: string
  /** The dispatch arguments: a normalized record on the current line, a JSON string on the predecessor. */
  arguments: unknown
  /** Whether the sub-dispatch failed at the infrastructure level. */
  isError: boolean
  /** The rendered model-facing result blocks. */
  content: PtcContent
}

/**
 * Normalize one settled PTC sub-dispatch event, across the event-vocabulary
 * rename at the session-format V2→V3 edge.
 *
 * The V3 line names the settled sub-dispatch `tool/ptc-dispatch` (the host's
 * V2→V3 migration renames the predecessor `tool/code-dispatch`, keeping the
 * payload values), so a stored V2 log arrives under the new label. Neither
 * label is a member of this host line's `SessionEventMap` — the 0.2.2 tools
 * contract retires the PTC declaration while persistence still recognizes both
 * names — so both are matched structurally instead of as switch cases. The
 * fold therefore never depends on which generation wrote the log.
 *
 * @param event - one committed session event.
 * @returns the settled payload, or `undefined` when the event is not a settled sub-dispatch.
 */
export function ptcSettle(event: SessionEvent): PtcSettle | undefined {
  const type = event.type as string
  if (type !== 'tool/ptc-dispatch' && type !== 'tool/code-dispatch') return undefined
  const settled = event.data as unknown as Partial<PtcSettle> | null | undefined
  if (settled === null || settled === undefined || typeof settled.name !== 'string') return undefined
  return {
    name: settled.name,
    arguments: settled.arguments,
    isError: settled.isError === true,
    content: Array.isArray(settled.content) ? settled.content : [],
  }
}

/**
 * Parse a raw tool-call `arguments` value (a JSON string from the model, or an
 * already-normalized object from a PTC sub-dispatch) into a plain record.
 * @param raw - the raw arguments value from the durable event.
 * @returns the parsed record, or `undefined` when the string is not valid JSON.
 */
export function parseRawArguments(raw: string | unknown): Record<string, unknown> | undefined {
  if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>
  }
  if (typeof raw !== 'string') return undefined
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return undefined
    return parsed as Record<string, unknown>
  } catch {
    // Malformed model JSON carries no usable command or path; it is not evidence.
    return undefined
  }
}

/**
 * The shell command a tool call would execute, when the tool is a configured
 * test runner.
 * @param name - the called tool name.
 * @param args - the parsed arguments record.
 * @param detection - the compiled detection knobs.
 * @returns the command text, or `undefined` when this call is not a shell run.
 */
export function shellCommand(name: string, args: Record<string, unknown> | undefined, detection: TestRunDetection): string | undefined {
  if (!detection.testToolNames.includes(name)) return undefined
  const command = args?.['command']
  return typeof command === 'string' && command.length > 0 ? command : undefined
}

/**
 * Whether a shell command is a test run under the configured patterns.
 * @param command - the command text.
 * @param detection - the compiled detection knobs.
 * @returns true when at least one pattern matches.
 */
export function isTestCommand(command: string, detection: TestRunDetection): boolean {
  for (const pattern of detection.testCommandPatterns) {
    // Use the LAST match: an earlier test invocation followed by another
    // command must not count when the final status comes from that command.
    const re = new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`)
    let start = -1
    let end = -1
    for (const match of command.matchAll(re)) {
      start = match.index ?? 0
      end = start + match[0].length
    }
    if (end < 0) continue
    const tail = command.slice(end)
    // A continuation that masks the test runner's exit status (`|| …`, `; …`,
    // or a lone background `&`) is not test evidence. `&&` is safe: when the
    // test fails the chain fails too. A pipeline is only evidence when the
    // shell explicitly preserves the test's exit status (`set -o pipefail`,
    // `set -euo pipefail`, `bash -o pipefail`, or zsh's `setopt pipefail`);
    // otherwise the final pipe stage's status would stand in for the test's.
    if (MASKING_TAIL.test(tail)) continue
    if (PIPELINE_TAIL.test(tail) && !preservesPipelineStatus(command.slice(0, start))) continue
    return true
  }
  return false
}

/** Shell continuations that replace a test runner's exit status. */
const MASKING_TAIL = /;|\|\||(?:^|\s)&(?=\s|$)/

/** A single pipe (not `||`) in a test command's tail. */
const PIPELINE_TAIL = /(?<!\|)\|(?!\|)/

/**
 * Whether the command prefix explicitly turns on pipefail. Shell flags only
 * affect pipelines in the same shell invocation, so only the prefix before the
 * test command counts; a comment or a later option does not make the run safe.
 */
function preservesPipelineStatus(prefix: string): boolean {
  return /\bset\s+(?:-[A-Za-z]+\s+)*-[A-Za-z]*o\s+pipefail\b/u.test(prefix)
    || /\bsetopt\s+pipe_?fail\b/iu.test(prefix)
    || /\b(?:bash|zsh|ksh)\b[^;&|]*\s(?:-o|-O)\s+pipe_?fail\b/iu.test(prefix)
}

/**
 * The mutation target path of a tool call, when the tool is a configured
 * mutation tool and its arguments name a file. Accepts both the DSH-native
 * `file_path` key (`edit` / `write`) and the `path` key custom guard tools
 * may use, so a configured tool is never mis-gated merely for its argument
 * shape.
 * @param name - the called tool name.
 * @param args - the parsed arguments record.
 * @param detection - the compiled detection knobs.
 * @returns the target path, or `undefined` when the call does not name one.
 */
export function mutationTargetPath(name: string, args: Record<string, unknown> | undefined, detection: TestRunDetection): string | undefined {
  if (!detection.mutationTools.includes(name)) return undefined
  const filePath = args?.['file_path']
  const path = filePath ?? args?.['path']
  return typeof path === 'string' && path.length > 0 ? path : undefined
}

/**
 * Whether a mutation target is itself a test file (writing the failing test
 * is the red step, so test files stay editable).
 * @param path - the mutation target path.
 * @param detection - the compiled detection knobs.
 * @returns true when the path matches a test-file pattern.
 */
export function isTestFilePath(path: string, detection: TestRunDetection): boolean {
  return detection.testFilePatterns.some(pattern => pattern.test(path))
}

/**
 * Classify the durable result of one test run from its model-facing text.
 *
 * Three-way on purpose: `pass` when the host appended `[exit code: 0]` as the
 * final line (or when a finished run carries no failure marker at all),
 * `fail` for a timeout, a signal kill, or a final non-zero exit, and
 * `undefined` when the run proves nothing — an infrastructure error, a
 * sandbox denial, a background acknowledgement, or a run the human stopped /
 * the host promoted to a background job.
 *
 * @param text - the joined text blocks of the rendered result.
 * @param isError - whether the tool call failed at the infrastructure level.
 * @returns red/green evidence, or `undefined` when the run proves nothing.
 */
export function testOutcome(text: string, isError: boolean): TestOutcome | undefined {
  if (isError) return undefined
  if (BACKGROUND_ACK.test(text)) return undefined
  if (SANDBOX_DENIAL.test(text)) return undefined
  // A stop or a background promotion is not a settled run: no outcome. This
  // precedes the interruption markers because a human stop appends both
  // `[stopped: …]` and the `[killed by signal: …]` that ended the process
  // (the host's renderer pushes both); the stop is the honest explanation.
  if (STOPPED_OR_PROMOTED.test(text)) return undefined
  if (TIMED_OUT.test(text) || KILLED_BY_SIGNAL.test(text)) return 'fail'
  // Trailing whitespace (a final newline, a CRLF) is not marker text.
  const exit = EXIT_CODE.exec(text.replace(/\s+$/u, ''))
  if (exit !== null) return exit[1] === '0' ? 'pass' : 'fail'
  // The host appends a failure marker only when the run failed, so a finished
  // run whose tail carries none settled with exit code 0 (body text is output).
  return 'pass'
}

/** Join the text blocks of a rendered result into one searchable string. */
export function joinTextBlocks(content: ReadonlyArray<{ type?: unknown; text?: unknown; content?: unknown }>): string {
  const parts: string[] = []
  for (const block of content) {
    if (block.type === 'text' && typeof block.text === 'string') {
      parts.push(block.text)
    } else if (block.type === 'tool-result' && Array.isArray(block.content)) {
      // A durable ToolResultMessage wraps its text blocks in one tool-result block.
      parts.push(joinTextBlocks(block.content as ReadonlyArray<{ type?: unknown; text?: unknown; content?: unknown }>))
    }
  }
  return parts.join('\n')
}

function compilePattern(source: string): RegExp {
  try {
    return new RegExp(source)
  } catch {
    throw new Error(`dsh-doublecheck: invalid regex pattern "${source}" in the red/green gate configuration`)
  }
}

function assertNonEmptyNames(field: string, names: string[]): void {
  if (names.length === 0) throw new Error(`dsh-doublecheck: ${field} must not be empty`)
  for (const name of names) {
    if (name.length === 0) throw new Error(`dsh-doublecheck: ${field} must not contain empty tool names`)
  }
  if (new Set(names).size !== names.length) throw new Error(`dsh-doublecheck: ${field} must not contain duplicates`)
}
