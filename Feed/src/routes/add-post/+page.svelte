<script lang="ts">
	import PostComposer from '$lib/components/PostComposer.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Add a post · Orbit</title>
	<meta name="description" content="Write and publish a new post." />
</svelte:head>

<main class="mx-auto w-full max-w-2xl px-4 py-16 text-slate-200 sm:px-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<h1 class="text-2xl font-semibold">Add a post</h1>
		<a href="/" class="btn btn-sm preset-tonal">Back home</a>
	</div>
	<p class="mt-2 text-sm text-slate-400">Use the post composer to share something new.</p>

	<div class="mt-8">
		<PostComposer {form} action="?/publish" />
	</div>
</main>
