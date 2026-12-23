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
import { createHash } from 'node:crypto';
export const DELIVERY_DOSSIER_SCHEMA = 'dsh-delivery-dossier-rep/1.0';
export const EVAL_FEEDBACK_SCHEMA = 'dsh-eval-feedback/1.0';
export const EVAL_FEEDBACK_MAX_BYTES = 1024;
export const DEFAULT_MAX_ATTEMPTS = 3;
export const MAX_ALLOWED_ATTEMPTS = 10;
export const MIN_WALL_CLOCK_TIMEOUT_MS = 1000;
const SHA256_RE = /^sha256:[0-9a-f]{64}$/;
const FAIL_HASH_RE = /^sha256:[0-9a-f]{16,64}$/;
const DOSSIER_ID_RE = /^dossier-[a-z0-9-]+$/;
function clampString(value, maxLen) {
    if (value.length <= maxLen)
        return value;
    if (maxLen <= 1)
        return value.slice(0, maxLen);
    return `${value.slice(0, maxLen - 1)}…`;
}
function sanitizeDefect(defect) {
    return {
        id: clampString(defect.id.trim() || 'DEFECT', 32),
        sev: defect.sev === 'blocker' ? 'blocker' : 'warning',
        loc: clampString(defect.loc.trim() || 'unknown', 80),
        code: clampString(defect.code.trim() || 'UNKNOWN', 40),
        exp: clampString(defect.exp, 80),
        got: clampString(defect.got, 80),
        fix: clampString(defect.fix, 100),
    };
}
/** Sorts defects deterministically: all `blocker` items precede `warning` items. */
export function sortDefectsWorstFirst(defects) {
    const rank = { blocker: 0, warning: 1 };
    return defects
        .map(sanitizeDefect)
        .sort((a, b) => rank[a.sev] - rank[b.sev] || a.id.localeCompare(b.id) || a.loc.localeCompare(b.loc));
}
/**
 * Computes a deterministic SHA-256 signature over normalized defects so repeated
 * identical failures trigger the RT-5 `failHash` circuit breaker.
 */
export function computeFailHash(defects) {
    if (defects.length === 0)
        return null;
    const normalized = sortDefectsWorstFirst(defects).map((d) => ({
        id: d.id,
        sev: d.sev,
        loc: d.loc,
        code: d.code,
        exp: d.exp,
        got: d.got,
    }));
    const digest = createHash('sha256').update(JSON.stringify(normalized), 'utf8').digest('hex');
    return `sha256:${digest}`;
}
/**
 * Builds a compact `EvalFeedback` payload guaranteed to stay within the
 * 1024-byte UTF-8 hard cap by ordering defects `blocker > warning` and
 * trimming trailing entries when needed (full details live at `fullLogRef`).
 */
export function buildCompactEvalFeedback(input) {
    const sorted = sortDefectsWorstFirst(input.defects);
    const failHash = computeFailHash(sorted);
    const feedback = {
        schema: EVAL_FEEDBACK_SCHEMA,
        attempt: Math.max(1, Math.trunc(input.attempt)),
        status: input.status,
        failHash,
        counts: {
            blocker: Math.max(0, Math.trunc(input.counts.blocker)),
            warning: Math.max(0, Math.trunc(input.counts.warning)),
            passed: Math.max(0, Math.trunc(input.counts.passed)),
            notRun: Math.max(0, Math.trunc(input.counts.notRun)),
            unverified: Math.max(0, Math.trunc(input.counts.unverified)),
        },
        defects: [...sorted],
        fullLogRef: input.fullLogRef.trim() || 'logs/eval-feedback.json',
    };
    while (feedback.defects.length > 0 &&
        Buffer.byteLength(JSON.stringify(feedback), 'utf8') > EVAL_FEEDBACK_MAX_BYTES) {
        feedback.defects.pop();
    }
    return feedback;
}
/**
 * Evaluates RT-5 rework continuation limits using `wallClockTimeoutMs`,
 * `maxAttempts`, and consecutive `failHash` repetition (never `maxReworkTokens`).
 */
