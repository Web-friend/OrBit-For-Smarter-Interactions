<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { PageProps } from './$types';
	import Header from '../../../Header.svelte';
	import CommunityHeader from './Components/Header/+page.svelte';
	import { communityPostTrendScore } from '$lib/community-trending';
	import type { CommunityFeedPost } from '$lib/types/stratosphere';

	type CommunitySection = 'posts' | 'members' | 'chats';
	type PostSort = 'trending' | 'newest';

	let { data }: PageProps = $props();

	const base = $derived(`/${data.userId ?? data.spaceId}/Stratosphere`);
	const adminBoardHref = $derived(data.adminBoardHref ?? null);

	let section = $state<CommunitySection>('posts');
	let postSort = $state<PostSort>('trending');
	let memberSearch = $state('');

	const sections: { id: CommunitySection; label: string }[] = [
		{ id: 'posts', label: 'Posts' },
		{ id: 'members', label: 'People' },
		{ id: 'chats', label: 'Chats' }
	];
	const postSortOptions: { id: PostSort; label: string }[] = [
		{ id: 'trending', label: 'Trending' },
		{ id: 'newest', label: 'Newest' }
	];

	/** Deterministic month names, so server and browser spell them the same. */
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

	/** A short, stable date label like `Oct 28`, from an ISO timestamp. */
	function shortDate(iso: string): string {
		const date = new Date(iso);
		if (Number.isNaN(date.getTime())) return 'Unknown date';
		return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;
	}

	/** The first letter an author card is drawn with, when there is a name. */
	function initial(post: CommunityFeedPost): string {
		return post.authorName?.trim()?.[0]?.toUpperCase() ?? '·';
	}

	/** Whether the viewer may pin their own posts as super posts. */
	const mayPin = $derived(
		data.viewerAdminMode === 'absolute' || data.viewerAdminMode === 'view_only'
	);

	/** A post the viewer wrote, which a pinning seat may mark or unmark. */
	function isOwnPost(post: CommunityFeedPost): boolean {
		return data.userId !== null && String(post.authorId) === data.userId;
	}

	/** Whether the viewer has already reported this post. */
	function reported(post: CommunityFeedPost): boolean {
		return data.reportedPostIds.includes(post.id);
	}

	const orderedPosts = $derived.by(() => {
		const posts = [...data.posts];
		return posts.sort((a, b) => {
			if (a.pinnedAt && !b.pinnedAt) return -1;
			if (!a.pinnedAt && b.pinnedAt) return 1;

			const newestFirst = Date.parse(b.createdAt) - Date.parse(a.createdAt);
			if (postSort === 'newest') return newestFirst;

			const scoreDifference =
				communityPostTrendScore(b.likes, b.dislikes, b.createdAt) -
				communityPostTrendScore(a.likes, a.dislikes, a.createdAt);
			return scoreDifference || newestFirst;
		});
	});

	const visibleMembers = $derived.by(() => {
		const query = memberSearch.trim().toLowerCase();
		if (!query) return data.members;
		return data.members.filter((member) =>
			`${member.name ?? ''} ${member.username ?? ''} ${member.adminMode ?? ''}`
				.toLowerCase()
				.includes(query)
		);
	});

	const mayVote = $derived(
		data.userId !== null && (data.viewerRole !== null || data.viewerAdminMode !== null)
	);
	const mayComment = $derived(mayVote);

	function refresh() {
		return async () => {
			await invalidateAll();
		};
	}
</script>

<svelte:head>
	<title>{data.community.name} · Stratosphere · Orbit</title>
	<meta
		name="description"
		content="The posts of {data.community.name}, one of the communities living in the Stratosphere."
	/>
</svelte:head>

<Header {data} />

