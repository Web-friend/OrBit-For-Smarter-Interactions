/**
 * Exercises the post-reaction endpoint against PostgreSQL with a fake Supabase
 * post lookup. All created rows use disposable accounts and are removed in
 * `finally`.
 *
 * Usage:
 *   bun scripts/run-with-vite.ts scripts/check-post-reaction-notifications.ts
 */
import { connectDatabase, db } from '../src/lib/server/db.ts';
import { POST } from '../src/routes/api/posts/[id]/reaction/+server.ts';

let failures = 0;
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const userIds: number[] = [];
const postId = 1_000_000_000 + Math.floor(Math.random() * 1_000_000);

function check(name: string, condition: boolean): void {
	if (condition) {
		console.info(`  ok   ${name}`);
		return;
	}
	failures += 1;
	console.error(`  FAIL ${name}`);
}

async function createUser(label: string): Promise<number> {
	const user = await db.orm.public.User.create({
		email: `reaction-${label}-${suffix}@example.invalid`,
		username: `reaction_${label}_${suffix.replace(/[^a-z0-9]/g, '')}`,
		name: `Reaction ${label}`,
		description: 'Disposable post-reaction notification check account.',
		workspaceType: 'Personal',
		selectedPlan: 'Basic',
		skills: []
	});
	userIds.push(user.id);
	return user.id;
}

function makeEvent(viewerId: number, value: 'LIKE' | 'DISLIKE') {
	const supabase = {
		from: () => ({
			select: () => ({
				eq: () => ({
					maybeSingle: async () => ({
						data: { id: postId, userId: ownerId },
						error: null
					})
				})
			})
		})
	};
	return {
		params: { id: String(postId) },
		request: new Request(`http://localhost/api/posts/${postId}/reaction`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ value })
		}),
		locals: { session: { userId: String(viewerId) }, supabase }
	} as never;
}

let ownerId = 0;

async function eventCounts() {
	const inbox = await db.orm.public.Notification.where({
		userId: ownerId,
		type: 'post_reaction'
	}).select('id').all();
	const outbox = await db.orm.public.NotificationOutbox.where({
		aggregateType: 'notification',
		aggregateId: String(ownerId),
		eventType: 'post_reaction'
	}).select('id').all();
	return { inbox: inbox.length, outbox: outbox.length };
}

async function main(): Promise<void> {
	await connectDatabase();
	ownerId = await createUser('owner');
	const reactorId = await createUser('reactor');

	const first = await POST(makeEvent(reactorId, 'LIKE'));
	const firstBody = await first.json();
	const afterLike = await eventCounts();
	check('a like is stored by the endpoint', first.status === 200 && firstBody.userReaction === 'LIKE');
	check('the post owner gets an inbox notification and outbox event', afterLike.inbox === 1 && afterLike.outbox === 1);

	const removed = await POST(makeEvent(reactorId, 'LIKE'));
	const afterRemove = await eventCounts();
	check('removing a reaction does not create another notification', removed.status === 200 && afterRemove.inbox === 1 && afterRemove.outbox === 1);

	const selfReaction = await POST(makeEvent(ownerId, 'LIKE'));
	const afterSelfReaction = await eventCounts();
	check('reacting to your own post does not notify you', selfReaction.status === 200 && afterSelfReaction.inbox === 1 && afterSelfReaction.outbox === 1);
}

try {
	await main();
} catch (cause) {
	failures += 1;
	console.error('Post-reaction notification check failed to run:', cause);
} finally {
	await connectDatabase().catch(() => undefined);
	try {
		const reactions = await db.orm.public.Reaction.where({ itemType: 'post', itemId: postId }).select('id').all();
		for (const reaction of reactions) await db.orm.public.Reaction.where({ id: reaction.id }).delete();

		for (const userId of userIds) {
			const notifications = await db.orm.public.Notification.where({ userId }).select('id').all();
			for (const notification of notifications) await db.orm.public.Notification.where({ id: notification.id }).delete();

			const outbox = await db.orm.public.NotificationOutbox.where({ aggregateId: String(userId) }).select('id').all();
			for (const event of outbox) await db.orm.public.NotificationOutbox.where({ id: event.id }).delete();
		}
		for (const userId of userIds) await db.orm.public.User.where({ id: userId }).delete();
	} catch (cause) {
		failures += 1;
		console.error('Could not remove disposable post-reaction check data:', cause);
	}
	await db.close();
}

if (failures > 0) {
	console.error(`Post-reaction notification check failed: ${failures} assertion(s).`);
	process.exit(1);
}

console.info('Post-reaction notification check OK.');
process.exit(0);
