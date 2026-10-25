<script lang="ts">
	import { MAX_SEARCH_QUERY_LENGTH } from '$lib/search';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head>
	<title>Search debug · Orbit dev</title>
</svelte:head>

<div class="space-y-8">
	<section class="space-y-3">
		<p class="text-[11px] font-medium uppercase tracking-[0.24em] text-amber-300/80">People search</p>
		<h1 class="text-2xl font-semibold tracking-tight">Search debug</h1>
		<p class="max-w-3xl text-sm leading-relaxed text-slate-400">
			Runs <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs">searchUsers()</code> with the current session.
			Guests pass <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs">null</code> and receive the public directory with
			<code class="rounded bg-white/10 px-1.5 py-0.5 text-xs">relation: none</code>.
		</p>
	</section>

	<form method="GET" action="/dev/search" class="flex flex-col gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row">
		<label for="dev-search" class="sr-only">Search query</label>
		<input
			id="dev-search"
			name="q"
			type="search"
			value={data.query}
			maxlength={MAX_SEARCH_QUERY_LENGTH}
			placeholder="alice, 100%, motaz…"
			autocomplete="off"
			class="h-11 min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-900/60 px-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-cyan-300/40"
		/>
		<button type="submit" class="h-11 rounded-lg border border-cyan-300/25 bg-cyan-400/10 px-5 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/15">
			Run search
		</button>
	</form>

	<section class="space-y-3">
		<div class="flex flex-wrap items-center gap-3 text-xs text-slate-400">
			<span class="rounded-full border border-white/10 px-2.5 py-1">
				Viewer: <span class="text-slate-200">{data.viewerId ?? 'guest (null)'}</span>
			</span>
			<span class="rounded-full border border-white/10 px-2.5 py-1">
				Results: <span class="text-slate-200">{data.results.length}</span>
			</span>
			{#if data.query}
				<span class="rounded-full border border-white/10 px-2.5 py-1">
					Time: <span class="text-slate-200">{data.durationMs} ms</span>
				</span>
			{/if}
		</div>

		{#if data.error}
			<pre class="overflow-x-auto rounded-xl border border-rose-300/20 bg-rose-400/[0.06] p-4 text-xs text-rose-200">{data.error}</pre>
		{/if}

		{#if data.results.length}
			<div class="overflow-x-auto rounded-xl border border-white/10">
				<table class="w-full border-collapse text-left text-sm">
					<thead class="bg-white/[0.04] text-xs uppercase tracking-[0.12em] text-slate-400">
						<tr>
							<th class="px-3 py-2">Id</th>
							<th class="px-3 py-2">Name</th>
							<th class="px-3 py-2">Username</th>
							<th class="px-3 py-2">Relation</th>
							<th class="px-3 py-2">Request</th>
							<th class="px-3 py-2">Description</th>
							<th class="px-3 py-2"></th>
						</tr>
					</thead>
					<tbody>
						{#each data.results as result (result.id)}
							<tr class="border-t border-white/5 align-top">
								<td class="px-3 py-2 font-mono text-xs text-slate-400">{result.id}</td>
								<td class="px-3 py-2 text-slate-200">{result.name ?? '—'}</td>
								<td class="px-3 py-2 text-slate-300">{result.username ? `@${result.username}` : '—'}</td>
								<td class="px-3 py-2">
									<span class="rounded-full border border-white/10 px-2 py-0.5 text-xs text-slate-300">{result.relation}</span>
								</td>
								<td class="px-3 py-2 font-mono text-xs text-slate-400">{result.requestId ?? '—'}</td>
								<td class="max-w-xs px-3 py-2 text-xs text-slate-400">{result.description ?? '—'}</td>
								<td class="px-3 py-2">
									<a href={`/${result.id}/UserProfile`} class="text-xs text-cyan-300 hover:text-cyan-200">Profile →</a>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{:else if data.query && !data.error}
			<p class="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-8 text-center text-sm text-slate-400">
				No results for “{data.query}”.
			</p>
		{:else if !data.query}
			<p class="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-8 text-center text-sm text-slate-400">
				Enter a query to inspect the search result set.
			</p>
		{/if}
	</section>
</div>
