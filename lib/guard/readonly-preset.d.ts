/**
 * The read-only Agent Preset this package offers to its fork reviewers.
 *
 * On DSH 0.3 the reviewer subagent is composed through
 * `subagents.startActivation`, which has no per-run `toolFilter`; the Agent
 * Preset owns the tool surface instead. The host ships no read-only preset of
 * its own, so the guard registers this small preset when the profile exposes
 * the `agentPresets` service. It exposes only file reads and search, never
 * write/edit/apply_patch or a shell. A deployment can still set an explicit
 * preset in config, which always wins over this default.
 *
 * @module dsh-doublecheck/guard/readonly-preset
 */
import type { Context } from '@deepseek-ai/cordis';
/** The stable id a reviewer uses when no explicit preset is configured. */
export declare const READONLY_PRESET_ID = "dsh-doublecheck-readonly";
/** The declaration registered with the host's agent-preset registry. */
export declare const READONLY_PRESET: Readonly<{
    id: "dsh-doublecheck-readonly";
    name: "Doublecheck read-only reviewer";
    description: "Read-only tool surface (read/glob/grep) for dsh-doublecheck gate and adversary reviewers.";
    plugins: ({
        id: string;
        name: string;
        config: {
            read: boolean;
            readImage: boolean;
            write: boolean;
            edit: boolean;
            applyPatch: boolean;
            sampleOverCapGlobResults?: undefined;
        };
    } | {
        id: string;
        name: string;
        config: {
            sampleOverCapGlobResults: boolean;
            read?: undefined;
            readImage?: undefined;
            write?: undefined;
            edit?: undefined;
            applyPatch?: undefined;
        };
    })[];
}>;
/** The weak preset-registry surface this package registers against. */
export interface AgentPresetRegistrySeam {
    register?(definition: unknown): Promise<() => Promise<void>>;
    resolve?(id?: string): Promise<{
        id: string;
        broken?: string;
    }>;
}
/**
 * Register the read-only preset when the registry supports registration.
 * @param registry - the optional `ctx.agentPresets` service.
 * @returns the registration promise, or undefined when unavailable.
 */
export declare function registerReadonlyPreset(registry: unknown): Promise<() => Promise<void>> | undefined;
/**
 * Use the configured preset when present, otherwise the bundled read-only one
 * if the host actually exposes it and it is not broken.
 * @param ctx - plugin context.
 * @param configured - explicit reviewer preset from config, when any.
 * @returns the preset id to pass to startActivation, or undefined.
 */
export declare function resolveReviewerPreset(ctx: Context, configured: string | undefined): Promise<string | undefined>;
