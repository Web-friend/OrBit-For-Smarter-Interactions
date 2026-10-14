<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import AddButton from '$lib/components/AddButton.svelte';
	import PostComposer from '$lib/components/PostComposer.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let createPostOpen = $state(false);

	async function handlePostPublished() {
		createPostOpen = false;
		await invalidateAll();
	}
</script>

<AddButton onAddPost={() => (createPostOpen = true)} />

{#if createPostOpen && data.canCreatePost}
	<div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm">
		<div class="w-full max-w-2xl" role="dialog" aria-modal="true" aria-labelledby="create-post-title" tabindex="-1">
			<PostComposer action="?/publish" {form} onPublished={handlePostPublished} onCancel={() => (createPostOpen = false)} />
		</div>
	</div>
{/if}