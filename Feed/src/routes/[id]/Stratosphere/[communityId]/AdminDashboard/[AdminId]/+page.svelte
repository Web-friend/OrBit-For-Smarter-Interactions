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

	let { data, form }: PageProps = $props();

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

		<section
			id="ai-moderation"
			aria-labelledby="ai-moderation-heading"
			class="rounded-2xl border border-emerald-400/15 bg-emerald-400/[0.04] p-5 shadow-[0_12px_36px_rgba(2,6,23,0.35)] sm:p-6"
		>
			<div class="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
				<div>
					<p class="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300/75">
						AI moderation
					</p>
					<h2 id="ai-moderation-heading" class="text-lg font-semibold tracking-tight text-slate-100">
						Community guidance rules
					</h2>
				</div>
				<span class="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-100">
					Laya zero-shot
				</span>
			</div>

			<form method="POST" action="?/saveModerationPolicy" class="grid gap-4 lg:grid-cols-[1.6fr_0.9fr]">
				<div class="space-y-3">
					<label class="flex flex-col gap-2 text-sm text-slate-300">
						<span class="font-medium text-slate-200">Admin rules</span>
						<textarea
							name="rulesText"
							rows="6"
							maxlength="4000"
							readonly={!data.mayConfigureModerationPolicy}
							class="w-full rounded-xl border border-white/10 bg-slate-950/70 px-3 py-3 text-sm text-slate-100 outline-none transition focus:border-emerald-300/40 focus:ring-2 focus:ring-emerald-400/20"
						>{data.moderationPolicy.rulesText}</textarea>
					</label>
					<div class="flex flex-wrap gap-3">
						<label class="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-200">
							<input type="checkbox" name="enabled" checked={data.moderationPolicy.enabled} disabled={!data.mayConfigureModerationPolicy} class="accent-emerald-400" />
							Enable AI review
						</label>
						<span class="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-medium text-slate-300">
							Human approval required
						</span>
					</div>
				</div>

				<div class="space-y-3 rounded-2xl border border-white/10 bg-slate-950/55 p-4">
					<h3 class="text-sm font-semibold uppercase tracking-[0.14em] text-slate-400">Verification flow</h3>
					<ul class="space-y-2 text-sm text-slate-300">
						<li>Posts stay hidden until an absolute admin approves them.</li>
						<li>Laya scores are advisory and do not publish or remove posts.</li>
					</ul>
					{#if data.mayConfigureModerationPolicy}
						<button
							type="submit"
							class="mt-2 inline-flex h-10 items-center justify-center rounded-xl border border-emerald-300/30 bg-emerald-400/10 px-4 text-sm font-semibold text-emerald-100 transition hover:border-emerald-200/60 hover:bg-emerald-300/15"
						>
							Save policy
						</button>
					{:else}
						<p class="text-xs text-slate-400">Only the absolute admin can change this policy.</p>
					{/if}
					{#if form && 'message' in form}
						<p class="text-xs text-slate-300" role="status">{form.message}</p>
					{/if}
				</div>
			</form>
		</section>

		{#if data.mayViewReports}
			<section
				aria-labelledby="moderation-queue-heading"
				class="border-t border-white/10 pt-5"
			>
				<div class="mb-3 flex items-center justify-between gap-3">
					<h2 id="moderation-queue-heading" class="text-lg font-semibold text-slate-100">
						Posts awaiting review
					</h2>
					<span class="text-xs text-slate-400">{data.pendingModerationPosts.length} pending</span>
				</div>

				{#if data.pendingModerationPosts.length === 0}
					<p class="py-4 text-sm text-slate-400">No posts are waiting for review.</p>
				{:else}
					<div class="divide-y divide-white/10">
						{#each data.pendingModerationPosts as post (post.id)}
							<article class="grid gap-4 py-4 sm:grid-cols-[1fr_auto] sm:items-start">
								<div class="min-w-0 space-y-1">
									<p class="text-xs text-slate-400">{post.authorName}</p>
									<h3 class="font-semibold text-slate-100">{post.title}</h3>
									{#if post.content}
										<p class="whitespace-pre-wrap break-words text-sm text-slate-300">{post.content}</p>
									{/if}
									{#if post.moderationLabel && post.moderationConfidence !== null}
										<p class="text-xs text-slate-400">
											Laya: {post.moderationLabel} · {Math.round(post.moderationConfidence * 100)}%
											{#if post.moderationModelVersion} · {post.moderationModelVersion}{/if}
										</p>
									{:else}
										<p class="text-xs text-amber-200/80">Model unavailable; review this post manually.</p>
									{/if}
								</div>

								{#if data.mayConfigureModerationPolicy}
									<div class="flex gap-2">
										<form method="POST" action="?/approveModerationPost">
											<input type="hidden" name="communityPostId" value={post.id} />
											<button type="submit" class="h-9 rounded-lg border border-emerald-300/30 px-3 text-xs font-semibold text-emerald-100 hover:bg-emerald-300/10">
												Approve
											</button>
										</form>
										<form method="POST" action="?/rejectModerationPost">
											<input type="hidden" name="communityPostId" value={post.id} />
											<button type="submit" class="h-9 rounded-lg border border-rose-300/30 px-3 text-xs font-semibold text-rose-100 hover:bg-rose-300/10">
												Reject
											</button>
										</form>
									</div>
								{:else}
									<p class="text-xs text-slate-400">The absolute admin makes the final decision.</p>
								{/if}
							</article>
						{/each}
					</div>
				{/if}

				<div class="mt-6 border-t border-white/10 pt-5">
					<div class="mb-3 flex items-center justify-between gap-3">
						<h2 class="text-lg font-semibold text-slate-100">Comments awaiting review</h2>
						<span class="text-xs text-slate-400">{data.pendingModerationComments.length} pending</span>
					</div>
					{#if data.pendingModerationComments.length === 0}
						<p class="py-3 text-sm text-slate-400">No comments are waiting for review.</p>
					{:else}
					<div class="divide-y divide-white/10">
						{#each data.pendingModerationComments as comment (comment.id)}
							<article class="grid gap-4 py-4 sm:grid-cols-[1fr_auto] sm:items-start">
								<div class="min-w-0 space-y-1">
									<p class="text-xs text-slate-400">{comment.authorName} · on “{comment.postTitle}”</p>
									<p class="whitespace-pre-wrap break-words text-sm text-slate-200">{comment.content}</p>
									{#if comment.moderationLabel && comment.moderationConfidence !== null}
										<p class="text-xs text-slate-400">Laya flags: {comment.moderationLabel} · {Math.round(comment.moderationConfidence * 100)}%{#if comment.moderationModelVersion} · {comment.moderationModelVersion}{/if}</p>
									{:else}
										<p class="text-xs text-amber-200/80">Model unavailable; review this comment manually.</p>
									{/if}
								</div>
								{#if data.mayConfigureModerationPolicy}
									<div class="flex gap-2">
										<form method="POST" action="?/approveModerationComment"><input type="hidden" name="communityCommentId" value={comment.id} /><button type="submit" class="h-9 rounded-lg border border-emerald-300/30 px-3 text-xs font-semibold text-emerald-100 hover:bg-emerald-300/10">Approve</button></form>
										<form method="POST" action="?/rejectModerationComment"><input type="hidden" name="communityCommentId" value={comment.id} /><button type="submit" class="h-9 rounded-lg border border-rose-300/30 px-3 text-xs font-semibold text-rose-100 hover:bg-rose-300/10">Reject</button></form>
									</div>
								{:else}
									<p class="text-xs text-slate-400">The absolute admin makes the final decision.</p>
								{/if}
							</article>
						{/each}
					</div>
					{/if}
				</div>
			</section>
		{/if}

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
