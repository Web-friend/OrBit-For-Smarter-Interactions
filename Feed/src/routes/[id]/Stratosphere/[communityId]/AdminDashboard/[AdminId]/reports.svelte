<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { AdminBoardReport } from '$lib/types/stratosphere';

	type Props = {
		/** The reports the community holds, newest first. */
		reports: AdminBoardReport[];
		/** Whether the seat may act on a report; without it the cards are read-only. */
		mayResolve: boolean;
	};

	let { reports, mayResolve }: Props = $props();

	/** Deterministic month names, so server and browser spell them the same. */
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

	function shortDate(iso: string): string {
		const [year, month, day] = iso.split('-');
		const index = Math.min(Math.max(Number(month) - 1, 0), MONTHS.length - 1);
		return `${MONTHS[index]} ${Number(day)}`;
	}

	/** The colour a status chip carries, by how far the report is settled. */
	const STATUS_TONE: Record<string, string> = {
		open: 'border-amber-300/25 bg-amber-300/10 text-amber-100',
		dismissed: 'border-white/10 bg-white/5 text-slate-400',
		removed: 'border-rose-300/25 bg-rose-300/10 text-rose-100'
	};

	/** 'open' reports are waiting for the absolute admin; nothing else gets buttons. */
	function isOpen(report: AdminBoardReport): boolean {
		return report.status === 'open';
	}

	function refresh() {
		return async () => {
			await invalidateAll();
		};
	}
</script>

{#if reports.length}
	<ul class="flex flex-col gap-3">
		{#each reports as report (report.id)}
			<li
				class="rounded-xl border border-white/10 bg-white/[0.03] p-4 {isOpen(report)
					? 'border-amber-300/15'
					: ''}"
			>
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span
						class="rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] {STATUS_TONE[report.status] ?? STATUS_TONE.dismissed}"
					>
						{report.status}
					</span>
					<span class="text-xs text-slate-600">reported {shortDate(report.createdAt)}</span>
				</div>

				<div class="mt-3 space-y-3">
					<div class="rounded-lg border border-white/10 bg-white/[0.02] p-3">
						{#if report.postId}
							<div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
								{#if report.postAuthorName}
									<span class="font-medium text-slate-300">{report.postAuthorName}</span>
								{:else}
									<span>A removed account</span>
								{/if}
								<span class="text-slate-600" aria-hidden="true">·</span>
								<span>{report.postCreatedAt ? shortDate(report.postCreatedAt) : ''}</span>
							</div>
							<p class="mt-2 text-sm font-semibold text-slate-100">{report.postTitle}</p>
							{#if report.postPreview}
								<p class="mt-1 text-xs leading-relaxed text-slate-400">{report.postPreview}</p>
							{/if}
						{:else}
							<p class="text-xs italic text-slate-500">
								The post this report carries is gone.
							</p>
						{/if}
					</div>

					<div class="text-xs text-slate-500">
						Reported by {report.reporterName ?? 'a removed account'}
						{#if report.reason}
							<span class="text-slate-400">— {report.reason}</span>
						{/if}
					</div>

					{#if report.status !== 'open' && report.resolvedAt}
						<p class="text-xs text-slate-600">
							{report.status}
							by {report.resolverName ?? 'a removed account'} · {shortDate(report.resolvedAt)}
						</p>
					{/if}
				</div>

				{#if mayResolve && isOpen(report)}
					<div class="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-white/10 pt-3">
						<form method="POST" action="?/dismissReport" use:enhance={refresh}>
							<input type="hidden" name="reportId" value={report.id} />
							<button
								type="submit"
								class="inline-flex h-9 items-center rounded-xl border border-white/10 bg-white/[0.03] px-3.5 text-xs font-semibold text-slate-300 transition hover:border-sky-300/40 hover:bg-sky-300/[0.08] hover:text-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
							>
								Dismiss
							</button>
						</form>
						<form method="POST" action="?/removePost" use:enhance={refresh}>
							<input type="hidden" name="reportId" value={report.id} />
							<button
								type="submit"
								class="inline-flex h-9 items-center rounded-xl border border-rose-300/25 bg-rose-400/10 px-3.5 text-xs font-semibold text-rose-100 transition hover:border-rose-200/50 hover:bg-rose-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
							>
								Remove the post
							</button>
						</form>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<p class="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center text-xs text-slate-500">
		Nothing has been reported. May it stay that way.
	</p>
{/if}
