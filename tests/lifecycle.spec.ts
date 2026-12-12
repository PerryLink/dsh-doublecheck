/**
 * Lifecycle and export-contract suite: the HMR-safety test (dispose the
 * contributing fiber of each plugin row, re-query the authoritative tool,
 * skill, and command registries), the default-export guard (module namespace
 * + Loader unwrap round-trip) for all three plugin modules, and the
 * Schema-level invalid-config negatives (the Loader-facing validation the
 * apply-level fail-loud tests do not exercise).
 * @module dsh-doublecheck/test/lifecycle.spec
 */

import { Context, type Fiber } from '@deepseek-ai/cordis'
import CommandRuntime from '@deepseek-ai/dsh-commands'
import { checkSessionLog, SessionId, type Session } from '@deepseek-ai/dsh-session'
import { ArraySessionData } from '@deepseek-ai/dsh-session-data'
import SessionStore from '@deepseek-ai/dsh-session-store'
import SkillRegistry from '@deepseek-ai/dsh-skill'
import SessionProjectionRegistry from '@deepseek-ai/dsh-session-projection'
import { MemorySessionDataService } from '@deepseek-ai/dsh-agent-loop-testkit'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import ToolRuntime from '@deepseek-ai/dsh-tools'
import * as NativeToolRegistry from '@deepseek-ai/dsh-tool-registry-native'
import Loader from '@deepseek-ai/cordis-plugin-loader'
import { describe, expect, it } from 'vitest'
import * as grillModule from '../src/grill/index.ts'
import * as guardModule from '../src/guard/index.ts'
import * as invariantModule from '../src/invariant.ts'
import { PROVIDER_NAME } from '../src/grill/provider.ts'

function makeAgent(session: Session) {
  return {
    id: session.id,
    options: { provider: 'deepseek', model: 'demo-model' },
    session,
    inbox: {},
    status: 'idle',
    ctx: new Context(),
    cancel: () => undefined,
    whenIdle: async () => undefined,
    runMaintenance: async (task: (signal: AbortSignal) => Promise<unknown>) => task(new AbortController().signal),
    send: () => undefined,
    followup: () => undefined,
    steer: () => undefined,
    inject: () => undefined,
  }
}

/** Create a live session from array data (the host `ctx.sessions.create` was removed). */
function createLiveSession(ctx: Context, id: SessionId): Session {
  const data = new ArraySessionData(checkSessionLog(id, undefined, undefined, undefined, 'snapshot'))
  const session = ctx.sessions.prepare(data, { mode: 'create' })
  ctx.effect(function* () {
    yield ctx.sessions.enter(session)
    ctx.sessions.announce(session)
  }, 'test: createLiveSession')
  return session
}

/** Mount the grill row over real skill/tool registries and return its fiber. */
async function mountGrill(): Promise<{ ctx: Context; fiber: Fiber }> {
  const ctx = new Context()
  // 0.3: the registry injects sessionData; mount the provider first.
  await ctx.plugin(MemorySessionDataService)
  await ctx.plugin(SessionProjectionRegistry)
  await ctx.plugin(SystemPrompt)
  await ctx.plugin(SkillRegistry)
  await ctx.plugin(ToolRuntime)
  await ctx.plugin(NativeToolRegistry)
  const fiber = await ctx.plugin(grillModule)
  return { ctx, fiber }
}

/** Mount the guard row over real session/tool/command registries and return its fiber. */
async function mountGuard(): Promise<{ ctx: Context; session: Session; fiber: Fiber }> {
  const ctx = new Context()
  await ctx.plugin(SessionStore)
  const session = createLiveSession(ctx, SessionId('dsh-doublecheck-lifecycle'))
  ctx.provide('systemPrompt', { tools: () => () => undefined, section: () => () => undefined } as never)
  await ctx.plugin(ToolRuntime)
  await ctx.plugin(NativeToolRegistry)
  await ctx.plugin(CommandRuntime)
  const fiber = await ctx.plugin(guardModule)
  return { ctx, session, fiber }
}

const GRILL_TOOLS = ['doublecheck_skills', 'doublecheck_spec', 'doublecheck_report']

// ---------------------------------------------------------------------------
// C2: each plugin module must survive Loader unwrapping (no default export)
// ---------------------------------------------------------------------------

describe('export contract', () => {
  it('grill carries no default export and unwrap round-trips the namespace', () => {
    expect('default' in grillModule).toBe(false)
    const unwrapped = Object.create(Loader.prototype).unwrapExports(grillModule)
    expect(unwrapped).toBe(grillModule)
    expect(unwrapped.name).toBe('doublecheck-grill')
    expect(unwrapped.inject).toEqual(['skills', 'tools'])
    expect(unwrapped.Config).not.toBeUndefined()
    expect(typeof unwrapped.apply).toBe('function')
  })

  it('guard carries no default export and unwrap round-trips the namespace', () => {
    expect('default' in guardModule).toBe(false)
    const unwrapped = Object.create(Loader.prototype).unwrapExports(guardModule)
    expect(unwrapped).toBe(guardModule)
    expect(unwrapped.name).toBe('doublecheck-guard')
    expect(unwrapped.inject).toEqual(['commands'])
    expect(unwrapped.Config).not.toBeUndefined()
    expect(typeof unwrapped.apply).toBe('function')
  })

  it('invariant carries no default export and unwrap round-trips the namespace', () => {
    expect('default' in invariantModule).toBe(false)
    const unwrapped = Object.create(Loader.prototype).unwrapExports(invariantModule)
    expect(unwrapped).toBe(invariantModule)
    expect(unwrapped.name).toBe('dsh-doublecheck-invariant')
    expect(unwrapped.inject).toEqual(['invariants'])
    expect(typeof unwrapped.apply).toBe('function')
  })
})

