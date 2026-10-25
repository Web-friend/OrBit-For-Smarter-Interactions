// src/lib/server/valkey.ts
import Valkey from 'iovalkey';
import { env } from '$env/dynamic/private';

/**
 * The Valkey connection, and the rules that keep it from stalling the app.
 *
 * Valkey is a cache and a message bus, never the source of truth. A request
 * must not wait on it for longer than a few milliseconds, and a Valkey that
 * is down must degrade the app (database reads, polling) instead of taking it
 * offline. Three things make that true:
 *
 *  - every command has a `commandTimeout`, so a socket that stops answering
 *    rejects the command instead of leaving the promise pending forever;
 *  - every command is also raced against a hard deadline here, so a pipelined
 *    command or a connection that never becomes ready cannot outlive it;
 *  - callers use `valkeySafe` for anything optional and `valkeyCall` for the
 *    few writes that must report failure.
 *
 * The connection is made from the Upstash values in `.env` when they are
 * present. Upstash's REST URL is the console's HTTP endpoint; the same
 * database also speaks the normal Redis protocol on port 6379 over TLS, which
 * is what the client needs (REST alone has no pub/sub). That endpoint is
 * derived from the REST URL and token, so no second variable has to be kept
 * in sync. Set `UPSTASH_REDIS_TCP_URL` to override it, or `VALKEY_URL` to
 * point at a local server when Upstash is not configured.
 */

/** How long a single command may take before the client rejects it. */
const COMMAND_TIMEOUT_MS = 2_000;

/** How long a command may take including client-side queueing and reconnect. */
const OPERATION_TIMEOUT_MS = 2_500;

/** How long a connection attempt may take. */
const CONNECT_TIMEOUT_MS = 5_000;

/** How often the same failure is written to the log. */
const FAILURE_LOG_INTERVAL_MS = 30_000;

export type ValkeySource = 'upstash-tcp' | 'upstash-rest' | 'valkey-url';

type Connection = {
	url: string;
	source: ValkeySource;
	host: string;
};

function unquote(value: string | undefined): string {
	const trimmed = value?.trim() ?? '';
	if (
		trimmed.length >= 2 &&
		trimmed[0] === trimmed.at(-1) &&
		(trimmed[0] === "'" || trimmed[0] === '"')
	) {
		return trimmed.slice(1, -1);
	}
	return trimmed;
}

/**
 * The endpoint the client connects to.
 *
 * An explicit `VALKEY_URL` wins, so a developer can point the whole app at
 * the local container even when the Upstash values are also present in
 * `.env`. Without it, the Upstash credentials are used; those are what a
 * deployment configures. `UPSTASH_REDIS_TCP_URL` overrides only the TCP
 * endpoint derived from the Upstash REST URL.
 */
function resolveConnection(): Connection {
	const explicitTcp = unquote(env.UPSTASH_REDIS_TCP_URL);
	if (explicitTcp) {
		return { url: explicitTcp, source: 'upstash-tcp', host: hostOf(explicitTcp) };
	}

	const localUrl = unquote(env.VALKEY_URL);
	if (localUrl) {
		return { url: localUrl, source: 'valkey-url', host: hostOf(localUrl) };
	}

	const restUrl = unquote(env.UPSTASH_REDIS_REST_URL);
	const restToken = unquote(env.UPSTASH_REDIS_REST_TOKEN);
	if (restUrl && restToken) {
		const parsed = new URL(restUrl);
		const protocol = parsed.protocol === 'http:' ? 'redis:' : 'rediss:';
		const port = parsed.port || '6379';
		const url = `${protocol}//default:${encodeURIComponent(restToken)}@${parsed.hostname}:${port}`;
		return { url, source: 'upstash-rest', host: parsed.hostname };
	}

	throw new Error(
		'Valkey is not configured. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN, or set VALKEY_URL to a redis:// or rediss:// URL.'
	);
}

function hostOf(url: string): string {
	try {
		return new URL(url).host;
	} catch {
		return 'unknown';
	}
}

const connection = resolveConnection();

