<script lang="ts">
	import { replaceState } from '$app/navigation';
	import { untrack } from 'svelte';
	import AddButton from '$lib/components/AddButton.svelte';
	import Profile from './components_Profile/Profile/+page.svelte';
	import Settings from './components_Profile/Settings.svelte';
	import SideCard from './components_Profile/SideCard.svelte';
	import Friends from './components_Profile/Friends/+page.svelte';
	import Communities from './components_Profile/Communities/+page.svelte';
	import Requests from './components_Profile/Requests/+page.svelte';
	import CommunityComposer from './components_Profile/CommunityComposer.svelte';
	import CommunityPostComposer from './components_Profile/CommunityPostComposer.svelte';
	import type { UserSearchResult } from '$lib/types/social';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	type Section = 'profile' | 'friends' | 'communities' | 'requests' | 'settings';

	// The panel to show. Seeded from the server so the right panel is rendered on
	// the first request, then kept in step with the tab the visitor picked.
	let activeContent = $state<Section>(untrack(() => data.tab));
	let createCommunityOpen = $state(false);
	let createCommunityPostOpen = $state(false);

	// A plain variable, not reactive state: it only records which profile the
	// panel was last synced for.
	let syncedProfileId: number | null = null;

	// The people search is a server action, so its outcome arrives in `form`
	// rather than in the page data. Only the actions that carry a result set
	// are considered here.
	const peopleAction = $derived(
		form && 'results' in form
			? (form as {
					results: UserSearchResult[];
					query: string;
					message: string;
					success: boolean;
				})
			: undefined
	);
	const searchResults = $derived(peopleAction?.results);
	const searchQuery = $derived(peopleAction?.query ?? '');
	const peopleMessage = $derived(peopleAction?.message ?? '');
	const peopleSucceeded = $derived(peopleAction?.success ?? false);

	const isOwner = $derived(data.viewerId !== null && data.viewerId === data.profile.id);

	// Visiting a different profile re-seeds the panel from that profile's own
	// tab. Re-running the load for the same profile leaves the visitor's
	// choice alone, so an action that invalidates the data does not throw them
	// back to the first tab.
	$effect(() => {
		if (syncedProfileId !== data.profile.id) {
			syncedProfileId = data.profile.id;
			activeContent = data.tab;
		}
	});

	const navButtonClass =
		'btn btn-lg w-full justify-start gap-3 !border px-5 py-4 backdrop-blur-md transition duration-200 ease-out hover:-translate-y-0.5 hover:!bg-white/5 hover:shadow-lg active:translate-y-0';

	function navClass(section: Section) {
		return `${navButtonClass} ${
			activeContent === section
				? '!border-primary-400/50 ring-1 ring-primary-400/20'
				: '!border-white/15'
		} !bg-transparent`;
	}

	/** Switches panels and keeps the tab in the URL so the view can be shared. */
	function selectSection(section: Section) {
		activeContent = section;
		const url = new URL(window.location.href);
		url.searchParams.set('tab', section);
		replaceState(url, {});
	}
</script>

