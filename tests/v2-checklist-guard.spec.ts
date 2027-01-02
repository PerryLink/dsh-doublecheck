import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  appendGateLedgerEntry,
  classifyCheckOutcome,
  computeChecklistTofuHash,
  isProtectedControlPlanePath,
  readGateLedger,
  verifyChecklistTofu,
} from '../src/domain/checklist-guard.ts'

describe('dsh-doublecheck v2.0 checklist guard', () => {
  it('protects .doublecheck/ control plane from agent writes', () => {
    expect(isProtectedControlPlanePath('.doublecheck')).toBe(true)
    expect(isProtectedControlPlanePath('./.doublecheck/checklist.yml')).toBe(true)
    expect(isProtectedControlPlanePath('/.doublecheck/checklist.yml')).toBe(true)
    expect(isProtectedControlPlanePath('.doublecheck/checklist.yml')).toBe(true)
    expect(isProtectedControlPlanePath('.doublecheck\\gate-ledger.jsonl')).toBe(true)
    expect(isProtectedControlPlanePath('src/app.ts')).toBe(false)
  })

  it('enforces TOFU hash binding on checklist YAML', () => {
    const yaml = 'checks:\n  - name: unit\n    cmd: pnpm test\n'
    const hash = computeChecklistTofuHash(yaml)
    expect(verifyChecklistTofu(yaml, undefined).trusted).toBe(false)
    expect(verifyChecklistTofu(yaml, null).reason).toBe('unapproved_initial')
    expect(verifyChecklistTofu(yaml, hash)).toEqual({ trusted: true, currentHash: hash, reason: 'matched' })
    expect(verifyChecklistTofu(yaml, `  ${hash.toUpperCase()}  `).trusted).toBe(true)
    expect(verifyChecklistTofu(`${yaml}  - name: evil\n`, hash).reason).toBe('hash_changed')
  })

  it('distinguishes FAIL, NO_TESTS_FOUND, TOOL_MISSING, TIMEOUT from PASS', () => {
    expect(classifyCheckOutcome({ exitCode: 1 })).toBe('FAIL')
    expect(classifyCheckOutcome({ exitCode: null })).toBe('FAIL')
    expect(classifyCheckOutcome({ exitCode: 0, testsExecuted: 0 })).toBe('NO_TESTS_FOUND')
    expect(classifyCheckOutcome({ exitCode: 127, toolMissing: true })).toBe('TOOL_MISSING')
    expect(classifyCheckOutcome({ exitCode: null, timedOut: true })).toBe('TIMEOUT')
    expect(classifyCheckOutcome({ exitCode: 0, testsExecuted: 12 })).toBe('PASS')
    expect(classifyCheckOutcome({ exitCode: 0 })).toBe('PASS')
  })

  it('appends and reads gate ledger entries and handles missing or invalid files', async () => {
    const root = await mkdtemp(join(tmpdir(), 'dsh-doublecheck-ledger-'))
    try {
      const ledgerPath = join(root, '.doublecheck', 'gate-ledger.jsonl')
      expect(await readGateLedger(ledgerPath)).toEqual([])

      const first = {
        timestamp: 1735689600000,
        sessionId: 'sess-1',
        status: 'PASS' as const,
        checklistHash: 'abc123',
        summary: 'all checks passed',
      }
      const second = {
        timestamp: 1735689601000,
        sessionId: 'sess-2',
        status: 'FAIL' as const,
        checklistHash: 'def456',
        summary: '1 test failed',
      }
      await appendGateLedgerEntry(ledgerPath, first)
      await appendGateLedgerEntry(ledgerPath, second)
      expect(await readGateLedger(ledgerPath)).toEqual([first, second])

      // Malformed JSON triggers the non-ENOENT error branch.
      const brokenPath = join(root, 'broken.jsonl')
      await writeFile(brokenPath, '\n{not-json}\n', 'utf8')
      await expect(readGateLedger(brokenPath)).rejects.toThrow()
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })
})
