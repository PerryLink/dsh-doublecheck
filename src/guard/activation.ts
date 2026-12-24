/**
 * The `subagents.startActivation` surface the guard calls, declared at the
 * installed host line's own spec type. On 0.2.2-rc.3 that spec is flat; the
 * older lines nest the task under `request`, which is why every call goes
 * through {@link buildActivationSpec} rather than an inline literal. The
 * pre-0.2.1 `start(provider, request)` seam is feature-detected at the call
 * site instead of being declared here.
 *
 * @module dsh-doublecheck/guard/activation
 */
import type { ContentBlock } from '@deepseek-ai/dsh-llm'
import type { SessionId } from '@deepseek-ai/dsh-session'
import type { SubagentActivationSpec } from '@deepseek-ai/dsh-subagent'

export interface GuardSubagentResult {
  stopReason: string
  structured?: unknown
  text?: string
  finalReply?: string
  output?: readonly ContentBlock[] | string
  content?: readonly ContentBlock[]
}

export interface GuardActivationService {
  getProvider?: (name: string) => { capabilities?: { outputSchema?: boolean } } | undefined
  startActivation?: (spec: SubagentActivationSpec) => Promise<{
    childId: SessionId
    result: Promise<GuardSubagentResult>
    dispose(): Promise<void>
  }>
}

/**
 * Parse a structured JSON payload from a settled subagent result:
 * uses `result.structured` on DSH 0.3.x, and falls back to extracting a JSON
 * object from the child's final reply text on DSH 0.4.0+.
 */
export function parseGuardSubagentJson(result: GuardSubagentResult): unknown {
  if (result.structured !== undefined) return result.structured
  let text: string | undefined
  if (typeof result.text === 'string' && result.text.trim().length > 0) {
    text = result.text
  } else if (typeof result.finalReply === 'string' && result.finalReply.trim().length > 0) {
    text = result.finalReply
  } else if (typeof result.output === 'string' && result.output.trim().length > 0) {
    text = result.output
  } else {
    const blocks = Array.isArray(result.content)
      ? result.content
      : (Array.isArray(result.output) ? result.output : undefined)
    if (blocks !== undefined) {
      const joined = blocks
        .filter((b): b is Extract<ContentBlock, { type: 'text' }> => b.type === 'text')
        .map(b => b.text)
        .join('\n')
        .trim()
      if (joined.length > 0) text = joined
    }
  }
  if (text === undefined) return undefined
  const trimmed = text.trim()
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed)
  const candidate = fenced?.[1] !== undefined
    ? fenced[1].trim()
    : (() => {
        const first = trimmed.indexOf('{')
        const last = trimmed.lastIndexOf('}')
        return first !== -1 && last > first ? trimmed.slice(first, last + 1) : trimmed
      })()
  try {
    return JSON.parse(candidate)
  } catch {
    return undefined
  }
}
