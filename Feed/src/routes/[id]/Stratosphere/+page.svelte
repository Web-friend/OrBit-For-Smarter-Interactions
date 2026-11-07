<script lang="ts">
	import Header from '../../Header.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type CommunityPreview = {
		id: number;
		name: string;
		description: string | null;
		memberCount: number;
		creatorId: number;
		role: string;
		accent: string;
		badge: string;
	};

	type CommunityPost = {
		id: number;
		communityId: number;
		communityName: string;
		authorId: number;
		authorName: string | null;
		authorHandle: string | null;
		title: string;
		content: string | null;
		createdAt: string;
	};

	const communityAccents = [
		'from-cyan-400/30 to-sky-500/10',
		'from-violet-400/30 to-indigo-500/10',
		'from-indigo-400/30 to-blue-500/10',
		'from-amber-300/30 to-orange-500/10',
		'from-emerald-300/30 to-teal-500/10'
	];

	const communities = $derived(
		data.communities.map((community, index): CommunityPreview => ({
			...community,
			accent: communityAccents[index % communityAccents.length],
			badge:
				community.name
					.trim()
					.split(/\s+/)
					.slice(0, 2)
					.map((word) => word[0] ?? '')
					.join('')
					.toUpperCase() || 'C'
		}))
	);

	const communityPosts: CommunityPost[] = $derived(data.posts);
	let query = $state('');

	const base = $derived(`/${data.userId ?? data.spaceId}/Stratosphere`);
	const communitiesHref = $derived(
		data.userId ? `/${data.userId}/UserProfile?tab=communities` : '/Auth'
	);
	const normalisedQuery = $derived(query.trim().toLowerCase());

	const visibleCommunities = $derived(
		normalisedQuery
			? communities.filter((community) =>
					`${community.name} ${community.description ?? ''}`
						.toLowerCase()
						.includes(normalisedQuery)
				)
			: communities
	);

	const visiblePosts = $derived.by(() => {
		const matching = normalisedQuery
			? communityPosts.filter((post) =>
					`${post.title} ${post.content ?? ''} ${post.communityName}`
						.toLowerCase()
						.includes(normalisedQuery)
				)
			: [...communityPosts];

		return matching.sort(
			(a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
		);
	});

	function formatMembers(count: number): string {
		if (count < 1_000) return String(count);
		const thousands = count / 1_000;
		return `${thousands % 1 === 0 ? thousands : thousands.toFixed(1)}k`;
	}

	function formatPostDate(value: string): string {
		return new Intl.DateTimeFormat(undefined, {
			dateStyle: 'medium',
			timeStyle: 'short'
		}).format(new Date(value));
	}
</script>

<svelte:head>
	<title>Stratosphere · Orbit</title>
	<meta
		name="description"
		content="Browse Orbit's top communities and the posts orbiting them in the Stratosphere."
	/>
</svelte:head>

<Header {data} />

<main class="mx-auto w-full max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8">
	<section class="mb-8 flex flex-wrap items-end justify-between gap-6">
		<div class="max-w-2xl space-y-3">
			<p class="text-[11px] font-medium uppercase tracking-[0.24em] text-cyan-300/70">
				Explore · Communities
			</p>
			<h1 class="text-3xl font-semibold tracking-tight text-slate-100 sm:text-4xl lg:text-5xl">
				Stratosphere
			</h1>
			<p class="max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
				Browse communities and their latest posts. Find a corner, read a while, then join the
				conversation.
			</p>
		</div>

		<div class="flex flex-wrap items-center gap-3">
			<a
				href={communitiesHref}
				class="inline-flex h-11 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-4 text-sm font-semibold text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.12)] transition hover:border-cyan-200/50 hover:bg-cyan-300/15 hover:shadow-[0_0_24px_rgba(34,211,238,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
			>
				Create community
			</a>
			<a
				href="#top-communities"
				class="inline-flex h-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] px-4 text-sm font-semibold text-slate-300 transition hover:border-violet-300/40 hover:bg-violet-300/[0.08] hover:text-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
			>
				Browse all
			</a>
		</div>
	</section>

	<div class="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start">
		<aside class="order-2 flex flex-col gap-5 lg:order-1 lg:sticky lg:top-6" aria-label="Stratosphere sidebar">
			<section
				id="top-communities"
				aria-labelledby="top-communities-heading"
				class="scroll-mt-24 overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60 shadow-[0_18px_50px_rgba(2,6,23,0.45)] backdrop-blur-xl"
			>
				<header class="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
					<h2 id="top-communities-heading" class="text-sm font-semibold text-slate-100">
						Communities
					</h2>
				</header>

				{#if visibleCommunities.length}
					<ol class="divide-y divide-white/5">
						{#each visibleCommunities as community, index (community.id)}
							{@const pendingRequest = community.role === 'request-pending'}
							{@const isMember = community.role !== 'none' && !pendingRequest}
							{@const isOwner = community.creatorId === Number(data.userId)}
							<li class="flex items-center gap-3 px-4 py-3 transition hover:bg-white/[0.03]">
								<span class="w-4 shrink-0 text-center text-[11px] font-semibold text-slate-500" aria-hidden="true">
									{index + 1}
								</span>
								<span
									class="grid size-9 shrink-0 place-items-center rounded-xl border border-white/10 bg-gradient-to-br {community.accent} text-[11px] font-bold text-white/90"
									aria-hidden="true"
								>
									{community.badge}
								</span>
								<div class="min-w-0 flex-1">
									<a
										href={`${base}/${community.id}`}
										class="block truncate text-sm font-medium text-slate-100 transition hover:text-cyan-200"
									>
										{community.name}
									</a>
									<p class="text-[11px] text-slate-500">
										{formatMembers(community.memberCount)} members
									</p>
								</div>
								{#if data.isGuest}
									<a
										href="/Auth"
										class="shrink-0 rounded-full border border-cyan-300/25 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-semibold text-cyan-100 transition hover:border-cyan-200/50 hover:bg-cyan-300/15"
									>
										Sign in to join
									</a>
								{:else}
									<form method="POST" action="?/toggleJoin">
										<input type="hidden" name="communityId" value={community.id} />
										<button
											type="submit"
											aria-pressed={isMember || pendingRequest}
											aria-label={isOwner
												? `${community.name} owner`
												: pendingRequest
													? `Cancel join request for ${community.name}`
													: isMember
														? `Leave ${community.name}`
															: `Request to join ${community.name}`}
											disabled={isOwner}
											class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition disabled:cursor-not-allowed {isMember || pendingRequest
												? 'border border-white/10 bg-white/5 text-slate-400 hover:text-slate-200'
												: 'border border-cyan-300/25 bg-cyan-400/10 text-cyan-100 hover:border-cyan-200/50 hover:bg-cyan-300/15'}"
										>
											{isOwner ? 'Owner' : pendingRequest ? 'Cancel request' : isMember ? 'Leave' : 'Join'}
										</button>
									</form>
								{/if}
							</li>
						{/each}
					</ol>
				{:else}
					<p class="px-5 py-8 text-center text-xs text-slate-500">
						No community matches “{query}”.
					</p>
				{/if}

				<a
					href={communitiesHref}
					class="flex items-center justify-between gap-2 border-t border-white/10 px-5 py-3.5 text-xs font-semibold text-violet-200 transition hover:bg-violet-300/[0.06] hover:text-violet-100"
				>
					Browse all communities
					<span aria-hidden="true">→</span>
				</a>
			</section>

			<section
				aria-labelledby="about-stratosphere-heading"
				class="rounded-2xl border border-white/10 bg-gradient-to-br from-violet-300/[0.05] via-slate-900/50 to-slate-950/70 p-5 backdrop-blur-xl"
			>
				<h2 id="about-stratosphere-heading" class="text-sm font-semibold text-slate-100">
					About Stratosphere
				</h2>
				<p class="mt-2 text-xs leading-relaxed text-slate-400">
					A quieter corner of Orbit for the communities you keep coming back to. Browse what is
					rising, then stay for the posts.
				</p>
				<dl class="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
					<div>
						<dt class="text-[10px] uppercase tracking-[0.18em] text-slate-500">Communities</dt>
						<dd class="text-lg font-semibold text-slate-100">{communities.length}</dd>
					</div>
					<div>
						<dt class="text-[10px] uppercase tracking-[0.18em] text-slate-500">Posts loaded</dt>
						<dd class="text-lg font-semibold text-slate-100">{communityPosts.length}</dd>
					</div>
				</dl>
			</section>
		</aside>

		<section class="order-1 min-w-0 space-y-5 lg:order-2" aria-labelledby="community-posts-heading">
			<div
				class="sticky top-6 z-20 flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/80 p-3 shadow-[0_18px_40px_rgba(2,6,23,0.35)] backdrop-blur-xl sm:flex-row sm:items-center"
			>
				<label class="relative flex min-w-0 flex-1 items-center">
					<span class="sr-only">Search communities or posts</span>
					<svg
						viewBox="0 0 24 24"
						fill="none"
						class="pointer-events-none absolute left-3 size-[18px] text-slate-500"
						aria-hidden="true"
					>
						<circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" stroke-width="1.6" />
						<path d="m16 16 4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
					</svg>
					<input
						type="search"
						bind:value={query}
						placeholder="Search communities or posts"
						autocomplete="off"
						class="h-10 w-full rounded-xl border border-white/10 bg-slate-900/60 pl-9 pr-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-500 focus:border-cyan-300/40 focus:bg-slate-900/80"
					/>
				</label>

			</div>

			<div class="flex items-end justify-between gap-4 px-1">
				<div class="space-y-1">
					<p class="text-[11px] font-medium uppercase tracking-[0.24em] text-violet-300/70">
						From the communities
					</p>
					<h2 id="community-posts-heading" class="text-xl font-semibold tracking-tight text-slate-100">
						Latest community posts
					</h2>
				</div>
				<span class="pb-1 text-xs text-slate-500">
					{visiblePosts.length} {visiblePosts.length === 1 ? 'post' : 'posts'}
				</span>
			</div>

			{#if visiblePosts.length}
				<div class="flex flex-col gap-5">
					{#each visiblePosts as post (post.id)}
						<div class="space-y-2">
							<article class="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60 p-5 shadow-[0_12px_36px_rgba(2,6,23,0.35)] sm:p-6">
								<div class="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
									<a
										href={`${base}/${post.communityId}`}
										class="font-semibold text-violet-200 transition hover:text-violet-100"
									>
										{post.communityName}
									</a>
									<time datetime={post.createdAt}>{formatPostDate(post.createdAt)}</time>
								</div>
								<h3 class="text-lg font-semibold tracking-tight text-slate-100">{post.title}</h3>
								{#if post.content}
									<p class="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">
										{post.content}
									</p>
								{/if}
								<p class="mt-4 border-t border-white/10 pt-3 text-xs text-slate-500">
									{post.authorName ?? `User ${post.authorId}`}
									{#if post.authorHandle}<span> · @{post.authorHandle}</span>{/if}
								</p>
							</article>
						</div>
					{/each}
				</div>
			{:else}
				<div class="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center">
					<p class="text-sm font-medium text-slate-300">
						{query ? `No posts match “${query}”.` : 'No community posts yet.'}
					</p>
					{#if query}
						<p class="mt-1 text-xs text-slate-500">Try a different community or a shorter search.</p>
					{/if}
					<button
						type="button"
						class="mt-5 inline-flex h-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-semibold text-slate-200 transition hover:border-violet-300/40 hover:bg-violet-300/[0.08] hover:text-violet-100"
						onclick={() => (query = '')}
					>
						Clear search
					</button>
				</div>
			{/if}
		</section>
	</div>
</main>
