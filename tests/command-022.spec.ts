import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'

/**
 * The 0.2.2 host line does not publish `@deepseek-ai/dsh-session-data` or
 * `@deepseek-ai/dsh-session-store`, and its `@deepseek-ai/dsh-session` has no
 * `checkSessionLog` export. Before the lazy probe these were top-level
 * imports, so the whole plugin failed at load. This suite resolves
 * `hostStampsIgnorable` through a fresh module graph in which those imports
 * reject or the export is absent, and proves the plugin command still settles
 * the capability as false instead of throwing.
 */
describe('hostStampsIgnorable on a host without the 0.2.3 session surface', () => {
  afterEach(() => {
    vi.doUnmock('@deepseek-ai/dsh-session')
    vi.doUnmock('@deepseek-ai/dsh-session-data')
    vi.doUnmock('@deepseek-ai/dsh-session-store')
    vi.resetModules()
  })

  it('returns false instead of throwing when the lazy imports cannot resolve', async () => {
    vi.resetModules()
    vi.doMock('@deepseek-ai/dsh-session-data', () => {
      throw Object.assign(
        new Error("Cannot find module '@deepseek-ai/dsh-session-data'"),
        { code: 'ERR_MODULE_NOT_FOUND' },
      )
    })
    vi.doMock('@deepseek-ai/dsh-session-store', () => {
      throw Object.assign(
        new Error("Cannot find module '@deepseek-ai/dsh-session-store'"),
        { code: 'ERR_MODULE_NOT_FOUND' },
      )
    })

    const { hostStampsIgnorable } = await import('../src/guard/command.ts')
    await expect(hostStampsIgnorable()).resolves.toBe(false)
  })

  it('returns false when the host session package predates checkSessionLog', async () => {
    vi.resetModules()
    // 0.2.2 exports SessionId but not checkSessionLog; the latter is resolved
    // lazily inside the probe rather than by a top-level import.
    vi.doMock('@deepseek-ai/dsh-session', async (importOriginal) => {
      const actual = await importOriginal<typeof import('@deepseek-ai/dsh-session')>()
      return { ...actual, checkSessionLog: undefined }
    })

    const { hostStampsIgnorable } = await import('../src/guard/command.ts')
    await expect(hostStampsIgnorable()).resolves.toBe(false)
  })

  it('keeps the 0.2.2-incompatible session surface out of module scope', () => {
    // A top-level import fails at load before any probe can run, so guard the
    // source shape that the runtime mocks above exercise after import.
    const source = readFileSync(new URL('../src/guard/command.ts', import.meta.url), 'utf8')
    const staticImports = [...source.matchAll(/^import\s[\s\S]*?from\s+'([^']+)'/gmu)]
      .map(match => match[1])
    expect(staticImports).not.toContain('@deepseek-ai/dsh-session-data')
    expect(staticImports).not.toContain('@deepseek-ai/dsh-session-store')
    expect(source).not.toMatch(/^import\s*\{[^}]*\bcheckSessionLog\b[^}]*\}\s*from\s*'@deepseek-ai\/dsh-session'/mu)
  })
})
