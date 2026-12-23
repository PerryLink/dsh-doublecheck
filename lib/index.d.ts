/**
 * dsh-doublecheck package entry: the shared domain model and pure helpers.
 * The installable plugin rows live at the `./grill` and `./guard` subpath
 * exports (see cordis.patch.yml); this root exists for tools, tests, and
 * future modules that need the package's private domain vocabulary.
 *
 * @module dsh-doublecheck
 */
export type { GrilledSpec, GuardIntensity, GuardGate, GuardVerdict } from './events.js';
export * from './domain/stages.js';
export * from './domain/evidence.js';
export * from './domain/vagueness.js';
export * from './domain/vocabulary.js';
export * from './domain/report.js';
export * from './domain/gate.js';
export * from './domain/checklist-guard.js';
export * from './domain/delivery-dossier.js';
export { renderSpecMarkdown } from './grill/index.js';
export { BundledSkillProvider, parseSkillAsset, PROVIDER_NAME } from './grill/provider.js';
export type * from './types.js';
export declare const name = "doublecheck";
export declare function apply(): void;