export function evaluateReworkBudget(input) {
    if (input.elapsedMs >= input.contract.wallClockTimeoutMs) {
        return {
            allowRetry: false,
            verdict: 'BLOCKED_ENV',
            blockedEnvCode: 'TIMEOUT',
            reason: 'wall_clock_timeout',
        };
    }
    if (input.contract.failHashCircuitBreaker &&
        input.currentFailHash &&
        input.previousFailHash &&
        input.currentFailHash === input.previousFailHash) {
        return {
            allowRetry: false,
            verdict: 'EXHAUSTED',
            blockedEnvCode: null,
            reason: 'fail_hash_circuit_breaker',
        };
    }
    if (input.attemptCount >= input.contract.maxAttempts) {
        return {
            allowRetry: false,
            verdict: 'EXHAUSTED',
            blockedEnvCode: null,
            reason: 'max_attempts_reached',
        };
    }
    return {
        allowRetry: true,
        verdict: 'FAIL',
        blockedEnvCode: null,
        reason: 'retry_allowed',
    };
}
function mapGateCheckStatus(check) {
    switch (check.status) {
        case 'pass':
            return { status: 'pass', skipReason: null, needsHumanReview: false };
        case 'fail':
            return { status: 'fail', skipReason: null, needsHumanReview: false };
        case 'warn':
            return { status: 'unverified', skipReason: null, needsHumanReview: true };
        case 'skip':
            return { status: 'not-run', skipReason: 'phase_or_check_skipped', needsHumanReview: false };
        case 'pending':
            return { status: 'not-run', skipReason: 'awaiting_evidence', needsHumanReview: true };
    }
}
/**
 * Projects a settled `dsh-doublecheck` {@link GateState} into a redaction-safe
 * `DeliveryDossier / REP v1` record. Deliberately omits `GateCheck.evidence`.
 */
export function buildDeliveryDossierFromGateState(input) {
    const checks = [];
    for (const phaseResult of Object.values(input.gateState.phases)) {
        for (const check of phaseResult.checks) {
            const mapped = mapGateCheckStatus(check);
            checks.push({
                checkId: `${phaseResult.phase}.${check.id}`,
                status: mapped.status,
                deterministic: phaseResult.phase === 'requirements' || phaseResult.phase === 'tests',
                rulepackId: null,
                rulepackVersion: null,
                rulepackSha256: null,
                skipReason: mapped.skipReason,
                needsHumanReview: mapped.needsHumanReview,
                timestamp: input.gateState.at,
            });
        }
    }
    const hasFail = checks.some((c) => c.status === 'fail');
    const hasHumanReview = checks.some((c) => c.needsHumanReview === true);
    let verdict;
    let blockedEnvCode = input.blockedEnvCode ?? null;
    if (blockedEnvCode) {
        verdict = 'BLOCKED_ENV';
    }
    else if (hasFail) {
        verdict = input.attemptCount >= input.acceptanceContract.maxAttempts ? 'EXHAUSTED' : 'FAIL';
        blockedEnvCode = null;
    }
    else if (hasHumanReview) {
        verdict = 'NEEDS_HUMAN_REVIEW';
        blockedEnvCode = null;
    }
    else {
        verdict = 'PASS';
        blockedEnvCode = null;
    }
    return {
        schema: DELIVERY_DOSSIER_SCHEMA,
        dossierId: input.dossierId,
        createdAt: input.gateState.at,
        redactionBoundary: {
            containsRawPrompt: false,
            containsSensitiveBody: false,
            contentMode: 'ids_hashes_and_pointers_only',
        },
        acceptanceContract: input.acceptanceContract,
        verdict,
        blockedEnvCode,
        attemptCount: Math.max(1, Math.trunc(input.attemptCount)),
        elapsedMs: Math.max(0, Math.trunc(input.elapsedMs)),
        checks,
        feedbackHistory: [...(input.feedbackHistory ?? [])],
        artifacts: [...(input.artifacts ?? [])],
        ...(input.bridges ? { bridges: input.bridges } : {}),
    };
}
/**
 * Validates a `DeliveryDossier / REP v1` object against frozen contract invariants:
 * redaction boundary, RT-5 ban on `maxReworkTokens`, honest degradation,
 * `blockedEnvCode` consistency, and `EvalFeedback` <= 1024-byte & ordering rules.
 */
