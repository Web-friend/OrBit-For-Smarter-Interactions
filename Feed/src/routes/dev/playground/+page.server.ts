import { error } from '@sveltejs/kit'
import type { ServerLoad } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { getViewerId } from '$lib/server/session';
import { loadPostEngagement } from '$lib/server/social';
import type { UserPost } from '$lib/types/user-post';

export const load: ServerLoad = async ({ locals }) => {
  // The playground is a development aid, not part of the product. A
  // production build must not expose it at all. It is read-only, so a guest
  // can open it without signing in.
  if (!dev) error(404, 'Not found');

  const { data: posts, error: dbError } = await locals.supabase
    .from('UserPosts32')
    .select('id,userId,title,content')
    .order('id', { ascending: true })
    .overrideTypes<UserPost[]>()

  if (dbError) {
    console.error('Failed to load posts:', dbError)
    error(500, 'Could not load posts')
  }

  const viewerId = getViewerId(locals)
  const rows = posts ?? []

  // The card renders live counts, so the prototype is fed the same engagement
  // data the feed uses instead of showing every post with zero reactions.
  const engagement = await loadPostEngagement(rows.map((post) => post.id), viewerId)

  return {
    posts: rows.map((post) => ({
      ...post,
      likes: engagement.get(post.id)?.likes ?? 0,
      dislikes: engagement.get(post.id)?.dislikes ?? 0,
      commentCount: engagement.get(post.id)?.commentCount ?? 0,
      viewerReaction: engagement.get(post.id)?.viewerReaction ?? null
    })),
    viewerId
  }
}
