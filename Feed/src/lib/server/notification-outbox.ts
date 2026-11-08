/**
 * The outbox drainer.
 *
 * Every notification the app writes appends an outbox event in the same
 * PostgreSQL transaction as its inbox row (see `createNotification`). This
 * module is what turns those events into live pushes: once a second it
 * locks the oldest events, publishes each one to the Valkey channel of its
 * user, and deletes them from the outbox in the same transaction.
 *
 * The publish lands before the delete, so a crash between the two leaves
 * the row in the outbox and the next drain publishes it again. Delivery is
 * therefore at least once; the browser dedupes by notification id, and the
 * inbox row is already committed before any of this runs.

 * The drainer runs as part of the server process, started by the hooks, so
 * there is no second service and no replication slot between the write and
 * the push. If Valkey is down the drain throws, the transaction rolls back,
 * and the events wait in the table rather than being lost.
 */
import { connectDatabase, db } from '$lib/server/db';
import { publishNotificationEvent } from '$lib/server/notification-events';
import type { NotificationItem, NotificationType, ServerFrame } from '$lib/types/notification';

/** How many outbox events one drain publishes. */
const BATCH_LIMIT = 100;

/** How long the drainer waits between drains. */
const INTERVAL_MS = 1_000;

/** One row of the outbox, drained. */
type OutboxRow = {
	id: string;
	aggregateId: string;
	eventType: string;
	payload: string;
	createdAt: string;
};

/**
 * The event one outbox row announced, or `null` for a row whose payload is
 * not one of ours.
 *
 * A malformed row is skipped but still deleted: the drain works in order,
 * and a row that could not be read that stays behind would stop every
 * newer event from ever being published.
 */
function toFrame(row: OutboxRow): { userId: number; frame: ServerFrame } | null {
	let payload: Partial<{
		notificationId: unknown;
		userId: number;
		type: string;
		message: string;
	}>;

	try {
		payload = JSON.parse(row.payload);
	} catch {
		return null;
	}

	const notificationId = Number(payload.notificationId);
	const aggregateId = Number(row.aggregateId);

	if (
		!Number.isInteger(notificationId) ||
		notificationId <= 0 ||
		!Number.isInteger(aggregateId) ||
		aggregateId <= 0 ||
		typeof payload.type !== 'string' ||
		payload.type.length === 0 ||
		typeof payload.message !== 'string' ||
		payload.message.length === 0
	) {
		return null;
	}

	const createdAt = row.createdAt;
	const notification: NotificationItem = {
		id: notificationId,
		userId: aggregateId,
		type: payload.type as NotificationType,
		message: payload.message,
		isRead: false,
		createdAt,
		updatedAt: createdAt
	};

	return { userId: aggregateId, frame: { type: 'notification', notification } };
}

/**
 * Publishes the oldest outbox events, up to {@link BATCH_LIMIT} of them.
 *
 * The rows are locked and deleted inside one transaction; the publishes
 * happen while the lock is held, between the read and the delete. Returns
 * the number of rows drained, whatever they were worth.
 */
export async function drainOnce(): Promise<number> {
	await connectDatabase();

	return db.transaction(async (tx) => {
		// The plan is a description of the query, not a connection of its
		// own: it is built on the client's raw lane and run on the
		// transaction, so it reads inside it. `SKIP LOCKED` keeps two
		// instances from fighting over one batch: each sees only the rows
		// the other is not holding. The oldest first, so notifications
		// reach their user in the order they were written.
		const plan = db.raw
			.sql`SELECT "id", "aggregateId", "eventType", "payload", "createdAt" FROM "NotificationOutbox" ORDER BY "createdAt", "id" LIMIT ${BATCH_LIMIT} FOR UPDATE SKIP LOCKED`
			.returnsRow({
				id: 'pg/text@1',
				aggregateId: 'pg/text@1',
				eventType: 'pg/text@1',
				payload: 'pg/text@1',
				createdAt: 'pg/timestamptz-string@1'
			})
			.build();

		const rows = (await tx.query(plan)) as OutboxRow[];
		if (rows.length === 0) return 0;

		for (const row of rows) {
			const event = toFrame(row);
			if (!event) {
				console.warn(`Dropping an outbox event that could not be read (${row.id}).`);
				continue;
			}

			await publishNotificationEvent(event.userId, event.frame);
		}

		await tx.orm.public.NotificationOutbox
			.where((outbox) => outbox.id.in(rows.map((row) => row.id)))
			.delete();

		return rows.length;
	});
}

/** The drainer keeps its own module state per process, through reloads. */
const loopState = globalThis as { __feedNotificationOutboxLoop?: boolean };

/**
 * Starts the drainer, once per process.
 *
 * The hooks arrange for this to be called when the server boots. The
 * development server re-evaluates its modules while it runs, so the flag on
 * the global object keeps a reload from giving the app a second drainer
 * draining the same rows twice.
 */
export function startNotificationOutboxLoop(): void {
	if (loopState.__feedNotificationOutboxLoop) return;
	loopState.__feedNotificationOutboxLoop = true;

	console.log('⚡ Notification outbox drainer started');
	void loop();
}

async function loop(): Promise<void> {
	for (;;) {
		try {
			await drainOnce();
		} catch (cause) {
			// Valkey down, connection lost: everything already committed in
			// Postgres waits for the next pass, so a slow error is cheap.
			const message = cause instanceof Error ? cause.message : String(cause);
			console.warn(`[outbox] drain failed: ${message}`);
		}

		await sleep(INTERVAL_MS);
	}
}

function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
