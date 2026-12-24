/**
 * Parse a structured JSON payload from a settled subagent result:
 * uses `result.structured` on DSH 0.3.x, and falls back to extracting a JSON
 * object from the child's final reply text on DSH 0.4.0+.
 */
export function parseGuardSubagentJson(result) {
    if (result.structured !== undefined)
        return result.structured;
    let text;
    if (typeof result.text === 'string' && result.text.trim().length > 0) {
        text = result.text;
    }
    else if (typeof result.finalReply === 'string' && result.finalReply.trim().length > 0) {
        text = result.finalReply;
    }
    else if (typeof result.output === 'string' && result.output.trim().length > 0) {
        text = result.output;
    }
    else {
        const blocks = Array.isArray(result.content)
            ? result.content
            : (Array.isArray(result.output) ? result.output : undefined);
        if (blocks !== undefined) {
            const joined = blocks
                .filter((b) => b.type === 'text')
                .map(b => b.text)
                .join('\n')
                .trim();
            if (joined.length > 0)
                text = joined;
        }
    }
    if (text === undefined)
        return undefined;
    const trimmed = text.trim();
    const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(trimmed);
    const candidate = fenced?.[1] !== undefined
        ? fenced[1].trim()
        : (() => {
            const first = trimmed.indexOf('{');
            const last = trimmed.lastIndexOf('}');
            return first !== -1 && last > first ? trimmed.slice(first, last + 1) : trimmed;
        })();
    try {
        return JSON.parse(candidate);
    }
    catch {
        return undefined;
    }
}
