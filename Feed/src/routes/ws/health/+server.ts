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
 * The Valkey fields report which server the process is talking to and
 * whether the connection is ready. The host is safe to show; the token is
 * not part of it.
 */
export const GET: RequestHandler = () => {
	const valkey = valkeyInfo();

	return json({
		realtime: isRealtimeBooted() ? 'attached' : 'not-attached',
		path: '/ws',
		valkey: {
			source: valkey.source,
			host: valkey.host,
			status: valkey.status
		}
	});
};
