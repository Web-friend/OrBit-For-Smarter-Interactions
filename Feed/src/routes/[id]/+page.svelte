<script lang="ts">
	import Header from '../Header.svelte';
	import FriendsTab from '$lib/components/FriendsTab.svelte';
	import PostCarousel from '$lib/components/PostCarousel.svelte';
	import CommunityCarousel from '$lib/components/CommunityCarousel.svelte';
	import PostFeed from '$lib/components/PostFeed.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Feed · Orbit</title>
</svelte:head>

<Header {data} />
<FriendsTab />

<main class="mx-auto w-full max-w-7xl space-y-12 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8">
	<section aria-labelledby="recommended-posts-heading" class="space-y-5">
		<div class="flex items-end justify-between gap-4">
			<div class="space-y-2">
				<p class="text-[11px] font-medium uppercase tracking-[0.24em] text-cyan-300/70">
					{data.isGuest ? 'Guest session' : 'Your daily orbit'}
				</p>
				<h1 id="recommended-posts-heading" class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
					Recommended posts
				</h1>
			</div>
			<span class="mb-1 hidden text-xs tracking-wide text-slate-500 sm:block">FOR YOU</span>
		</div>

		<PostCarousel posts={data.carouselPosts} isGuest={data.isGuest} />
	</section>

	<section aria-labelledby="recommended-communities-heading" class="space-y-5">
		<div class="flex items-end justify-between gap-4">
			<div class="space-y-2">
				<p class="text-[11px] font-medium uppercase tracking-[0.24em] text-violet-300/70">
					Find your people
				</p>
				<h2 id="recommended-communities-heading" class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
					Recommended communities
				</h2>
			</div>
			<span class="mb-1 hidden text-xs tracking-wide text-slate-500 sm:block">DISCOVER</span>
		</div>

		<CommunityCarousel communities={data.communities} />
	</section>

	<section aria-labelledby="latest-posts-heading" class="space-y-5">
		<div class="flex items-end justify-between gap-4">
			<div class="space-y-2">
				<p class="text-[11px] font-medium uppercase tracking-[0.24em] text-cyan-300/70">
					Latest
				</p>
				<h2 id="latest-posts-heading" class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
					Latest posts
				</h2>
			</div>
			<span class="mb-1 hidden text-xs tracking-wide text-slate-500 sm:block">EVERYONE</span>
		</div>

		<PostFeed posts={data.posts} hasMore={data.hasMorePosts} isGuest={data.isGuest} />
	</section>
</main>
