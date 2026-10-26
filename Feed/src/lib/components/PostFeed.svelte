<script lang="ts">
	import { enhance } from '$app/forms';
	import PostCard from '$lib/components/PostCard.svelte';
	import type { FeedPost } from '$lib/types/social';

	type Props = {
		/** The first page of posts, loaded with the page. */
		posts: FeedPost[];
		/** Whether more posts exist beyond the first page. */
		hasMore: boolean;
		/** The action that loads the next page. */
		loadMoreAction?: string;
		emptyMessage?: string;
		/** Guests can read comments but every write sends them to sign in. */
		isGuest?: boolean;
	};

	let {
		posts,
		hasMore,
		loadMoreAction = '?/loadMorePosts',
		emptyMessage = 'No posts yet. Follow some people to fill your feed.',
		isGuest = false
	}: Props = $props();

	// Pages after the first are held here, so the feed can grow without the
	// first page being reloaded and the list restarting.
	let extraPosts = $state<FeedPost[]>([]);
	let reachedEnd = $state(false);

	const feedPosts = $derived([...posts, ...extraPosts]);
	const nextOffset = $derived(feedPosts.length);
	const moreAvailable = $derived(hasMore && !reachedEnd);

	async function loadMore({ result }: { result: { type: string; data?: unknown } }) {
		if (result.type === 'success') {
			const payload = result.data as { more?: FeedPost[]; hasMore?: boolean } | undefined;
			if (payload?.more?.length) {
				extraPosts = [...extraPosts, ...payload.more];
				if (!(payload.hasMore ?? false)) reachedEnd = true;
			} else {
				reachedEnd = true;
			}
		}
	}
</script>

{#if feedPosts.length}
	<div class="flex flex-col gap-5">
		{#each feedPosts as post (post.id)}
			<PostCard
				id={post.id}
				userId={post.userId}
				title={post.title}
				content={post.content}
				likes={post.likes}
				dislikes={post.dislikes}
				comments={post.commentCount}
				viewerReaction={post.viewerReaction}
				{isGuest}
			/>
		{/each}
	</div>

	{#if moreAvailable}
		<form
			method="POST"
			action={loadMoreAction}
			class="flex justify-center pt-2"
			use:enhance={() => loadMore}
		>
			<input type="hidden" name="offset" value={nextOffset} />
			<button type="submit" class="btn btn-sm preset-tonal">Load more posts</button>
		</form>
	{:else}
		<p class="py-4 text-center text-xs text-slate-500">You have reached the end.</p>
	{/if}
{:else}
	<p class="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-16 text-center text-sm text-slate-400">
		{emptyMessage}
	</p>
{/if}
