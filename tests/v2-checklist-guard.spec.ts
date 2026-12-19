import { describe, expect, it } from 'vitest'
import {
  classifyCheckOutcome,
  computeChecklistTofuHash,
  isProtectedControlPlanePath,
  verifyChecklistTofu,
} from '../src/domain/checklist-guard.ts'

describe('dsh-doublecheck v2.0 checklist guard', () => {
  it('protects .doublecheck/ control plane from agent writes', () => {
    expect(isProtectedControlPlanePath('.doublecheck/checklist.yml')).toBe(true)
    expect(isProtectedControlPlanePath('.doublecheck\\gate-ledger.jsonl')).toBe(true)
    expect(isProtectedControlPlanePath('src/app.ts')).toBe(false)
  })

  it('enforces TOFU hash binding on checklist YAML', () => {
    const yaml = 'checks:\n  - name: unit\n    cmd: pnpm test\n'
    const hash = computeChecklistTofuHash(yaml)
    expect(verifyChecklistTofu(yaml, undefined).trusted).toBe(false)
    expect(verifyChecklistTofu(yaml, hash)).toEqual({ trusted: true, currentHash: hash, reason: 'matched' })
    expect(verifyChecklistTofu(`${yaml}  - name: evil\n`, hash).reason).toBe('hash_changed')
  })

  it('distinguishes NO_TESTS_FOUND, TOOL_MISSING, TIMEOUT from PASS', () => {
    expect(classifyCheckOutcome({ exitCode: 0, testsExecuted: 0 })).toBe('NO_TESTS_FOUND')
    expect(classifyCheckOutcome({ exitCode: 127, toolMissing: true })).toBe('TOOL_MISSING')
    expect(classifyCheckOutcome({ exitCode: null, timedOut: true })).toBe('TIMEOUT')
    expect(classifyCheckOutcome({ exitCode: 0, testsExecuted: 12 })).toBe('PASS')
  })
})
