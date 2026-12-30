/**
 * Adversary review: a forked critic subagent audits the delivery against the
 * committed spec.
 *
 * The critic is a one-shot `ctx.subagents` run on the configured provider
 * (default `fork`): the child inherits the parent session's completed-turn
 * prefix, so it sees the `doublecheck_spec` record, the red/green test
 * evidence, and every edit without any extra plumbing. A structured output
 * schema forces the findings shape; `agentOptions.model` routes the critic to
 * `adversaryModel` when one is configured. The critic may read (never mutate)
 * through an explicit tool allowlist.
 *
 * @module dsh-doublecheck/guard/review
 */
import { createUserMessage } from '@deepseek-ai/dsh-llm';
import { PROSE } from "./prose.js";
import { parseGuardSubagentJson } from "./activation.js";
import { buildActivationSpec, hostAgentOptions } from "./activation-compat.js";
import { resolveReviewerPreset } from "./readonly-preset.js";
/**
 * Structured output the critic must satisfy: a findings list whose entries
 * carry a severity, a one-line title, and the supporting detail.
 */
export const REVIEW_OUTPUT_SCHEMA = {
    type: 'object',
    additionalProperties: false,
    required: ['findings'],
    properties: {
        findings: {
            type: 'array',
            items: {
                type: 'object',
                additionalProperties: false,
                required: ['severity', 'title', 'detail'],
                properties: {
                    severity: {
                        type: 'string',
                        enum: ['blocker', 'major', 'minor', 'info'],
                    },
                    title: { type: 'string' },
                    detail: { type: 'string' },
                },
            },
        },
    },
};
/** Injected when the critic found nothing supportable (English contract text). */
export const CLEAN_TEXT = PROSE.en.reviewClean;
/** Severity ranks for a deterministic, blocker-first findings order. */
const SEVERITY_RANK = {
    blocker: 0,
    major: 1,
    minor: 2,
    info: 3,
};
/**
 * Sort findings blocker-first, keeping the critic's original order within a
 * severity. A deterministic order means the most threatening objection leads
 * both the injected prose and the durable record.
 * @param findings - the structured findings as produced by the critic.
 * @returns the same findings, severity-ordered.
 */
export function sortFindings(findings) {
    return [...findings].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
}
/** Render structured findings as the model-facing review text. */
export function renderFindings(findings, prose = PROSE.en, totalCount = findings.length) {
    const lines = [
        prose.reviewFindingsHeader(findings.length),
        '',
    ];
    for (const finding of findings) {
        lines.push(`- [${finding.severity}] ${finding.title}`);
        lines.push(`  ${finding.detail}`);
    }
    if (totalCount > findings.length) {
        lines.push(prose.reviewHeldBack(totalCount - findings.length));
    }
    lines.push('', prose.reviewFindingsFooter);
    return lines.join('\n');
}
const adversaryAuxSlots = new WeakMap();
/**
 * Bind and resolve the DSH 0.4.0+ `AuxiliaryModel.bindSlot` task for
 * `dsh-doublecheck` when no explicit `adversaryModel` is configured. Avoids a
 * static import of `@deepseek-ai/dsh-auxiliary-model` so 0.3.x hosts keep
 * loading cleanly.
 * @param ctx - plugin context carrying optional `auxiliaryModel` service.
 * @param signal - optional abort signal forwarded to `slot.resolve()`.
 * @returns the resolved auxiliary model id (and optional effort) or `undefined`.
 */
export async function resolveAuxiliaryAdversaryModel(ctx, signal) {
    if (ctx === undefined || typeof ctx.get !== 'function')
        return undefined;
    let slot = adversaryAuxSlots.get(ctx);
    if (slot === undefined) {
        const service = ctx.get('auxiliaryModel');
        if (service === null || typeof service !== 'object')
            return undefined;
        const ctor = service.constructor;
        const bindSlot = typeof ctor?.bindSlot === 'function'
            ? ctor.bindSlot.bind(ctor)
            : typeof service.bindSlot === 'function'
                ? service.bindSlot.bind(service)
                : undefined;
        if (bindSlot === undefined) {
            adversaryAuxSlots.set(ctx, null);
            return undefined;
        }
        try {
            slot = bindSlot(ctx, {
                id: 'dsh-doublecheck',
                defaultModel: 'primary',
                defaultEffort: 'inherit',
                label: { en: 'Doublecheck adversary', zh: 'Doublecheck 对抗审查' },
            });
            adversaryAuxSlots.set(ctx, slot);
        }
        catch {
            adversaryAuxSlots.set(ctx, null);
            return undefined;
        }
    }
    if (slot === null || typeof slot.resolve !== 'function')
        return undefined;
    try {
        const selection = await slot.resolve(undefined, signal);
        const model = selection?.route?.model;
        return typeof model === 'string' && model.length > 0 ? model : undefined;
    }
    catch {
        return undefined;
    }
}
/**
 * Run one adversary review for the given agent and settle it to an
 * injectable outcome. Failures of the review mechanism itself (provider
 * missing, run aborted, model failure) settle as `unavailable` with an
 * honest notice instead of blocking the turn boundary on a broken critic.
 * @param ctx - plugin context carrying the subagents seam.
 * @param config - the adversary knobs.
 * @param agent - the reviewed agent; its session seeds the forked critic.
 * @param turnSignal - the turn's abort signal; cancelling the turn cancels
 * the review instead of letting it run out the timeout.
 * @returns the settled review outcome.
 */