<div class="flex min-h-screen w-full flex-row items-stretch gap-6 p-6">
	<aside class="flex w-1/4 flex-col gap-6 rounded-xl border border-white/10 bg-white/5 p-6 text-white backdrop-blur-xl">
		<nav aria-label="Profile navigation" class="flex w-full flex-col gap-3 text-sm font-medium">
			<button
				type="button"
				aria-current={activeContent === 'profile' ? 'page' : undefined}
				class={navClass('profile')}
				onclick={() => selectSection('profile')}
			>
				<span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.5"/><path stroke-linecap="round" d="M5 20c.8-3.3 3.1-5 7-5s6.2 1.7 7 5"/></svg></span>
				<span>Profile</span>
			</button>
			<button
				type="button"
				aria-current={activeContent === 'friends' ? 'page' : undefined}
				class={navClass('friends')}
				onclick={() => selectSection('friends')}
			>
				<span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3"/><path stroke-linecap="round" d="M3 19c.6-2.8 2.6-4.3 6-4.3 2.1 0 3.7.6 4.8 1.8M16 11a3 3 0 1 0 0-6M17 15c2.4.5 3.8 1.8 4.2 4"/></svg></span>
				<span>Friends</span>
			</button>
			<button
				type="button"
				aria-current={activeContent === 'communities' ? 'page' : undefined}
				class={navClass('communities')}
				onclick={() => selectSection('communities')}
			>
				<span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg></span>
				<span>Communities</span>
			</button>
			{#if isOwner}
				<button
					type="button"
					aria-current={activeContent === 'requests' ? 'page' : undefined}
					class={navClass('requests')}
					onclick={() => selectSection('requests')}
				>
					<span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M8 6h12M8 12h12M8 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg></span>
					<span>Ongoing Requests</span>
				</button>
			{/if}
			<button
				type="button"
				aria-current={activeContent === 'settings' ? 'page' : undefined}
				class={navClass('settings')}
				onclick={() => selectSection('settings')}
			>
				<span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path stroke-linecap="round" stroke-linejoin="round" d="m19.4 15 .1.1 1.2.9-1.2 2.1-1.4-.5a8 8 0 0 1-1.6.9l-.3 1.5h-2.4l-.3-1.5a8 8 0 0 1-1.6-.9l-1.4.5-1.2-2.1 1.2-.9a7 7 0 0 1 0-1.8l-1.2-.9 1.2-2.1 1.4.5a8 8 0 0 1 1.6-.9l.3-1.5h2.4l.3 1.5a8 8 0 0 1 1.6.9l1.4-.5 1.2 2.1-1.2.9a7 7 0 0 1-.1 1.7Z" transform="translate(-1 -1) scale(1.08)"/></svg></span>
				<span>Settings</span>
			</button>
			<form method="POST" action="/logout" class="mt-4">
				<button type="submit" class="btn btn-lg w-full justify-start gap-3 !border !border-red-400/20 !bg-transparent px-5 py-4 text-red-300 backdrop-blur-md transition duration-200 ease-out hover:-translate-y-0.5 hover:!bg-red-400/5 hover:shadow-lg active:translate-y-0">
					<span aria-hidden="true" class="grid size-5 shrink-0 place-items-center"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M10 17l5-5-5-5m5 5H3m9-9h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></svg></span>
					<span>Log out</span>
				</button>
			</form>
		</nav>
	</aside>

	<SideCard>
		{#if data.canCreatePost}
			<div class="flex justify-end">
				<AddButton
					publishAction="?/publish"
					onCreateCommunity={() => (createCommunityOpen = true)}
					onAddCommunityPost={() => (createCommunityPostOpen = true)}
				/>
			</div>
		{/if}
		{#if activeContent === 'profile'}
			<Profile
				profile={data.profile}
				posts={data.posts}
				hasMoreProfilePosts={data.hasMoreProfilePosts}
				stats={data.stats}
				profileId={data.profile.id}
				viewerId={data.viewerId ?? 0}
				{isOwner}
				viewerFollowsProfile={data.viewerFollowsProfile}
				canFollow={data.viewerId !== null && !isOwner}
			/>
		{:else if activeContent === 'friends'}
			<Friends
				friends={data.friends}
				followers={data.followers}
				following={data.following}
				viewerId={data.viewerId}
				{isOwner}
				{searchResults}
				{searchQuery}
				{peopleMessage}
				{peopleSucceeded}
			/>
		{:else if activeContent === 'communities'}
			<Communities
				communities={data.communities}
				ownedCommunities={data.ownedCommunities}
				browseCommunities={data.browseCommunities}
				viewerId={data.viewerId}
				{isOwner}
			/>
		{:else if activeContent === 'requests'}
			<Requests friendRequests={data.friendRequests} />
		{:else}
			<Settings
				profile={data.profile}
				{form}
				accountEmail={data.accountEmail}
				twoFactorEnabled={data.twoFactorEnabled}
				pendingTwoFactorSetup={data.pendingTwoFactorSetup}
				verifiedEmails={data.verifiedEmails}
				mailConfigured={data.mailConfigured}
			/>
		{/if}
	</SideCard>
</div>

{#if createCommunityOpen}
	<CommunityComposer onClose={() => (createCommunityOpen = false)} />
{/if}

{#if createCommunityPostOpen}
	<CommunityPostComposer
		communities={data.communities}
		ownedCommunities={data.ownedCommunities}
		onClose={() => (createCommunityPostOpen = false)}
	/>
{/if}
