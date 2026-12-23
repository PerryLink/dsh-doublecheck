import { describe, expect, it } from 'vitest'
import {
  DELIVERY_DOSSIER_SCHEMA,
  EVAL_FEEDBACK_MAX_BYTES,
  EVAL_FEEDBACK_SCHEMA,
  buildCompactEvalFeedback,
  buildDeliveryDossierFromGateState,
  computeFailHash,
  evaluateReworkBudget,
  sortDefectsWorstFirst,
  validateDeliveryDossier,
  type AcceptanceContract,
  type EvalDefect,
  type GateState,
} from '../src/index.ts'

const CONTRACT: AcceptanceContract = {
  contractId: 'ac-2027-demo',
  contractSha256: 'sha256:' + 'a'.repeat(64),
  anchorSource: 'native_session_log',
  anchorRef: 'session:2027-01-15#turn-4',
  maxAttempts: 3,
  wallClockTimeoutMs: 60_000,
  failHashCircuitBreaker: true,
}

function makeGateState(overrides?: Partial<GateState>): GateState {
  const base: GateState = {
    verdict: 'deliverable',
    reviewEngine: 'local',
    at: '2027-01-15T10:00:00.000Z',
    phases: {
      requirements: {
        phase: 'requirements',
        enabled: true,
        status: 'pass',
        checks: [
          {
            id: 'req-goal',
            phase: 'requirements',
            label: 'Goal defined',
            status: 'pass',
            summary: 'ok',
            suggestion: '',
            evidence: 'SECRET_SHOULD_NEVER_ENTER_DOSSIER',
          },
        ],
      },
      tests: {
        phase: 'tests',
        enabled: true,
        status: 'pass',
        checks: [
          {
            id: 'test-green',
            phase: 'tests',
            label: 'Tests green',
            status: 'pass',
            summary: '10/10 passed',
            suggestion: '',
          },
        ],
      },
      consistency: {
        phase: 'consistency',
        enabled: true,
        status: 'skip',
        checks: [
          {
            id: 'diff-check',
            phase: 'consistency',
            label: 'Diff audit',
            status: 'skip',
            summary: 'skipped',
            suggestion: '',
          },
        ],
      },
      review: {
        phase: 'review',
        enabled: true,
        status: 'pass',
        checks: [
          {
            id: 'rev-local',
            phase: 'review',
            label: 'Local review',
            status: 'pass',
            summary: 'approved',
            suggestion: '',
          },
        ],
      },
    },
  }
  return { ...base, ...overrides }
}

