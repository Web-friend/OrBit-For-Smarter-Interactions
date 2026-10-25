<script lang="ts">
	import { enhance } from '$app/forms';
	import FriendOrNeutralCard from '$lib/components/FriendOrNeutralCard.svelte';
	import type { SocialUser, UserSearchResult } from '$lib/types/social';

	type Props = {
		friends: SocialUser[];
		followers: SocialUser[];
		following: SocialUser[];
		/** The account the page belongs to, which is the one doing the looking. */
		viewerId: number | null;
		/**
		 * Whether the profile being looked at belongs to the visitor.
		 *
		 * The lists always describe the profile's owner. The controls beside
		 * them describe the visitor's own relationships, so they are only
		 * offered on the visitor's own profile: on somebody else's profile the
		 * connections are a read-only list.
		 */
		isOwner: boolean;
		/** Results of the last people search, or undefined when none has run. */
		searchResults?: UserSearchResult[];
		/** The query that produced `searchResults`. */
		searchQuery?: string;
		/** A message from the last people-search action, if it failed. */
		peopleMessage?: string;
		/** Whether that message describes a success rather than a failure. */
		peopleSucceeded?: boolean;
	};

	let {
		friends,
		followers,
		following,
		viewerId,
		isOwner,
		searchResults,
		searchQuery = '',
		peopleMessage = '',
		peopleSucceeded = false
	}: Props = $props();

	type Tab = 'friends' | 'followers' | 'following';

	let activeTab = $state<Tab>('friends');
	let searchInput = $state('');

	const tabs: { id: Tab; label: string; count: number }[] = $derived([
		{ id: 'friends', label: 'Friends', count: friends.length },
		{ id: 'followers', label: 'Followers', count: followers.length },
		{ id: 'following', label: 'Following', count: following.length }
	]);

	const people = $derived(
		activeTab === 'friends' ? friends : activeTab === 'followers' ? followers : following
	);

	/** True once a search has been run, even if it matched nobody. */
	const hasSearched = $derived(searchResults !== undefined);
</script>

<div class="flex flex-col gap-6 px-6 py-6 sm:px-10 sm:py-8">
	<section aria-labelledby="connections-heading" class="flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:p-6">
		<div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
			<h2 id="connections-heading" class="h4">Connections</h2>
			{#if isOwner}
				<form
					method="POST"
					action="?/searchUsers"
					class="flex gap-2"
					use:enhance={() => async ({ update }) => {
						await update();
					}}
				>
					<label class="sr-only" for="people-search">Search people</label>
					<input
						id="people-search"
						name="query"
						type="search"
						placeholder="Search people"
						maxlength="64"
						class="w-56 min-w-0 rounded-md border border-white/20 bg-white/5 px-3 py-2 text-sm text-white placeholder:text-surface-400"
						bind:value={searchInput}
					/>
					<button type="submit" class="btn btn-sm preset-filled-primary-500">Search</button>
				</form>
			{/if}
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
					<FriendOrNeutralCard
						id={person.id}
						name={person.name}
						username={person.username}
						{viewerId}
						relation={isOwner && activeTab === 'friends' ? 'friends' : null}
						{searchQuery}
					/>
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

	{#if isOwner && hasSearched}
		<section aria-labelledby="search-results-heading" class="flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:p-6">
			<div class="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
				<h2 id="search-results-heading" class="h4">
					Search results {#if searchQuery}<span class="text-sm font-normal text-surface-400">for “{searchQuery}”</span>{/if}
				</h2>
				<span class="text-xs text-surface-400">
					{searchResults?.length ?? 0} {searchResults?.length === 1 ? 'person' : 'people'}
				</span>
			</div>

			{#if peopleMessage}
				<p
					role="status"
					class="rounded-xl border p-3 text-sm {peopleSucceeded
						? 'border-emerald-300/20 bg-emerald-400/10 text-emerald-200'
						: 'border-rose-300/20 bg-rose-400/10 text-rose-200'}"
				>
					{peopleMessage}
				</p>
			{/if}

			{#if searchResults?.length}
				<ul class="flex flex-col gap-3">
					{#each searchResults as person (person.id)}
						<FriendOrNeutralCard
							id={person.id}
							name={person.name}
							username={person.username}
							{viewerId}
							relation={person.relation}
							requestId={person.requestId}
							{searchQuery}
						/>
					{/each}
				</ul>
			{:else}
				<p class="py-8 text-center text-sm text-surface-400">
					Nobody matches “{searchQuery}”.
				</p>
			{/if}
		</section>
	{/if}
</div>
