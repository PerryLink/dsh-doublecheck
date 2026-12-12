/**
 * The `/doublecheck` session command: inspect and steer the discipline gates
 * from the conversation.
 *
 * - `status` — effective switch, configured modules, and the folded stage
 *   facts (spec committed, red/green color, review on record).
 * - `report` — folds the delivery report on the spot from the same durable
 *   evidence the `doublecheck_report` tool reads (no verification workflow:
 *   the report tool owns that path).
 * - `on` / `off` — writes the durable `doublecheck/state` override (the fold
 *   survives restarts, resumes, and forks — replay IS the state) and injects
 *   a model-visible switch notice (`user/message`, plugin source).
 *
 * @module dsh-doublecheck/guard/command
 */
import type { CommandInvocation, CommandResult } from '@deepseek-ai/dsh-commands';
import type { Session, SessionEvent } from '@deepseek-ai/dsh-session';
import type { TestRunDetection } from '../domain/evidence.js';
import type { Config, Snapshot } from './index.js';
/**
 * Whether this host's `Session.append` stamps the `ignorable` envelope marker.
 * Detected once per process on a detached probe session: hosts without the
 * surface (rc.6/rc.8) accept and ignore the options bag, 0.1.2-alpha.1
 * removed the ignorable envelope entirely (42dc2a46c2) and would refuse the
 * unknown type on restore, and 0.1.2-alpha.2 restores the envelope field
 * for stored-log read compatibility only — its append third argument is a
 * `SurfaceIntent` for surface events, so it still cannot stamp the marker.
 * 0.2.3 splits the store out of the session package: construct the detached
 * probe from array data and `Session.fromData` instead of `Session.create`.
 * Those two store packages are first published in 0.2.3-alpha.4, so they are
 * imported lazily inside the probe: the 0.2.2 host line does not have them,
 * and a top-level import would make the whole plugin fail to load there
 * (`ERR_MODULE_NOT_FOUND`) before any gate could run. `checkSessionLog` is
 * also 0.2.3-only, so it is resolved lazily inside the probe. A missing module
 * or export means "the capability cannot be detected", i.e. the same false
 * answer the probe gives on any host whose append surface ignores the options
 * bag.
 * Writing the durable state event unmarked would
 * make the session log unreadable to first-party readers — so the switch
 * command falls back to in-memory switching on any host where the probe does
 * not come back stamped.
 * @returns a promise resolving to whether a `doublecheck/state` append comes
 *   back with the marker.
 */
export declare function hostStampsIgnorable(sessionData?: import('@deepseek-ai/dsh-session-data').SessionDataService): Promise<boolean>;
/**
 * The session's doublecheck master switch: the last `doublecheck/state` event,
 * or the configured default when none is on record.
 * @param events - the session log.
 * @param fallback - `enableByDefault` from the guard config.
 * @returns whether the discipline gates are enabled for this session.
 */
export declare function effectiveDoublecheckEnabled(events: readonly SessionEvent[], fallback: boolean): boolean;
/** The closures the command reads; all live inside the guard's `apply` scope. */
export interface CommandDeps {
    config: Config;
    /** The folded guard facts for a session (incremental fold, log-derived). */
    snapshotOf: (session: Session) => Snapshot;
    /** The compiled test-run detection shared with the tdd/adversary gates. */
    detection: TestRunDetection;
    /**
     * The effective session switch — the exact reader the gates use (local
     * override → durable `doublecheck/state` → configured default), so the
     * command answers consistently with what the gates enforce, including on
     * rc.6 hosts where the override is process-local.
     */
    effectiveEnabled: (session: Session) => boolean;
    /** Whether the host append surface stamps `ignorable` (see {@link hostStampsIgnorable}). */
    stampsIgnorable: () => boolean | Promise<boolean>;
    /** Record a process-local switch override when the durable write is unavailable. */
    setLocalOverride: (session: Session, enabled: boolean) => void;
}
/**
 * Execute the `/doublecheck` command.
 * @param deps - the guard closures the handler reads.
 * @returns the command handler for `ctx.commands.register`.
 */
export declare function doublecheckHandler(deps: CommandDeps): (invocation: CommandInvocation) => Promise<CommandResult>;
