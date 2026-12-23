/**
 * DeliveryDossier / REP v1 & Compact EvalFeedback domain module (dsh-doublecheck v1.x).
 *
 * Absorbs the rework-gate contract directly into `dsh-doublecheck` (no standalone
 * `dsh-eval-gate` package). Enforces:
 * - Redaction boundary: IDs, SHA-256 hashes, rulepack versions, and artifact pointers only
 *   (never raw prompts, never sensitive bodies, never `GateCheck.evidence`).
 * - RT-5 budget discipline: `maxAttempts` + `wallClockTimeoutMs` + `failHash` circuit breaker
 *   (explicitly rejects unverified `maxReworkTokens`).
 * - Honest degradation: `status: 'pass'` is forbidden whenever `skipReason` is non-empty.
 * - Compact `EvalFeedback`: serialized UTF-8 JSON MUST NOT exceed 1024 bytes, with defects
 *   ordered `blocker` before `warning`.
 *
 * @module dsh-doublecheck/domain/delivery-dossier
 */
import type { GateState } from './gate.js';
export declare const DELIVERY_DOSSIER_SCHEMA: "dsh-delivery-dossier-rep/1.0";
export declare const EVAL_FEEDBACK_SCHEMA: "dsh-eval-feedback/1.0";
export declare const EVAL_FEEDBACK_MAX_BYTES = 1024;
export declare const DEFAULT_MAX_ATTEMPTS = 3;
export declare const MAX_ALLOWED_ATTEMPTS = 10;
export declare const MIN_WALL_CLOCK_TIMEOUT_MS = 1000;
export type DossierVerdict = 'PASS' | 'FAIL' | 'BLOCKED_ENV' | 'EXHAUSTED' | 'NEEDS_HUMAN_REVIEW';
export type BlockedEnvCode = 'NO_TESTS_FOUND' | 'TOOL_MISSING' | 'TIMEOUT';
export type DossierCheckStatus = 'pass' | 'fail' | 'not-run' | 'unverified' | 'skipped_unsupported';
export type EvalFeedbackStatus = 'PASS' | 'FAIL' | 'BLOCKED_ENV' | 'EXHAUSTED';
export type EvalDefectSeverity = 'blocker' | 'warning';
export interface RedactionBoundary {
    containsRawPrompt: false;
    containsSensitiveBody: false;
    contentMode: 'ids_hashes_and_pointers_only';
}
export interface AcceptanceContract {
    contractId: string;
    contractSha256: string;
    anchorSource: 'native_session_log' | 'dsh_audit_log_hash_chain';
    anchorRef: string;
    maxAttempts: number;
    wallClockTimeoutMs: number;
    failHashCircuitBreaker: true;
}
export interface DossierCheck {
    checkId: string;
    status: DossierCheckStatus;
    deterministic: boolean;
    rulepackId?: string | null;
    rulepackVersion?: string | null;
    rulepackSha256?: string | null;
    skipReason?: string | null;
    needsHumanReview?: boolean;
    timestamp: string;
}
export interface EvalDefect {
    id: string;
    sev: EvalDefectSeverity;
    loc: string;
    code: string;
    exp: string;
    got: string;
    fix: string;
}
export interface EvalFeedbackCounts {
    blocker: number;
    warning: number;
    passed: number;
    notRun: number;
    unverified: number;
}
export interface EvalFeedback {
    schema: typeof EVAL_FEEDBACK_SCHEMA;
    attempt: number;
    status: EvalFeedbackStatus;
    failHash: string | null;
    counts: EvalFeedbackCounts;
    defects: EvalDefect[];
    fullLogRef: string;
}
export interface DossierArtifact {
    artifactId: string;
    role: string;
    path: string;
    sha256: string;
    bytes: number;
    synthetic: boolean;
}
export interface DossierBridges {
    researchReportRepRef?: string | null;
    provenanceRecordRef?: string | null;
    officegenExportRef?: string | null;
}
export interface DeliveryDossier {
    schema: typeof DELIVERY_DOSSIER_SCHEMA;
    dossierId: string;
    createdAt: string;
    redactionBoundary: RedactionBoundary;
    acceptanceContract: AcceptanceContract;
    verdict: DossierVerdict;
    blockedEnvCode: BlockedEnvCode | null;
    attemptCount: number;
    elapsedMs: number;
    checks: DossierCheck[];
    feedbackHistory: EvalFeedback[];
    artifacts: DossierArtifact[];
    bridges?: DossierBridges;
}
export interface BuildEvalFeedbackInput {
    attempt: number;
    status: EvalFeedbackStatus;
    counts: EvalFeedbackCounts;
    defects: readonly EvalDefect[];
    fullLogRef: string;
}
export interface ReworkBudgetInput {
    contract: Pick<AcceptanceContract, 'maxAttempts' | 'wallClockTimeoutMs' | 'failHashCircuitBreaker'>;
    attemptCount: number;
    elapsedMs: number;
    currentFailHash: string | null;
    previousFailHash?: string | null;
}
export interface ReworkBudgetDecision {
    allowRetry: boolean;
    verdict: 'FAIL' | 'BLOCKED_ENV' | 'EXHAUSTED';
    blockedEnvCode: BlockedEnvCode | null;
    reason: 'retry_allowed' | 'wall_clock_timeout' | 'max_attempts_reached' | 'fail_hash_circuit_breaker';
}
export interface DossierValidationResult {
    ok: boolean;
    errors: string[];
}
/** Sorts defects deterministically: all `blocker` items precede `warning` items. */
export declare function sortDefectsWorstFirst(defects: readonly EvalDefect[]): EvalDefect[];
/**
 * Computes a deterministic SHA-256 signature over normalized defects so repeated
 * identical failures trigger the RT-5 `failHash` circuit breaker.
 */
