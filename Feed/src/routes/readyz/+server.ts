import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { connectDatabase, db } from '$lib/server/db';
import { valkeyStatus } from '$lib/server/valkey';

/** How long the database check may take before the probe calls it down. */
const DB_TIMEOUT_MS = 2_000;

/**
 * Checks that Postgres answers a cheap query.
 *
 * `connectDatabase()` can wait forever when the database is unreachable, so
 * the whole check is raced against a short deadline. A timeout is a failed
 * readiness check, not a failed process: the liveness probe at `/healthz`
 * still reports the HTTP process as up.
 */
async function databaseReady(): Promise<boolean> {
	let timer: ReturnType<typeof setTimeout> | undefined;

	try {
		const check = (async () => {
			await connectDatabase();
			await db.orm.public.User.select('id').limit(1).first();
		})();

		await Promise.race([
			check,
			new Promise<never>((_resolve, reject) => {
				timer = setTimeout(
					() => reject(new Error(`database check timed out after ${DB_TIMEOUT_MS}ms`)),
					DB_TIMEOUT_MS
				);
			})
		]);

		return true;
	} catch (cause) {
		console.error('Readiness database check failed:', cause);
		return false;
	} finally {
		if (timer) clearTimeout(timer);
	}
}

/**
 * Readiness probe for the deployment.
 *
 * Unlike `/healthz`, this touches the dependencies: the probe is ready only
 * when Postgres answers and the Valkey connection is ready. The response
 * names states, never hosts or credentials.
 */
export const GET: RequestHandler = async () => {
	const [dbIsReady, valkey] = await Promise.all([
		databaseReady(),
		Promise.resolve(valkeyStatus())
	]);

	const ready = dbIsReady && valkey === 'ready';

	return json(
		ready
			? { status: 'ok', db: 'ok', valkey }
			: { status: 'degraded', db: dbIsReady ? 'ok' : 'error', valkey },
		{
			status: ready ? 200 : 503,
			headers: { 'cache-control': 'no-store' }
		}
	);
};
