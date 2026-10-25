import { error, redirect } from '@sveltejs/kit'
import type { ServerLoad } from '@sveltejs/kit';
import { dev } from '$app/environment';
import type { UserPost } from '$lib/types/user-post';
import { getViewerId } from '$lib/server/session';

export const load: ServerLoad = async ({ locals }) => {
  // The playground is a development aid, not part of the product. A
  // production build must not expose it at all.
  if (!dev) error(404, 'Not found');

  const viewerId = getViewerId(locals);
  if (viewerId === null) throw redirect(303, '/Auth');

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

const createPost = async (supabase: any, post: UserPost) => {
  const { data, error: dbError } = await supabase
    .from('UserPosts32')
    .insert(post)
    .single()

  if (dbError) {
    console.error('Failed to create post:', dbError)
    throw new Error('Could not create post')
  }

  return data
}
