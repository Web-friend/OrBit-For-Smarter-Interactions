<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';

	type Props = {
		onClose: () => void;
	};

	let { onClose }: Props = $props();

	let submitting = $state(false);
	let message = $state('');
</script>

<div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm">
	<div
		class="w-full max-w-lg"
		role="dialog"
		aria-modal="true"
		aria-labelledby="create-community-title"
		tabindex="-1"
	>
		<form
			method="POST"
			action="?/createCommunity"
			class="flex flex-col gap-6 rounded-3xl border border-white/10 bg-slate-950/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8"
			use:enhance={() => async ({ result, update }) => {
				submitting = false;
				if (result.type === 'success') {
					await update();
					await invalidateAll();
					onClose();
					return;
				}
				await update();
				if (result.type === 'failure') {
					message = typeof result.data?.message === 'string'
						? result.data.message
						: 'Could not create the community.';
				}
			}}
			onsubmit={() => {
				submitting = true;
				message = '';
			}}
		>
			<header class="flex items-start justify-between gap-4">
				<div class="flex flex-col gap-1">
					<h2 id="create-community-title" class="h3 text-surface-50">Create a community</h2>
					<p class="text-sm text-surface-300">Give people a place to gather around a topic.</p>
				</div>
				<button type="button" class="btn btn-sm btn-ghost" aria-label="Close community composer" onclick={onClose}>✕</button>
			</header>

			<section class="flex flex-col gap-2">
				<label for="community-name" class="font-semibold text-surface-100">
					Name <span class="text-red-400">*</span>
				</label>
				<input
					id="community-name"
					name="name"
					class="input w-full"
					placeholder="Design systems"
					maxlength="60"
					required
				/>
			</section>

			<section class="flex flex-col gap-2">
				<label for="community-description" class="font-semibold text-surface-100">
					Description <span class="font-normal text-surface-400">(optional)</span>
				</label>
				<textarea
					id="community-description"
					name="description"
					class="textarea min-h-24 w-full resize-y"
					placeholder="What is this community about?"
				></textarea>
			</section>

			{#if message}
				<p role="alert" class="rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">
					{message}
				</p>
			{/if}

			<footer class="flex justify-end gap-3 border-t border-white/10 pt-5">
				<button type="button" class="btn btn-ghost" onclick={onClose}>Cancel</button>
				<button type="submit" class="btn bg-blue-500 text-white hover:bg-blue-600" disabled={submitting}>
					{submitting ? 'Creating…' : 'Create community'}
				</button>
			</footer>
		</form>
	</div>
</div>
