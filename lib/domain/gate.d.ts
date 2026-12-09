/**
 * The delivery gate domain: the configurable quality-gate checklist that
 * turns one session's durable evidence into a deliverable/rework decision.
 *
 * Four phases compose the checklist:
 *
 * - **requirements** — a key-question checklist confirmed item by item
 *   against the committed spec (deterministic fold, no model calls).
 * - **tests** — test evidence from the session log: the latest run color,
 *   failing runs after green, and (optionally) a coverage percentage parsed
 *   from the test output.
 * - **consistency** — diff ↔ requirement mapping, audited by a local forked
 *   reviewer (orchestrated by the guard row; this module owns the result
 *   shape and the status fold).
 * - **review** — the delivery conclusion: the dsh-auto-review engine's
 *   durable verdict records when they exist (`engine: auto`), degraded to
 *   the local reviewer when the engine is not installed or has not run.
 *
 * Everything here is pure: the durable session log in, structured gate facts
 * out. Check labels, summaries, and suggestions are fixed English audit
 * strings (the workspace documents keep English headings by package policy);
 * the guard row localizes the surrounding command chrome. Reports are
 * audit-safe by construction — counts, ids, severities, and verdicts only —
 * so a reviewer's model-produced finding text never enters `gate-report.md`,
 * `gate-report.json`, or SARIF. That text rides the session-only
 * {@link GateCheck.evidence} field, redacted by {@link redactSecrets}, for
 * the `/gate status` panel.
 *
 * @module dsh-doublecheck/domain/gate
 */
import type { SessionEvent } from '@deepseek-ai/dsh-session';
import type { ObjectJsonSchema } from '@deepseek-ai/dsh-tools';
import { type TestRunDetection } from './evidence.js';
import { type GrilledSpec, type ReviewFinding } from './vocabulary.js';
/** The four gate phases, in checklist order. */
export type GatePhase = 'requirements' | 'tests' | 'consistency' | 'review';
/** All gate phases in checklist order. */
export declare const GATE_PHASES: readonly GatePhase[];
/** One checklist item's status. Worst-first: fail, warn, skip, pending, pass. */
export type GateCheckStatus = 'pass' | 'fail' | 'warn' | 'skip' | 'pending';
/** One settled checklist item. */
export interface GateCheck {
    /** Stable id — schema-configurable and unique within the gate. */
    id: string;
    /** The phase this check belongs to. */
    phase: GatePhase;
    /** Short human-readable check name (stable English audit id). */
    label: string;
    status: GateCheckStatus;
    /** One-line evidence summary: counts/verdicts only, no sensitive content. */
    summary: string;
    /** What to fix when the check failed (the rework suggestion). */
    suggestion: string;
    /**
     * Session-only reviewer evidence: the redacted model-produced finding
     * text. It rides the durable `doublecheck/gate` record so `/gate status`
     * can show the reviewer's actual objection, and it is deliberately never
     * rendered into `gate-report.md`, `gate-report.json`, or SARIF.
     */
    evidence?: string;
}
/** One phase's settled result. */
export interface GatePhaseResult {
    phase: GatePhase;
    /** Whether the phase is enabled in the configuration. */
    enabled: boolean;
    /** The worst status of this phase's checks. */
    status: GateCheckStatus;
    checks: GateCheck[];
}
/** The gate's binary decision. */
export type GateVerdict = 'deliverable' | 'rework';
/** Which engine produced the review conclusion, or null when it did not run. */
export type GateReviewEngine = 'dsh-auto-review' | 'local' | null;
/** The complete settled gate state of one run. */
export interface GateState {
    verdict: GateVerdict;
    phases: Record<GatePhase, GatePhaseResult>;
    /** The engine behind the review phase of this run. */
    reviewEngine: GateReviewEngine;
    /** ISO timestamp of the run. */
    at: string;
}
/** One configurable key question of the requirements phase. */
export interface GateQuestion {
    /** Stable id — unique within the checklist. */
    id: string;
    /** The key question the grill must answer. */
    question: string;
    /**
     * The spec dimension whose committed text answers this question, or null
     * for a free-form question with no automatic evidence binding (rendered
     * as a warning: confirm manually).
     */
    specDimension: (keyof GrilledSpec) | null;
    /** A failed required question is a red light; an optional one is a warning. */
    required: boolean;
}
/** The default key-question checklist: one question per spec dimension. */
export declare const DEFAULT_GATE_QUESTIONS: readonly GateQuestion[];
/** Default regex parsing a coverage percentage from test output (one capture group, case-insensitive). */
export declare const DEFAULT_COVERAGE_PATTERN = "coverage[^\\d]{0,40}(\\d+(?:\\.\\d+)?)\\s*%";
/** The requirements-phase evidence folded from the log. */
export interface RequirementsEvidence {
    /** The latest committed spec, or null before any exists. */
    spec: GrilledSpec | null;
    /** `ask_user_question`-style interrogation calls on record. */
    interrogations: number;
}
/**
 * Fold the requirements evidence: the latest committed spec (a successful
 * `doublecheck_spec` pair, from the call's own arguments) and the count of
 * interrogation tool calls on record.
 * @param events - the session's append-only event log.
 * @param interrogateTool - the tool name that counts as user interrogation.
 * @returns the folded evidence.
 */
