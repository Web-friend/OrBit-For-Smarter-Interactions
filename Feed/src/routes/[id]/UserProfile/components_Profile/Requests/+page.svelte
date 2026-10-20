<script lang="ts">
	import FriendRequestCard from './RequestCard/card.svelte';
	import type { FriendRequestSummary } from '$lib/types/social';

	type Props = {
		friendRequests: FriendRequestSummary[];
	};

	let { friendRequests }: Props = $props();

	let showPending = $state(true);
	let showReceived = $state(true);
	let selectedType = $state<'Friends' | 'Communities'>('Friends');

	const incoming = $derived(friendRequests.filter((request) => request.direction === 'incoming'));
	const outgoing = $derived(friendRequests.filter((request) => request.direction === 'outgoing'));
</script>

<div class="rounded-xl border border-white/10 bg-white/5 p-6 text-white backdrop-blur-xl">
	<!-- Top card -->
	<section class="relative mb-6 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
		<div class="flex flex-wrap items-start justify-between gap-4 pr-32">
			<div class="flex flex-wrap items-start gap-4">
				<!-- Toggleable ul: Pending -->
				<div class="flex flex-col gap-2">
					<button
						type="button"
						class="text-xs font-semibold uppercase tracking-wider text-surface-300 hover:text-white"
						onclick={() => (showPending = !showPending)}
						aria-expanded={showPending}
					>
						Sent Requests ({outgoing.length})
					</button>
					{#if showPending}
						<ul class="flex flex-col gap-1 text-sm text-surface-200">
							{#each outgoing as request (request.id)}
								<li class="rounded-md px-2 py-1 hover:bg-white/5">
									{request.user.name ?? request.user.username ?? `User ${request.user.id}`}
								</li>
							{:else}
								<li class="px-2 py-1 text-surface-400">No sent requests.</li>
							{/each}
						</ul>
					{/if}
				</div>

				<!-- Toggleable ul: Received -->
				<div class="flex flex-col gap-2">
					<button
						type="button"
						class="text-xs font-semibold uppercase tracking-wider text-surface-300 hover:text-white"
						onclick={() => (showReceived = !showReceived)}
						aria-expanded={showReceived}
					>
						Received Requests ({incoming.length})
					</button>
					{#if showReceived}
						<ul class="flex flex-col gap-1 text-sm text-surface-200">
							{#each incoming as request (request.id)}
								<li class="rounded-md px-2 py-1 hover:bg-white/5">
									{request.user.name ?? request.user.username ?? `User ${request.user.id}`}
								</li>
							{:else}
								<li class="px-2 py-1 text-surface-400">No received requests.</li>
							{/each}
						</ul>
					{/if}
				</div>
			</div>

			<!-- Dropdown menu hovering on the right -->
			<div class="absolute right-4 top-4">
				<select
					class="select btn-sm w-32"
					bind:value={selectedType}
					aria-label="Request type"
				>
					<option value="Friends">Friends</option>
					<option value="Communities">Communities</option>
				</select>
			</div>
		</div>
	</section>

	<!-- Under card: friend request template -->
	<section class="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
		<h2 class="mb-3 text-sm font-semibold text-white">
			{selectedType === 'Friends' ? 'Friend Requests' : 'Community Requests'}
		</h2>

		{#if selectedType === 'Communities'}
			<p class="text-sm text-surface-400">
				Community invitations are not wired up yet. Community membership requests will appear here.
			</p>
		{:else if friendRequests.length}
			<div class="flex flex-col gap-3">
				{#each friendRequests as request (request.id)}
					<FriendRequestCard
						requestId={request.id}
						displayName={request.user.name ?? request.user.username ?? `User ${request.user.id}`}
						username={request.user.username}
						direction={request.direction}
					/>
				{/each}
			</div>
		{:else}
			<p class="text-sm text-surface-400">No pending friend requests.</p>
		{/if}
	</section>
</div>
