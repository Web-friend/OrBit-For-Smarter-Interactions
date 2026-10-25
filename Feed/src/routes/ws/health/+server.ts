import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { isRealtimeBooted } from '$lib/server/realtime-boot';
import { valkeyInfo } from '$lib/server/valkey';

/**
 * Reports whether this process attached the realtime server to its HTTP
 * server.
 *
 * It answers a question the socket itself cannot: when an upgrade does not
 * arrive, is that because the edge stripped it, or because the wrapper never
 * found the HTTP server in this deploy? A normal HTTP request can report the
 * second, which leaves the first as the only explanation.
 *
 * The Valkey fields report where the connection is configured from and
 * whether it is ready. Neither the host nor the credentials are part of the
 * response.
 */
export const GET: RequestHandler = () => {
	const valkey = valkeyInfo();

	return json({
		realtime: isRealtimeBooted() ? 'attached' : 'not-attached',
		path: '/ws',
		valkey: {
			source: valkey.source,
			status: valkey.status
		}
	});
};
