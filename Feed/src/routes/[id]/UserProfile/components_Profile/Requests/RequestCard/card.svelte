<script lang="ts">
	interface Props {
		name?: string;
		username?: string;
		status?: string;
	}

	let { name = 'johndoe', username = 'John Doe', status = 'Pending' }: Props = $props();

	const initial = $derived((username || name).slice(0, 1).toUpperCase());
</script>

<article class="flex items-center justify-between gap-4 rounded-lg border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:bg-white/10">
	<div class="flex items-center gap-3">
		<div
			role="img"
			aria-label={`${username} avatar`}
			class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-sm font-semibold text-white"
		>
			{initial}
		</div>
		<div class="flex flex-col">
			<p class="text-sm font-medium text-white">{username}</p>
			<p class="text-xs text-surface-400">@{name} · {status}</p>
		</div>
	</div>

	<div class="flex shrink-0 items-center gap-2">
		<button type="button" class="btn btn-sm preset-filled-primary-500">Accept</button>
		<button type="button" class="btn btn-sm preset-tonal">Decline</button>
	</div>
</article>