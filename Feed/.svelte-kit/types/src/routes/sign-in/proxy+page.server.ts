// @ts-nocheck
import type { Actions } from '@sveltejs/kit';

import { connectDatabase, db } from '$lib/server/db';
import { listUsers } from '$lib/server/users';

export const actions = {
  register: async ({ request }: import('./$types').RequestEvent) => {
    const runtimeDb = db as any;
    const formData = await request.formData();

    const email = String(formData.get('email') ?? '').trim().toLowerCase();
    const username = String(formData.get('username') ?? '').trim();
    const password = String(formData.get('password') ?? '').trim();
    const workspaceType = String(formData.get('workspaceType') ?? '').trim();
    const description = String(formData.get('description') ?? '').trim();
    const selectedPlan = String(formData.get('selectedPlan') ?? '').trim();
    const skills = formData.getAll('skills').map((value) => String(value).trim()).filter(Boolean);

    if (!email || !username || !password || !workspaceType || !description || !selectedPlan) {
      return {
        success: false,
        message: 'Please complete all required fields before continuing.'
      };
    }

    if (password.length < 12) {
      return {
        success: false,
        message: 'Password must be at least 12 characters long.'
      };
    }

    await connectDatabase();

    const existingEmailUser = await runtimeDb.orm.public.User.where({ email }).first();
    if (existingEmailUser) {
      return {
        success: false,
        message: 'An account with that email already exists. Please try again.'
      };
    }

    const existingUsernameUser = await runtimeDb.orm.public.User.where({ username }).first();
    if (existingUsernameUser) {
      return {
        success: false,
        message: 'That username is already taken. Please try again.'
      };
    }

    const createdUser = await runtimeDb.orm.public.User.create({
      email,
      username,
      name: username,
      password,
      description,
      workspaceType,
      selectedPlan,
      skills,
    });

    return {
      success: true,
      message: 'Account created.',
      username: createdUser.username ?? username,
    };
  }
};

export async function load() {
  return {
    users: await listUsers(),
  };
};null as any as Actions;