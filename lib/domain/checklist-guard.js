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
import { createHash } from 'node:crypto';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
export const CONTROL_PLANE_DIR = '.doublecheck';
/** Returns true when a workspace-relative path targets the protected `.doublecheck/` control plane. */
export function isProtectedControlPlanePath(relPath) {
    const normalized = relPath.replace(/\\/gu, '/').replace(/^\.\//u, '').replace(/^\/+/u, '');
    return normalized === CONTROL_PLANE_DIR || normalized.startsWith(`${CONTROL_PLANE_DIR}/`);
}
/** Compute canonical SHA-256 TOFU digest for checklist YAML content. */
export function computeChecklistTofuHash(yamlContent) {
    return createHash('sha256').update(yamlContent, 'utf8').digest('hex');
}
/** Verify TOFU approval before executing any commands declared in `.doublecheck/checklist.yml`. */
export function verifyChecklistTofu(yamlContent, approvedHash) {
    const currentHash = computeChecklistTofuHash(yamlContent);
    if (!approvedHash) {
        return { trusted: false, currentHash, reason: 'unapproved_initial' };
    }
    if (approvedHash.trim().toLowerCase() !== currentHash) {
        return { trusted: false, currentHash, reason: 'hash_changed' };
    }
    return { trusted: true, currentHash, reason: 'matched' };
}
/** Classify a check command outcome without ever collapsing missing tools/tests into PASS. */
export function classifyCheckOutcome(input) {
    if (input.timedOut === true)
        return 'TIMEOUT';
    if (input.toolMissing === true)
        return 'TOOL_MISSING';
    if (input.exitCode !== 0)
        return 'FAIL';
    if (input.testsExecuted !== undefined && input.testsExecuted === 0)
        return 'NO_TESTS_FOUND';
    return 'PASS';
}
/** Append one durable gate verdict line to `.doublecheck/gate-ledger.jsonl`. */
export async function appendGateLedgerEntry(ledgerPath, entry) {
    await mkdir(dirname(ledgerPath), { recursive: true });
    await appendFile(ledgerPath, `${JSON.stringify(entry)}\n`, 'utf8');
}
/** Read all valid entries from `.doublecheck/gate-ledger.jsonl`. */
export async function readGateLedger(ledgerPath) {
    try {
        const raw = await readFile(ledgerPath, 'utf8');
        const out = [];
        for (const line of raw.split(/\r?\n/u)) {
            const trimmed = line.trim();
            if (!trimmed)
                continue;
            out.push(JSON.parse(trimmed));
        }
        return out;
    }
    catch (error) {
        if (error?.code === 'ENOENT')
            return [];
        throw error;
    }
}
