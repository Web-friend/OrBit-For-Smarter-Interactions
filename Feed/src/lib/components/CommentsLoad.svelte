<script lang="ts">
  import CommentsLoad from './CommentsLoad.svelte';

  type CommentNode = {
    id?: string | number;
    content?: string;
    text?: string;
    body?: string;
    author?: string | { name?: string };
    user?: string | { name?: string };
    replies?: CommentNode[];
    children?: CommentNode[];
    comments?: CommentNode[];
    [key: string]: unknown;
  };

  let { comments = [], depth = 0 }: { comments?: CommentNode[]; depth?: number } = $props();

  function authorName(comment: CommentNode): string {
    const author = comment.author ?? comment.user;
    if (typeof author === 'string') return author;
    return author?.name ?? 'Anonymous';
  }

  function commentText(comment: CommentNode): string {
    return comment.content ?? comment.text ?? comment.body ?? '';
  }

  function childrenOf(comment: CommentNode): CommentNode[] {
    return comment.replies ?? comment.children ?? comment.comments ?? [];
  }
</script>

{#if comments.length}
  <ul class="comments" class:nested={depth > 0} aria-label={depth === 0 ? 'Comments' : 'Replies'}>
    {#each comments as comment, index (comment.id ?? index)}
      {@const replies = childrenOf(comment)}
      <li>
        <article>
          <strong>{authorName(comment)}</strong>
          <p>{commentText(comment)}</p>
        </article>

        {#if replies.length}
          <CommentsLoad comments={replies} depth={depth + 1} />
        {/if}
      </li>
    {/each}
  </ul>
{:else}
  <p class="empty">No comments yet.</p>
{/if}

<style>
  .comments {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .comments.nested {
    margin: 0.75rem 0 0 1rem;
    padding-left: 1rem;
    border-left: 2px solid #e5e7eb;
  }

  .comments li + li {
    margin-top: 1rem;
  }

  article p {
    margin: 0.25rem 0 0;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .empty {
    color: #6b7280;
  }
</style>