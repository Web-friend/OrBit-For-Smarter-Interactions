<script lang="ts">
	import { goto } from '$app/navigation';
	import { untrack } from 'svelte';
	import CommentsDialog from '$lib/components/CommentsDialog.svelte';

	type Reaction = 'LIKE' | 'DISLIKE';

	type PostCardProps = {
		id: number | string;
		userId: number;
		title: string;
		likes?: number;
		dislikes?: number;
		comments?: number;
		content: string | null;
		pending?: boolean;
		/** The viewer's own reaction, loaded with the post. */
		viewerReaction?: Reaction | null;
		/** Guests can read, but every write sends them to sign in. */
		isGuest?: boolean;
		/**
		 * Presentational override for the author name.
		 *
		 * The feed only stores the author id, so without this the card shows
		 * "User 12". Pages that already know the name (mock previews now, joined
		 * author rows later) can pass it in.
		 */
		authorName?: string | null;
		/** The author's `@handle`, shown under the name when known. */
		authorHandle?: string | null;
		/**
		 * Disables reactions and comments.
		 *
		 * Used by preview/mock surfaces that do not have a real post id yet, so
		 * clicking a button cannot fire a request that is guaranteed to fail.
		 */
		readOnly?: boolean;
	};

	let {
		id,
		userId,
		title,
		content,
		pending = false,
		likes = 0,
		dislikes = 0,
		comments = 0,
		viewerReaction = null,
		isGuest = false,
		authorName = null,
		authorHandle = null,
		readOnly = false
	}: PostCardProps = $props();

	// A queued post has a string id until it is published, so it cannot own
	// comments or reactions yet.
	const numericId = $derived(typeof id === 'number' ? id : Number(id));
	const interactive = $derived(
		Number.isInteger(numericId) && numericId > 0 && !pending && !readOnly
	);

	let likeCount = $state(untrack(() => likes));
	let dislikeCount = $state(untrack(() => dislikes));
	let reaction = $state<Reaction | null>(untrack(() => viewerReaction));
	let commentCount = $state(untrack(() => comments));
	let reacting = $state(false);
	let reactionError = $state('');

	let commentsMounted = $state(false);
	let commentsOpen = $state(false);

	// Server data wins whenever it changes, while the optimistic updates below
	// stay in place until the next load.
	$effect(() => {
		likeCount = likes;
	});
	$effect(() => {
		dislikeCount = dislikes;
	});
	$effect(() => {
		reaction = viewerReaction;
	});
	$effect(() => {
		commentCount = comments;
	});

	function requireViewer(): boolean {
		if (!isGuest) return true;
		void goto('/log-in');
		return false;
	}

	async function react(value: Reaction): Promise<void> {
		if (!interactive || reacting || !requireViewer()) return;

		const previous = { reaction, likeCount, dislikeCount };
		let nextLikes = likeCount;
		let nextDislikes = dislikeCount;
		let next: Reaction | null;

		if (reaction === value) {
			next = null;
			if (value === 'LIKE') nextLikes = Math.max(0, nextLikes - 1);
			else nextDislikes = Math.max(0, nextDislikes - 1);
		} else {
			if (reaction === 'LIKE') nextLikes = Math.max(0, nextLikes - 1);
			if (reaction === 'DISLIKE') nextDislikes = Math.max(0, nextDislikes - 1);

			next = value;
			if (value === 'LIKE') nextLikes += 1;
			else nextDislikes += 1;
		}

		reaction = next;
		likeCount = nextLikes;
		dislikeCount = nextDislikes;
		reacting = true;
		reactionError = '';

		try {
			const response = await fetch(`/api/posts/${numericId}/reaction`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ value })
			});

			if (!response.ok) throw new Error('Could not save your reaction.');

			const data = (await response.json()) as {
				likes: number;
				dislikes: number;
				userReaction: Reaction | null;
			};

			likeCount = data.likes;
			dislikeCount = data.dislikes;
			reaction = data.userReaction;
		} catch {
			reaction = previous.reaction;
			likeCount = previous.likeCount;
			dislikeCount = previous.dislikeCount;
			reactionError = 'Could not save your reaction. Please try again.';
		} finally {
			reacting = false;
		}
	}

	function openComments(): void {
		if (!interactive) return;
		commentsMounted = true;
		commentsOpen = true;
	}

	function handleCommentsClosed(): void {
		commentsMounted = false;
	}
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
			<div class="flex min-w-0 flex-col">
				<p class="truncate font-semibold text-surface-50">{authorName ?? `User ${userId}`}</p>
				{#if authorHandle}
					<span class="truncate text-xs text-surface-400">@{authorHandle}</span>
				{/if}
			</div>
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
			<button
				type="button"
				class="btn btn-sm gap-2 {reaction === 'LIKE' ? 'preset-tonal-success' : 'preset-tonal-surface'}"
				aria-label="Like this post"
				aria-pressed={reaction === 'LIKE'}
				disabled={!interactive || reacting}
				title={isGuest ? 'Sign in to react' : undefined}
				onclick={() => react('LIKE')}
			>
				<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="currentColor">
					<path d="M5 3h14l-1.4 17H6.4L5 3Zm14 3h2a2 2 0 0 1 0 4h-2l.3-2H21V8h-1.8L19 6Z" />
				</svg>
				<span>Full cup</span>
				<span class="text-xs opacity-70">{likeCount}</span>
			</button>

			<button
				type="button"
				class="btn btn-sm gap-2 {reaction === 'DISLIKE' ? 'preset-tonal-error' : 'preset-tonal-surface'}"
				aria-label="Dislike this post"
				aria-pressed={reaction === 'DISLIKE'}
				disabled={!interactive || reacting}
				title={isGuest ? 'Sign in to react' : undefined}
				onclick={() => react('DISLIKE')}
			>
				<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
					<path stroke-linecap="round" stroke-linejoin="round" d="M5 3h14l-1.4 17H6.4L5 3Zm14 3h2a2 2 0 0 1 0 4h-2" />
				</svg>
				<span>Empty cup</span>
				<span class="text-xs opacity-70">{dislikeCount}</span>
			</button>

			<button type="button" class="btn btn-sm preset-tonal-surface gap-2" aria-label="Share post">
				<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
					<circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" />
					<path stroke-linecap="round" d="m8.2 10.8 7.6-4.6m-7.6 9 7.6 4.6" />
				</svg>
				<span>Share</span>
			</button>
		</div>

		<button
			type="button"
			class="btn btn-sm preset-tonal-surface ml-auto gap-2"
			aria-label="View comments"
			aria-expanded={commentsOpen}
			aria-haspopup="dialog"
			disabled={!interactive}
			onclick={openComments}
		>
			<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
				<path stroke-linecap="round" stroke-linejoin="round" d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.6 8.6 0 0 1-3.5-.7L4 20l1.2-3.4A7.3 7.3 0 0 1 4 12c0-4.1 3.6-7.5 8-7.5s8 3.1 8 7Z" />
			</svg>
			<span>Comments</span>
			<span class="text-xs opacity-70">{commentCount}</span>
		</button>
	</footer>

	{#if reactionError}
		<p class="mt-2 text-xs text-red-300" role="status">{reactionError}</p>
	{/if}
</article>

{#if commentsMounted && interactive}
	<CommentsDialog
		postId={numericId}
		bind:open={commentsOpen}
		{isGuest}
		initialTotal={commentCount}
		onTotalChange={(total) => (commentCount = total)}
		onClosed={handleCommentsClosed}
	/>
{/if}