export function validateDeliveryDossier(dossier) {
    const errors = [];
    if (!dossier || typeof dossier !== 'object' || Array.isArray(dossier)) {
        return { ok: false, errors: ['dossier must be a JSON object'] };
    }
    const d = dossier;
    if (d.schema !== DELIVERY_DOSSIER_SCHEMA) {
        errors.push(`schema must be "${DELIVERY_DOSSIER_SCHEMA}"`);
    }
    if (typeof d.dossierId !== 'string' || !DOSSIER_ID_RE.test(d.dossierId)) {
        errors.push('dossierId must match ^dossier-[a-z0-9-]+$');
    }
    const rb = d.redactionBoundary;
    if (!rb || typeof rb !== 'object') {
        errors.push('redactionBoundary is required');
    }
    else {
        if (rb.containsRawPrompt !== false)
            errors.push('redactionBoundary.containsRawPrompt must be false');
        if (rb.containsSensitiveBody !== false)
            errors.push('redactionBoundary.containsSensitiveBody must be false');
        if (rb.contentMode !== 'ids_hashes_and_pointers_only') {
            errors.push('redactionBoundary.contentMode must be "ids_hashes_and_pointers_only"');
        }
    }
    const ac = d.acceptanceContract;
    if (!ac || typeof ac !== 'object') {
        errors.push('acceptanceContract is required');
    }
    else {
        if ('maxReworkTokens' in ac) {
            errors.push('acceptanceContract.maxReworkTokens is banned by RT-5; use maxAttempts and wallClockTimeoutMs');
        }
        if (typeof ac.contractSha256 !== 'string' || !SHA256_RE.test(ac.contractSha256)) {
            errors.push('acceptanceContract.contractSha256 must be a valid sha256:<64 hex>');
        }
        if (typeof ac.maxAttempts !== 'number' ||
            !Number.isInteger(ac.maxAttempts) ||
            ac.maxAttempts < 1 ||
            ac.maxAttempts > MAX_ALLOWED_ATTEMPTS) {
            errors.push(`acceptanceContract.maxAttempts must be an integer between 1 and ${MAX_ALLOWED_ATTEMPTS}`);
        }
        if (typeof ac.wallClockTimeoutMs !== 'number' ||
            !Number.isInteger(ac.wallClockTimeoutMs) ||
            ac.wallClockTimeoutMs < MIN_WALL_CLOCK_TIMEOUT_MS) {
            errors.push(`acceptanceContract.wallClockTimeoutMs must be an integer >= ${MIN_WALL_CLOCK_TIMEOUT_MS}`);
        }
        if (ac.failHashCircuitBreaker !== true) {
            errors.push('acceptanceContract.failHashCircuitBreaker must be true');
        }
    }
    const validVerdicts = new Set(['PASS', 'FAIL', 'BLOCKED_ENV', 'EXHAUSTED', 'NEEDS_HUMAN_REVIEW']);
    if (typeof d.verdict !== 'string' || !validVerdicts.has(d.verdict)) {
        errors.push('verdict must be PASS, FAIL, BLOCKED_ENV, EXHAUSTED, or NEEDS_HUMAN_REVIEW');
    }
    const validBlockedCodes = new Set(['NO_TESTS_FOUND', 'TOOL_MISSING', 'TIMEOUT']);
    if (d.verdict === 'BLOCKED_ENV') {
        if (typeof d.blockedEnvCode !== 'string' || !validBlockedCodes.has(d.blockedEnvCode)) {
            errors.push('blockedEnvCode must be NO_TESTS_FOUND, TOOL_MISSING, or TIMEOUT when verdict is BLOCKED_ENV');
        }
    }
    else if (d.blockedEnvCode !== null && d.blockedEnvCode !== undefined) {
        errors.push('blockedEnvCode must be null unless verdict is BLOCKED_ENV');
    }
    if (!Array.isArray(d.checks) || d.checks.length === 0) {
        errors.push('checks must be a non-empty array');
    }
    else {
        d.checks.forEach((rawCheck, idx) => {
            const check = rawCheck;
            if (check.status === 'pass' && typeof check.skipReason === 'string' && check.skipReason.trim().length > 0) {
                errors.push(`checks[${idx}]: honest-degradation violation — status is "pass" while skipReason is non-empty`);
            }
            if (check.rulepackSha256 != null && (typeof check.rulepackSha256 !== 'string' || !SHA256_RE.test(check.rulepackSha256))) {
                errors.push(`checks[${idx}].rulepackSha256 must be a valid sha256:<64 hex>`);
            }
        });
    }
    if (!Array.isArray(d.feedbackHistory)) {
        errors.push('feedbackHistory must be an array');
    }
    else {
        d.feedbackHistory.forEach((rawFb, idx) => {
            const fb = rawFb;
            const serializedBytes = Buffer.byteLength(JSON.stringify(fb), 'utf8');
            if (serializedBytes > EVAL_FEEDBACK_MAX_BYTES) {
                errors.push(`feedbackHistory[${idx}]: serialized UTF-8 byte length (${serializedBytes}) exceeds hard cap ${EVAL_FEEDBACK_MAX_BYTES} bytes`);
            }
            if (fb.failHash != null && (typeof fb.failHash !== 'string' || !FAIL_HASH_RE.test(fb.failHash))) {
                errors.push(`feedbackHistory[${idx}].failHash must match ^sha256:[0-9a-f]{16,64}$`);
            }
            if (Array.isArray(fb.defects)) {
                let seenWarning = false;
                fb.defects.forEach((rawDefect, defectIdx) => {
                    const defect = rawDefect;
                    if (defect.sev === 'warning') {
                        seenWarning = true;
                    }
                    else if (defect.sev === 'blocker' && seenWarning) {
                        errors.push(`feedbackHistory[${idx}].defects[${defectIdx}]: ordering violation — blocker appears after warning`);
                    }
                });
            }
        });
    }
    return { ok: errors.length === 0, errors };
}
/**
 * Renders a redaction-safe Markdown human-machine sign-off dossier from a
 * validated {@link DeliveryDossier} (IDs, hashes, statuses, and pointers only).
 */
