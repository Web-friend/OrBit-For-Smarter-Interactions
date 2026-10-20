<script lang="ts">
	import type { CommunitySummary } from '$lib/types/social';

	type Props = {
		communities: CommunitySummary[];
		emptyMessage?: string;
	};

	let { communities, emptyMessage = 'No communities yet.' }: Props = $props();
</script>

{#if communities.length}
	<div
		role="region"
		aria-label="Recommended communities carousel"
		class="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-4"
	>
		{#each communities as community (community.id)}
			<article
				class="flex h-52 w-[78vw] max-w-[19rem] shrink-0 snap-start flex-col justify-between rounded-2xl border border-violet-200/10 bg-gradient-to-br from-violet-300/[0.035] via-slate-900/50 to-slate-950/80 p-5 shadow-[0_0_26px_rgba(167,139,250,0.045),0_16px_34px_rgba(2,6,23,0.3)] transition duration-300 hover:border-violet-200/25 hover:shadow-[0_0_30px_rgba(167,139,250,0.09),0_16px_34px_rgba(2,6,23,0.4)] sm:h-56 sm:w-[calc((100%-2rem)/3)]"
			>
				<div class="flex flex-col gap-2">
					<h3 class="truncate font-semibold text-slate-100">{community.name}</h3>
					<p class="line-clamp-3 text-sm leading-relaxed text-slate-400">
						{community.description ?? 'No description yet.'}
					</p>
				</div>
				<p class="text-xs text-slate-500">
					{community.memberCount} {community.memberCount === 1 ? 'member' : 'members'}
				</p>
			</article>
		{/each}
	</div>
{:else}
	<p class="rounded-2xl border border-violet-200/10 bg-violet-300/[0.035] px-6 py-12 text-center text-sm text-slate-500">
		{emptyMessage}
	</p>
{/if}
