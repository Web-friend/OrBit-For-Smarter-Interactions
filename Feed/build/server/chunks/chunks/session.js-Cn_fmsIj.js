import { b as private_env } from './shared-server.js-9-2j12mp.js';
import { getIronSession } from 'iron-session';

//#region src/lib/server/session.ts
var password = private_env.SESSION_PASSWORD;
if (!password || password.length < 32) throw new Error("SESSION_PASSWORD must be set to a value of at least 32 characters.");
function getSessionOptions(secure) {
	return {
		password,
		cookieName: "feed_session",
		cookieOptions: {
			httpOnly: true,
			secure,
			sameSite: "lax",
			path: "/",
			maxAge: 604800
		}
	};
}
/**
* The sessions that are allowed to change their own user id at this moment.
*
* A `WeakSet` keyed by the session object, so the permission belongs to one
* request's session and to nothing else. Two visitors signing in at the same
* time cannot unlock each other's session.
*/
var unlockedSessions = /* @__PURE__ */ new WeakSet();
/**
* Locks the signed-in identity of a session.
*
* The user id in the session is the account the request runs as. Once it is
* set, it stays set: no route, link or parameter can turn one visitor into
* another by writing to the session. The only way to pick an identity is
* `signIn`, which is what the authentication routes use.
*
* The lock is a proxy rather than a frozen object because iron-session needs
* to add, replace and delete the session's own properties while it seals and
* clears the cookie. Only the `userId` property is guarded, so the rest of
* the session keeps behaving exactly as before.
*/
function lockSessionIdentity(session) {
	const locked = new Proxy(session, {
		set(target, property, value) {
			assertIdentityUnchanged(locked, property);
			return Reflect.set(target, property, value);
		},
		defineProperty(target, property, descriptor) {
			assertIdentityUnchanged(locked, property);
			return Reflect.defineProperty(target, property, descriptor);
		}
	});
	return locked;
}
/** Throws when something tries to rewrite the identity of a live session. */
function assertIdentityUnchanged(session, property) {
	if (property !== "userId") return;
	if (unlockedSessions.has(session)) return;
	throw new Error("The signed-in user id cannot be changed once a session exists. Use signIn() from $lib/server/session to start a session.");
}
/**
* Signs the visitor in as `userId` and seals the session in the cookie.
*
* This is the one place where the identity in a session is set. Everything
* else in the app reads the identity with `getViewerId`.
*/
async function signIn(locals, userId) {
	const session = locals.session;
	unlockedSessions.add(session);
	try {
		session.userId = String(userId);
	} finally {
		unlockedSessions.delete(session);
	}
	await session.save();
}
/**
* The id of the account the request runs as, or `null` for a guest.
*
* This is the only sanctioned way to learn who is acting. It reads the
* session cookie and nothing else: a route parameter says which page is on
* screen, never which account the request is made as. A visitor looking at
* somebody else's profile is still themselves, and every write they make is
* recorded against their own id.
*/
function getViewerId(locals) {
	const stored = locals.session.userId;
	if (stored == null) return null;
	const viewerId = Number(stored);
	return Number.isInteger(viewerId) && viewerId > 0 ? viewerId : null;
}
/**
* Remembers the conversation the visitor is in, and its token.
*
* The token is written into the session so the socket handshake can prove
* which conversation it is opening. The identity of the session is not
* touched: this only records where the visitor is.
*/
async function rememberChat(locals, chat) {
	locals.session.chat = chat;
	await locals.session.save();
}
/**
* Reads the session out of a raw `Cookie` header.
*
* A socket handshake carries the cookies of the browser but no request
* object, so the session is read from the header directly. The jar it
* builds never writes: a handshake cannot change a session.
*/
async function readSessionFromCookieHeader(header) {
	if (!header) return null;
	const cookies = parseCookieHeader(header);
	const jar = {
		read: (name) => cookies[name],
		names: () => Object.keys(cookies),
		write: () => {}
	};
	try {
		return await getIronSession(jar, getSessionOptions(false));
	} catch {
		return null;
	}
}
/** The id of the account a raw session belongs to, or null. */
function getViewerIdFromSession(session) {
	if (!session?.userId) return null;
	const viewerId = Number(session.userId);
	return Number.isInteger(viewerId) && viewerId > 0 ? viewerId : null;
}
/** Splits a `Cookie` header into its name and value pairs. */
function parseCookieHeader(header) {
	const cookies = {};
	for (const part of header.split(";")) {
		const separator = part.indexOf("=");
		if (separator < 1) continue;
		const name = part.slice(0, separator).trim();
		const value = part.slice(separator + 1).trim();
		if (!name) continue;
		try {
			cookies[name] = decodeURIComponent(value);
		} catch {
			cookies[name] = value;
		}
	}
	return cookies;
}

export { getViewerIdFromSession as a, getViewerId as b, rememberChat as c, getSessionOptions as g, lockSessionIdentity as l, readSessionFromCookieHeader as r, signIn as s };
//# sourceMappingURL=session.js-Cn_fmsIj.js.map