/**
 * The client shared by every request.
 *
 * `enableOfflineQueue` stays on so a command issued while the connection is
 * still being made waits for it; `commandTimeout` and the operation deadline
 * above are what bound that wait, not a missing queue.
 */
export const valkey = new Valkey(connection.url, {
	connectionName: 'feed-app',
	connectTimeout: CONNECT_TIMEOUT_MS,
	commandTimeout: COMMAND_TIMEOUT_MS,
	maxRetriesPerRequest: 2,
	enableOfflineQueue: true,
	enableReadyCheck: true,
	keepAlive: 10_000,
	noDelay: true,
	retryStrategy: (times) => Math.min(times * 200, 2_000)
});

/**
 * The connection that listens to the channels.
 *
 * A connection that has subscribed cannot run any other command, so the
 * listening happens on a connection of its own. Without this, the first
 * subscription would take the whole application offline for Valkey.
 */
export const valkeySubscriber = valkey.duplicate({ connectionName: 'feed-subscriber' });

const lastFailureAt = new Map<string, number>();
const suppressedFailures = new Map<string, number>();

/**
 * Writes one failure per label per interval, with a count of the ones that
 * were left out. A cache that is down produces a failure per request, and
 * logging every one of them is its own kind of outage.
 */
function reportFailure(label: string, error: unknown): void {
	const now = Date.now();
	const last = lastFailureAt.get(label) ?? 0;

	if (now - last < FAILURE_LOG_INTERVAL_MS) {
		suppressedFailures.set(label, (suppressedFailures.get(label) ?? 0) + 1);
		return;
	}

	const suppressed = suppressedFailures.get(label) ?? 0;
	suppressedFailures.set(label, 0);
	lastFailureAt.set(label, now);

	const message = error instanceof Error ? error.message : String(error);
	const extra = suppressed ? ` (${suppressed} similar failures suppressed)` : '';
	console.warn(`[valkey] ${label} failed${extra}: ${message}`);
}

/**
 * Runs a Valkey operation with a hard upper bound.
 *
 * Throws the original error, or a timeout error, after at most
 * `OPERATION_TIMEOUT_MS`. Use this for the few operations that have to be
 * reported to the caller; use `valkeySafe` for everything else.
 */
export async function valkeyCall<T>(label: string, operation: () => Promise<T>): Promise<T> {
	let timer: ReturnType<typeof setTimeout> | undefined;

	try {
		return await Promise.race([
			operation(),
			new Promise<never>((_resolve, reject) => {
				timer = setTimeout(
					() => reject(new Error(`operation timed out after ${OPERATION_TIMEOUT_MS}ms`)),
					OPERATION_TIMEOUT_MS
				);
			})
		]);
	} catch (error) {
		reportFailure(label, error);
		throw error;
	} finally {
		if (timer) clearTimeout(timer);
	}
}

/**
 * Runs a Valkey operation and falls back instead of throwing.
 *
 * This is what makes Valkey optional: a read returns an empty cache, a write
 * is dropped and the caller continues against the database. The failure is
 * still logged (throttled), so a broken configuration does not go unnoticed.
 */
export async function valkeySafe<T>(
	label: string,
	operation: () => Promise<T>,
	fallback: T
): Promise<T> {
	// While the connection is down or still being made, a cache read is a
	// miss immediately. Waiting even the bounded operation timeout on every
	// page is avoidable: the database can answer now.
	if (valkey.status !== 'ready') return fallback;

	try {
		return await valkeyCall(label, operation);
	} catch {
		return fallback;
	}
}

/** The state of the connection, for diagnostics. */
export function valkeyStatus(): string {
	return valkey.status;
}

/** Where the connection points, without the credentials. */
export function valkeyInfo(): { source: ValkeySource; host: string; status: string } {
	return { source: connection.source, host: connection.host, status: valkey.status };
}

valkey.on('connect', () => console.log(`⚡ Valkey connected (${connection.source}: ${connection.host})`));
valkey.on('error', (error) => reportFailure('connection', error));
valkeySubscriber.on('error', (error) => reportFailure('subscriber connection', error));
