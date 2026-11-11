<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { CommunitySummary } from '$lib/types/social';

	type Props = {
		communities: CommunitySummary[];
		ownedCommunities: CommunitySummary[];
		onClose: () => void;
	};

	let { communities, ownedCommunities, onClose }: Props = $props();

	let submitting = $state(false);
	let message = $state('');
	let submitted = $state(false);

	// A community the user created is also a community they belong to, so the
	// owned list is merged in and de-duplicated before it reaches the select.
	const options = $derived(
		[...communities, ...ownedCommunities].filter(
			(community, index, all) => all.findIndex((other) => other.id === community.id) === index
		)
	);
</script>

<div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm">
	<div
		class="w-full max-w-2xl"
		role="dialog"
		aria-modal="true"
		aria-labelledby="create-community-post-title"
		tabindex="-1"
	>
		<form
			method="POST"
			action="?/publishCommunityPost"
			class="flex max-h-[90vh] flex-col gap-6 overflow-y-auto rounded-3xl border border-white/10 bg-slate-950/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8"
			use:enhance={() => async ({ result, update }) => {
				submitting = false;
				if (result.type === 'success') {
					await update();
					await invalidateAll();
					submitted = true;
					const moderationStatus =
						result.data && 'moderationStatus' in result.data ? result.data.moderationStatus : undefined;
					message = moderationStatus === 'pending'
						? 'Your post is waiting for admin approval before it appears in the community.'
						: 'Your post has been published.';
					return;
				}
				await update();
				if (result.type === 'failure') {
					message = typeof result.data?.message === 'string'
						? result.data.message
						: 'Could not publish your post.';
				}
			}}
			onsubmit={() => {
				submitting = true;
				message = '';
			}}
		>
			<header class="flex items-start justify-between gap-4">
				<div class="flex flex-col gap-1">
					<h2 id="create-community-post-title" class="h3 text-surface-50">Post to a community</h2>
					<p class="text-sm text-surface-300">Share something with the members of a community.</p>
				</div>
				<button type="button" class="btn btn-sm btn-ghost" aria-label="Close community post composer" onclick={onClose}>✕</button>
			</header>

			{#if submitted}
				<p role="status" class="rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-100">
					{message}
				</p>
				<footer class="flex justify-end border-t border-white/10 pt-5">
					<button type="button" class="btn btn-ghost" onclick={onClose}>Done</button>
				</footer>
			{:else}
			{#if options.length}
				<section class="flex flex-col gap-2">
					<label for="community-post-community" class="font-semibold text-surface-100">
						Community <span class="text-red-400">*</span>
					</label>
					<select id="community-post-community" name="communityId" class="select w-full" required>
						{#each options as community (community.id)}
							<option value={community.id}>{community.name}</option>
						{/each}
					</select>
				</section>
			{:else}
				<p class="rounded-xl border border-amber-400/20 bg-amber-400/10 p-3 text-sm text-amber-200">
					Join or create a community before posting to one.
				</p>
			{/if}

			<section class="flex flex-col gap-2">
				<label for="community-post-title" class="font-semibold text-surface-100">
					Title <span class="text-red-400">*</span>
				</label>
				<input
					id="community-post-title"
					name="title"
					class="input w-full"
					placeholder="Give your post a clear title"
					required
				/>
				<span class="text-xs text-surface-300">Title must contain at least five words.</span>
			</section>

			<section class="flex flex-col gap-2">
				<label for="community-post-body" class="font-semibold text-surface-100">
					Content <span class="font-normal text-surface-400">(optional)</span>
				</label>
				<textarea
					id="community-post-body"
					name="content"
					class="textarea min-h-32 w-full resize-y"
					placeholder="Write a little more, if you like..."
				></textarea>
			</section>

				{#if message}
					<p role="alert" class="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">
						{message}
					</p>
				{/if}

			<footer class="flex justify-end gap-3 border-t border-white/10 pt-5">
				<button type="button" class="btn btn-ghost" onclick={onClose}>Cancel</button>
				<button
					type="submit"
					class="btn bg-blue-500 text-white hover:bg-blue-600"
					disabled={submitting || !options.length}
				>
					{submitting ? 'Publishing…' : 'Publish'}
				</button>
			</footer>
			{/if}
		</form>
	</div>
</div>
