/** The stable id a reviewer uses when no explicit preset is configured. */
export const READONLY_PRESET_ID = 'dsh-doublecheck-readonly';
/** The declaration registered with the host's agent-preset registry. */
export const READONLY_PRESET = Object.freeze({
    id: READONLY_PRESET_ID,
    name: 'Doublecheck read-only reviewer',
    description: 'Read-only tool surface (read/glob/grep) for dsh-doublecheck gate and adversary reviewers.',
    plugins: [
        {
            id: 'tool-fs',
            name: '@deepseek-ai/dsh-tool-fs',
            config: { read: true, readImage: false, write: false, edit: false, applyPatch: false },
        },
        {
            id: 'tool-fs-search',
            name: '@deepseek-ai/dsh-tool-fs-search',
            config: { sampleOverCapGlobResults: false },
        },
    ],
});
/**
 * Register the read-only preset when the registry supports registration.
 * @param registry - the optional `ctx.agentPresets` service.
 * @returns the registration promise, or undefined when unavailable.
 */
export function registerReadonlyPreset(registry) {
    const service = registry;
    if (service === undefined || typeof service.register !== 'function')
        return undefined;
    return service.register(READONLY_PRESET);
}
/**
 * Use the configured preset when present, otherwise the bundled read-only one
 * if the host actually exposes it and it is not broken.
 * @param ctx - plugin context.
 * @param configured - explicit reviewer preset from config, when any.
 * @returns the preset id to pass to startActivation, or undefined.
 */
export async function resolveReviewerPreset(ctx, configured) {
    if (configured !== undefined)
        return configured;
    const registry = ctx.get('agentPresets');
    if (registry === undefined || typeof registry.resolve !== 'function')
        return undefined;
    try {
        const preset = await registry.resolve(READONLY_PRESET_ID);
        return preset.broken === undefined ? preset.id : undefined;
    }
    catch {
        return undefined;
    }
}
