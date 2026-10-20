<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';

	interface Props {
		requestId: number;
		displayName: string;
		username: string | null;
		direction: 'incoming' | 'outgoing';
	}

	let { requestId, displayName, username, direction }: Props = $props();

	const initial = $derived((displayName || username || '?').slice(0, 1).toUpperCase());
	const label = $derived(username ? `@${username}` : 'No username yet');
</script>

<article class="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:bg-white/10">
	<div class="flex min-w-0 items-center gap-3">
		<div
			role="img"
			aria-label={`${displayName} avatar`}
			class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-sm font-semibold text-white"
		>
			{initial}
		</div>
		<div class="flex min-w-0 flex-col">
			<p class="truncate text-sm font-medium text-white">{displayName}</p>
			<p class="truncate text-xs text-surface-400">{label}</p>
		</div>
	</div>

	<div class="flex shrink-0 items-center gap-2">
		{#if direction === 'incoming'}
			<form method="POST" action="?/acceptRequest" use:enhance={() => async () => { await invalidateAll(); }}>
				<input type="hidden" name="requestId" value={requestId} />
				<button type="submit" class="btn btn-sm preset-filled-primary-500">Accept</button>
			</form>
			<form method="POST" action="?/declineRequest" use:enhance={() => async () => { await invalidateAll(); }}>
				<input type="hidden" name="requestId" value={requestId} />
				<button type="submit" class="btn btn-sm preset-tonal">Decline</button>
			</form>
		{:else}
			<span class="rounded-full border border-amber-300/20 bg-amber-300/10 px-2.5 py-1 text-xs text-amber-200">
				Pending
			</span>
		{/if}
	</div>
</article>
