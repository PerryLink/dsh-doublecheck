import { describe, expect, it } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import { parseGuardSubagentJson } from '../src/guard/activation.ts'
import { resolveAuxiliaryAdversaryModel } from '../src/guard/review.ts'

describe('DSH 0.4.0 subagent final-reply JSON parsing', () => {
  it('prefers result.structured on DSH 0.3.x hosts', () => {
    const parsed = parseGuardSubagentJson({
      stopReason: 'completed',
      structured: { findings: [{ severity: 'major', title: 'from structured', detail: 'ok' }] },
      text: '{"findings":[]}',
    })
    expect(parsed).toEqual({
      findings: [{ severity: 'major', title: 'from structured', detail: 'ok' }],
    })
  })

  it('parses raw JSON from result.text on DSH 0.4.0+ hosts', () => {
    const parsed = parseGuardSubagentJson({
      stopReason: 'completed',
      text: '{"findings":[{"severity":"blocker","title":"missing test","detail":"add test"}]}',
    })
    expect(parsed).toEqual({
      findings: [{ severity: 'blocker', title: 'missing test', detail: 'add test' }],
    })
  })

  it('extracts fenced JSON from result.finalReply', () => {
    const parsed = parseGuardSubagentJson({
      stopReason: 'completed',
      finalReply: 'Review complete:\n```json\n{"findings":[]}\n```',
    })
    expect(parsed).toEqual({ findings: [] })
  })

  it('extracts JSON from ContentBlock[] in result.output', () => {
    const parsed = parseGuardSubagentJson({
      stopReason: 'completed',
      output: [{ type: 'text', text: '{"findings":[]}' }],
    })
    expect(parsed).toEqual({ findings: [] })
  })

  it('returns undefined when no valid JSON is present', () => {
    expect(parseGuardSubagentJson({ stopReason: 'completed', text: 'looks fine to me' })).toBeUndefined()
    expect(parseGuardSubagentJson({ stopReason: 'completed' })).toBeUndefined()
  })
})

describe('DSH 0.4.0 auxiliary Auto-review model probing', () => {
  it('resolves model from singular ctx.get("auxiliaryModel") (real DSH 0.4.0-alpha.1 service key)', () => {
    const ctx = {
      get: (name: string) => name === 'auxiliaryModel'
        ? { resolve: (key: string) => key === 'autoReview' ? { provider: 'deepseek', model: 'deepseek-chat' } : undefined }
        : undefined,
    } as unknown as Context
    expect(resolveAuxiliaryAdversaryModel(ctx)).toBe('deepseek-chat')
  })

  it('resolves model from ctx.get("auxiliaryModels").resolve("autoReview")', () => {
    const ctx = {
      get: (name: string) => name === 'auxiliaryModels'
        ? { resolve: (key: string) => key === 'autoReview' ? { provider: 'deepseek', model: 'deepseek-chat' } : undefined }
        : undefined,
    } as unknown as Context
    expect(resolveAuxiliaryAdversaryModel(ctx)).toBe('deepseek-chat')
  })

  it('resolves model from ctx.get("llm").auxiliary.autoReview fallback', () => {
    const ctx = {
      get: (name: string) => name === 'llm'
        ? { auxiliary: { autoReview: { model: 'fast-critic' } } }
        : undefined,
    } as unknown as Context
    expect(resolveAuxiliaryAdversaryModel(ctx)).toBe('fast-critic')
  })

  it('returns undefined on 0.3.x hosts without auxiliary model services', () => {
    const ctx = { get: () => undefined } as unknown as Context
    expect(resolveAuxiliaryAdversaryModel(ctx)).toBeUndefined()
  })
})
