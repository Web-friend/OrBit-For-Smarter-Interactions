<script lang="ts">
	import PostComposer from '$lib/components/PostComposer.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
</script>

<svelte:head>
	<title>Create a post</title>
	<meta name="description" content="Compose a community post." />
</svelte:head>

<main class="mx-auto w-full max-w-2xl p-4 sm:p-8">
	<PostComposer {form} />
</main>
