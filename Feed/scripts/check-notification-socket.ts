/**
 * Live check of the notifications socket: a session cookie opens
 * /ws/notifications, a page load boots the server's drainer, and a written
 * notification arrives as a push.
 *
 * Starts against a running `bun run dev` (default: ws://localhost:5173).
 *
 * Usage:
 *   bun scripts/run-with-vite.ts scripts/check-notification-socket.ts [port]
 */
import { connectDatabase, db } from '../src/lib/server/db.ts';
import { createNotification } from '../src/lib/server/FetchNotifications.ts';
import { getSessionOptions } from '../src/lib/server/session.ts';
import { sealData } from 'iron-session';
import type { NotificationItem, ServerFrame } from '../src/lib/types/notification.ts';

const PORT = process.argv[2] ?? '5173';

let failures = 0;

function check(name: string, condition: boolean): void {
	if (condition) {
		console.info(`  ok   ${name}`);
		return;
	}
	failures += 1;
	console.error(`  FAIL ${name}`);
}

const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

/** Seals a session cookie for a signed-in account, without a request. */
async function signSessionCookie(userId: number): Promise<string> {
	const options = getSessionOptions(false);
	const sealed = await sealData({ userId: String(userId) }, { password: options.password });
	return `${options.cookieName}=${sealed}`;
}

await connectDatabase();

const user = await db.orm.public.User.create({
	email: `socket-${suffix}@example.invalid`,
	username: `socket_${suffix.replace(/[^a-z0-9]/g, '')}`,
	name: 'Socket',
	description: 'Disposable notification socket check account.',
	workspaceType: 'Personal',
	selectedPlan: 'Basic',
	skills: []
});

let socket: WebSocket | undefined;

try {
	const cookie = await signSessionCookie(user.id);

	// A page load is what boots the hooks, and the hooks start the
	// drainer. Without it the server has no one listening for events.
	await fetch(`http://localhost:${PORT}/`, { method: 'GET' }).catch(() => undefined);
	await new Promise((resolve) => setTimeout(resolve, 1_500));

	const frames: ServerFrame[] = [];
	let connected = false;
	socket = new WebSocket(`ws://localhost:${PORT}/ws/notifications`, {
		headers: { cookie }
	});
	socket.onopen = () => (connected = true);
	socket.onmessage = (event) => {
		try {
			frames.push(JSON.parse(String(event.data)) as ServerFrame);
		} catch {
			// Not a frame we care about.
		}
	};

	for (let waited = 0; waited < 5_000 && !connected; waited += 100) {
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
	check('the socket opens with the session cookie', connected);

	const written = await createNotification(user.id, 'unread_message', 'socket check message');
	let pushed: NotificationItem | undefined;
	for (let waited = 0; waited < 5_000 && !pushed; waited += 100) {
		await new Promise((resolve) => setTimeout(resolve, 100));
		pushed = (frames.at(0)?.type === 'notification' ? frames.at(0) : undefined)?.notification;
	}

	check('the notification arrives as a push', pushed?.id === written.id);
} catch (cause) {
	failures += 1;
	console.error('Notification socket check failed to run:', cause);
} finally {
	try {
		socket?.close();
		const notifications = await db.orm.public.Notification.where({ userId: user.id }).select('id').all();
		for (const row of notifications) await db.orm.public.Notification.where({ id: row.id }).delete();
		const events = await db.orm.public.NotificationOutbox.where({ aggregateId: String(user.id) }).select('id').all();
		for (const row of events) await db.orm.public.NotificationOutbox.where({ id: row.id }).delete();
		await db.orm.public.User.where({ id: user.id }).delete();
		await db.close();
	} catch (cause) {
		failures += 1;
		console.error('Could not remove disposable socket check data:', cause);
	}
}

if (failures > 0) {
	console.error(`Notification socket check failed: ${failures} assertion(s).`);
	process.exit(1);
}

console.info('Notification socket check OK.');
process.exit(0);
