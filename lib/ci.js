#!/usr/bin/env node
/**
 * Headless gate-report CLI for CI (`doublecheck-gate`).
 *
 * Consumes a serialized {@link GateState} (the JSON the gate settles and
 * writes next to `gate-report.md`) and emits a machine-readable report for a
 * GH Actions PR comment or status check. It does NOT re-run the four-phase
 * gate — it only serializes the already-settled state — so the gate runner
 * and the evidence folds stay exactly as they are.
 *
 * Optionally writes a redaction-safe `DeliveryDossier / REP v1` JSON file
 * when `--dossier-out <file>` is supplied.
 *
 * Usage:
 *   doublecheck-gate --format json --input gate-report.json
 *   doublecheck-gate --format sarif < gate-report.json
 *   doublecheck-gate --format json --input gate-report.json --dossier-out dossier.json
 *
 * Exit code: 0 = deliverable, 1 = rework, 2 = usage/parse error.
 *
 * @module dsh-doublecheck/ci
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DEFAULT_MAX_ATTEMPTS, buildDeliveryDossierFromGateState, renderDeliveryDossierMarkdown, validateDeliveryDossier, } from "./domain/delivery-dossier.js";
import { renderGateReportJson, renderGateReportSarif } from "./domain/gate.js";
const USAGE = 'usage: doublecheck-gate [--format json|sarif] [--input <file>] [--dossier-out <file>] [--dossier-md-out <file>] [--dossier-id <id>]';
/** Parse CLI arguments into `{ format, input, dossierOut, dossierMdOut, dossierId, help }`. */
function parseArgs(argv) {
    let format = 'json';
    let input = null;
    let dossierOut = null;
    let dossierMdOut = null;
    let dossierId = null;
    for (let index = 0; index < argv.length; index += 1) {
        const arg = argv[index];
        if (arg === '--format' || arg === '-f') {
            const next = argv[index + 1];
            if (next !== 'json' && next !== 'sarif')
                throw new Error(`--format must be json or sarif, got ${JSON.stringify(next)}`);
            format = next;
            index += 1;
        }
        else if (arg === '--input' || arg === '-i') {
            input = argv[index + 1] ?? null;
            if (input === null)
                throw new Error('--input requires a file path');
            index += 1;
        }
        else if (arg === '--dossier-out') {
            dossierOut = argv[index + 1] ?? null;
            if (dossierOut === null)
                throw new Error('--dossier-out requires a file path');
            index += 1;
        }
        else if (arg === '--dossier-md-out') {
            dossierMdOut = argv[index + 1] ?? null;
            if (dossierMdOut === null)
                throw new Error('--dossier-md-out requires a file path');
            index += 1;
        }
        else if (arg === '--dossier-id') {
            dossierId = argv[index + 1] ?? null;
            if (dossierId === null)
                throw new Error('--dossier-id requires an identifier');
            index += 1;
        }
        else if (arg === '--help' || arg === '-h') {
            return { format, input, dossierOut, dossierMdOut, dossierId, help: true };
        }
        else if (!arg.startsWith('-')) {
            input = arg;
        }
        else {
            throw new Error(`unknown argument ${JSON.stringify(arg)}`);
        }
    }
    return { format, input, dossierOut, dossierMdOut, dossierId, help: false };
}
/** Read the gate-state JSON from the input file or stdin (fd 0). */
function readState(input) {
    const raw = input !== null ? readFileSync(input, 'utf8') : readFileSync(0, 'utf8');
    return JSON.parse(raw);
}
/** Export a validated DeliveryDossier / REP v1 JSON and/or Markdown derived from the settled gate state. */
function writeDossier(state, dossierOut, dossierMdOut, dossierId) {
    const safeId = dossierId ?? `dossier-ci-${createHash('sha256').update(state.at || 'ci', 'utf8').digest('hex').slice(0, 12)}`;
    const contractSha256 = `sha256:${createHash('sha256').update(renderGateReportJson(state), 'utf8').digest('hex')}`;
    const dossier = buildDeliveryDossierFromGateState({
        dossierId: safeId,
        gateState: state,
        acceptanceContract: {
            contractId: 'doublecheck-ci-gate',
            contractSha256,
            anchorSource: 'native_session_log',
            anchorRef: 'ci:gate-report',
            maxAttempts: DEFAULT_MAX_ATTEMPTS,
            wallClockTimeoutMs: 60_000,
            failHashCircuitBreaker: true,
        },
        attemptCount: 1,
        elapsedMs: 0,
    });
    const validation = validateDeliveryDossier(dossier);
    if (!validation.ok) {
        throw new Error(`generated DeliveryDossier failed validation: ${validation.errors.join('; ')}`);
    }
    if (dossierOut !== null) {
        mkdirSync(dirname(dossierOut), { recursive: true });
        writeFileSync(dossierOut, `${JSON.stringify(dossier, null, 2)}\n`, 'utf8');
    }
    if (dossierMdOut !== null) {
        mkdirSync(dirname(dossierMdOut), { recursive: true });
        writeFileSync(dossierMdOut, renderDeliveryDossierMarkdown(dossier), 'utf8');
    }
}
/** Render and print the report, returning the process exit code. */
function main(argv) {
    let format;
    let input;
    let dossierOut;
    let dossierMdOut;
    let dossierId;
    try {
        let help;
        ({ format, input, dossierOut, dossierMdOut, dossierId, help } = parseArgs(argv));
        if (help) {
            process.stdout.write(`${USAGE}\n`);
            return 0;
        }
        const state = readState(input);
        if (dossierOut !== null || dossierMdOut !== null) {
            writeDossier(state, dossierOut, dossierMdOut, dossierId);
        }
        process.stdout.write((format === 'sarif' ? renderGateReportSarif : renderGateReportJson)(state) + '\n');
        return state.verdict === 'rework' ? 1 : 0;
    }
    catch (error) {
        process.stderr.write(`doublecheck-gate: ${error instanceof Error ? error.message : String(error)}\n`);
        return 2;
    }
}
process.exitCode = main(process.argv.slice(2));
