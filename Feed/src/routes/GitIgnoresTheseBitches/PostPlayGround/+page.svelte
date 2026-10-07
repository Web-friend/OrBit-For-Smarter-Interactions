<script lang="ts">
	import PostCard from './PostCard.svelte';
	import type { UserPost } from '$lib/types/user-post';

	let { data }: { data: { posts: UserPost[] } } = $props();
</script>

<svelte:head>
	<title>Posts</title>
	<meta name="description" content="Community posts." />
</svelte:head>

<main class="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6 sm:p-10">
	{#each data.posts as post (post.id)}
		<PostCard {...post} />
	{:else}
		<p class="rounded-xl border border-white/10 bg-white/5 p-8 text-center text-surface-300">No posts yet.</p>
	{/each}
</main>