export declare function foldRequirementsEvidence(events: readonly SessionEvent[], interrogateTool: string): RequirementsEvidence;
/** The tests-phase evidence folded from the log. */
export interface TestEvidence {
    /** Failing test runs on record. */
    failed: number;
    /** Passing test runs on record. */
    passed: number;
    /** The outcome of the latest settled test run. */
    lastOutcome: 'pass' | 'fail' | 'none';
    /** Failing runs after the latest passing run (the open red window). */
    failingAfterGreen: number;
    /** The best coverage percentage parsed from the test outputs, or null. */
    coveragePct: number | null;
}
/**
 * Fold the test evidence: run counts, the latest outcome, the failing runs
 * since the latest green, and the best parsed coverage percentage.
 * @param events - the session's append-only event log.
 * @param detection - the compiled test-run detection knobs.
 * @param coverageRegex - regex with one capture group matching a percentage.
 * @returns the folded evidence.
 */
export declare function foldTestEvidence(events: readonly SessionEvent[], detection: TestRunDetection, coverageRegex: RegExp): TestEvidence;
/** The requirements-phase tuning. */
export interface RequirementsGateConfig {
    /** The configurable key-question checklist. */
    checklist: readonly GateQuestion[];
    /** Minimum required questions that must be confirmed for the phase to pass. */
    minConfirmed: number;
}
/**
 * Evaluate the requirements phase: each key question is confirmed item by
 * item against the committed spec. A failed required question is a red
 * light; a failed optional question is a warning; a free-form question
 * without a spec-dimension binding is a manual-confirm warning.
 * @param evidence - the folded requirements evidence.
 * @param config - the requirements-phase tuning.
 * @returns the settled phase result.
 */
export declare function evaluateRequirements(evidence: RequirementsEvidence, config: RequirementsGateConfig): GatePhaseResult;
/** The tests-phase tuning. */
export interface TestsGateConfig {
    /** Require a passing test run as the latest evidence. */
    requirePassingRun: boolean;
    /** Failing runs after the latest green allowed before the gate turns red. */
    allowFailingRuns: number;
    /** Require coverage evidence in the test output. */
    requireCoverage: boolean;
    /** Minimum coverage percentage when coverage is required. */
    minCoveragePct: number;
}
/** The dsh-eval evidence sub-config of the tests phase (weak dependency). */
export interface EvalReportsConfig {
    /** Off keeps the tests phase purely session-log-derived (default). */
    enabled: boolean;
    /** Workspace-relative directory holding the engine's report file. */
    dir: string;
    /** Report file name inside {@link dir}. */
    file: string;
    /** A missing report is a red light exactly when true (a skip otherwise). */
    required: boolean;
}
/** Default eval-evidence sub-config: off, so the gate never reads files by default. */
export declare const DEFAULT_EVAL_REPORTS_CONFIG: EvalReportsConfig;
/**
 * Evaluate the tests phase: the latest run color, the open red window, and
 * (optionally) the coverage percentage. Deterministic — no model calls.
 * @param evidence - the folded test evidence.
 * @param config - the tests-phase tuning.
 * @returns the settled phase result.
 */
export declare function evaluateTests(evidence: TestEvidence, config: TestsGateConfig): GatePhaseResult;
/** The dsh-eval report evidence folded from one report file (counts only). */
export interface EvalReportEvidence {
    /** The suite name, or `dsh-eval` when the report omits it. */
    suite: string;
    /** Total cases in the suite. */
    total: number;
    /** Cases that passed. */
    pass: number;
    /** Cases that failed an assertion. */
    fail: number;
    /** Cases that errored before settling. */
    error: number;
    /** Cases cancelled. */
    cancelled: number;
    /** ISO finish timestamp, or '' when the report omits it. */
    finishedAt: string;
}
/**
 * Parse a dsh-eval `report.json` (the dsh-auto-review eval engine's machine
 * report) into audit-safe counts. Structural and tolerant: the engine is a
 * foreign weak dependency, so a malformed or unrelated file yields null
 * instead of throwing. No case text or assertion detail is read — only the
 * suite name, the five summary counts, and the finish timestamp.
 * @param raw - the parsed JSON document.
 * @returns the folded evidence, or null when the document is not a dsh-eval report.
 */
