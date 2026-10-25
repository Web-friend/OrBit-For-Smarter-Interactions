import { error, fail } from '@sveltejs/kit'
import type{ Actions } from './$types'
import { dev } from '$app/environment';
import { queuePostForPublish } from '$lib/server/post-write-behind';
import { getViewerId } from '$lib/server/session';

export const actions: Actions = {
  publish: async ({ request, locals }) => {
    if (!dev) error(404, 'Not found');

    const formData = await request.formData();
    const title = String(formData.get('title') ?? '').trim();
    const content = String(formData.get('content') ?? '').trim();
    const viewerId = getViewerId(locals);

    if (viewerId === null) {
      return fail(401, { success: false, message: 'Sign in to publish a post.' });
    }

    if (!title) {
      return fail(400, { success: false, message: 'Please provide a title for the post.' });
    }

    if (title.split(/\s+/).length < 5) {
      return fail(400, { success: false, message: 'The title must contain at least five words.' });
    }

    try {
      const queuedPost = await queuePostForPublish(locals.valkey, { userId: String(viewerId), title, content });
      return { success: true, queued: true, ...queuedPost };
    } catch (error) {
      console.error('Failed to queue post in Valkey:', error);
      return fail(503, { success: false, message: 'Could not queue your post. Please try again.' });
    }
  }
};
