<script lang="ts">
	import CommentThread from './comment.svelte';
	import type { Comment } from '$lib/types/comment';

	type Props = {
		/** The node to render. Its `replies` become the next depth. */
		comment: Comment;
		/** 0 = main comment, 1 = subcomment, 2 = sub-subcomment, ... */
		depth?: number;
		/** Stop adding indentation past this depth; deeper replies still render. */
		maxIndent?: number;
		/** Guests can read, but cannot react or reply. */
		readOnly?: boolean;
		/** Ids whose "view all replies" request is still running. */
		expandingIds?: number[];
		onReply?: (comment: Comment) => void;
		onReact?: (comment: Comment, value: 'LIKE' | 'DISLIKE') => void;
		onLoadReplies?: (comment: Comment) => void;
	};

	let {
		comment,
		depth = comment.depth,
		maxIndent = 3,
		readOnly = false,
		expandingIds = [],
		onReply,
		onReact,
		onLoadReplies
	}: Props = $props();

	// "Main comment", "subcomment", "sub-subcomment", ...
	const kind = $derived(depth === 0 ? 'Main comment' : `${'sub-'.repeat(depth - 1)}subcomment`);
	const author = $derived(
		comment.author?.name ?? comment.author?.username ?? `User ${comment.authorId}`
	);
	const handle = $derived(comment.author?.username ? `@${comment.author.username}` : null);
	const initial = $derived(author.slice(0, 1).toUpperCase());
	const likes = $derived(comment.stats?.likes ?? 0);
	const dislikes = $derived(comment.stats?.dislikes ?? 0);
	const replies = $derived(comment.replies ?? []);
	const replyCount = $derived(comment.stats?.replies ?? replies.length);
	const hiddenReplies = $derived(Math.max(0, replyCount - replies.length));
	const expanding = $derived(expandingIds.includes(comment.id));
	const liked = $derived(comment.userReaction === 'LIKE');
	const disliked = $derived(comment.userReaction === 'DISLIKE');
	const indented = $derived(depth < maxIndent);

	function formatWhen(value: string): string {
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return value;
		return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`;
	}
</script>

<article class="comment" data-depth={depth}>
	<div class="comment__body">
		<header class="flex items-start gap-3">
			<div
				class="grid size-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-xs font-semibold text-surface-100"
				aria-hidden="true"
			>
				{initial}
			</div>

			<div class="min-w-0 flex-1">
				<p class="flex flex-wrap items-baseline gap-x-2 text-sm">
					<span class="font-semibold text-surface-50">{author}</span>
					{#if handle}
						<span class="text-surface-400">{handle}</span>
					{/if}
					<span
						class="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2 py-0.5 text-[10px] tracking-wide text-cyan-200 uppercase"
					>
						{kind}
					</span>
				</p>
				<time class="text-xs text-surface-400" datetime={comment.createdAt}>
					{formatWhen(comment.createdAt)}
				</time>
			</div>
		</header>

		<p class="comment__content">{comment.content}</p>

		<footer class="comment__footer">
			<button
				type="button"
				class="btn btn-sm gap-2 {liked ? 'preset-tonal-success' : 'preset-tonal-surface'}"
				aria-pressed={liked}
				aria-label="Like this comment"
				disabled={readOnly}
				onclick={() => onReact?.(comment, 'LIKE')}
			>
				<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="currentColor">
					<path d="M5 3h14l-1.4 17H6.4L5 3Zm14 3h2a2 2 0 0 1 0 4h-2l.3-2H21V8h-1.8L19 6Z" />
				</svg>
				<span>{likes}</span>
			</button>

			<button
				type="button"
				class="btn btn-sm gap-2 {disliked ? 'preset-tonal-error' : 'preset-tonal-surface'}"
				aria-pressed={disliked}
				aria-label="Dislike this comment"
				disabled={readOnly}
				onclick={() => onReact?.(comment, 'DISLIKE')}
			>
				<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
					<path stroke-linecap="round" stroke-linejoin="round" d="M5 3h14l-1.4 17H6.4L5 3Zm14 3h2a2 2 0 0 1 0 4h-2" />
				</svg>
				<span>{dislikes}</span>
			</button>

			{#if !readOnly}
				<button
					type="button"
					class="btn btn-sm preset-tonal-surface gap-2"
					aria-label="Reply to this comment"
					onclick={() => onReply?.(comment)}
				>
					<svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
						<path stroke-linecap="round" stroke-linejoin="round" d="M9 7 4 12l5 5M4 12h9a6 6 0 0 1 6 6v1" />
					</svg>
					<span>Reply</span>
				</button>
			{/if}

			<div class="ml-auto flex items-center gap-2">
				{#if replyCount}
					<span class="text-xs text-surface-400">
						{replyCount}
						{replyCount === 1 ? 'reply' : 'replies'}
					</span>
				{/if}

				{#if hiddenReplies > 0}
					<button
						type="button"
						class="btn btn-sm preset-tonal-surface"
						disabled={expanding}
						onclick={() => onLoadReplies?.(comment)}
					>
						{expanding ? 'Loading…' : `View all ${replyCount} replies`}
					</button>
				{/if}
			</div>
		</footer>
	</div>

	{#if replies.length}
		<div
			class="comment__replies"
			class:comment__replies--flat={!indented}
			role="group"
			aria-label={`Replies to ${author}`}
		>
			{#each replies as reply (reply.id)}
				<CommentThread
					comment={reply}
					depth={depth + 1}
					{maxIndent}
					{readOnly}
					{expandingIds}
					{onReply}
					{onReact}
					{onLoadReplies}
				/>
			{/each}
		</div>
	{/if}
</article>

<style>
	.comment {
		position: relative;
	}

	.comment__body {
		border-radius: 0.9rem;
		border: 1px solid rgb(255 255 255 / 0.08);
		background: rgb(255 255 255 / 0.03);
		padding: 0.9rem 1rem;
	}

	.comment[data-depth='0'] .comment__body {
		border-color: rgb(103 232 249 / 0.18);
		background: rgb(103 232 249 / 0.04);
	}

	.comment__content {
		margin: 0.6rem 0 0;
		white-space: pre-wrap;
		font-size: 0.9rem;
		line-height: 1.55;
		color: rgb(226 232 240);
	}

	.comment__footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin-top: 0.75rem;
		padding-top: 0.6rem;
		border-top: 1px solid rgb(255 255 255 / 0.06);
	}

	.comment__replies {
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
		margin-top: 0.65rem;
		padding-left: 0.9rem;
		border-left: 1px solid rgb(255 255 255 / 0.12);
	}

	.comment__replies--flat {
		padding-left: 0;
		border-left: 0;
	}
</style>