export declare function computeFailHash(defects: readonly EvalDefect[]): string | null;
/**
 * Builds a compact `EvalFeedback` payload guaranteed to stay within the
 * 1024-byte UTF-8 hard cap by ordering defects `blocker > warning` and
 * trimming trailing entries when needed (full details live at `fullLogRef`).
 */
export declare function buildCompactEvalFeedback(input: BuildEvalFeedbackInput): EvalFeedback;
/**
 * Evaluates RT-5 rework continuation limits using `wallClockTimeoutMs`,
 * `maxAttempts`, and consecutive `failHash` repetition (never `maxReworkTokens`).
 */
export declare function evaluateReworkBudget(input: ReworkBudgetInput): ReworkBudgetDecision;
export interface BuildDossierFromGateInput {
    dossierId: string;
    gateState: GateState;
    acceptanceContract: AcceptanceContract;
    attemptCount: number;
    elapsedMs: number;
    artifacts?: readonly DossierArtifact[];
    feedbackHistory?: readonly EvalFeedback[];
    bridges?: DossierBridges;
    blockedEnvCode?: BlockedEnvCode | null;
}
/**
 * Projects a settled `dsh-doublecheck` {@link GateState} into a redaction-safe
 * `DeliveryDossier / REP v1` record. Deliberately omits `GateCheck.evidence`.
 */
export declare function buildDeliveryDossierFromGateState(input: BuildDossierFromGateInput): DeliveryDossier;
/**
 * Validates a `DeliveryDossier / REP v1` object against frozen contract invariants:
 * redaction boundary, RT-5 ban on `maxReworkTokens`, honest degradation,
 * `blockedEnvCode` consistency, and `EvalFeedback` <= 1024-byte & ordering rules.
 */
export declare function validateDeliveryDossier(dossier: unknown): DossierValidationResult;
/**
 * Renders a redaction-safe Markdown human-machine sign-off dossier from a
 * validated {@link DeliveryDossier} (IDs, hashes, statuses, and pointers only).
 */
export declare function renderDeliveryDossierMarkdown(dossier: DeliveryDossier): string;
