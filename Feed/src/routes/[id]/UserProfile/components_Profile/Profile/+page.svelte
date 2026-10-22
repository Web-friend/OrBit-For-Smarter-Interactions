<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import PostCard from '../../../../GitIgnoresTheseBitches/PostPlayGround/PostCard.svelte';
	import ChatButton from '$lib/components/ChatButton.svelte';
	import type { PublicProfile } from '$lib/types/public-profile';
	import type { ProfileStats } from '$lib/types/social';

	type ProfilePost = {
		id: number | string;
		userId: number;
		title: string;
		content: string | null;
		pending: boolean;
	};

	type Props = {
		profile: PublicProfile;
		posts: ProfilePost[];
		stats: ProfileStats;
		profileId: number;
		/** The account looking at the profile. */
		viewerId: number;
		isOwner: boolean;
		viewerFollowsProfile: boolean;
		canFollow: boolean;
	};

	let {
		profile,
		posts,
		stats,
		profileId,
		viewerId,
		isOwner,
		viewerFollowsProfile,
		canFollow
	}: Props = $props();

	let bioExpanded = $state(false);

	const statItems = $derived([
		{ label: 'Friends', value: stats.friends },
		{ label: 'Followers', value: stats.followers },
		{ label: 'Following', value: stats.following },
		{ label: 'Communities', value: stats.communities },
		{ label: 'Own Communities', value: stats.ownCommunities }
	]);
</script>

<div class="flex w-full flex-col gap-6 px-6 py-6 sm:px-10 sm:py-8">
	<section aria-label="Profile summary" class="rounded-xl border border-white/10 bg-white/5 p-8 backdrop-blur-md sm:p-10">
		<div class="flex flex-col items-center gap-16">
				<div class="flex flex-col items-center gap-8 text-center">
					<div role="img" aria-label="User avatar placeholder" class="grid size-16 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-xl font-semibold text-white">
						{(profile.username ?? profile.name ?? 'U').slice(0, 1).toUpperCase()}
					</div>
					<div class="flex flex-col gap-3">
						<h1 class="h3">{profile.username ?? profile.name ?? 'User'}</h1>
						<p class="text-sm text-surface-300">{profile.selectedPlan ?? profile.workspaceType ?? 'Member'}</p>
						{#if profile.description}
							<div class="flex max-w-2xl flex-col items-center gap-2">
								<p
									class="text-sm whitespace-pre-wrap text-surface-300 {bioExpanded
										? ''
										: 'line-clamp-4'}"
								>
									{profile.description}
								</p>
								{#if profile.description.length > 240}
									<button
										type="button"
										class="text-xs font-medium text-cyan-300 transition hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
										aria-expanded={bioExpanded}
										onclick={() => (bioExpanded = !bioExpanded)}
									>
										{bioExpanded ? 'Show less' : 'Read more'}
									</button>
								{/if}
							</div>
						{/if}
						<section aria-label="Profile skills" class="mb-8 flex max-w-2xl flex-col items-center gap-3">
							<h2 class="text-xs font-semibold uppercase tracking-wider text-surface-400">Skills</h2>
							{#if profile.skills.length}
								<ul class="flex flex-wrap justify-center gap-2">
									{#each profile.skills as skill (skill)}
										<li class="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs text-cyan-100">{skill}</li>
									{/each}
								</ul>
							{:else}
								<p class="text-sm text-surface-400">No skills added yet.</p>
							{/if}
						</section>

						{#if canFollow}
							<form
								method="POST"
								action={viewerFollowsProfile ? '?/unfollow' : '?/follow'}
								use:enhance={() => async () => {
									await invalidateAll();
								}}
							>
								<input type="hidden" name="userId" value={profileId} />
								<button type="submit" class="btn {viewerFollowsProfile ? 'preset-tonal' : 'preset-filled-primary-500'}">
									{viewerFollowsProfile ? 'Unfollow' : 'Follow'}
								</button>
							</form>
						{:else if isOwner}
							<p class="text-xs text-surface-400">This is your profile.</p>
						{/if}

						{#if !isOwner}
							<ChatButton {viewerId} userId={profileId} label="Message" />
						{/if}
					</div>
			</div>
		</div>
            <ul aria-label="Profile statistics" class="flex w-full flex-wrap items-center gap-x-6 gap-y-5 text-center text-sm text-surface-200">
				{#each statItems as stat (stat.label)}
					<li class="min-w-32 flex-1">
						<span class="block text-2xl font-semibold text-white">{stat.value}</span>
						<span class="block">{stat.label}</span>
					</li>
				{/each}
			</ul>
	</section>

	<section aria-labelledby="personal-posts-heading" class="flex flex-col gap-5 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md sm:p-6">
		<div class="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
			<h2 id="personal-posts-heading" class="h4">Personal Posts</h2>
			<span class="text-xs text-surface-400">{posts.length} {posts.length === 1 ? 'post' : 'posts'}</span>
		</div>
		{#if posts.length}
			<div class="flex flex-col gap-5">
				{#each posts as post (post.id)}
					<PostCard {...post} />
				{/each}
			</div>
		{:else}
			<p class="py-8 text-center text-sm text-surface-400">No personal posts yet.</p>
		{/if}
	</section>
</div>
