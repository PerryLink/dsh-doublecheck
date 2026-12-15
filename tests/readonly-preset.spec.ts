import { describe, expect, it, vi } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import {
  READONLY_PRESET,
  READONLY_PRESET_ID,
  registerReadonlyPreset,
  resolveReviewerPreset,
} from '../src/guard/readonly-preset.ts'

describe('bundled read-only reviewer preset', () => {
  it('declares read-only file tools only (no write/edit/patch/shell)', () => {
    expect(READONLY_PRESET.id).toBe(READONLY_PRESET_ID)
    const fsRow = READONLY_PRESET.plugins.find((row) => row.name === '@deepseek-ai/dsh-tool-fs')
    expect(fsRow?.config).toMatchObject({ read: true, write: false, edit: false, applyPatch: false })
    expect(READONLY_PRESET.plugins.some((row) => row.name === '@deepseek-ai/dsh-tool-fs-search')).toBe(true)
    expect(READONLY_PRESET.plugins.some((row) => /bash|pwsh|terminal|shell/.test(row.name))).toBe(false)
  })

  it('registers through the optional registry seam and tolerates its absence', async () => {
    const register = vi.fn(async () => async () => {})
    const registration = registerReadonlyPreset({ register })
    await registration
    expect(register).toHaveBeenCalledWith(READONLY_PRESET)
    expect(registerReadonlyPreset(undefined)).toBeUndefined()
    expect(registerReadonlyPreset({})).toBeUndefined()
  })

  it('resolves the default preset only when it exists and is not broken', async () => {
    const ctxWith = (registry: unknown) => ({ get: (name: string) => name === 'agentPresets' ? registry : undefined } as unknown as Context)
    const explicit = await resolveReviewerPreset(ctxWith(undefined), 'my-preset')
    expect(explicit).toBe('my-preset')
    expect(await resolveReviewerPreset(ctxWith(undefined), undefined)).toBeUndefined()
    expect(await resolveReviewerPreset(ctxWith({ resolve: async (id?: string) => ({ id: id ?? '' }) }), undefined)).toBe(READONLY_PRESET_ID)
    expect(await resolveReviewerPreset(ctxWith({ resolve: async (id?: string) => ({ id: id ?? '', broken: 'missing plugin' }) }), undefined)).toBeUndefined()
    expect(await resolveReviewerPreset(ctxWith({ resolve: async () => { throw new Error('not-found') } }), undefined)).toBeUndefined()
  })
})