export async function runAdversaryReview(ctx, config, agent, turnSignal) {
    const prose = PROSE[config.language];
    const subagents = ctx.get('subagents');
    if (subagents === undefined) {
        ctx.logger.warn('dsh-doublecheck: adversary review skipped: the ctx.subagents seam is not mounted');
        return { verdict: 'unavailable', findings: [], text: prose.reviewUnavailableSeam };
    }
    const timeout = AbortSignal.timeout(config.adversaryTimeoutMs);
    const fiberSignal = ctx.fiber?.signal;
    const signals = [timeout];
    if (turnSignal !== undefined)
        signals.push(turnSignal);
    if (fiberSignal instanceof AbortSignal)
        signals.push(fiberSignal);
    const scoped = signals.length === 1 ? undefined : new AbortController();
    const listeners = [];
    if (scoped !== undefined) {
        for (const s of signals) {
            if (s.aborted) {
                scoped.abort(s.reason);
                break;
            }
            const onAbort = () => scoped.abort(s.reason);
            s.addEventListener('abort', onAbort, { once: true });
            listeners.push([s, onAbort]);
        }
    }
    const signal = scoped !== undefined ? scoped.signal : timeout;
    try {
        let run;
        try {
            const activation = subagents;
            const providerCapabilities = typeof activation.getProvider === 'function'
                ? activation.getProvider(config.adversaryProvider)?.capabilities
                : undefined;
            const useStructuredOutput = providerCapabilities?.outputSchema !== false;
            const taskText = useStructuredOutput
                ? prose.criticTask
                : `${prose.criticTask}\n\nRespond ONLY with a single JSON object matching { "findings": [...] } (no surrounding prose).`;
            const effectiveModel = config.adversaryModel ?? (await resolveAuxiliaryAdversaryModel(ctx, signal)) ?? null;
            const agentOptions = hostAgentOptions(effectiveModel, config.adversaryReasoningEffort);
            if (typeof activation.startActivation === 'function') {
                const preset = await resolveReviewerPreset(ctx, config.adversaryPreset);
                if (preset === undefined) {
                    return { verdict: 'unavailable', findings: [], text: prose.reviewUnavailableFailed('this host uses subagents.startActivation and no read-only Agent Preset is available; set adversaryPreset to an explicit read-only Agent Preset') };
                }
                const started = await activation.startActivation(buildActivationSpec({
                    provider: config.adversaryProvider,
                    label: 'doublecheck-adversary',
                    prompt: [{ type: 'text', text: taskText }],
                    parent: agent,
                    ...useStructuredOutput ? { outputSchema: REVIEW_OUTPUT_SCHEMA } : {},
                    agentPreset: preset,
                    ...agentOptions === undefined ? {} : { agentOptions },
                    signal,
                    delivery: 'caller',
                }));
                run = started;
            }
            else {
                const legacy = subagents;
                run = await legacy.start(config.adversaryProvider, {
                    label: 'doublecheck-adversary',
                    prompt: [{ type: 'text', text: taskText }],
                    parent: agent,
                    signal,
                    ...agentOptions === undefined ? {} : { agentOptions },
                    ...useStructuredOutput ? { outputSchema: REVIEW_OUTPUT_SCHEMA } : {},
                    toolFilter: { allow: config.adversaryTools },
                });
            }
        }
        catch (error) {
            // Provider absence, capability rejection, or a child that could not be
            // composed: the review itself never ran, and the notice says so.
            return { verdict: 'unavailable', findings: [], text: prose.reviewUnavailableFailed(String(error)) };
        }
        try {
            const result = await settleResult(run, signal, prose, config.adversaryMaxFindings);
            return result;
        }
        finally {
            await run.dispose();
        }
    }
    finally {
        for (const [s, fn] of listeners)
            s.removeEventListener('abort', fn);
    }
}
/** Await one critic run; a rejection settles as an honest unavailable notice. */
async function settleResult(run, signal, prose, maxFindings) {
    let result;
    try {
        result = await run.result;
    }
    catch (error) {
        if (signal.aborted) {
            return { verdict: 'unavailable', findings: [], text: prose.reviewUnavailableStopped('aborted') };
        }
        // A broken critic must not throw into the turn-stopping chain.
        return { verdict: 'unavailable', findings: [], text: prose.reviewUnavailableFailed(String(error)) };
    }
    if (result.stopReason !== 'completed') {
        return {
            verdict: 'unavailable',
            findings: [],
            text: prose.reviewUnavailableStopped(result.stopReason),
        };
    }
    // DSH 0.3.x populates `result.structured`; DSH 0.4.0+ removed subagent
    // structured output so callers parse JSON from the child's final reply.
    const structured = parseGuardSubagentJson(result);
    const raw = structured?.findings;
    if (!Array.isArray(raw)) {
        return { verdict: 'unavailable', findings: [], text: outputText(result.output, prose.reviewUnavailableNoFindings) };
    }
    const findings = sortFindings(raw).slice(0, maxFindings);
    if (findings.length === 0)
        return { verdict: 'clean', findings: [], text: prose.reviewClean };
    return { verdict: 'findings', findings, text: renderFindings(findings, prose, raw.length) };
}
/** Join a result's content blocks, with a fallback line when they are empty. */
function outputText(content, fallback) {
    const parts = [];
    for (const block of content) {
        if (block.type === 'text')
            parts.push(block.text);
    }
    const text = parts.join('\n').trim();
    return text.length > 0 ? text : fallback;
}
/**
 * The injected review message: model-facing prose with the structured
 * findings riding the durable `doublecheck-review` message source, so the
 * doublecheck report can fold the record without re-parsing the prose.
 * @param outcome - the settled review outcome.
 * @returns the injection-ready user message.
 */
export function reviewInjection(outcome) {
    const source = {
        kind: 'doublecheck-review',
        verdict: outcome.verdict,
        findings: outcome.findings,
    };
    return createUserMessage({
        content: [{ type: 'text', text: outcome.text }],
        source,
    });
}
