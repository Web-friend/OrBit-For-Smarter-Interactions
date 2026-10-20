<script lang="ts">
	import type { SocialUser } from '$lib/types/social';

	type Props = {
		friends: SocialUser[];
		followers: SocialUser[];
		following: SocialUser[];
	};

	let { friends, followers, following }: Props = $props();

	type Tab = 'friends' | 'followers' | 'following';

	let activeTab = $state<Tab>('friends');

	const tabs: { id: Tab; label: string; count: number }[] = $derived([
		{ id: 'friends', label: 'Friends', count: friends.length },
		{ id: 'followers', label: 'Followers', count: followers.length },
		{ id: 'following', label: 'Following', count: following.length }
	]);

	const people = $derived(
		activeTab === 'friends' ? friends : activeTab === 'followers' ? followers : following
	);
</script>

<div class="flex flex-col gap-6 px-6 py-6 sm:px-10 sm:py-8">
	<section aria-labelledby="connections-heading" class="flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:p-6">
		<div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
			<h2 id="connections-heading" class="h4">Connections</h2>
		</div>

		<div role="tablist" aria-label="Connection lists" class="flex flex-wrap gap-2">
			{#each tabs as tab (tab.id)}
				<button
					type="button"
					role="tab"
					aria-selected={activeTab === tab.id}
					class="btn btn-sm {activeTab === tab.id
						? 'preset-filled-primary-500'
						: 'preset-tonal'}"
					onclick={() => (activeTab = tab.id)}
				>
					{tab.label} ({tab.count})
				</button>
			{/each}
		</div>

		{#if people.length}
			<ul class="flex flex-col gap-3">
				{#each people as person (person.id)}
					<li>
						<a
							href={`/${person.id}/UserProfile`}
							class="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:bg-white/10"
						>
							<span
								role="img"
								aria-label={`${person.name ?? person.username ?? 'User'} avatar`}
								class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-sm font-semibold text-white"
							>
								{(person.name ?? person.username ?? 'U').slice(0, 1).toUpperCase()}
							</span>
							<span class="flex min-w-0 flex-col">
								<span class="truncate text-sm font-medium text-white">
									{person.name ?? person.username ?? `User ${person.id}`}
								</span>
								<span class="truncate text-xs text-surface-400">
									{person.username ? `@${person.username}` : `User ${person.id}`}
								</span>
							</span>
						</a>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="py-8 text-center text-sm text-surface-400">
				{activeTab === 'friends'
					? 'No friends yet.'
					: activeTab === 'followers'
						? 'No followers yet.'
						: 'Not following anyone yet.'}
			</p>
		{/if}
	</section>
</div>
