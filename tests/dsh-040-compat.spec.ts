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

describe('DSH 0.4.0 auxiliary Auto-review model via AuxiliaryModel.bindSlot', () => {
  it('binds a slot via AuxiliaryModel.bindSlot and awaits slot.resolve() once per context', async () => {
    let bindCalls = 0
    let resolveCalls = 0
    class FakeAuxiliaryModel {
      static bindSlot(_ctx: Context, task: { id: string; defaultModel: string }) {
        bindCalls += 1
        expect(task.id).toBe('dsh-doublecheck')
        expect(task.defaultModel).toBe('primary')
        return {
          async resolve() {
            resolveCalls += 1
            return {
              route: { provider: 'deepseek', model: 'deepseek-chat' },
              requestedEffort: 'inherit',
              configure: () => undefined,
            }
          },
        }
      }
    }
    const service = new FakeAuxiliaryModel()
    const ctx = {
      get: (name: string) => (name === 'auxiliaryModel' ? service : undefined),
    } as unknown as Context

    expect(await resolveAuxiliaryAdversaryModel(ctx)).toBe('deepseek-chat')
    expect(await resolveAuxiliaryAdversaryModel(ctx)).toBe('deepseek-chat')
    expect(bindCalls).toBe(1)
    expect(resolveCalls).toBe(2)
  })

  it('returns undefined gracefully on 0.3.x hosts without auxiliaryModel', async () => {
    const ctx = { get: () => undefined } as unknown as Context
    expect(await resolveAuxiliaryAdversaryModel(ctx)).toBeUndefined()
  })

  it('returns undefined gracefully when slot.resolve rejects', async () => {
    class FailingAuxiliaryModel {
      static bindSlot() {
        return {
          async resolve() {
            throw new Error('no auxiliary model configured')
          },
        }
      }
    }
    const service = new FailingAuxiliaryModel()
    const ctx = {
      get: (name: string) => (name === 'auxiliaryModel' ? service : undefined),
    } as unknown as Context
    expect(await resolveAuxiliaryAdversaryModel(ctx)).toBeUndefined()
  })
})