export declare function parseEvalReport(raw: unknown): EvalReportEvidence | null;
/**
 * Evaluate the dsh-eval evidence check: a present report whose suite passed
 * every case is a pass, a report with failing/erroring/cancelled cases is a
 * red light, and a missing report is a skip (the weak dependency) — or a red
 * light when `required` is set. Audit-safe: counts and the suite name only.
 * @param evidence - the folded report, or null when none was readable.
 * @param config - the eval-evidence sub-config.
 * @param reason - why the report was unreadable (for the skip/red notice).
 * @returns the eval-evidence check.
 */
export declare function evaluateEvalEvidence(evidence: EvalReportEvidence | null, config: EvalReportsConfig, reason: string): GateCheck;
/**
 * Attach the eval-evidence check to a settled tests phase (the file fold is
 * async and lives in the guard row, so the domain exposes the merge).
 * @param result - the settled tests-phase result.
 * @param evidence - the folded report, or null.
 * @param config - the eval-evidence sub-config.
 * @param reason - why the report was unreadable.
 * @returns the tests-phase result with the eval check appended.
 */
export declare function attachEvalChecks(result: GatePhaseResult, evidence: EvalReportEvidence | null, config: EvalReportsConfig, reason: string): GatePhaseResult;
/** The structured output the consistency and local review subagents must satisfy. */
export declare const GATE_FINDINGS_SCHEMA: ObjectJsonSchema;
/**
 * Evaluate the consistency phase from the local reviewer's findings: blocker
 * and major findings are red lights, minor/info findings are warnings, and
 * an unavailable reviewer is an honest skip (never a red light — a broken
 * critic is not evidence of a defect, and a skipped phase keeps the verdict
 * honest instead of silent).
 * @param findings - the structured findings, or null when the reviewer could not run.
 * @param unavailableReason - why the reviewer could not run (for the skip notice).
 * @returns the settled phase result.
 */
export declare function evaluateConsistency(findings: ReviewFinding[] | null, unavailableReason: string): GatePhaseResult;
/** The dsh-auto-review engine's durable evidence folded from the log. */
export interface EngineReviewEvidence {
    engine: 'dsh-auto-review';
    /** Calls the engine approved. */
    approvals: number;
    /** Calls the engine rejected. */
    rejections: number;
    /** The latest risk level on record, or null. */
    latestRisk: string | null;
}
/**
 * Fold the dsh-auto-review engine's durable verdict records
 * (`autoReview/verdict` / `autoReview/rejection`) from the session log. The
 * engine row provides no service, so its verdict events ARE the weak
 * dependency: records present means the engine is installed and has judged
 * this session's calls; no records means it did not run, and the gate
 * degrades to the local reviewer.
 * @param events - the session's append-only event log.
 * @returns the engine evidence, or null when the engine has no records here.
 */
export declare function foldAutoReviewEvidence(events: readonly SessionEvent[]): EngineReviewEvidence | null;
/**
 * Evaluate the review conclusion phase. With `engine: auto`, the engine's
 * durable verdict records are the evidence; when the engine has no records
 * (not installed, or nothing triggered it this session), the phase degrades
 * to the local reviewer's findings with a warn check naming the degrade
 * reason. With `engine: local`, the local reviewer is always the evidence.
 * A rejected engine call is a red light.
 * @param engine - the engine evidence, or null.
 * @param localFindings - the local reviewer's findings, or null when it could not run.
 * @param localUnavailable - why the local reviewer could not run.
 * @param engineConfigured - the configured engine preference.
 * @param degradeNote - why the engine was not used (for the warn check).
 * @returns the settled phase result and the engine that produced it.
 */
