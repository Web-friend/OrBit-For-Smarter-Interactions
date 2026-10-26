<script lang="ts">
	type PostCardProps = {
		id: number | string;
		userId: number;
		title: string;
		likes?: number;
		dislikes?: number;
		comments?: number;
		content: string | null;
		pending?: boolean;
	};

	let { id, userId, title, content, pending = false }: PostCardProps = $props();
</script>

<article data-post-id={id} class="card preset-outlined-surface-300-700 bg-surface-50-950/70 p-6 shadow-xl backdrop-blur-md sm:p-8">
	<header class="flex items-center gap-4">
		<div class="grid size-12 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-surface-100" aria-label="User avatar" role="img">
			<svg aria-hidden="true" class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
				<circle cx="12" cy="8" r="3.5" />
				<path stroke-linecap="round" d="M5 20c.8-3.3 3.1-5 7-5s6.2 1.7 7 5" />
			</svg>
		</div>
		<div class="flex min-w-0 flex-1 items-center justify-between gap-3">
			<p class="font-semibold text-surface-50">User {userId}</p>
			{#if pending}
				<span class="shrink-0 rounded-full border border-amber-300/20 bg-amber-300/10 px-2.5 py-1 text-xs text-amber-200">Waiting to publish</span>
			{/if}
		</div>
	</header>

	<div class="mt-6 space-y-3">
		<h2 class="h3 text-surface-50">{title}</h2>
		{#if content}
			<p class="whitespace-pre-wrap text-sm leading-relaxed text-surface-200 sm:text-base">{content}</p>
		{/if}
	</div>

	<footer class="mt-6 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
		<div class="flex flex-wrap items-center gap-2" aria-label="Post reactions">
			<button type="button" class="btn btn-sm preset-tonal-success gap-2" aria-label="Give a filled cup">
				<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="currentColor">
					<path d="M5 3h14l-1.4 17H6.4L5 3Zm14 3h2a2 2 0 0 1 0 4h-2l.3-2H21V8h-1.8L19 6Z" />
				</svg>
				<span>Full cup</span>
			</button>
			<button type="button" class="btn btn-sm preset-tonal-surface gap-2" aria-label="Give an empty cup">
				<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
					<path stroke-linecap="round" stroke-linejoin="round" d="M5 3h14l-1.4 17H6.4L5 3Zm14 3h2a2 2 0 0 1 0 4h-2" />
				</svg>
				<span>Empty cup</span>
			</button>
			<button type="button" class="btn btn-sm preset-tonal-surface gap-2" aria-label="Share post">
				<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
					<circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" />
					<path stroke-linecap="round" d="m8.2 10.8 7.6-4.6m-7.6 9 7.6 4.6" />
				</svg>
				<span>Share</span>
			</button>
		</div>

		<button type="button" class="btn btn-sm preset-tonal-surface ml-auto gap-2" aria-label="View comments">
			<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
				<path stroke-linecap="round" stroke-linejoin="round" d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.6 8.6 0 0 1-3.5-.7L4 20l1.2-3.4A7.3 7.3 0 0 1 4 12c0-4.1 3.6-7.5 8-7.5s8 3.1 8 7Z" />
			</svg>
			<span>Comments</span>
		</button>
	</footer>
</article>