<main class="mx-auto w-full max-w-5xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
	<div class="space-y-6">
		<CommunityHeader
			community={data.community}
			viewerRole={data.viewerRole}
			{base}
			isGuest={data.isGuest}
			viewerAdminMode={data.viewerAdminMode}
			adminBoardHref={adminBoardHref}
			adminPendingJoinRequests={data.adminPendingJoinRequests}
			adminOpenReports={data.adminOpenReports}
			hasPendingJoinRequest={data.hasPendingJoinRequest}
		/>

		<div
			role="tablist"
			aria-label="Community sections"
			class="flex w-fit items-center gap-1 rounded-xl border border-white/10 bg-slate-900/50 p-1"
		>
			{#each sections as item (item.id)}
				<button
					type="button"
					role="tab"
					aria-selected={section === item.id}
					class="h-9 rounded-lg px-4 text-xs font-semibold transition {section === item.id
						? 'bg-violet-400/15 text-violet-100 shadow-[inset_0_0_0_1px_rgba(196,181,253,0.25)]'
						: 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}"
					onclick={() => (section = item.id)}
				>
					{item.label}
				</button>
			{/each}
		</div>

		{#if section === 'posts'}
			<section aria-labelledby="community-feed-heading" class="space-y-4">
				<div class="flex flex-wrap items-end justify-between gap-3 px-1">
					<h2 id="community-feed-heading" class="text-xl font-semibold tracking-tight text-slate-100">
						Community feed
					</h2>
					{#if data.posts.length}
						<span class="pb-1 text-xs text-slate-500">
							Pinned first · {data.posts.length} latest {data.posts.length === 1 ? 'post' : 'posts'}
						</span>
					{/if}
				</div>

				<div
					role="group"
					aria-label="Sort community posts"
					class="flex w-fit items-center gap-1 rounded-xl border border-white/10 bg-slate-900/50 p-1"
				>
					{#each postSortOptions as option (option.id)}
						<button
							type="button"
							aria-pressed={postSort === option.id}
							class="h-8 rounded-lg px-3 text-xs font-semibold transition {postSort === option.id
								? 'bg-violet-400/15 text-violet-100 shadow-[inset_0_0_0_1px_rgba(196,181,253,0.25)]'
								: 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}"
							onclick={() => (postSort = option.id)}
						>
							{option.label}
						</button>
					{/each}
				</div>

				{#if orderedPosts.length}
					<ul class="flex flex-col gap-4">
						{#each orderedPosts as post (post.id)}
							<li>
								<article
									class="rounded-2xl border bg-slate-950/60 p-5 shadow-[0_12px_36px_rgba(2,6,23,0.35)] backdrop-blur-xl {post.pinnedAt
										? 'border-violet-300/30'
										: 'border-white/10'}"
								>
									{#if post.pinnedAt}
										<span
											class="mb-3 inline-flex items-center gap-1.5 rounded-full border border-violet-300/25 bg-violet-300/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-violet-100"
										>
											<span aria-hidden="true">★</span>
											Super post
										</span>
									{/if}

									<div class="flex flex-wrap items-center gap-2 px-1 text-xs text-slate-500">
										<span
											class="grid size-5 place-items-center rounded-md border border-white/10 bg-gradient-to-br from-slate-400/20 to-slate-500/10 text-[8px] font-bold text-white/90"
											aria-hidden="true"
										>
											{initial(post)}
										</span>
										{#if post.authorName}
											<span class="font-medium text-slate-300">{post.authorName}</span>
											{#if post.authorHandle}
												<span class="text-slate-500">@{post.authorHandle}</span>
											{/if}
										{:else}
											<span>A removed account</span>
										{/if}
										<span class="text-slate-600" aria-hidden="true">·</span>
										<span>{shortDate(post.createdAt)}</span>
									</div>

									<h3 class="mt-3 text-lg font-semibold leading-snug text-slate-100">
										{post.title}
									</h3>
									{#if post.content}
										<p class="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-400">
											{post.content}
										</p>
									{/if}

									<div class="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
										{#if mayVote}
											<form method="POST" action="?/reactToPost" use:enhance={refresh}>
												<input type="hidden" name="postId" value={post.id} />
												<input type="hidden" name="value" value="LIKE" />
												<button
													type="submit"
													aria-label={`Upvote ${post.title}`}
													aria-pressed={post.viewerReaction === 'LIKE'}
													class="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition {post.viewerReaction === 'LIKE'
														? 'border-emerald-300/30 bg-emerald-300/10 text-emerald-100'
														: 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-emerald-300/30 hover:text-emerald-100'}"
												>
													<span aria-hidden="true">↑</span> {post.likes}
												</button>
											</form>
											<form method="POST" action="?/reactToPost" use:enhance={refresh}>
												<input type="hidden" name="postId" value={post.id} />
												<input type="hidden" name="value" value="DISLIKE" />
												<button
													type="submit"
													aria-label={`Downvote ${post.title}`}
													aria-pressed={post.viewerReaction === 'DISLIKE'}
													class="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition {post.viewerReaction === 'DISLIKE'
														? 'border-rose-300/30 bg-rose-300/10 text-rose-100'
														: 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-rose-300/30 hover:text-rose-100'}"
												>
													<span aria-hidden="true">↓</span> {post.dislikes}
												</button>
											</form>
										{:else}
											<span class="text-xs text-slate-500" aria-label="Post votes">
												↑ {post.likes} · ↓ {post.dislikes}
											</span>
										{/if}
									</div>

									{#if mayPin && isOwnPost(post)}
										<div class="mt-4 flex justify-end border-t border-white/10 pt-3">
											{#if post.pinnedAt}
												<form method="POST" action="?/unpinPost" use:enhance>
													<input type="hidden" name="postId" value={post.id} />
													<button
														type="submit"
														class="inline-flex h-8 items-center rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs font-semibold text-slate-300 transition hover:border-rose-300/40 hover:bg-rose-300/[0.08] hover:text-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
													>
														Unpin
													</button>
												</form>
											{:else}
												<form method="POST" action="?/pinPost" use:enhance>
													<input type="hidden" name="postId" value={post.id} />
													<button
														type="submit"
														class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-violet-300/25 bg-violet-400/10 px-3 text-xs font-semibold text-violet-100 transition hover:border-violet-200/50 hover:bg-violet-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
													>
														<span aria-hidden="true">★</span>
														Pin as super post
													</button>
												</form>
											{/if}
										</div>
									{:else if data.userId !== null && !isOwnPost(post)}
										<div class="mt-4 flex items-center justify-end border-t border-white/10 pt-3">
											{#if reported(post)}
												<span class="text-xs text-slate-600">Reported to the admins</span>
											{:else}
												<details class="group">
													<summary
														class="list-none cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-white/5 hover:text-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
													>
														Report
													</summary>
													<form
														method="POST"
														action="?/reportPost"
														class="mt-2 flex items-center gap-2"
														use:enhance
													>
														<input type="hidden" name="postId" value={post.id} />
														<input
															type="text"
															name="reason"
															maxlength="200"
															placeholder="What is wrong with this post?"
															class="h-8 w-56 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 text-xs text-slate-200 placeholder:text-slate-600 focus:border-violet-300/40 focus:outline-none"
														/>
														<button
															type="submit"
															class="h-8 rounded-lg border border-rose-300/25 bg-rose-400/10 px-3 text-xs font-semibold text-rose-100 transition hover:border-rose-200/50 hover:bg-rose-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
														>
															Send report
														</button>
													</form>
												</details>
											{/if}
										</div>
									{/if}

					<div class="mt-4 space-y-3 border-t border-white/10 pt-3">
						{#each post.comments as comment (comment.id)}
							<div class="rounded-lg bg-white/[0.025] px-3 py-2 {comment.parentId ? 'ml-5 border-l border-white/10' : ''}">
								<p class="text-[11px] font-medium text-slate-500">{comment.authorName}</p>
								<p class="whitespace-pre-wrap break-words text-sm text-slate-300">{comment.content}</p>
								{#if mayComment}
									<details class="mt-1">
									<summary class="cursor-pointer text-[11px] text-violet-300">Reply</summary>
										<form method="POST" action="?/addCommunityComment" class="mt-2 flex gap-2" use:enhance={refresh}>
											<input type="hidden" name="postId" value={post.id} />
											<input type="hidden" name="parentId" value={comment.id} />
											<input name="content" maxlength="2000" required placeholder="Write a reply…" class="h-9 min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs text-slate-200" />
											<button class="h-9 rounded-lg border border-violet-300/20 px-3 text-xs text-violet-100">Reply</button>
										</form>
									</details>
								{/if}
							</div>
						{/each}
						{#if mayComment}
							<form method="POST" action="?/addCommunityComment" class="flex gap-2" use:enhance={refresh}>
								<input type="hidden" name="postId" value={post.id} />
								<input name="content" maxlength="2000" required placeholder="Add a comment…" class="h-10 min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-sm text-slate-200" />
								<button class="h-10 rounded-lg border border-violet-300/20 px-3 text-xs font-semibold text-violet-100">Comment</button>
							</form>
						{/if}
					</div>
								</article>
							</li>
						{/each}
					</ul>
				{:else}
					<div
						class="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center"
					>
						<p class="text-sm font-medium text-slate-300">Nothing in the feed yet.</p>
						<p class="mt-1 text-xs text-slate-500">
							When members write here, their posts land on this page.
						</p>
					</div>
				{/if}
			</section>
		{:else if section === 'members'}
			<section aria-labelledby="community-members-heading" class="space-y-4">
				<div class="flex flex-wrap items-end justify-between gap-3 px-1">
					<div>
						<p class="text-[11px] font-medium uppercase tracking-[0.18em] text-cyan-300/70">
							Community roster
						</p>
						<h2 id="community-members-heading" class="mt-1 text-xl font-semibold text-slate-100">
							People
						</h2>
					</div>
					<span class="text-xs text-slate-500">
						{data.community.memberCount} total
						{#if data.members.length < data.community.memberCount}
							· showing newest {data.members.length}
						{/if}
					</span>
				</div>

				<label class="relative block max-w-sm">
					<span class="sr-only">Search community members</span>
					<input
						type="search"
						bind:value={memberSearch}
						placeholder="Search members"
						autocomplete="off"
						class="h-10 w-full rounded-xl border border-white/10 bg-slate-900/60 px-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-cyan-300/40"
					/>
				</label>

				{#if visibleMembers.length}
					<ul class="divide-y divide-white/10 rounded-2xl border border-white/10 bg-slate-950/50 px-4">
						{#each visibleMembers as member (member.userId)}
							<li class="flex min-w-0 items-center gap-3 py-3">
								<span
									class="grid size-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-gradient-to-br from-cyan-300/20 to-violet-300/10 text-sm font-semibold text-slate-100"
									aria-hidden="true"
								>
									{member.name?.trim()?.[0]?.toUpperCase() ?? '·'}
								</span>
								<div class="min-w-0 flex-1">
									<div class="flex flex-wrap items-center gap-2">
										<p class="truncate text-sm font-medium text-slate-100">
											{member.name ?? 'A removed account'}
										</p>
										{#if member.username}
											<span class="text-xs text-slate-500">@{member.username}</span>
										{/if}
										{#if member.userId === data.community.creatorId}
											<span class="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-100">
												Creator
											</span>
										{:else if member.adminMode}
											<span class="rounded-full border border-violet-300/25 bg-violet-300/10 px-2 py-0.5 text-[10px] font-semibold text-violet-100">
												{member.adminMode.replace('_', ' ')} admin
											</span>
										{:else if member.membershipRole !== 'member'}
											<span class="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
												{member.membershipRole}
											</span>
										{/if}
									</div>
									<p class="mt-1 text-xs text-slate-600">Joined {shortDate(member.joinedAt)}</p>
								</div>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="rounded-2xl border border-dashed border-white/10 px-6 py-12 text-center text-sm text-slate-500">
						{memberSearch ? 'No members match that search.' : 'No members yet.'}
					</p>
				{/if}
			</section>
		{:else}
			<section
				aria-labelledby="community-chats-heading"
				class="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center"
			>
				<h2 id="community-chats-heading" class="text-sm font-semibold text-slate-300">
					Community chats are on the way
				</h2>
				<p class="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-500">
					This space is reserved for the live conversations of {data.community.name}. They open
					with the next piece of the Stratosphere build.
				</p>
			</section>
		{/if}
	</div>
</main>
