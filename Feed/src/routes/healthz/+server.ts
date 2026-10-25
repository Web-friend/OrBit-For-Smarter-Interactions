/**
 * Liveness probe for the deployment.
 *
 * This answers whether the HTTP process is up. It deliberately does not touch
 * the database or Valkey: a dependency outage should surface as degraded
 * behaviour in the app, not as a restart loop. `/readyz` is the dependency
 * readiness probe (Postgres and Valkey); `/ws/health` reports the
 * realtime/Valkey side separately.
 */
export const GET = () =>
	new Response(JSON.stringify({ status: 'ok' }), {
		headers: {
			'content-type': 'application/json',
			'cache-control': 'no-store'
		}
	});
