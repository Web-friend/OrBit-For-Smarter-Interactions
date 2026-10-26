<script lang="ts">
	import PostCard from '$lib/components/PostCard.svelte';

	type PlaygroundPost = {
		id: number;
		userId: number;
		title: string;
		content: string | null;
		likes: number;
		dislikes: number;
		commentCount: number;
		viewerReaction: 'LIKE' | 'DISLIKE' | null;
	};

	let {
		data
	}: {
		data: { posts: PlaygroundPost[]; viewerId: number | null };
	} = $props();
</script>

<svelte:head>
	<title>Posts</title>
	<meta name="description" content="Community posts." />
</svelte:head>

<main class="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 sm:p-10">
	<header class="flex flex-wrap items-end justify-between gap-3 border-b border-white/10 pb-5">
		<div>
			<p class="text-[11px] font-medium uppercase tracking-[0.24em] text-amber-300/80">Dev playground</p>
			<h1 class="mt-1 text-2xl font-semibold tracking-tight text-slate-100">Post prototype</h1>
			<p class="mt-1 text-sm text-slate-400">Reads every row from Supabase in id order.</p>
		</div>
		<a
			href="/dev/playground/PostCardTemplate"
			class="rounded-lg border border-cyan-300/25 bg-cyan-400/10 px-4 py-2 text-sm font-medium text-cyan-100 transition hover:bg-cyan-300/15"
		>
			Open composer prototype →
		</a>
	</header>

	{#each data.posts as post (post.id)}
		<PostCard
			id={post.id}
			userId={post.userId}
			title={post.title}
			content={post.content}
			likes={post.likes}
			dislikes={post.dislikes}
			comments={post.commentCount}
			viewerReaction={post.viewerReaction}
			isGuest={data.viewerId === null}
		/>
	{:else}
		<p class="rounded-xl border border-white/10 bg-white/5 p-8 text-center text-surface-300">No posts yet.</p>
	{/each}
</main>
