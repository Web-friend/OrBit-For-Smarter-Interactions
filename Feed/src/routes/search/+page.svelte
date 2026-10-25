<script lang="ts">
	import Header from '../Header.svelte';
	import FriendOrNeutralCard from '$lib/components/FriendOrNeutralCard.svelte';
	import { MAX_SEARCH_QUERY_LENGTH } from '$lib/search';
	import type { UserSearchResult } from '$lib/types/social';
	import type { PageProps } from './$types';

	type SearchPayload = {
		success: boolean;
		message: string;
		query: string;
		results: UserSearchResult[];
	};

	let { data, form }: PageProps = $props();

	// Relationship actions return their refreshed result set in `form`, so the
	// list updates without a second navigation. The load data is the fallback
	// for a normal `?q=` visit.
	const actionData = $derived(
		form && typeof form === 'object' && 'results' in form ? (form as SearchPayload) : undefined
	);
	const query = $derived(actionData?.query ?? data.query);
	const results = $derived(actionData?.results ?? data.results);
	const message = $derived(actionData?.message ?? data.message);
	const messageIsError = $derived(Boolean(message) && actionData?.success === false);
	const countLabel = $derived(
		`${results.length} ${results.length === 1 ? 'person' : 'people'}`
	);
</script>

<svelte:head>
	<title>{query ? `Search: ${query} · Orbit` : 'Search people · Orbit'}</title>
	<meta
		name="description"
		content="Find people on Orbit by display name or username, then add them as friends."
	/>
</svelte:head>

<Header {data} />

<main class="mx-auto w-full max-w-4xl space-y-8 px-4 pb-16 pt-12 sm:px-6 sm:pt-16 lg:px-8">
	<section aria-labelledby="search-heading" class="space-y-5">
		<div class="space-y-2">
			<p class="text-[11px] font-medium uppercase tracking-[0.24em] text-cyan-300/70">Find your people</p>
			<h1 id="search-heading" class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
				Search people
			</h1>
			<p class="max-w-2xl text-sm leading-relaxed text-slate-400">
				Search by display name or username. Email addresses are deliberately not searchable.
			</p>
		</div>

		<form
			method="GET"
			action="/search"
			role="search"
			class="flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/60 p-4 shadow-[0_18px_50px_rgba(2,6,23,0.45)] backdrop-blur-xl sm:flex-row sm:items-center"
		>
			<label for="people-search" class="sr-only">Search people by name or username</label>
			<div class="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-white/10 bg-slate-900/60 px-3.5 focus-within:border-cyan-300/40">
				<svg viewBox="0 0 24 24" fill="none" class="size-[18px] shrink-0 text-slate-500" aria-hidden="true">
					<circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" stroke-width="1.6" />
					<path d="m16 16 4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
				</svg>
				<input
					id="people-search"
					name="q"
					type="search"
					value={query}
					maxlength={MAX_SEARCH_QUERY_LENGTH}
					placeholder="Name or @username"
					autocomplete="off"
					class="h-11 w-full min-w-0 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
				/>
			</div>
			<button
				type="submit"
				class="inline-flex h-11 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-5 text-sm font-semibold text-cyan-100 transition hover:border-cyan-200/50 hover:bg-cyan-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
			>
				Search
			</button>
			{#if query}
				<a
					href="/search"
					class="inline-flex h-11 items-center justify-center rounded-xl border border-white/10 px-4 text-sm text-slate-400 transition hover:border-white/20 hover:text-slate-200"
				>
					Clear
				</a>
			{/if}
		</form>

		{#if data.isGuest}
			<p class="rounded-xl border border-violet-300/15 bg-violet-400/[0.04] px-4 py-3 text-sm text-slate-300">
				You can browse profiles as a guest.
				<a href="/Auth" class="font-medium text-violet-200 underline decoration-violet-300/40 underline-offset-2 hover:text-violet-100">Sign in</a>
				to add friends, accept requests and start a chat.
			</p>
		{/if}
	</section>

	<section aria-labelledby="search-results-heading" class="space-y-4">
		<div class="flex flex-wrap items-end justify-between gap-3">
			<h2 id="search-results-heading" class="text-lg font-semibold text-slate-100">
				{#if query}
					Results for <span class="text-cyan-200">“{query}”</span>
				{:else}
					Results
				{/if}
			</h2>
			{#if query && !messageIsError}
				<span class="text-xs text-slate-500">{countLabel}</span>
			{/if}
		</div>

		{#if message}
			<p
				role="status"
				class="rounded-xl border px-4 py-3 text-sm {messageIsError
					? 'border-rose-300/20 bg-rose-400/10 text-rose-200'
					: 'border-emerald-300/20 bg-emerald-400/10 text-emerald-200'}"
			>
				{message}
			</p>
		{/if}

		{#if results.length}
			<ul class="flex flex-col gap-3" aria-live="polite">
				{#each results as person (person.id)}
					<FriendOrNeutralCard
						id={person.id}
						name={person.name}
						username={person.username}
						viewerId={data.viewerId}
						relation={person.relation}
						requestId={person.requestId}
						searchQuery={query}
					/>
				{/each}
			</ul>
		{:else if query && !messageIsError}
			<p class="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-12 text-center text-sm text-slate-400">
				Nobody matches “{query}”. Try a different name or username.
			</p>
		{:else if !query}
			<p class="rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-12 text-center text-sm text-slate-400">
				Start typing a name or username to find people on Orbit.
			</p>
		{/if}
	</section>
</main>
