<script lang="ts">
	import type { PageProps } from './$types';
	import Header from '../../../../../Header.svelte';
	import Decisionbar from './decisionbar.svelte';
	import CommunityUsersBoard from './CommunityUsersBoard.svelte';
	import Reports from './reports.svelte';
	import type { AdminMode } from '$lib/types/stratosphere';

	/** The label the three seats carry on the board's badge. */
	const MODE_LABEL: Record<AdminMode, string> = {
		absolute: 'Absolute admin',
		partial: 'Partial admin',
		view_only: 'View-only admin'
	};

	/** The badge tone, by how much the seat can do. */
	const MODE_TONE: Record<AdminMode, string> = {
		absolute: 'border-amber-300/25 bg-amber-300/10 text-amber-100',
		partial: 'border-sky-300/25 bg-sky-300/10 text-sky-100',
		view_only: 'border-violet-300/25 bg-violet-300/10 text-violet-100'
	};

	/** What each seat is told its board is for. */
	const MODE_SUMMARY: Record<AdminMode, string> = {
		absolute:
			'The whole board is yours: decide who walks in, hand out seats, kick people out, and settle the reports.',
		partial:
			'You watch over the community: the people in it and the reports on what they write. Decisions belong to the absolute admin.',
		view_only:
			'You look in at the people of the community. Your own posts can be pinned from the community feed as super posts.'
	};

	let { data }: PageProps = $props();

	const base = $derived(`/${data.userId}/Stratosphere`);
	const communityHref = $derived(`${base}/${data.community.id}`);

	/** Every open count the board measures, for the chips on the banner. */
	const counts = $derived({
		joinRequests: data.joinRequests.length,
		openReports: data.reports.filter((report) => report.status === 'open').length
	});

	/** The requests section is for watching; only the absolute seat answers. */
	const mayWatchRequests = $derived(data.viewerMode !== 'view_only');
</script>

<svelte:head>
	<title>Admin board · {data.community.name} · Orbit</title>
	<meta
		name="description"
		content="The admin board of {data.community.name}: requests, members, seats and reports."
	/>
</svelte:head>

<Header {data} />

<main class="mx-auto w-full max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
	<div class="space-y-6">
		<section
			class="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60 shadow-[0_18px_50px_rgba(2,6,23,0.45)] backdrop-blur-xl"
		>
			<div
				class="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-violet-500/10 via-transparent to-slate-900/0 px-5 py-4 sm:px-6"
			>
				<div class="min-w-0">
					<p class="text-xs font-semibold uppercase tracking-[0.16em] text-violet-300/70">
						Admin board
					</p>
					<h1 class="truncate text-xl font-semibold tracking-tight text-slate-100">
						{data.community.name}
					</h1>
				</div>

				<span
					class="rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] {MODE_TONE[data.viewerMode]}"
				>
					{MODE_LABEL[data.viewerMode]}
				</span>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
				<p class="max-w-xl text-xs leading-relaxed text-slate-400">
					{MODE_SUMMARY[data.viewerMode]}
				</p>

				<div class="flex flex-wrap items-center gap-3">
					{#if mayWatchRequests}
						<span
							class="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-slate-300"
						>
							<span aria-hidden="true">✉</span>
							{counts.joinRequests} waiting
						</span>
					{/if}
					{#if data.mayViewReports}
						<span
							class="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-xs text-slate-300"
						>
							<span aria-hidden="true">⚑</span>
							{counts.openReports} open reports
						</span>
					{/if}
					<a
						href={communityHref}
						class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-xs font-semibold text-slate-300 transition hover:border-violet-300/40 hover:bg-violet-300/[0.08] hover:text-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
					>
						<span aria-hidden="true">←</span>
						Back to {data.community.name}
					</a>
				</div>
			</div>
		</section>

		{#if mayWatchRequests}
			<section
				aria-labelledby="board-requests-heading"
				class="rounded-2xl border border-white/10 bg-slate-950/60 p-5 shadow-[0_12px_36px_rgba(2,6,23,0.35)] sm:p-6"
			>
				<div class="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
					<h2 id="board-requests-heading" class="text-lg font-semibold tracking-tight text-slate-100">
						Waiting to join
					</h2>
					<span class="text-xs text-slate-500">{counts.joinRequests} of them</span>
				</div>
				<Decisionbar decisions={data.joinRequests} mayDecide={data.mayDecide} />
			</section>
		{/if}

		<section
			aria-labelledby="board-members-heading"
			class="rounded-2xl border border-white/10 bg-slate-950/60 p-5 shadow-[0_12px_36px_rgba(2,6,23,0.35)] sm:p-6"
		>
			<div class="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
				<h2 id="board-members-heading" class="text-lg font-semibold tracking-tight text-slate-100">
					The people
				</h2>
				<span class="text-xs text-slate-500">
					{data.community.memberCount}
					{data.community.memberCount === 1 ? 'member' : 'members'}
				</span>
			</div>
			<CommunityUsersBoard
				members={data.members}
				communityCreatorId={data.community.creatorId}
				viewerId={data.userId}
				mayKick={data.mayKick}
				mayAssign={data.mayAssign}
			/>
		</section>

		{#if data.mayViewReports}
			<section
				aria-labelledby="board-reports-heading"
				class="rounded-2xl border border-white/10 bg-slate-950/60 p-5 shadow-[0_12px_36px_rgba(2,6,23,0.35)] sm:p-6"
			>
				<div class="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
					<h2 id="board-reports-heading" class="text-lg font-semibold tracking-tight text-slate-100">
						Reported content
					</h2>
					<span class="text-xs text-slate-500">{counts.openReports} of them open</span>
				</div>
				<Reports reports={data.reports} mayResolve={data.mayResolve} />
			</section>
		{/if}
	</div>
</main>
