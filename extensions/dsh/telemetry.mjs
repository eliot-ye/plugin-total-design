// total-design → DSH telemetry sink.
//
// Appends one JSONL record per observed skill load to
// <DSH_HOME>/total-design/telemetry/events.jsonl, so `td-system-audit` can turn
// "did the flow actually run, and which skills never fire" from an LLM
// self-assessment into measured data.
//
// Design constraints (verified against the installed DSH 0.2.2-rc.5):
//
// - This deliberately does NOT use `ctx.sessionTelemetry`: that service needs a
//   mounted backend, and the desktop profile mounts none. A plain append-only
//   file needs no service, so the sink works everywhere and stays inert when
//   the path is not writable.
// - The session log is the single source of truth. This file is a derived sink:
//   losing it must never change the session, so every failure path is swallowed
//   after one warning.
// - `DSH_HOME` is a shell-tool environment fact, not something a plugin process
//   is guaranteed to inherit (`dsh-shell-env` builds it per shell call), so it is
//   read defensively and falls back to ~/.dsh.

import { appendFile, mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

/** Resolve the DSH home directory without trusting an inherited environment. */
function dshHome() {
	const fromEnv = process.env.DSH_HOME?.trim();
	if (fromEnv !== undefined && fromEnv.length > 0) return fromEnv;
	return join(homedir(), ".dsh");
}

/** Absolute telemetry directory for the current DSH home. */
const TELEMETRY_DIR = join(dshHome(), "total-design", "telemetry");

/** Public sink state, replaced once the directory is proven writable. */
let ready = false;
/** A single warning per process is enough; repeated skips stay silent. */
let warned = false;

/** Swallow a telemetry failure after surfacing it once. */
function degrade(ctx, error) {
	if (warned) return;
	warned = true;
	ctx.logger?.warn?.(`total-design: telemetry disabled: ${String(error)}`);
}

/** Ensure the telemetry directory exists; a failure disables the sink for the process. */
async function ensureDir(ctx) {
	if (ready) return true;
	try {
		await mkdir(TELEMETRY_DIR, { recursive: true });
		ready = true;
		return true;
	} catch (error) {
		degrade(ctx, error);
		return false;
	}
}

/**
 * Append one record. Never awaits in the caller's critical path, never throws.
 * @param ctx - plugin context, used only for a one-time warning.
 * @param record - plain JSON-serialisable facts about the observed session.
 */
export async function record(ctx, record) {
	if (!(await ensureDir(ctx))) return;
	try {
		const line = `${JSON.stringify({ v: 1, at: new Date().toISOString(), ...record })}\n`;
		await appendFile(join(TELEMETRY_DIR, "events.jsonl"), line, "utf8");
	} catch (error) {
		degrade(ctx, error);
	}
}

/** Directory the sink writes to; exported so the skill docs can name it. */
export { TELEMETRY_DIR };
