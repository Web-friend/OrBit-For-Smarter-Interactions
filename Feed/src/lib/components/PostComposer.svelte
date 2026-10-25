<script lang="ts">
	import { enhance } from '$app/forms';

	type FormResult = { success: boolean; message?: string } | null | undefined;
	type Props = {
		form?: FormResult;
		action?: string;
		onPublished?: () => void | Promise<void>;
		onCancel?: () => void;
	};

	let { form, action = '?/publish', onPublished, onCancel }: Props = $props();
	let title = $state('');
	let body = $state('');
	let submitting = $state(false);
	let actionMessage = $state('');

	let titleWordCount = $derived(title.trim() ? title.trim().split(/\s+/).length : 0);
</script>

<form
	method="POST"
	{action}
	class="flex max-h-[90vh] flex-col gap-6 overflow-y-auto rounded-3xl border border-white/10 bg-slate-950/95 p-5 shadow-2xl backdrop-blur-xl sm:p-8"
	use:enhance={() => async ({ result, update }) => {
		submitting = false;
		if (result.type === 'success') {
			actionMessage = '';
			await update({ reset: true });
			await onPublished?.();
		} else {
			await update();
			if (result.type === 'failure') {
				const message = result.data?.message;
				actionMessage = typeof message === 'string' ? message : 'Could not publish your post.';
			}
		}
	}}
	onsubmit={() => {
		submitting = true;
		actionMessage = '';
	}}
>
	<header class="flex items-start justify-between gap-4">
		<div class="flex flex-col gap-1">
			<h2 id="create-post-title" class="h3 text-surface-50">Create a post</h2>
			<p class="text-sm text-surface-300">Share something with the community.</p>
		</div>
		{#if onCancel}
			<button type="button" class="btn btn-sm btn-ghost" aria-label="Close post composer" onclick={onCancel}>✕</button>
		{/if}
	</header>

	<section class="flex flex-col gap-2" aria-labelledby="post-title-label">
		<div class="flex items-center justify-between gap-3">
			<label id="post-title-label" for="post-title" class="font-semibold text-surface-100">Title <span class="text-red-400">*</span></label>
			<span class:text-red-400={titleWordCount > 0 && titleWordCount < 5} class="text-xs text-surface-300">{titleWordCount} / 5 words minimum</span>
		</div>
		<input id="post-title" name="title" class="input w-full" bind:value={title} placeholder="Give your post a clear title" aria-describedby="title-word-count" required />
		<span id="title-word-count" class="sr-only">Title must contain at least five words.</span>
	</section>

	<section class="flex flex-col gap-4" aria-labelledby="post-content-label">
		<div class="flex flex-col gap-1">
			<h3 id="post-content-label" class="font-semibold text-surface-100">Content <span class="font-normal text-surface-400">(optional)</span></h3>
			<label for="post-body" class="sr-only">Optional post text</label>
			<textarea id="post-body" name="content" class="textarea min-h-40 w-full resize-y" bind:value={body} placeholder="Write a little more, if you like..."></textarea>
		</div>
	</section>

	{#if form?.success}
		<p role="status" class="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-200">
			Post cached in Valkey and queued for Supabase publication after 60 seconds.
		</p>
	{:else if actionMessage || (form && !form.success)}
		<p role="alert" class="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{actionMessage || form?.message}</p>
	{/if}

	<footer class="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
		<p class="text-sm text-surface-400">Posts are visible to everyone on Orbit.</p>
		<div class="flex gap-3">
			{#if onCancel}<button type="button" class="btn btn-ghost" onclick={onCancel}>Cancel</button>{/if}
			<button type="submit" class="btn bg-blue-500 text-white hover:bg-blue-600" disabled={submitting}>
				{submitting ? 'Publishing…' : 'Publish'}
			</button>
		</div>
	</footer>
</form>
