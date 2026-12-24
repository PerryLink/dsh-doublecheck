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
import type { ContentBlock } from '@deepseek-ai/dsh-llm';
import type { SessionId } from '@deepseek-ai/dsh-session';
import type { SubagentActivationSpec } from '@deepseek-ai/dsh-subagent';
export interface GuardSubagentResult {
    stopReason: string;
    structured?: unknown;
    text?: string;
    finalReply?: string;
    output?: readonly ContentBlock[] | string;
    content?: readonly ContentBlock[];
}
export interface GuardActivationService {
    getProvider?: (name: string) => {
        capabilities?: {
            outputSchema?: boolean;
        };
    } | undefined;
    startActivation?: (spec: SubagentActivationSpec) => Promise<{
        childId: SessionId;
        result: Promise<GuardSubagentResult>;
        dispose(): Promise<void>;
    }>;
}
/**
 * Parse a structured JSON payload from a settled subagent result:
 * uses `result.structured` on DSH 0.3.x, and falls back to extracting a JSON
 * object from the child's final reply text on DSH 0.4.0+.
 */
export declare function parseGuardSubagentJson(result: GuardSubagentResult): unknown;
