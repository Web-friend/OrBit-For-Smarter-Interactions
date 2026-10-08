<script lang="ts">
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	let title = $state('');
	let body = $state('');
	let flair = $state('');
	let textVideoFiles = $state<File[]>([]);
	let attachments = $state<File[]>([]);

	let titleWordCount = $derived(title.trim() ? title.trim().split(/\s+/).length : 0);

	function collectFiles(event: Event, destination: 'textVideo' | 'attachments') {
		const input = event.currentTarget as HTMLInputElement;
		const files = Array.from(input.files ?? []);
		if (destination === 'textVideo') textVideoFiles = [...textVideoFiles, ...files];
		else attachments = [...attachments, ...files];
	}

</script>

<svelte:head>
	<title>Create a post</title>
	<meta name="description" content="Compose a community post." />
</svelte:head>

<main class="mx-auto w-full max-w-2xl p-4 sm:p-8">
	<form method="POST" action="?/publish" class="flex flex-col gap-6 rounded-3xl border border-white/10 bg-surface-50-950/70 p-5 shadow-xl backdrop-blur-md sm:p-8">
		<header class="flex flex-col gap-1">
			<h1 class="h3 text-surface-50">Create a post</h1>
			<p class="text-sm text-surface-300">Share something with the community.</p>
		</header>

		<section class="flex flex-col gap-2" aria-labelledby="post-title-label">
			<div class="flex items-center justify-between gap-3">
				<label id="post-title-label" for="post-title" class="font-semibold text-surface-100">Title <span class="text-red-400">*</span></label>
				<span class:text-red-400={titleWordCount > 0 && titleWordCount < 5} class="text-xs text-surface-300">{titleWordCount} / 5 words minimum</span>
			</div>
			<input
				id="post-title"
				name="title"
				class="input w-full"
				bind:value={title}
				placeholder="Give your post a clear title"
				aria-describedby="title-word-count"
				required
			/>
			<span id="title-word-count" class="sr-only">Title must contain at least five words.</span>
		</section>

		<section class="flex flex-col gap-4" aria-labelledby="post-content-label">
			<div class="flex flex-col gap-1">
				<h2 id="post-content-label" class="font-semibold text-surface-100">Content <span class="font-normal text-surface-400">(optional)</span></h2>
				<label for="post-body" class="sr-only">Optional post text</label>
				<textarea id="post-body" name="content" class="textarea min-h-56 w-full resize-y" bind:value={body} placeholder="Write a little more, if you like..."></textarea>
			</div>

			<div class="flex flex-wrap items-center gap-3" aria-label="Add attachments">
				<span class="mr-1 text-sm text-surface-400">Add to your post</span>
				<label for="text-video-files" class="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-sky-400/20 bg-sky-400/10 px-3 py-2 text-sm text-sky-300 transition hover:bg-sky-400/20" title="Add text files">
					<svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M7 3.75h7l4 4v12.5H7a2 2 0 0 1-2-2v-12.5a2 2 0 0 1 2-2Z"/><path stroke-linecap="round" d="M14 4v4h4M8.5 12h7m-7 3.5h7"/></svg>
					<span>Text</span>
				</label>
				<input id="text-video-files" type="file" accept="text/*" multiple class="sr-only" onchange={(event) => collectFiles(event, 'textVideo')} />
				<label for="video-files" class="inline-flex cursor-pointer items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-3 py-2 text-sm text-violet-300 transition hover:bg-violet-400/20" title="Add videos">
					<svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path stroke-linecap="round" stroke-linejoin="round" d="m10 9 5 3-5 3V9Z"/></svg>
					<span>Video</span>
				</label>
				<input id="video-files" type="file" accept="video/*" multiple class="sr-only" onchange={(event) => collectFiles(event, 'textVideo')} />
				<label for="post-files" class="inline-flex cursor-pointer items-center gap-2 rounded-full border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-sm text-amber-300 transition hover:bg-amber-400/20" title="Add files">
					<svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path stroke-linecap="round" stroke-linejoin="round" d="M13 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7m-9 3 9-9m-6 0h6v6"/></svg>
					<span>Files</span>
				</label>
				<input id="post-files" type="file" multiple class="sr-only" onchange={(event) => collectFiles(event, 'attachments')} />
			</div>
			{#if textVideoFiles.length || attachments.length}
				<div class="flex flex-wrap gap-2" aria-live="polite">
					{#each textVideoFiles as file, i (`${file.name}-${i}`)}<span class="max-w-full truncate rounded-full bg-surface-800 px-3 py-1 text-xs text-surface-200">{file.name}</span>{/each}
					{#each attachments as file, i (`${file.name}-${i}`)}<span class="max-w-full truncate rounded-full bg-surface-800 px-3 py-1 text-xs text-surface-200">{file.name}</span>{/each}
				</div>
			{/if}
		</section>

		<section class="flex flex-col gap-2" aria-labelledby="post-flair-label">
			<label id="post-flair-label" for="post-flair" class="font-semibold text-surface-100">Flair <span class="font-normal text-surface-400">(optional)</span></label>
			<select id="post-flair" class="select w-full" bind:value={flair}>
				<option value="">Choose a category</option>
				<option value="discussion">Discussion</option>
				<option value="question">Question</option>
				<option value="showcase">Showcase</option>
				<option value="resource">Resource</option>
				<option value="other">Other</option>
			</select>
		</section>

		{#if form?.success}
			<p role="status" class="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3 text-sm text-emerald-200">
				Post cached in Valkey and queued for Supabase publication after 60 seconds.
			</p>
		{:else if form && !form.success}
			<p role="alert" class="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">{form.message}</p>
		{/if}

		<footer class="flex flex-col gap-3 border-t border-white/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
			<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
				<label for="post-privacy" class="text-sm font-medium text-surface-200">Who can see this?</label>
				<select id="post-privacy" class="select w-full sm:w-auto px-2 py-0.5">
					<option value="public">Everyone</option>
					<option value="community">Community members</option>
					<option value="private">Only me</option>
				</select>
			</div>
			<button type="submit" class="btn bg-blue-500 hover:bg-blue-600 text-white w-full gap-2 sm:w-auto">
				<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="m5 12 14-7-5 14-3-6-6-1Z"/><path stroke-linecap="round" stroke-linejoin="round" d="m11 13 4-4"/></svg>
				Publish
			</button>
		</footer>
	</form>
</main>
