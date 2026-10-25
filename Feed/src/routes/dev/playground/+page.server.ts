import { error } from '@sveltejs/kit'
import type { ServerLoad } from '@sveltejs/kit';
import { dev } from '$app/environment';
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

  return { posts: posts ?? [] }
}
