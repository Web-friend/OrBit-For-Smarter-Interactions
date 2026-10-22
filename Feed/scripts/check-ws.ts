/**
 * Answers one question: does the edge in front of the app forward a
 * WebSocket upgrade to the app?
 *
 * Nothing in this repository can answer it, because the proxy is the
 * platform's, not ours. But the app can: its own handshake handler answers a
 * request it cannot authorize with a bare `401` or `404` — a status only the
 * app produces. An edge that handled the request itself answers with its own
 * status, its own headers, and usually an HTML page.
 *
 * Usage:
 *   bun run scripts/check-ws.ts https://feed.example.com/ws?token=...
 *   bun run scripts/check-ws.ts --cookie 'session=...' https://.../ws?token=...
 *
 * The token does not have to be real. Without a session cookie the expected
 * answer is a bare 401, which is enough to prove the upgrade reached the app.
 *
 * Exit codes: 0 forwarded, 1 blocked, 2 could not tell.
 */
import { randomBytes } from 'node:crypto';
import http from 'node:http';
import https from 'node:https';
import type { IncomingHttpHeaders, IncomingMessage } from 'node:http';

const TIMEOUT_MS = 10_000;

type Result =
	| { kind: 'forwarded'; status: number; detail: string }
	| { kind: 'blocked'; status: number; detail: string }
	| { kind: 'error'; detail: string };

function classify(status: number, headers: IncomingHttpHeaders, body: string): Result {
	if (status === 101) {
		return { kind: 'forwarded', status, detail: '101 Switching Protocols' };
	}

	// Statuses the app itself writes when the handshake reaches it and the
	// visitor cannot open this conversation. They carry no body, because the
	// app writes the response straight to the socket.
	const appRefusal = status === 400 || status === 401 || status === 403 || status === 404;
	const hasBody = body.trim().length > 0;
	const server = String(headers.server ?? '');

	if (appRefusal && !hasBody) {
		return {
			kind: 'forwarded',
			status,
			detail: `${status} with no body, which is the app refusing the handshake`
		};
	}

	const where = server ? ` (server: ${server})` : '';
	const type = headers['content-type'] ? ` (content-type: ${headers['content-type']})` : '';
	return {
		kind: 'blocked',
		status,
		detail: `${status}${where}${type}, which the app does not write`
	};
}

function probe(target: URL, cookie: string | undefined): Promise<Result> {
	const transport = target.protocol === 'https:' ? https : http;

	return new Promise((resolve) => {
		const request = transport.request(
			target,
			{
				method: 'GET',
				agent: false,
				headers: {
					Connection: 'Upgrade',
					Upgrade: 'websocket',
					'Sec-WebSocket-Version': '13',
					'Sec-WebSocket-Key': randomBytes(16).toString('base64'),
					...(cookie ? { Cookie: cookie } : {})
				}
			},
			(response: IncomingMessage) => {
				let body = '';
				response.setEncoding('utf8');
				response.on('data', (chunk: string) => {
					if (body.length < 512) body += chunk;
				});
				response.on('end', () => {
					resolve(classify(response.statusCode ?? 0, response.headers, body));
				});
			}
		);

		request.on('upgrade', (response: IncomingMessage, socket) => {
			socket.destroy();
			resolve(classify(response.statusCode ?? 101, response.headers, ''));
		});

		request.on('error', (error: Error) => {
			resolve({ kind: 'error', detail: error.message });
		});

		request.setTimeout(TIMEOUT_MS, () => {
			request.destroy(new Error(`no answer within ${TIMEOUT_MS}ms`));
		});

		request.end();
	});
}

/**
 * Asks the app's own health route whether the socket server is attached.
 *
 * This is a plain HTTP request, so it gets through an edge that strips
 * upgrades. Its answer splits the remaining explanation in two: the edge is
 * the problem, or the deploy is.
 */
async function readHealth(target: URL): Promise<string> {
	const url = new URL('/ws/health', target);

	try {
		const response = await fetch(url, {
			headers: { accept: 'application/json' },
			signal: AbortSignal.timeout(5_000)
		});

		if (!response.ok) {
			return `${url.pathname} answered ${response.status}`;
		}

		const body = (await response.json()) as { realtime?: string };
		return `${url.pathname} answered realtime: ${body.realtime ?? 'unknown'}`;
	} catch (error) {
		return `${url.pathname} did not answer (${(error as Error).message})`;
	}
}

function usage(): never {
	console.error('Usage: bun run scripts/check-ws.ts [--cookie <cookie>] <url>');
	console.error('   or: WS_CHECK_COOKIE=<cookie> bun run scripts/check-ws.ts <url>');
	process.exit(2);
}

const args = process.argv.slice(2);
let cookie = process.env.WS_CHECK_COOKIE;
let raw = '';

for (let index = 0; index < args.length; index += 1) {
	const arg = args[index];
	if (arg === '--cookie') {
		cookie = args[index + 1];
		index += 1;
		continue;
	}
	if (arg === '--help' || arg === '-h') usage();
	raw = arg;
}

if (!raw) usage();

let target: URL;
try {
	target = new URL(raw);
} catch {
	console.error(`Not a URL: ${raw}`);
	process.exit(2);
}

if (target.protocol !== 'https:' && target.protocol !== 'http:') {
	console.error(`Not an http or https URL: ${target.href}`);
	process.exit(2);
}

console.log(`Probing ${target.href}`);

const result = await probe(target, cookie);

if (result.kind === 'forwarded') {
	console.log('Verdict: the edge forwards WebSocket upgrades.');
	console.log(`  ${result.detail}`);
	console.log('  The in-process socket is reachable in production.');
	process.exit(0);
}

if (result.kind === 'blocked') {
	console.log('Verdict: the edge does not forward WebSocket upgrades.');
	console.log(`  ${result.detail}`);

	const health = await readHealth(target);
	console.log(`  Health check: ${health}`);

	if (health.includes('attached') && !health.includes('not-attached')) {
		console.log('  The app is serving and its socket is attached, so the edge is what strips the upgrade.');
	} else {
		console.log('  The app did not report an attached socket: check the deploy as well as the edge.');
	}

	console.log('  The chat is running on its polling fallback in production.');
	process.exit(1);
}

console.log('Verdict: could not tell — the probe itself failed.');
console.log(`  ${result.detail}`);
process.exit(2);
