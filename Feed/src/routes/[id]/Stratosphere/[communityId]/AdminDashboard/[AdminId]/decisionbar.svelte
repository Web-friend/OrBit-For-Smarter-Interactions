<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { AdminBoardJoinRequest } from '$lib/types/stratosphere';

	type Props = {
		/** The join requests still waiting, newest first. */
		decisions: AdminBoardJoinRequest[];
		/**
		 * Whether the seat that reads this board may answer a request.
		 * Without it the list is watch-only, and the buttons stay off.
		 */
		mayDecide: boolean;
	};

	let { decisions, mayDecide }: Props = $props();

	/** Deterministic month names, so server and browser spell them the same. */
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

	function shortDate(iso: string): string {
		const [year, month, day] = iso.split('-');
		const index = Math.min(Math.max(Number(month) - 1, 0), MONTHS.length - 1);
		return `${MONTHS[index]} ${Number(day)}`;
	}

	function initial(name: string | null): string {
		return name?.trim()?.[0]?.toUpperCase() ?? '·';
	}

	function refresh() {
		return async () => {
			await invalidateAll();
		};
	}
</script>

{#if decisions.length}
	<ul class="flex flex-col gap-3">
		{#each decisions as request (request.id)}
			<li
				class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4"
			>
				<div class="flex min-w-0 items-center gap-3">
					<span
						class="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-gradient-to-br from-slate-400/20 to-slate-500/10 text-xs font-bold text-white/90"
						aria-hidden="true"
					>
						{initial(request.name)}
					</span>
					<div class="min-w-0">
						<div class="flex flex-wrap items-center gap-2">
							<p class="truncate text-sm font-medium text-slate-100">
								{request.name ?? 'A removed account'}
							</p>
							{#if request.username}
								<span class="truncate text-xs text-slate-500">@{request.username}</span>
							{/if}
							<span class="text-xs text-slate-600" aria-hidden="true">·</span>
							<span class="text-xs text-slate-500">asked {shortDate(request.requestedAt)}</span>
						</div>
						{#if request.note}
							<p class="mt-1 line-clamp-2 text-xs text-slate-400">{request.note}</p>
						{/if}
					</div>
				</div>

				{#if mayDecide}
					<div class="flex items-center gap-2">
						<form method="POST" action="?/acceptJoinRequest" use:enhance={refresh}>
							<input type="hidden" name="requestId" value={request.id} />
							<button
								type="submit"
								class="inline-flex h-9 items-center rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-3.5 text-xs font-semibold text-emerald-100 transition hover:border-emerald-200/50 hover:bg-emerald-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
							>
								Accept
							</button>
						</form>
						<form method="POST" action="?/declineJoinRequest" use:enhance={refresh}>
							<input type="hidden" name="requestId" value={request.id} />
							<button
								type="submit"
								class="inline-flex h-9 items-center rounded-xl border border-white/10 bg-white/[0.03] px-3.5 text-xs font-semibold text-slate-300 transition hover:border-rose-300/40 hover:bg-rose-300/[0.08] hover:text-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
							>
								Decline
							</button>
						</form>
					</div>
				{:else}
					<span class="text-xs text-slate-600">Waiting on the absolute admin</span>
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<p class="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center text-xs text-slate-500">
		No one is waiting to join right now.
	</p>
{/if}
