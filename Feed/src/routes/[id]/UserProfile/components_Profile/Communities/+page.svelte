<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { CommunitySummary } from '$lib/types/social';

	type Props = {
		communities: CommunitySummary[];
		ownedCommunities: CommunitySummary[];
		browseCommunities: CommunitySummary[];
		viewerId: number | null;
		/**
		 * Whether the profile being looked at belongs to the visitor.
		 *
		 * The first two lists describe the profile's owner, so the roles in
		 * them are the owner's. Only on the visitor's own profile are those
		 * roles the visitor's as well, and only then may a membership be
		 * joined or left.
		 */
		isOwner: boolean;
	};

	let { communities, ownedCommunities, browseCommunities, viewerId, isOwner }: Props = $props();

	let activeTab = $state<'yours' | 'owned' | 'discover'>('yours');

	const tabs = $derived([
		{
			id: 'yours' as const,
			label: isOwner ? 'Your communities' : 'Communities',
			count: communities.length
		},
		{ id: 'owned' as const, label: 'Owned', count: ownedCommunities.length },
		{ id: 'discover' as const, label: 'Discover', count: browseCommunities.length }
	]);

	const listed = $derived(
		activeTab === 'yours'
			? communities
			: activeTab === 'owned'
				? ownedCommunities
				: browseCommunities
	);

	/**
	 * Whether the roles in the list on screen describe the visitor.
	 *
	 * The discover list always does. The other two describe the profile's
	 * owner, so they only do on the visitor's own profile.
	 */
	const listedIsViewerScoped = $derived(activeTab === 'discover' || isOwner);

	function refresh() {
		return async () => {
			await invalidateAll();
		};
	}
</script>

<div class="flex flex-col gap-6 px-6 py-6 sm:px-10 sm:py-8">
	<section aria-labelledby="communities-heading" class="flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:p-6">
		<div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
			<h2 id="communities-heading" class="h4">Communities</h2>
		</div>

		<div role="tablist" aria-label="Community lists" class="flex flex-wrap gap-2">
			{#each tabs as tab (tab.id)}
				<button
					type="button"
					role="tab"
					aria-selected={activeTab === tab.id}
					class="btn btn-sm {activeTab === tab.id ? 'preset-filled-primary-500' : 'preset-tonal'}"
					onclick={() => (activeTab = tab.id)}
				>
					{tab.label} ({tab.count})
				</button>
			{/each}
		</div>

		{#if listed.length}
			<ul class="flex flex-col gap-3">
				{#each listed as community (community.id)}
					<li class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:bg-white/10">
						<div class="flex min-w-0 flex-col">
							<div class="flex flex-wrap items-center gap-2">
								<p class="truncate text-sm font-medium text-white">{community.name}</p>
								{#if community.role !== 'none' && community.role !== 'member' && community.role !== 'request-pending'}
									<span class="rounded-full border border-violet-300/20 bg-violet-300/10 px-2 py-0.5 text-xs capitalize text-violet-100">
										{community.role}
									</span>
								{/if}
							</div>
							<p class="truncate text-xs text-surface-400">
								{community.description ?? 'No description yet.'}
							</p>
							<p class="text-xs text-surface-400">{community.memberCount} members</p>
						</div>

						{#if listedIsViewerScoped && viewerId !== null && community.role === 'none'}
							<form method="POST" action="?/joinCommunity" use:enhance={refresh}>
								<input type="hidden" name="communityId" value={community.id} />
								<button type="submit" class="btn btn-sm preset-filled-primary-500">Request</button>
							</form>
						{:else if listedIsViewerScoped && viewerId !== null && community.role === 'request-pending'}
							<span class="inline-flex items-center gap-1.5 text-xs text-surface-400">
								<span class="relative flex size-1.5" aria-hidden="true">
									<span
										class="absolute inline-flex size-1.5 animate-ping rounded-full bg-primary-500 opacity-60"
									></span>
									<span class="relative inline-flex size-1.5 rounded-full bg-primary-500"></span>
								</span>
								Request pending
							</span>
						{:else if listedIsViewerScoped && viewerId !== null && community.role === 'member' && community.creatorId !== viewerId}
							<form method="POST" action="?/leaveCommunity" use:enhance={refresh}>
								<input type="hidden" name="communityId" value={community.id} />
								<button type="submit" class="btn btn-sm preset-tonal">Leave</button>
							</form>
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="py-8 text-center text-sm text-surface-400">
				{activeTab === 'yours'
					? 'You have not joined any communities yet.'
					: activeTab === 'owned'
						? 'You have not created any communities yet.'
						: 'No communities exist yet.'}
			</p>
		{/if}
	</section>
</div>
