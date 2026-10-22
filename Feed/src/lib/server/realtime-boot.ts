/**
 * Starts the realtime server with the server it belongs to.
 *
 * The Node adapter creates the HTTP server in its own entry file, after the
 * server modules have been loaded, and hands it to the framework. There is
 * no other way to reach that server from here: the framework does not pass
 * it to the application, and the application cannot ask for it.
 *
 * So the one function that makes a server is wrapped instead. The wrapper
 * attaches the realtime server to the server the moment it is made, which
 * is exactly when the socket has to be ready.
 *
 * The wrapper is installed when this module is loaded, which the hooks
 * arrange: the hooks are loaded while the server is starting, and the
 * adapter creates the HTTP server after that. If the adapter ever changed
 * the order, the wrapper would find no server to attach to and the chat
 * would fall back to polling — which is why the page has one.
 */
import http from 'node:http';
import {
	attachRealtimeServer,
	isRealtimeServerAttached
} from '$lib/server/realtime';

type CreateServer = typeof http.createServer;

const createServer: CreateServer = http.createServer;

http.createServer = function createServerWithRealtime(
	this: unknown,
	...args: Parameters<CreateServer>
) {
	const server = createServer.apply(this, args);
	attachRealtimeServer(server);
	return server;
} as CreateServer;

/**
 * Whether the realtime server found the HTTP server it belongs to.
 *
 * The answer comes from the hub itself, so it is also correct in development,
 * where the Vite plugin attaches the server directly instead of going
 * through the wrapper above.
 */
export function isRealtimeBooted(): boolean {
	return isRealtimeServerAttached();
}
