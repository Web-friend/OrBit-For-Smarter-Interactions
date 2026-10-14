<script lang="ts">
	import AddButton from '$lib/components/AddButton.svelte';
	import PostCard from '../../../../GitIgnoresTheseBitches/PostPlayGround/PostCard.svelte';
	import type { PublicProfile } from '$lib/types/public-profile';

	type ProfilePost = {
		id: number | string;
		userId: number;
		title: string;
		content: string | null;
		pending: boolean;
	};

	let { profile, posts }: { profile: PublicProfile; posts: ProfilePost[] } = $props();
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
					</div>
			</div>
		</div>
            <ul aria-label="Profile statistics" class="flex w-full flex-wrap items-center gap-x-6 gap-y-5 text-center text-sm text-surface-200">
				<li class="min-w-32 flex-1">Friends</li>
				<li class="min-w-32 flex-1">Followers</li>
				<li class="min-w-32 flex-1">Following</li>
				<li class="min-w-32 flex-1">Communities</li>
				<li class="min-w-32 flex-1">Own Communities</li>
			</ul>
			<div class="mt-6 flex justify-end">
				<AddButton />
			</div>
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
