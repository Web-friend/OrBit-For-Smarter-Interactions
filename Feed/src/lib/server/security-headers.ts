/**
 * Browser-hardening headers applied to every response by `hooks.server.ts`.
 *
 * The Content-Security-Policy is sent report-only for now. SvelteKit's SSR
 * output contains an inline hydration bootstrap, so the policy has to be
 * observed against real pages before it is enforced. `'unsafe-inline'` in
 * `script-src` and `style-src` keeps that bootstrap and the app's inline
 * styles working; it is the main thing to remove once the policy is enforced.
 *
 * To promote the policy:
 *
 * 1. Deploy with this report-only header and watch the browser console or a
 *    CSP reporting endpoint for violations.
 * 2. Fix or allow the sources that are reported.
 * 3. Rename the header to `Content-Security-Policy` in this module.
 * 4. Remove `'unsafe-inline'` after the inline bootstrap is covered by a
 *    nonce or hash (SvelteKit's `kit.csp` configuration can generate one).
 */
const CONTENT_SECURITY_POLICY = [
	"default-src 'self'",
	"base-uri 'self'",
	"object-src 'none'",
	"frame-ancestors 'none'",
	"form-action 'self'",
	"script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' data: blob: https:",
	"font-src 'self' data:",
	"connect-src 'self' https: wss:",
	"frame-src https://challenges.cloudflare.com",
	"media-src 'self' https: blob:",
	"worker-src 'self' blob:"
].join('; ');

const PERMISSIONS_POLICY =
	'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()';

const STRICT_TRANSPORT_SECURITY = 'max-age=31536000; includeSubDomains';

/**
 * Adds the security headers to a resolved response.
 *
 * The response and its body are left untouched, so streamed responses (SSE,
 * file downloads) keep streaming. `https` must be decided from the request:
 * HSTS is only meaningful over TLS, so it is omitted on plain HTTP.
 */
export function applySecurityHeaders(response: Response, https: boolean): Response {
	const headers = response.headers;

	headers.set('Content-Security-Policy-Report-Only', CONTENT_SECURITY_POLICY);
	headers.set('X-Frame-Options', 'DENY');
	headers.set('X-Content-Type-Options', 'nosniff');
	headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	headers.set('Permissions-Policy', PERMISSIONS_POLICY);
	if (https) {
		headers.set('Strict-Transport-Security', STRICT_TRANSPORT_SECURITY);
	}

	return response;
}
