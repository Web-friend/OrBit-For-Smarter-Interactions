<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { SubmitFunction } from '@sveltejs/kit';
	import ChatButton from '$lib/components/ChatButton.svelte';
	import type { FriendRelation } from '$lib/types/social';

	type Props = {
		id: number;
		name: string | null;
		username: string | null;
		/**
		 * The account the card is shown to.
		 *
		 * `null` means nobody is signed in: the card becomes a read-only
		 * profile link, because adding, accepting, declining and chatting all
		 * require a session.
		 */
		viewerId: number | null;
		/**
		 * How the signed-in viewer stands in relation to this person.
		 * `friends` renders the chat and remove controls, `none` renders the
		 * add control, and the two pending states render their own.
		 *
		 * `null` means the relationship is not known, which is the case for
		 * the followers and following lists: those people may or may not be
		 * friends, so no action is offered.
		 */
		relation: FriendRelation | null;
		/**
		 * The id of the pending `FriendRequest` behind the relation. Accepting
		 * and declining need this, and it is not the same number as the
		 * person's user id.
		 */
		requestId?: number | null;
		/** The current people-search query, carried through so a change can refresh the results. */
		searchQuery?: string;
	};

	let {
		id,
		name,
		username,
		viewerId,
		relation,
		requestId = null,
		searchQuery = ''
	}: Props = $props();

	const displayName = $derived(name ?? username ?? `User ${id}`);
	const initial = $derived(displayName.slice(0, 1).toUpperCase());

	/**
	 * Re-runs the page data so the connection lists reflect the change, and
	 * applies the action result so the search results pick up the new
	 * relationship state. Both are needed: `update()` carries the refreshed
	 * result set, `invalidateAll()` refreshes the lists behind the tabs.
	 */
	const refresh: SubmitFunction = () => async ({ update }) => {
		await update();
		await invalidateAll();
	};
</script>

<li class="flex flex-wrap items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:bg-white/10">
	<a href={`/${id}/UserProfile`} class="flex min-w-0 flex-1 items-center gap-3">
		<span
			role="img"
			aria-label={`${displayName} avatar`}
			class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-sm font-semibold text-white"
		>
			{initial}
		</span>
		<span class="flex min-w-0 flex-col">
			<span class="truncate text-sm font-medium text-white">{displayName}</span>
			<span class="truncate text-xs text-surface-400">
				{username ? `@${username}` : `User ${id}`}
			</span>
		</span>
	</a>

	<div class="flex shrink-0 flex-wrap items-center gap-2">
		{#if viewerId === null}
			<span class="text-xs text-surface-400">Sign in to connect</span>
		{:else if relation === null}
			<!-- The relationship is unknown, so no action is offered. -->
		{:else if relation === 'friends'}
			<ChatButton {viewerId} userId={id} />
			<form method="POST" action="?/removeFriend" use:enhance={refresh}>
				<input type="hidden" name="userId" value={id} />
				<input type="hidden" name="query" value={searchQuery} />
				<button type="submit" class="btn btn-sm preset-tonal">Remove friend</button>
			</form>
		{:else if relation === 'request-sent'}
			<form method="POST" action="?/removeFriend" use:enhance={refresh}>
				<input type="hidden" name="userId" value={id} />
				<input type="hidden" name="query" value={searchQuery} />
				<button type="submit" class="btn btn-sm preset-tonal">Cancel request</button>
			</form>
		{:else if relation === 'request-received' && requestId !== null}
			<form method="POST" action="?/acceptRequest" use:enhance={refresh}>
				<input type="hidden" name="requestId" value={requestId} />
				<input type="hidden" name="query" value={searchQuery} />
				<button type="submit" class="btn btn-sm preset-filled-primary-500">Accept</button>
			</form>
			<form method="POST" action="?/declineRequest" use:enhance={refresh}>
				<input type="hidden" name="requestId" value={requestId} />
				<input type="hidden" name="query" value={searchQuery} />
				<button type="submit" class="btn btn-sm preset-tonal">Decline</button>
			</form>
		{:else}
			<form method="POST" action="?/addFriend" use:enhance={refresh}>
				<input type="hidden" name="userId" value={id} />
				<input type="hidden" name="query" value={searchQuery} />
				<button type="submit" class="btn btn-sm preset-filled-primary-500">Add friend</button>
			</form>
		{/if}
	</div>
</li>