export function renderDeliveryDossierMarkdown(dossier) {
    const lines = [
        `# Delivery Dossier (${dossier.dossierId})`,
        '',
        `- **Schema**: \`${dossier.schema}\``,
        `- **Created At**: \`${dossier.createdAt}\``,
        `- **Verdict**: **${dossier.verdict}**${dossier.blockedEnvCode ? ` (\`${dossier.blockedEnvCode}\`)` : ''}`,
        `- **Attempts / Elapsed**: ${dossier.attemptCount} / ${dossier.acceptanceContract.maxAttempts} attempts, ${dossier.elapsedMs} ms (timeout ${dossier.acceptanceContract.wallClockTimeoutMs} ms)`,
        `- **Contract**: \`${dossier.acceptanceContract.contractId}\` (\`${dossier.acceptanceContract.contractSha256}\`)`,
        `- **Redaction Boundary**: \`${dossier.redactionBoundary.contentMode}\` (rawPrompt=${String(dossier.redactionBoundary.containsRawPrompt)}, sensitiveBody=${String(dossier.redactionBoundary.containsSensitiveBody)})`,
        '',
        '## Checks',
        '',
        '| Check ID | Status | Deterministic | Needs Human Review | Skip / Degradation Reason |',
        '| :--- | :--- | :---: | :---: | :--- |',
    ];
    for (const check of dossier.checks) {
        lines.push(`| \`${check.checkId}\` | \`${check.status}\` | ${check.deterministic ? 'yes' : 'no'} | ${check.needsHumanReview ? 'yes' : 'no'} | ${check.skipReason ? `\`${check.skipReason}\`` : '-'} |`);
    }
    if (dossier.artifacts.length > 0) {
        lines.push('', '## Artifacts', '', '| Artifact ID | Role | Path | SHA-256 | Bytes | Synthetic |', '| :--- | :--- | :--- | :--- | ---: | :---: |');
        for (const art of dossier.artifacts) {
            lines.push(`| \`${art.artifactId}\` | \`${art.role}\` | \`${art.path}\` | \`${art.sha256}\` | ${art.bytes} | ${art.synthetic ? 'yes' : 'no'} |`);
        }
    }
    lines.push('', '## Human Sign-Off', '', '- [ ] Verified all `not-run`, `unverified`, and `skipped_unsupported` items were reviewed manually where required.', '- [ ] Confirmed no raw prompts or sensitive document bodies were exported into this dossier.', '');
    return lines.join('\n');
}
