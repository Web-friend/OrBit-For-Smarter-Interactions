<script lang="ts">
	import Header from '../../Header.svelte';
	import PostCard from '$lib/components/PostCard.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type SortMode = 'hot' | 'new' | 'top';

	type CommunityPreview = {
		id: number;
		name: string;
		slug: string;
		description: string;
		memberCount: number;
		/** Tailwind gradient stops for the community avatar. */
		accent: string;
		badge: string;
	};

	type CommunityPost = {
		id: number;
		communityId: number;
		community: string;
		communitySlug: string;
		authorId: number;
		authorName: string;
		authorHandle: string;
		title: string;
		content: string;
		likes: number;
		dislikes: number;
		comments: number;
		ageHours: number;
	};

	// ---------------------------------------------------------------------
	// Mock content for the UI phase.
	//
	// Both lists are shaped the way the real reads will be (CommunitySummary
	// plus the author fields from FeedPost), so swapping them for data from
	// `$lib/server/social` later only touches this block and the load.
	// ---------------------------------------------------------------------

	const communities: CommunityPreview[] = [
		{
			id: 1,
			name: 'Design Systems',
			slug: 'design-systems',
			description: 'Tokens, components, and the tiny details that make products feel finished.',
			memberCount: 18_400,
			accent: 'from-cyan-400/30 to-sky-500/10',
			badge: 'DS'
		},
		{
			id: 2,
			name: 'Indie Builders',
			slug: 'indie-builders',
			description: 'Small teams, honest numbers, and launch-day stories.',
			memberCount: 12_100,
			accent: 'from-violet-400/30 to-indigo-500/10',
			badge: 'IB'
		},
		{
			id: 3,
			name: 'Night Owls',
			slug: 'night-owls',
			description: 'For the ones shipping while the rest of the city sleeps.',
			memberCount: 9_600,
			accent: 'from-indigo-400/30 to-blue-500/10',
			badge: 'NO'
		},
		{
			id: 4,
			name: 'Film & Grain',
			slug: 'film-and-grain',
			description: 'Slow cinema, 35mm stills, and the art of the imperfect frame.',
			memberCount: 7_300,
			accent: 'from-amber-300/30 to-orange-500/10',
			badge: 'FG'
		},
		{
			id: 5,
			name: 'Trailheads',
			slug: 'trailheads',
			description: 'Weekend routes, gear that lasts, and photos from the climb.',
			memberCount: 5_800,
			accent: 'from-emerald-300/30 to-teal-500/10',
			badge: 'TH'
		}
	];

	const communityPosts: CommunityPost[] = [
		{
			id: 101,
			communityId: 1,
			community: 'Design Systems',
			communitySlug: 'design-systems',
			authorId: 12,
			authorName: 'Mara Voss',
			authorHandle: 'maravoss',
			title: 'The quiet redesign: what we removed to make onboarding click',
			content:
				'We cut the welcome flow from nine screens to three and activation went up 18%. The surprising part was how much copy we had to delete to get there. Sharing the before/after and the three questions we now ask before adding any step.',
			likes: 428,
			dislikes: 12,
			comments: 36,
			ageHours: 2
		},
		{
			id: 102,
			communityId: 3,
			community: 'Night Owls',
			communitySlug: 'night-owls',
			authorId: 21,
			authorName: 'Priya Raman',
			authorHandle: 'priyacodes',
			title: "What's everyone building at 2am?",
			content:
				"No agenda. Drop a screenshot, a bug you can't squash, or the thing you can't stop thinking about. I'll start: a tiny CLI that turns my commit log into a weekly changelog.",
			likes: 189,
			dislikes: 3,
			comments: 72,
			ageHours: 1
		},
		{
			id: 103,
			communityId: 2,
			community: 'Indie Builders',
			communitySlug: 'indie-builders',
			authorId: 4,
			authorName: 'Tomas Adler',
			authorHandle: 'tomasbuilds',
			title: 'We shipped to 1,000 users with a two-person team. Here are the receipts.',
			content:
				'Invoices, churn, the support inbox, and the one hire we regret. Ask me anything about running a tiny product company without pretending the numbers are prettier than they are.',
			likes: 312,
			dislikes: 8,
			comments: 54,
			ageHours: 5
		},
		{
			id: 104,
			communityId: 4,
			community: 'Film & Grain',
			communitySlug: 'film-and-grain',
			authorId: 8,
			authorName: 'Noor Haddad',
			authorHandle: 'noorframes',
			title: 'Shot a whole short on expired 500T. The grain did the acting.',
			content:
				'A 12-minute film, two rolls of 2011 stock, and one very patient lab. Here are the frames that survived, plus what I would do differently with a second roll.',
			likes: 256,
			dislikes: 5,
			comments: 19,
			ageHours: 9
		},
		{
			id: 105,
			communityId: 5,
			community: 'Trailheads',
			communitySlug: 'trailheads',
			authorId: 15,
			authorName: 'Elias Berg',
			authorHandle: 'ebberg',
			title: "A 14km ridge loop that's worth the 4am start",
			content:
				'Start at the north gate, take the fire road to the saddle, then follow the cairns. Full route, water notes, and the one junction where every map app disagrees with the trail signs.',
			likes: 174,
			dislikes: 2,
			comments: 11,
			ageHours: 14
		},
		{
			id: 106,
			communityId: 1,
			community: 'Design Systems',
			communitySlug: 'design-systems',
			authorId: 30,
			authorName: 'Jun Park',
			authorHandle: 'junpixel',
			title: 'Stop shipping fourteen shades of grey',
			content:
				'A four-step neutral scale covers 95% of interfaces. Everything else is indecision with a hex code. Here is the audit that convinced our team to delete nine tokens.',
			likes: 390,
			dislikes: 21,
			comments: 44,
			ageHours: 22
		}
	];

	const sortOptions: { id: SortMode; label: string }[] = [
		{ id: 'hot', label: 'Hot' },
		{ id: 'new', label: 'New' },
		{ id: 'top', label: 'Top' }
	];

	let sort = $state<SortMode>('hot');
	let query = $state('');
	let joinedIds = $state<number[]>([]);

	const base = $derived(`/${data.userId ?? data.spaceId}/Stratosphere`);
	const communitiesHref = $derived(
		data.userId ? `/${data.userId}/UserProfile?tab=communities` : '/Auth'
	);
	const normalisedQuery = $derived(query.trim().toLowerCase());

	const visibleCommunities = $derived(
		normalisedQuery
			? communities.filter((community) =>
					`${community.name} ${community.description}`.toLowerCase().includes(normalisedQuery)
				)
			: communities
	);

	const visiblePosts = $derived.by(() => {
		const matching = normalisedQuery
			? communityPosts.filter((post) =>
					`${post.title} ${post.content} ${post.community}`
						.toLowerCase()
						.includes(normalisedQuery)
				)
			: [...communityPosts];

		if (sort === 'new') return matching.sort((a, b) => a.ageHours - b.ageHours);
		if (sort === 'top') return matching.sort((a, b) => b.likes - a.likes);

		// A small, deterministic "hot" score: engagement over age.
		return matching.sort(
			(a, b) =>
				(b.likes + b.comments * 1.5) / Math.pow(b.ageHours + 2, 0.6) -
				(a.likes + a.comments * 1.5) / Math.pow(a.ageHours + 2, 0.6)
		);
	});

	function toggleJoin(communityId: number): void {
		joinedIds = joinedIds.includes(communityId)
			? joinedIds.filter((id) => id !== communityId)
			: [...joinedIds, communityId];
	}

	function formatMembers(count: number): string {
		if (count < 1_000) return String(count);
		const thousands = count / 1_000;
		return `${thousands % 1 === 0 ? thousands : thousands.toFixed(1)}k`;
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
				The communities with the most pull this week, followed by the posts orbiting them. Find a
				corner, read a while, then join the conversation.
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
						Top communities
					</h2>
					<span
						class="rounded-full border border-cyan-300/20 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-cyan-200"
					>
						This week
					</span>
				</header>

				{#if visibleCommunities.length}
					<ol class="divide-y divide-white/5">
						{#each visibleCommunities as community, index (community.id)}
							{@const joined = joinedIds.includes(community.id)}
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
								<button
									type="button"
									aria-pressed={joined}
									aria-label={`${joined ? 'Leave' : 'Join'} ${community.name}`}
									class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition {joined
										? 'border border-white/10 bg-white/5 text-slate-400 hover:text-slate-200'
										: 'border border-cyan-300/25 bg-cyan-400/10 text-cyan-100 hover:border-cyan-200/50 hover:bg-cyan-300/15'}"
									onclick={() => toggleJoin(community.id)}
								>
									{joined ? 'Joined' : 'Join'}
								</button>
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
						<dt class="text-[10px] uppercase tracking-[0.18em] text-slate-500">Online now</dt>
						<dd class="text-lg font-semibold text-slate-100">2.4k</dd>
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

				<div
					role="tablist"
					aria-label="Sort community posts"
					class="flex shrink-0 items-center gap-1 rounded-xl border border-white/10 bg-slate-900/50 p-1"
				>
					{#each sortOptions as option (option.id)}
						<button
							type="button"
							role="tab"
							aria-selected={sort === option.id}
							class="h-8 rounded-lg px-3 text-xs font-semibold transition {sort === option.id
								? 'bg-violet-400/15 text-violet-100 shadow-[inset_0_0_0_1px_rgba(196,181,253,0.25)]'
								: 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}"
							onclick={() => (sort = option.id)}
						>
							{option.label}
						</button>
					{/each}
				</div>
			</div>

			<div class="flex items-end justify-between gap-4 px-1">
				<div class="space-y-1">
					<p class="text-[11px] font-medium uppercase tracking-[0.24em] text-violet-300/70">
						From the communities
					</p>
					<h2 id="community-posts-heading" class="text-xl font-semibold tracking-tight text-slate-100">
						Community posts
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
							<div class="flex flex-wrap items-center gap-2 px-1 text-xs text-slate-500">
								<span
									class="grid size-5 place-items-center rounded-md border border-white/10 bg-gradient-to-br {communities.find(
										(community) => community.id === post.communityId
									)?.accent ?? 'from-slate-400/20 to-slate-500/10'} text-[8px] font-bold text-white/90"
									aria-hidden="true"
								>
									{communities.find((community) => community.id === post.communityId)?.badge ?? '•'}
								</span>
								<a
									href={`${base}/${post.communityId}`}
									class="font-semibold text-violet-200 transition hover:text-violet-100"
								>
									c/{post.communitySlug}
								</a>
								<span class="text-slate-600" aria-hidden="true">·</span>
								<span>{post.ageHours}h ago</span>
							</div>

							<PostCard
								id={post.id}
								userId={post.authorId}
								authorName={post.authorName}
								authorHandle={post.authorHandle}
								title={post.title}
								content={post.content}
								likes={post.likes}
								dislikes={post.dislikes}
								comments={post.comments}
								isGuest={data.isGuest}
								readOnly
							/>
						</div>
					{/each}
				</div>
			{:else}
				<div class="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-16 text-center">
					<p class="text-sm font-medium text-slate-300">No posts match “{query}”.</p>
					<p class="mt-1 text-xs text-slate-500">Try a different community or a shorter search.</p>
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