describe('DeliveryDossier / REP v1 & Compact EvalFeedback', () => {
  it('sorts defects with blocker before warning and computes deterministic failHash', () => {
    const defects: EvalDefect[] = [
      { id: 'W-1', sev: 'warning', loc: 'a.ts:10', code: 'STYLE', exp: 'x', got: 'y', fix: 'fix w1' },
      { id: 'B-2', sev: 'blocker', loc: 'b.ts:20', code: 'ERR', exp: '1', got: '2', fix: 'fix b2' },
      { id: 'B-1', sev: 'blocker', loc: 'a.ts:5', code: 'ERR', exp: 'ok', got: 'fail', fix: 'fix b1' },
    ]
    const sorted = sortDefectsWorstFirst(defects)
    expect(sorted.map((d) => d.id)).toEqual(['B-1', 'B-2', 'W-1'])
    expect(computeFailHash(defects)).toBe(computeFailHash([...defects].reverse()))
    expect(computeFailHash([])).toBeNull()
  })

  it('enforces the 1024-byte UTF-8 hard cap on EvalFeedback while keeping blockers first', () => {
    const manyDefects: EvalDefect[] = Array.from({ length: 12 }, (_, idx) => ({
      id: idx < 2 ? `BLK-${idx}` : `WRN-${idx}`,
      sev: idx < 2 ? 'blocker' : 'warning',
      loc: `src/module-${idx}/handler.ts:${idx * 10}`,
      code: 'SCHEMA_MISMATCH',
      exp: 'expected deterministic output payload matching schema contract v1',
      got: 'received mismatched payload with extra unverified keys',
      fix: 'align output fields with frozen schema contract and rerun unit tests',
    }))

    const fb = buildCompactEvalFeedback({
      attempt: 1,
      status: 'FAIL',
      counts: { blocker: 2, warning: 10, passed: 4, notRun: 1, unverified: 0 },
      defects: manyDefects,
      fullLogRef: 'logs/attempt-1.json',
    })

    expect(fb.schema).toBe(EVAL_FEEDBACK_SCHEMA)
    expect(Buffer.byteLength(JSON.stringify(fb), 'utf8')).toBeLessThanOrEqual(EVAL_FEEDBACK_MAX_BYTES)
    expect(fb.defects.length).toBeGreaterThan(0)
    expect(fb.defects[0]?.sev).toBe('blocker')
  })

  it('evaluates RT-5 rework budget limits (timeout, failHash circuit breaker, maxAttempts)', () => {
    expect(
      evaluateReworkBudget({
        contract: CONTRACT,
        attemptCount: 1,
        elapsedMs: 60_000,
        currentFailHash: 'sha256:' + 'b'.repeat(64),
      }),
    ).toEqual({
      allowRetry: false,
      verdict: 'BLOCKED_ENV',
      blockedEnvCode: 'TIMEOUT',
      reason: 'wall_clock_timeout',
    })

    const repeatedHash = 'sha256:' + 'c'.repeat(64)
    expect(
      evaluateReworkBudget({
        contract: CONTRACT,
        attemptCount: 2,
        elapsedMs: 10_000,
        currentFailHash: repeatedHash,
        previousFailHash: repeatedHash,
      }),
    ).toEqual({
      allowRetry: false,
      verdict: 'EXHAUSTED',
      blockedEnvCode: null,
      reason: 'fail_hash_circuit_breaker',
    })

    expect(
      evaluateReworkBudget({
        contract: CONTRACT,
        attemptCount: 3,
        elapsedMs: 10_000,
        currentFailHash: repeatedHash,
        previousFailHash: 'sha256:' + 'd'.repeat(64),
      }),
    ).toEqual({
      allowRetry: false,
      verdict: 'EXHAUSTED',
      blockedEnvCode: null,
      reason: 'max_attempts_reached',
    })

    expect(
      evaluateReworkBudget({
        contract: CONTRACT,
        attemptCount: 1,
        elapsedMs: 5_000,
        currentFailHash: repeatedHash,
        previousFailHash: null,
      }).allowRetry,
    ).toBe(true)
  })

  it('projects GateState into a valid redaction-safe DeliveryDossier without leaking evidence', () => {
    const dossier = buildDeliveryDossierFromGateState({
      dossierId: 'dossier-2027-01-15-demo',
      gateState: makeGateState(),
      acceptanceContract: CONTRACT,
      attemptCount: 1,
      elapsedMs: 4200,
    })

    expect(dossier.schema).toBe(DELIVERY_DOSSIER_SCHEMA)
    expect(dossier.verdict).toBe('PASS')
    expect(JSON.stringify(dossier)).not.toContain('SECRET_SHOULD_NEVER_ENTER_DOSSIER')
    const skipped = dossier.checks.find((c) => c.checkId === 'consistency.diff-check')
    expect(skipped?.status).toBe('not-run')
    expect(skipped?.skipReason).toBe('phase_or_check_skipped')

    const validation = validateDeliveryDossier(dossier)
    expect(validation).toEqual({ ok: true, errors: [] })
  })

  it('rejects RT-5 maxReworkTokens, redaction breaches, honest-degradation violations, and bad defect ordering', () => {
    const invalid = {
      schema: DELIVERY_DOSSIER_SCHEMA,
      dossierId: 'dossier-invalid-case',
      createdAt: '2027-01-15T10:00:00.000Z',
      redactionBoundary: {
        containsRawPrompt: true,
        containsSensitiveBody: false,
        contentMode: 'ids_hashes_and_pointers_only',
      },
      acceptanceContract: {
        ...CONTRACT,
        maxReworkTokens: 5000,
      },
      verdict: 'BLOCKED_ENV',
      blockedEnvCode: null,
      attemptCount: 1,
      elapsedMs: 1000,
      checks: [
        {
          checkId: 'tests.unit',
          status: 'pass',
          deterministic: true,
          skipReason: 'tool missing',
          timestamp: '2027-01-15T10:00:00.000Z',
        },
      ],
      feedbackHistory: [
        {
          schema: EVAL_FEEDBACK_SCHEMA,
          attempt: 1,
          status: 'FAIL',
          failHash: 'sha256:' + 'e'.repeat(64),
          counts: { blocker: 1, warning: 1, passed: 0, notRun: 0, unverified: 0 },
          defects: [
            { id: 'W1', sev: 'warning', loc: 'a.ts', code: 'W', exp: 'x', got: 'y', fix: 'z' },
            { id: 'B1', sev: 'blocker', loc: 'b.ts', code: 'B', exp: 'x', got: 'y', fix: 'z' },
          ],
          fullLogRef: 'logs/1.json',
        },
      ],
      artifacts: [],
    }

    const validation = validateDeliveryDossier(invalid)
    expect(validation.ok).toBe(false)
    expect(validation.errors.some((e) => e.includes('containsRawPrompt'))).toBe(true)
    expect(validation.errors.some((e) => e.includes('maxReworkTokens'))).toBe(true)
    expect(validation.errors.some((e) => e.includes('blockedEnvCode'))).toBe(true)
    expect(validation.errors.some((e) => e.includes('honest-degradation'))).toBe(true)
    expect(validation.errors.some((e) => e.includes('ordering violation'))).toBe(true)
  })
})
