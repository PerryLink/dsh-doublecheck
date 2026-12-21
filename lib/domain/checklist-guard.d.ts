/**
 * v2.0 P0 gate & checklist security controls for `dsh-doublecheck`:
 * - TOFU SHA-256 hash binding for `.doublecheck/checklist.yml` (prevents RCE).
 * - Read-only control-plane write protection for `.doublecheck/`.
 * - Explicit outcome statuses (`PASS | FAIL | NO_TESTS_FOUND | TOOL_MISSING | TIMEOUT`)
 *   to eliminate silent false greens.
 * - Append-only `.doublecheck/gate-ledger.jsonl` fallback persistence.
 *
 * @module dsh-doublecheck/domain/checklist-guard
 */
export type ChecklistOutcomeStatus = 'PASS' | 'FAIL' | 'NO_TESTS_FOUND' | 'TOOL_MISSING' | 'TIMEOUT';
export declare const CONTROL_PLANE_DIR = ".doublecheck";
/** Returns true when a workspace-relative path targets the protected `.doublecheck/` control plane. */
export declare function isProtectedControlPlanePath(relPath: string): boolean;
/** Compute canonical SHA-256 TOFU digest for checklist YAML content. */
export declare function computeChecklistTofuHash(yamlContent: string): string;
export interface TofuVerificationResult {
    readonly trusted: boolean;
    readonly currentHash: string;
    readonly reason: 'matched' | 'unapproved_initial' | 'hash_changed';
}
/** Verify TOFU approval before executing any commands declared in `.doublecheck/checklist.yml`. */
export declare function verifyChecklistTofu(yamlContent: string, approvedHash: string | null | undefined): TofuVerificationResult;
/** Classify a check command outcome without ever collapsing missing tools/tests into PASS. */
export declare function classifyCheckOutcome(input: {
    readonly exitCode: number | null;
    readonly timedOut?: boolean;
    readonly toolMissing?: boolean;
    readonly testsExecuted?: number;
}): ChecklistOutcomeStatus;
export interface GateLedgerEntry {
    readonly timestamp: number;
    readonly sessionId: string;
    readonly status: ChecklistOutcomeStatus;
    readonly checklistHash: string;
    readonly summary: string;
}
/** Append one durable gate verdict line to `.doublecheck/gate-ledger.jsonl`. */
export declare function appendGateLedgerEntry(ledgerPath: string, entry: GateLedgerEntry): Promise<void>;
/** Read all valid entries from `.doublecheck/gate-ledger.jsonl`. */
export declare function readGateLedger(ledgerPath: string): Promise<GateLedgerEntry[]>;
