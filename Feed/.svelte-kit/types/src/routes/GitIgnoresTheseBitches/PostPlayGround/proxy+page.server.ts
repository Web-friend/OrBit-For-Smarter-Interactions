// @ts-nocheck
import { error } from '@sveltejs/kit'
import type { ServerLoad } from '@sveltejs/kit'
import type { UserPost } from '$lib/types/user-post'

export const load = async ({ locals: { supabase } }: Parameters<ServerLoad>[0]) => {
  const { data: posts, error: dbError } = await supabase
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
