/**
 * Dev-only seed for the social graph (communities, friend requests, follows).
 * Run with: bun run scripts/seed-social.ts
 */
import { and } from '@prisma/orm-postgres/orm-client';
import { connectDatabase, db } from '../src/lib/server/db.ts';

const emails = {
	alice: 'alice@prisma.io',
	bob: 'bob@prisma.io',
	carol: 'carol@prisma.io',
	motezamara: 'motezamara2006@gmail.com',
	votron: 'votron1000@gmail.com'
};

async function userIdByEmail(email: string): Promise<number> {
	const user = await db.orm.public.User.where({ email }).first();
	if (!user) throw new Error(`No user with email ${email}`);
	return user.id;
}

await connectDatabase();

const alice = await userIdByEmail(emails.alice);
const bob = await userIdByEmail(emails.bob);
const carol = await userIdByEmail(emails.carol);
const motezamara = await userIdByEmail(emails.motezamara);
const votron = await userIdByEmail(emails.votron);

async function ensureCommunity(name: string, description: string, creatorId: number) {
	const existing = await db.orm.public.Community.where((c) => c.name.eq(name)).first();
	if (existing) return existing;

	const community = await db.orm.public.Community.create({ name, description, creatorId });
	await db.orm.public.CommunityMembership.create({
		userId: creatorId,
		communityId: community.id,
		role: 'owner'
	});
	return community;
}

async function ensureMembership(userId: number, communityId: number, role: 'member' | 'moderator') {
	const existing = await db.orm.public.CommunityMembership.where((m) =>
		and(m.userId.eq(userId), m.communityId.eq(communityId))
	).first();
	if (existing) return existing;
	return db.orm.public.CommunityMembership.create({ userId, communityId, role });
}

async function ensureFriendRequest(senderId: number, receiverId: number, status: string) {
	const existing = await db.orm.public.FriendRequest.where((fr) =>
		and(fr.senderId.eq(senderId), fr.receiverId.eq(receiverId))
	).first();
	if (existing) return existing;
	return db.orm.public.FriendRequest.create({ senderId, receiverId, status });
}

async function ensureFollow(followerId: number, followingId: number) {
	const existing = await db.orm.public.Follow.where((f) =>
		and(f.followerId.eq(followerId), f.followingId.eq(followingId))
	).first();
	if (existing) return existing;
	return db.orm.public.Follow.create({ followerId, followingId });
}

const design = await ensureCommunity(
	'Design Systems',
	'Tokens, components and everything that keeps the UI consistent.',
	alice
);
const svelte = await ensureCommunity(
	'Svelte Enthusiasts',
	'Runes, actions and snacks from the Svelte community.',
	motezamara
);
const photography = await ensureCommunity('Photography', 'Light, lenses and late nights.', votron);

await ensureMembership(motezamara, design.id, 'member');
await ensureMembership(bob, design.id, 'moderator');
await ensureMembership(carol, svelte.id, 'member');
await ensureMembership(alice, svelte.id, 'member');

await ensureFriendRequest(bob, motezamara, 'pending');
await ensureFriendRequest(votron, motezamara, 'pending');
await ensureFriendRequest(motezamara, carol, 'pending');
await ensureFriendRequest(alice, bob, 'accepted');
await ensureFriendRequest(carol, motezamara, 'accepted');

await ensureFollow(alice, motezamara);
await ensureFollow(bob, motezamara);
await ensureFollow(motezamara, alice);
await ensureFollow(motezamara, votron);

await db.orm.public.CommunityPost.create({
	title: 'Migrating a large SvelteKit app to runes',
	content: 'A field report on moving a mid-sized app over to the runes API.',
	authorId: motezamara,
	communityId: svelte.id
});

console.info('Seeded social graph.');

await db.close();
