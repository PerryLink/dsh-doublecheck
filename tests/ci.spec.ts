import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import type { GateState } from '../src/domain/gate.ts'

const CLI = fileURLToPath(new URL('../lib/ci.js', import.meta.url))

function sampleState(verdict: 'deliverable' | 'rework'): GateState {
  return {
    verdict,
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
            evidence: 'SENSITIVE_SESSION_EVIDENCE_DO_NOT_EXPORT',
          },
        ],
      },
      tests: {
        phase: 'tests',
        enabled: true,
        status: verdict === 'rework' ? 'fail' : 'pass',
        checks: [
          {
            id: 'test-run',
            phase: 'tests',
            label: 'Tests green',
            status: verdict === 'rework' ? 'fail' : 'pass',
            summary: verdict === 'rework' ? '1 failing test' : '10/10 passed',
            suggestion: verdict === 'rework' ? 'fix failing test' : '',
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
            summary: 'ok',
            suggestion: '',
          },
        ],
      },
    },
  }
}

describe('doublecheck-gate CLI', () => {
  it('--help prints usage and exits 0', () => {
    const result = spawnSync(process.execPath, [CLI, '--help'], { encoding: 'utf8' })
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('usage: doublecheck-gate')
    expect(result.stdout).toContain('--dossier-out')
    expect(result.stderr).toBe('')
  })

  it('--dossier-out writes a redaction-safe DeliveryDossier for deliverable and rework states', () => {
    const dir = mkdtempSync(join(tmpdir(), 'dsh-doublecheck-ci-'))
    try {
      const passIn = join(dir, 'pass.json')
      const passOut = join(dir, 'dossier-pass.json')
      const passMdOut = join(dir, 'dossier-pass.md')
      writeFileSync(passIn, JSON.stringify(sampleState('deliverable')), 'utf8')

      const passRes = spawnSync(
        process.execPath,
        [
          CLI,
          '--format',
          'json',
          '--input',
          passIn,
          '--dossier-out',
          passOut,
          '--dossier-md-out',
          passMdOut,
          '--dossier-id',
          'dossier-ci-pass',
        ],
        { encoding: 'utf8' },
      )
      expect(passRes.status).toBe(0)
      const passDossierRaw = readFileSync(passOut, 'utf8')
      expect(passDossierRaw).not.toContain('SENSITIVE_SESSION_EVIDENCE_DO_NOT_EXPORT')
      const passDossier = JSON.parse(passDossierRaw)
      expect(passDossier.schema).toBe('dsh-delivery-dossier-rep/1.0')
      expect(passDossier.dossierId).toBe('dossier-ci-pass')
      expect(passDossier.verdict).toBe('PASS')

      const passMd = readFileSync(passMdOut, 'utf8')
      expect(passMd).toContain('# Delivery Dossier (dossier-ci-pass)')
      expect(passMd).toContain('`consistency.diff-check`')
      expect(passMd).not.toContain('SENSITIVE_SESSION_EVIDENCE_DO_NOT_EXPORT')

      const failIn = join(dir, 'fail.json')
      const failOut = join(dir, 'dossier-fail.json')
      writeFileSync(failIn, JSON.stringify(sampleState('rework')), 'utf8')

      const failRes = spawnSync(
        process.execPath,
        [CLI, '--format', 'json', '--input', failIn, '--dossier-out', failOut, '--dossier-id', 'dossier-ci-fail'],
        { encoding: 'utf8' },
      )
      expect(failRes.status).toBe(1)
      const failDossier = JSON.parse(readFileSync(failOut, 'utf8'))
      expect(failDossier.verdict).toBe('FAIL')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
