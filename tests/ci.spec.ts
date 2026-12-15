import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const CLI = fileURLToPath(new URL('../lib/ci.js', import.meta.url))

describe('doublecheck-gate CLI', () => {
  it('--help prints usage and exits 0', () => {
    const result = spawnSync(process.execPath, [CLI, '--help'], { encoding: 'utf8' })
    expect(result.status).toBe(0)
    expect(result.stdout).toContain('usage: doublecheck-gate')
    expect(result.stderr).toBe('')
  })
})
