/**
 * Live check of the notification pipeline: the drainer drains an outbox
 * event, publishes it to the user's Valkey channel, and deletes the row.
 *
 * The drainer keeps the process alive on purpose, so — like every check
 * script — this one exits explicitly instead of waiting for the loop.
 *
 * Usage:
 *   bun scripts/run-with-vite.ts scripts/check-notification-pipeline.ts
 */
import { connectDatabase, db } from '../src/lib/server/db.ts';
import { subscribeToNotifications } from '../src/lib/server/notification-events.ts';
import { startNotificationOutboxLoop } from '../src/lib/server/notification-outbox.ts';
import { createNotification } from '../src/lib/server/FetchNotifications.ts';
import type { NotificationItem, ServerFrame } from '../src/lib/types/notification.ts';

let failures = 0;
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function check(name: string, condition: boolean): void {
	if (condition) {
		console.info(`  ok   ${name}`);
		return;
	}
	failures += 1;
	console.error(`  FAIL ${name}`);
}

/** Waits for the first notification the channel carries. */
function waitForNotification(userId: number, timeoutMs: number): Promise<NotificationItem> {
	return new Promise<NotificationItem>((resolve, reject) => {
		let unsubscribe: (() => void) | undefined;

		const timer = setTimeout(() => {
			unsubscribe?.();
			reject(new Error(`no notification within ${timeoutMs}ms`));
		}, timeoutMs);

		subscribeToNotifications(userId, (frame) => {
			if (frame.type !== 'notification') return;

			clearTimeout(timer);
			unsubscribe?.();
			resolve(frame.notification);
		}).then((stop) => (unsubscribe = stop));
	});
}

await connectDatabase();

const user = await db.orm.public.User.create({
	email: `pipeline-${suffix}@example.invalid`,
	username: `pipeline_${suffix.replace(/[^a-z0-9]/g, '')}`,
	name: 'Pipeline',
	description: 'Disposable notification pipeline check account.',
	workspaceType: 'Personal',
	selectedPlan: 'Basic',
	skills: []
});

try {
	startNotificationOutboxLoop();

	const pending = waitForNotification(user.id, 10_000);
	const written = await createNotification(user.id, 'unread_message', 'pipeline check message');
	const pushed = await pending;

	check('the drainer pushed the notification to the user channel', pushed.id === written.id);
	check('the message matches what was written', pushed.message === 'pipeline check message');
	check('the event type matches', pushed.type === 'unread_message');
	check('a pushed notification is unread', pushed.isRead === false);

	// The frame is published before the batch is deleted and committed, so
	// the table is empty on the next read that follows the commit — polling
	// keeps the check from racing it.
	let remaining = -1;
	for (let waited = 0; waited < 5_000; waited += 100) {
		remaining = await db.orm.public.NotificationOutbox.where({
			aggregateType: 'notification',
			aggregateId: String(user.id)
		})
			.select('id')
			.all();
		if (remaining.length === 0) break;
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
	check('the outbox row was drained, so the table stays empty', remaining.length === 0);
} catch (cause) {
	failures += 1;
	console.error('Notification pipeline check failed to run:', cause);
} finally {
	try {
		const notifications = await db.orm.public.Notification.where({ userId: user.id }).select('id').all();
		for (const row of notifications) await db.orm.public.Notification.where({ id: row.id }).delete();
		const events = await db.orm.public.NotificationOutbox.where({ aggregateId: String(user.id) }).select('id').all();
		for (const row of events) await db.orm.public.NotificationOutbox.where({ id: row.id }).delete();
		await db.orm.public.User.where({ id: user.id }).delete();
		await db.close();
	} catch (cause) {
		failures += 1;
		console.error('Could not remove disposable pipeline check data:', cause);
	}
}

if (failures > 0) {
	console.error(`Notification pipeline check failed: ${failures} assertion(s).`);
	process.exit(1);
}

console.info('Notification pipeline check OK.');
process.exit(0);
