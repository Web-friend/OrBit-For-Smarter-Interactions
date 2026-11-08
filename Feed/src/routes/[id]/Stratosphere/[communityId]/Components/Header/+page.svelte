<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { CommunityDetail, AdminMode } from '$lib/types/stratosphere';
	import Banner from './header.svelte';

	type Props = {
		community: CommunityDetail;
		/** The viewer's role in this community, or null when they are not a member. */
		viewerRole: string | null;
		/** The base of the Stratosphere pages, for the way back. */
		base: string;
		isGuest: boolean;
		/** The seat the viewer holds on the admin board, when the community gave one. */
		viewerAdminMode: AdminMode | null;
		/** The working link on their own board, or null when there is none. */
		adminBoardHref: string | null;
		/** The join requests still waiting, for the badge on the board link. */
		adminPendingJoinRequests: number;
		/** The reports still open, for the badge on the board link. */
		adminOpenReports: number;
		/** Whether the viewer's ask to join is still on the queue. */
		hasPendingJoinRequest: boolean;
	};

	let {
		community,
		viewerRole,
		base,
		isGuest,
		viewerAdminMode,
		adminBoardHref,
		adminPendingJoinRequests,
		adminOpenReports,
		hasPendingJoinRequest
	}: Props = $props();

	function refresh() {
		return async () => {
			await invalidateAll();
		};
	}

	/** A role is only worth a badge when it is more than plain membership. */
	const viewerBadge = $derived(
		viewerRole !== null && viewerRole !== 'member' ? viewerRole : null
	);

	const isOwner = $derived(viewerRole === 'owner');
	const aiModerationHref = $derived(adminBoardHref ? `${adminBoardHref}#ai-moderation` : null);

	/** The counts the board entry shows when there is anything to show. */
	const boardBadge = $derived(adminPendingJoinRequests + adminOpenReports);
</script>

<section
	class="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60 shadow-[0_18px_50px_rgba(2,6,23,0.45)] backdrop-blur-xl"
>
	<Banner {community} />

	<div class="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4 sm:px-6">
		<a
			href={base}
			class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-xs font-semibold text-slate-300 transition hover:border-violet-300/40 hover:bg-violet-300/[0.08] hover:text-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
		>
			<span aria-hidden="true">←</span>
			Stratosphere
		</a>

		<div class="flex flex-wrap items-center gap-3">
			{#if viewerBadge}
				<span
					class="rounded-full border border-violet-300/20 bg-violet-300/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-violet-100"
				>
					{viewerBadge}
				</span>
			{/if}

			{#if adminBoardHref}
				<a
					href={aiModerationHref}
					class="inline-flex h-10 items-center gap-2 rounded-xl border border-emerald-300/25 bg-emerald-400/10 px-4 text-sm font-semibold text-emerald-100 shadow-[0_0_18px_rgba(16,185,129,0.12)] transition hover:border-emerald-200/50 hover:bg-emerald-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
				>
					AI moderation
				</a>
				<a
					href={adminBoardHref}
					class="inline-flex h-10 items-center gap-2 rounded-xl border border-violet-300/25 bg-violet-400/10 px-4 text-sm font-semibold text-violet-100 shadow-[0_0_18px_rgba(167,139,250,0.12)] transition hover:border-violet-200/50 hover:bg-violet-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
				>
					Admin board
					{#if boardBadge > 0}
						<span
							class="grid min-w-5 place-items-center rounded-full bg-violet-400/25 px-1.5 text-[11px] font-bold text-violet-50"
						>
							{boardBadge}
						</span>
					{/if}
				</a>
			{/if}

			{#if isGuest}
				<!-- Guests cannot hold a membership; the button is the way to one. -->
				<a
					href="/Auth"
					class="inline-flex h-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-4 text-sm font-semibold text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.12)] transition hover:border-cyan-200/50 hover:bg-cyan-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
				>
					Join the community
				</a>
			{:else if viewerRole === null && hasPendingJoinRequest}
				<!-- The request is on the queue; the only move left is taking it back. -->
				<span
					class="inline-flex h-10 items-center gap-2 rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-4 text-sm font-medium text-cyan-100/80"
				>
					<span class="relative flex size-2" aria-hidden="true">
						<span class="absolute inline-flex size-2 animate-ping rounded-full bg-cyan-300 opacity-60"></span>
						<span class="relative inline-flex size-2 rounded-full bg-cyan-300"></span>
					</span>
					Request pending
				</span>
				<form method="POST" action="?/cancelJoinRequest" use:enhance={refresh}>
					<button
						type="submit"
						class="inline-flex h-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] px-4 text-sm font-semibold text-slate-300 transition hover:border-rose-300/40 hover:bg-rose-300/[0.08] hover:text-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
					>
						Cancel
					</button>
				</form>
			{:else if viewerRole === null}
				<!-- Joining is a request, not a membership: the admin board answers it. -->
				<form method="POST" action="?/joinCommunity" use:enhance={refresh}>
					<button
						type="submit"
						class="inline-flex h-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-4 text-sm font-semibold text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.12)] transition hover:border-cyan-200/50 hover:bg-cyan-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
					>
						Request to join
					</button>
				</form>
			{:else if isOwner}
				<span class="text-xs font-medium text-slate-500">Your community</span>
			{:else}
				<form method="POST" action="?/leaveCommunity" use:enhance={refresh}>
					<button
						type="submit"
						class="inline-flex h-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] px-4 text-sm font-semibold text-slate-300 transition hover:border-rose-300/40 hover:bg-rose-300/[0.08] hover:text-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
					>
						Leave
					</button>
				</form>
			{/if}
		</div>
	</div>
</section>
