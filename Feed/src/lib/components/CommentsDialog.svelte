<script module lang="ts">
	/**
	 * Where the thread was left, per post.
	 *
	 * The comments themselves live in Valkey on the server. This only keeps the
	 * two numbers needed to put the dialog back the way the reader left it:
	 * how many main comments were open, and how far down the list was scrolled.
	 */
	const resumeState = new Map<number, { loaded: number; scrollTop: number }>();
</script>

<script lang="ts">
	import { goto } from '$app/navigation';
	import { untrack } from 'svelte';
	import CommentThread from './comment.svelte';
	import { MAX_COMMENT_LENGTH } from '$lib/limits';
	import type { Comment, CommentPage } from '$lib/types/comment';

	const PAGE_SIZE = 10;
	const MAX_RESTORE = 50;

	type Reaction = 'LIKE' | 'DISLIKE';

	type Props = {
		postId: number;
		open?: boolean;
		isGuest?: boolean;
		initialTotal?: number;
		onTotalChange?: (total: number) => void;
		onClosed?: () => void;
	};

	let {
		postId,
		open = $bindable(false),
		isGuest = false,
		initialTotal = 0,
		onTotalChange,
		onClosed
	}: Props = $props();

	let dialog: HTMLDialogElement | undefined = $state();
	let scroller: HTMLDivElement | undefined = $state();
	let sentinel: HTMLDivElement | undefined = $state();
	let textarea: HTMLTextAreaElement | undefined = $state();

	let comments = $state<Comment[]>([]);
	// Main comments written in this session. They have the highest ids, so they
	// belong after every page the server can still send, not between page 1 and
	// page 2 where they would otherwise land.
	let newRoots = $state<Comment[]>([]);
	const visibleComments = $derived([...comments, ...newRoots]);
	let nextCursor = $state<number | null>(null);
	let hasMore = $state(false);
	let total = $state(untrack(() => initialTotal));
	let loading = $state(false);
	let loadingMore = $state(false);
	let loadedOnce = $state(false);
	let error = $state('');
	let expandingIds = $state<number[]>([]);

	let composer = $state('');
	let posting = $state(false);
	let replyTo = $state<Comment | null>(null);

	function remember(): void {
		if (!loadedOnce) return;

		resumeState.set(postId, {
			loaded: Math.min(visibleComments.length, MAX_RESTORE),
			scrollTop: scroller?.scrollTop ?? 0
		});
	}

	function close(): void {
		remember();
		open = false;
		onClosed?.();
	}

	function onCancel(event: Event): void {
		event.preventDefault();
		close();
	}

	function onBackdrop(event: MouseEvent): void {
		if (event.target === dialog) close();
	}

	function setTotal(value: number): void {
		total = value;
		onTotalChange?.(value);
	}

	async function messageFrom(response: Response): Promise<string> {
		try {
			const body = (await response.json()) as { message?: string };
			return body.message ?? `Request failed (${response.status}).`;
		} catch {
			return `Request failed (${response.status}).`;
		}
	}

	async function fetchPage(cursor: number, limit: number): Promise<CommentPage> {
		const params = new URLSearchParams({ cursor: String(cursor), limit: String(limit) });
		const response = await fetch(`/api/posts/${postId}/comments?${params.toString()}`, {
			headers: { accept: 'application/json' }
		});

		if (!response.ok) throw new Error(await messageFrom(response));
		return (await response.json()) as CommentPage;
	}

	async function loadFirstPage(): Promise<void> {
		loading = true;
		error = '';

		try {
			const resume = resumeState.get(postId);
			const limit = Math.min(Math.max(PAGE_SIZE, resume?.loaded ?? 0), MAX_RESTORE);
			const page = await fetchPage(0, limit);

			comments = page.comments;
			nextCursor = page.nextCursor;
			hasMore = page.hasMore;
			setTotal(page.total);
			loadedOnce = true;

			const scrollTop = resume?.scrollTop ?? 0;
			if (scrollTop > 0) {
				requestAnimationFrame(() => {
					if (scroller) scroller.scrollTop = scrollTop;
				});
			}
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Could not load comments.';
		} finally {
			loading = false;
		}
	}

	async function loadMore(): Promise<void> {
		if (!hasMore || loadingMore || nextCursor == null) return;

		loadingMore = true;

		try {
			const page = await fetchPage(nextCursor, PAGE_SIZE);
			// A page can contain a root written in this session. It is already on
			// screen after the list, so it must not be added twice.
			const known = new Set(visibleComments.map((comment) => comment.id));
			comments = [...comments, ...page.comments.filter((comment) => !known.has(comment.id))];
			nextCursor = page.nextCursor;
			hasMore = page.hasMore;
			setTotal(page.total);
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Could not load more comments.';
		} finally {
			loadingMore = false;
		}
	}

	function findComment(nodes: Comment[], id: number): Comment | null {
		for (const node of nodes) {
			if (node.id === id) return node;

			const found = findComment(node.replies, id);
			if (found) return found;
		}

		return null;
	}

	function startReply(comment: Comment): void {
		if (isGuest) {
			void goto('/log-in');
			return;
		}

		replyTo = comment;
		textarea?.focus();
	}

	function cancelReply(): void {
		replyTo = null;
	}

	async function submit(): Promise<void> {
		if (isGuest) {
			void goto('/log-in');
			return;
		}

		const content = composer.trim();
		if (!content || posting) return;

		posting = true;
		error = '';

		try {
			const response = await fetch(`/api/posts/${postId}/comments`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ content, parentId: replyTo?.id ?? null })
			});

			if (!response.ok) throw new Error(await messageFrom(response));

			const { comment } = (await response.json()) as { comment: Comment };
			const parent = replyTo ? findComment(visibleComments, replyTo.id) : null;

			if (parent) {
				parent.replies = [...parent.replies, comment];
				parent.stats = {
					likes: parent.stats?.likes ?? 0,
					dislikes: parent.stats?.dislikes ?? 0,
					replies: (parent.stats?.replies ?? 0) + 1
				};
			} else {
				// Main comments are ordered oldest first, so a new one belongs after
				// every page, even the ones that have not been fetched yet.
				newRoots = [...newRoots, comment];
			}

			setTotal(total + 1);
			composer = '';
			replyTo = null;
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Could not post your comment.';
		} finally {
			posting = false;
		}
	}

	function applyReaction(
		comment: Comment,
		likes: number,
		dislikes: number,
		userReaction: Reaction | null
	): void {
		comment.stats = {
			likes,
			dislikes,
			replies: comment.stats?.replies ?? 0
		};
		comment.userReaction = userReaction;
	}

	async function reactToComment(comment: Comment, value: Reaction): Promise<void> {
		if (isGuest) {
			void goto('/log-in');
			return;
		}

		const previous = {
			likes: comment.stats?.likes ?? 0,
			dislikes: comment.stats?.dislikes ?? 0,
			userReaction: (comment.userReaction ?? null) as Reaction | null
		};

		let likes = previous.likes;
		let dislikes = previous.dislikes;
		let next: Reaction | null;

		if (previous.userReaction === value) {
			next = null;
			if (value === 'LIKE') likes = Math.max(0, likes - 1);
			else dislikes = Math.max(0, dislikes - 1);
		} else {
			if (previous.userReaction === 'LIKE') likes = Math.max(0, likes - 1);
			if (previous.userReaction === 'DISLIKE') dislikes = Math.max(0, dislikes - 1);

			next = value;
			if (value === 'LIKE') likes += 1;
			else dislikes += 1;
		}

		applyReaction(comment, likes, dislikes, next);

		try {
			const response = await fetch(`/api/comments/${comment.id}/reaction`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ value })
			});

			if (!response.ok) throw new Error(await messageFrom(response));

			const data = (await response.json()) as {
				likes: number;
				dislikes: number;
				userReaction: Reaction | null;
			};

			applyReaction(comment, data.likes, data.dislikes, data.userReaction);
		} catch {
			applyReaction(comment, previous.likes, previous.dislikes, previous.userReaction);
			error = 'Could not save your reaction.';
		}
	}

	async function expandReplies(comment: Comment): Promise<void> {
		if (expandingIds.includes(comment.id)) return;

		expandingIds = [...expandingIds, comment.id];

		try {
			const response = await fetch(`/api/comments/${comment.id}/replies`, {
				headers: { accept: 'application/json' }
			});

			if (!response.ok) throw new Error(await messageFrom(response));

			const { replies } = (await response.json()) as { replies: Comment[] };
			comment.replies = replies;
		} catch (cause) {
			error = cause instanceof Error ? cause.message : 'Could not load replies.';
		} finally {
			expandingIds = expandingIds.filter((id) => id !== comment.id);
		}
	}

	$effect(() => {
		if (!dialog) return;

		if (open && !dialog.open) dialog.showModal();
		else if (!open && dialog.open) dialog.close();
	});

	$effect(() => {
		if (!open) return;

		const previous = document.body.style.overflow;
		document.body.style.overflow = 'hidden';

		return () => {
			document.body.style.overflow = previous;
		};
	});

	$effect(() => {
		if (!open || loadedOnce || loading) return;
		void loadFirstPage();
	});

	$effect(() => {
		if (!open || !sentinel || !hasMore || loading || loadingMore) return;

		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) void loadMore();
			},
			{ root: scroller ?? null, rootMargin: '240px 0px' }
		);

		observer.observe(sentinel);
		return () => observer.disconnect();
	});

	$effect(() => () => remember());
