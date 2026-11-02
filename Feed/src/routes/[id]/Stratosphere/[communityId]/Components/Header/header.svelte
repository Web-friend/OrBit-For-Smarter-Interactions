<script lang="ts">
	import type { CommunityDetail } from '$lib/types/stratosphere';

	type Props = {
		community: CommunityDetail;
	};

	let { community }: Props = $props();

	/**
	 * Gradient stops for the community badge, picked from the community id so
	 * every community keeps the same colours from visit to visit. The list is
	 * the one the directory page paints its mock badges with, extended by one
	 * entry, and the muted gradient at the end is the fallback.
	 */
	const ACCENTS = [
		'from-cyan-400/30 to-sky-500/10',
		'from-violet-400/30 to-indigo-500/10',
		'from-indigo-400/30 to-blue-500/10',
		'from-amber-300/30 to-orange-500/10',
		'from-emerald-300/30 to-teal-500/10',
		'from-fuchsia-400/30 to-pink-500/10'
	];

	const accent = $derived(
		ACCENTS[community.id % ACCENTS.length] ?? 'from-slate-400/20 to-slate-500/10'
	);

	/** Deterministic month names, so server and browser spell them the same. */
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

	/** The month and year a community was created, from its ISO timestamp. */
	function startedLabel(iso: string): string {
		const [year, month] = iso.split('-');
		const index = Math.min(Math.max(Number(month) - 1, 0), MONTHS.length - 1);
		return `${MONTHS[index]} ${year}`;
	}

	/** The first letters of the first words of a name, at most two. */
	function initials(name: string): string {
		return name
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((word) => word[0]?.toUpperCase() ?? '')
			.join('');
	}

	const badge = $derived(community.name.trim() ? initials(community.name) : '·');
</script>

<section aria-label={`${community.name} overview`}>
	<div class="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:gap-6 sm:p-6">
		<span
			class="grid size-16 shrink-0 place-items-center rounded-2xl border border-white/10 bg-gradient-to-br {accent} text-xl font-bold text-white/90 shadow-[0_0_28px_rgba(148,163,184,0.12)]"
			aria-hidden="true"
		>
			{badge}
		</span>

		<div class="min-w-0 flex-1 space-y-2">
			<h1 class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
				{community.name}
			</h1>
			{#if community.description}
				<p class="max-w-2xl text-sm leading-relaxed text-slate-400">
					{community.description}
				</p>
			{/if}

			<dl class="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-xs text-slate-500">
				{#if community.creatorName}
					<div class="flex items-center gap-2">
						<dt class="sr-only">Created by</dt>
						<dd class="font-medium text-slate-300">
							{community.creatorName}
							{#if community.creatorHandle}
								<span class="text-slate-500">@{community.creatorHandle}</span>
							{/if}
						</dd>
					</div>
					<span class="text-slate-600" aria-hidden="true">·</span>
				{/if}

				<div class="flex items-center gap-1.5">
					<dt class="sr-only">Members</dt>
					<dd>
						<strong class="font-semibold text-slate-300">{community.memberCount}</strong>
						{community.memberCount === 1 ? 'member' : 'members'}
					</dd>
				</div>
				<span class="text-slate-600" aria-hidden="true">·</span>

				<div class="flex items-center gap-1.5">
					<dt class="sr-only">Created</dt>
					<dd>since {startedLabel(community.createdAt)}</dd>
				</div>
			</dl>
		</div>
	</div>
</section>