export declare function evaluateReview(engine: EngineReviewEvidence | null, localFindings: ReviewFinding[] | null, localUnavailable: string, engineConfigured: 'auto' | 'local', degradeNote?: string | null): {
    result: GatePhaseResult;
    engine: GateReviewEngine;
};
/** A disabled phase: present in the report as skipped, contributing nothing. */
export declare function skippedPhase(phase: GatePhase): GatePhaseResult;
/**
 * Derive the gate's binary decision: any enabled phase with a failing check
 * means rework. Warnings and skipped phases never flip the decision — a
 * skipped review keeps the report honest ("not reviewed") without inventing
 * a red light.
 * @param phases - the settled phase results.
 * @returns the gate verdict.
 */
export declare function deriveGateVerdict(phases: readonly GatePhaseResult[]): GateVerdict;
/**
 * The count of red-light (failing) checks across the phases.
 * @param phases - the settled phase results.
 * @returns the red-item count.
 */
export declare function countRedChecks(phases: readonly GatePhaseResult[]): number;
/**
 * Redact secrets from a model-produced text. A reviewer's finding text is
 * session-only (the {@link GateCheck.evidence} field, never a report), but it
 * is still stored in the durable `doublecheck/gate` record, so it is scrubbed
 * before storage. This catches the common credential shapes (cloud keys,
 * GitHub tokens, OpenAI-style keys, Slack tokens, bearer tokens, private-key
 * blocks, password assignments, and long hex/base64 runs) so a reviewer
 * quoting evidence cannot leak a credential into the session log.
 * @param text - the text to scrub.
 * @returns the text with recognized secrets replaced by `[redacted]`.
 */
export declare function redactSecrets(text: string): string;
/**
 * Render the settled gate state as the model/human-facing markdown report —
 * the `/gate run` output, ready to paste into a PR description.
 * @param state - the settled gate state.
 * @param planSuggestion - whether to append the plan-mode re-check suggestion.
 * @returns the report document.
 */
export declare function renderGateReportMarkdown(state: GateState, planSuggestion: boolean): string;
/**
 * Render one phase's checklist as markdown lines (shared by the full report
 * and the `/gate status` panel).
 * @param result - the phase result to render.
 * @returns the markdown lines, without the trailing blank line.
 */
export declare function renderPhaseMarkdown(result: GatePhaseResult): string[];
/**
 * Render the session-only reviewer evidence of a settled gate state: the
 * redacted finding texts that are deliberately kept out of the report files.
 * The `/gate status` panel appends this section so the model can act on a red
 * consistency or review check, while `gate-report.md` / `gate-report.json`
 * stay structural. Returns no lines when no check carries evidence.
 * @param state - the settled gate state.
 * @returns the markdown lines, without a trailing blank line.
 */
export declare function renderReviewEvidenceMarkdown(state: GateState): string[];
/** Human-readable phase headings (stable English audit ids). */
export declare function phaseLabel(phase: GatePhase): string;
/**
 * The machine-readable CI report derived from a settled gate state. The same
 * structural fields the markdown report carries — counts, ids, severities,
 * and verdicts — and deliberately no session text: a check's `evidence` is
 * session-only and is not serialized here. A GH Actions step consumes it for
 * a PR comment or status check; the four-phase runner and the evidence folds
 * are unchanged, this is a pure serialization of their settled output.
 */
export interface CiReport {
    readonly schemaVersion: 1;
    readonly tool: 'dsh-doublecheck';
    readonly verdict: GateVerdict;
    /** Convenience boolean: true when the delivery may proceed. */
    readonly deliverable: boolean;
    readonly reviewEngine: GateReviewEngine;
    readonly at: string;
    /** Number of failing (red) checks across enabled phases. */
    readonly redChecks: number;
    readonly phases: Array<{
        readonly phase: GatePhase;
        readonly enabled: boolean;
        readonly status: GateCheckStatus;
        readonly checks: Array<{
            readonly id: string;
            readonly label: string;
            readonly status: GateCheckStatus;
            readonly summary: string;
            readonly suggestion: string;
        }>;
    }>;
}
/** Build the JSON-safe CI report from a settled gate state. */
export declare function buildCiReport(state: GateState): CiReport;
/**
 * Render the settled gate state as headless JSON for CI (`--ci` output).
 * @param state - the settled gate state.
 * @returns the pretty-printed JSON report.
 */
export declare function renderGateReportJson(state: GateState): string;
/**
 * Render the settled gate state as a SARIF 2.1.0 document for CI
 * (GitHub code-scanning / status checks). Each failing check is an `error`
 * result and each warning is a `warning` result; passing/skipped/pending
 * checks are declared as rules but produce no result.
 * @param state - the settled gate state.
 * @returns the pretty-printed SARIF document.
 */
export declare function renderGateReportSarif(state: GateState): string;