</script>

<dialog
	bind:this={dialog}
	class="comments-dialog"
	aria-labelledby="comments-title"
	oncancel={onCancel}
	onclick={onBackdrop}
>
	<div class="comments-card">
		<header
			class="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6"
		>
			<div class="min-w-0">
				<h2 id="comments-title" class="h3 text-surface-50">Comments</h2>
				<p class="mt-1 text-xs text-surface-400">
					{total}
					{total === 1 ? 'comment' : 'comments'}
				</p>
			</div>

			<button
				type="button"
				class="btn btn-sm preset-tonal-surface"
				aria-label="Close comments"
				onclick={close}
			>
				<svg
					aria-hidden="true"
					class="size-4"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.8"
				>
					<path stroke-linecap="round" d="m6 6 12 12M18 6 6 18" />
				</svg>
			</button>
		</header>

		<div bind:this={scroller} class="comments-scroll">
			{#if loading}
				<div class="space-y-4 p-5 sm:p-6" aria-label="Loading comments">
					{#each [0, 1, 2] as row (row)}
						<div class="animate-pulse space-y-2 rounded-xl border border-white/10 p-4">
							<div class="h-3 w-32 rounded bg-white/10"></div>
							<div class="h-3 w-full rounded bg-white/[0.07]"></div>
							<div class="h-3 w-2/3 rounded bg-white/[0.07]"></div>
						</div>
					{/each}
				</div>
			{:else if !visibleComments.length}
				<div class="grid place-items-center px-6 py-16 text-center">
					<p class="text-sm text-surface-400">No comments yet. Start the conversation.</p>
				</div>
			{:else}
				<div class="flex flex-col gap-4 p-5 sm:p-6">
					{#each visibleComments as comment (comment.id)}
						<CommentThread
							{comment}
							readOnly={isGuest}
							{expandingIds}
							onReply={startReply}
							onReact={reactToComment}
							onLoadReplies={expandReplies}
						/>
					{/each}
				</div>

				{#if hasMore}
					<div bind:this={sentinel} class="flex justify-center px-5 pb-6">
						{#if loadingMore}
							<span class="text-xs text-surface-400">Loading more comments…</span>
						{:else}
							<button type="button" class="btn btn-sm preset-tonal" onclick={loadMore}>
								Load more comments
							</button>
						{/if}
					</div>
				{:else}
					<p class="px-5 pb-6 text-center text-xs text-surface-500">
						You have reached the end.
					</p>
				{/if}
			{/if}
		</div>

		{#if error}
			<p
				class="border-t border-red-400/20 bg-red-400/10 px-5 py-2 text-xs text-red-200 sm:px-6"
				role="status"
			>
				{error}
			</p>
		{/if}

		<footer class="border-t border-white/10 px-5 py-4 sm:px-6">
			{#if isGuest}
				<p class="text-sm text-surface-400">
					<a class="text-cyan-300 underline underline-offset-2" href="/log-in">Sign in</a>
					to comment, reply, or react.
				</p>
			{:else}
				{#if replyTo}
					<div
						class="mb-2 flex items-center justify-between gap-3 rounded-lg border border-cyan-300/20 bg-cyan-300/[0.06] px-3 py-2 text-xs text-cyan-100"
					>
						<span class="truncate">
							Replying to
							{replyTo.author?.name ?? replyTo.author?.username ?? `User ${replyTo.authorId}`}
						</span>
						<button type="button" class="underline underline-offset-2" onclick={cancelReply}>
							Cancel
						</button>
					</div>
				{/if}

				<form
					class="flex items-end gap-2"
					onsubmit={(event) => {
						event.preventDefault();
						void submit();
					}}
				>
					<textarea
						bind:this={textarea}
						bind:value={composer}
						class="textarea min-h-12 flex-1 resize-none text-sm"
						rows="2"
						maxlength={MAX_COMMENT_LENGTH}
						placeholder={replyTo ? 'Write a reply…' : 'Write a comment…'}
						aria-label={replyTo ? 'Write a reply' : 'Write a comment'}
					></textarea>
					<button
						type="submit"
						class="btn preset-filled-primary-500"
						disabled={posting || !composer.trim()}
					>
						{posting ? 'Posting…' : replyTo ? 'Reply' : 'Comment'}
					</button>
				</form>
			{/if}
		</footer>
	</div>
</dialog>

<style>
	.comments-dialog {
		width: 100%;
		max-width: 100%;
		height: 100%;
		max-height: 100%;
		margin: 0;
		padding: 1rem;
		border: 0;
		background: transparent;
		color: inherit;
	}

	.comments-dialog[open] {
		display: grid;
		place-items: center;
	}

	.comments-dialog::backdrop {
		background: rgb(2 6 23 / 0.72);
		backdrop-filter: blur(10px);
	}

	.comments-card {
		display: flex;
		flex-direction: column;
		width: min(44rem, 100%);
		max-height: min(85vh, 52rem);
		overflow: hidden;
		border-radius: 1.5rem;
		border: 1px solid rgb(255 255 255 / 0.1);
		background: rgb(2 6 23 / 0.96);
		box-shadow: 0 30px 100px rgb(2 6 23 / 0.7);
	}

	.comments-scroll {
		min-height: 0;
		flex: 1;
		overflow-y: auto;
		overscroll-behavior: contain;
	}

	@media (max-width: 640px) {
		.comments-dialog {
			padding: 0;
		}

		.comments-card {
			width: 100%;
			height: 100dvh;
			max-height: 100dvh;
			border-radius: 0;
			border: 0;
		}
	}
</style>
