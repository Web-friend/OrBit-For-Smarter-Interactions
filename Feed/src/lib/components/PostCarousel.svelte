<script lang="ts">
	import FeedPostCard from '$lib/components/FeedPostCard.svelte';
	import type { FeedPost } from '$lib/types/social';

	type Props = {
		posts: FeedPost[];
		/** Shown when there is nothing to show. */
		emptyMessage?: string;
	};

	let { posts, emptyMessage = 'No posts yet.' }: Props = $props();
</script>

{#if posts.length}
	<div
		role="region"
		aria-label="Recommended posts carousel"
		class="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4"
	>
		{#each posts as post (post.id)}
			<div class="w-[78vw] max-w-[24rem] shrink-0 snap-start">
				<FeedPostCard {post} compact />
			</div>
		{/each}
	</div>
{:else}
	<p class="rounded-2xl border border-cyan-200/10 bg-cyan-300/[0.035] px-6 py-12 text-center text-sm text-slate-500">
		{emptyMessage}
	</p>
{/if}
