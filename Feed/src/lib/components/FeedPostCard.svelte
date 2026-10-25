<script lang="ts">
	import type { FeedPost } from '$lib/types/social';

	type Props = {
		post: FeedPost;
		/** Renders a compact variant for the horizontal carousel. */
		compact?: boolean;
	};

	let { post, compact = false }: Props = $props();

	const author = $derived(
		post.authorExists
			? post.authorName ?? post.authorUsername ?? `User ${post.userId}`
			: 'Unknown author'
	);
	const handle = $derived(
		post.authorExists && post.authorUsername ? `@${post.authorUsername}` : null
	);
	const initial = $derived(author.slice(0, 1).toUpperCase());
</script>

<article
	class="card preset-outlined-surface-300-700 bg-surface-50-950/70 shadow-xl backdrop-blur-md {compact
		? 'p-5'
		: 'p-6 sm:p-8'}"
>
	<header class="flex items-center gap-4">
		{#if post.authorExists}
			<a
				href={`/${post.userId}/UserProfile`}
				class="grid size-12 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-surface-100 transition hover:border-cyan-300/40"
				aria-label={`${author}'s profile`}
			>
				<span aria-hidden="true" class="font-semibold">{initial}</span>
			</a>
		{:else}
			<div
				class="grid size-12 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-surface-400"
				aria-label="Author account no longer exists"
				title="Author account no longer exists"
			>
				<span aria-hidden="true" class="font-semibold">{initial}</span>
			</div>
		{/if}
		<div class="flex min-w-0 flex-1 flex-col">
			{#if post.authorExists}
				<a
					href={`/${post.userId}/UserProfile`}
					class="truncate font-semibold text-surface-50 transition hover:text-cyan-200"
				>
					{author}
				</a>
			{:else}
				<span
					class="truncate font-semibold text-surface-400"
					title="Author account no longer exists"
				>
					{author}
				</span>
			{/if}
			{#if handle}
				<span class="truncate text-xs text-surface-400">{handle}</span>
			{/if}
		</div>
	</header>

	<div class="mt-6 space-y-3">
		<h2 class="h3 text-surface-50">{post.title}</h2>
		{#if post.content}
			<p class="whitespace-pre-wrap text-sm leading-relaxed text-surface-200 sm:text-base">
				{post.content}
			</p>
		{/if}
	</div>
</article>