// ---------------------------------------------------------------------------
// C1: disposing each contributing fiber removes its registry contributions
// ---------------------------------------------------------------------------

describe('fiber disposal', () => {
  it('grill: removes its three tools and the bundled skill provider', async () => {
    const { ctx, fiber } = await mountGrill()
    try {
      for (const name of GRILL_TOOLS) {
        expect(ctx.tools.get(name)).toBeDefined()
      }
      const before = await ctx.skills.list({})
      expect(before.filter(skill => skill.provider === PROVIDER_NAME)).toHaveLength(4)

      await fiber.dispose()

      for (const name of GRILL_TOOLS) {
        expect(ctx.tools.get(name)).toBeUndefined()
      }
      const after = await ctx.skills.list({})
      expect(after.filter(skill => skill.provider === PROVIDER_NAME)).toHaveLength(0)
    } finally {
      await ctx.fiber.dispose()
    }
  })

  it('guard: removes the /doublecheck and /gate commands', async () => {
    const { ctx, session, fiber } = await mountGuard()
    try {
      const agent = makeAgent(session)
      expect(ctx.commands.list(agent).find(entry => entry.name === 'doublecheck')).toBeDefined()
      expect(ctx.commands.list(agent).find(entry => entry.name === 'gate')).toBeDefined()

      await fiber.dispose()

      expect(ctx.commands.list(agent).find(entry => entry.name === 'doublecheck')).toBeUndefined()
      expect(ctx.commands.list(agent).find(entry => entry.name === 'gate')).toBeUndefined()
    } finally {
      await ctx.fiber.dispose()
    }
  })
})

// ---------------------------------------------------------------------------
// HMR regression: the inline invariant companion must unregister on dispose —
// the host registry binds its own effect to the service context and throws on
// a duplicate package name, so the returned disposer is the only clean path
// ---------------------------------------------------------------------------

describe('invariant companion disposal', () => {
  /** A duplicate-strict stand-in for the host invariant registry. */
  function fakeInvariantRegistry() {
    const registrations = new Set<string>()
    return {
      registrations,
      register(packageName: string, _installer: unknown): () => void {
        if (registrations.has(packageName)) throw new Error(`package "${packageName}" is already registered`)
        registrations.add(packageName)
        return () => { registrations.delete(packageName) }
      },
    }
  }

  /** Wait out the secondary inject scope's asynchronous activation. */
  async function untilSettled(expectation: () => boolean): Promise<void> {
    for (let i = 0; i < 50 && !expectation(); i++) {
      await new Promise(resolve => setTimeout(resolve, 0))
    }
  }

  it('guard: unregisters the invariant companion on dispose and re-registers cleanly on remount', async () => {
    const registry = fakeInvariantRegistry()
    const ctx = new Context()
    try {
      await ctx.plugin(SessionStore)
      ctx.provide('systemPrompt', { tools: () => () => undefined, section: () => () => undefined } as never)
      await ctx.plugin(ToolRuntime)
      await ctx.plugin(NativeToolRegistry)
      await ctx.plugin(CommandRuntime)
      ctx.provide('invariants', registry as never)
      const fiber = await ctx.plugin(guardModule)
      await untilSettled(() => registry.registrations.has('dsh-doublecheck'))
      expect(registry.registrations.has('dsh-doublecheck')).toBe(true)

      await fiber.dispose()
      expect(registry.registrations.has('dsh-doublecheck')).toBe(false)

      // A remount (config hot-reload) must not trip the duplicate guard.
      const remounted = await ctx.plugin(guardModule)
      await untilSettled(() => registry.registrations.has('dsh-doublecheck'))
      expect(registry.registrations.has('dsh-doublecheck')).toBe(true)
      await remounted.dispose()
      expect(registry.registrations.has('dsh-doublecheck')).toBe(false)
    } finally {
      await ctx.fiber.dispose()
    }
  })
})

// ---------------------------------------------------------------------------
// U4: the Schemastery schema rejects invalid config before apply ever runs
// ---------------------------------------------------------------------------

describe('Config schema negatives', () => {
  it('grill rejects an unknown verifyMode and empty file names', () => {
    expect(() => grillModule.Config({ verifyMode: 'sometimes' as 'all' })).toThrow()
    expect(() => grillModule.Config({ specFile: '' })).toThrow()
  })

  it('guard rejects unknown intensity and language values', () => {
    expect(() => guardModule.Config({ intensity: 'sometimes' as 'remind' })).toThrow()
    expect(() => guardModule.Config({ language: 'fr' as 'en' })).toThrow()
  })
})
