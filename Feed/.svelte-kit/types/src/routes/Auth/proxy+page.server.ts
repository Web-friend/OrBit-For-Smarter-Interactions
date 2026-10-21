// @ts-nocheck
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { connectDatabase, db } from '$lib/server/db';
import { verifyPassword } from '$lib/server/password';
import { getViewerId, signIn } from '$lib/server/session';

export const load = ({ locals }: Parameters<PageServerLoad>[0]) => {
	const viewerId = getViewerId(locals);
	if (viewerId !== null) throw redirect(303, `/${viewerId}`);
	return {};
};

export const actions = {
	'log-in': async ({ request, locals }) => {
		const formData = await request.formData();
		const email = String(formData.get('email') ?? '').trim().toLowerCase();
		const password = String(formData.get('password') ?? '');

		if (!email || !password) {
			return fail(400, { message: 'Enter your email and password.' });
		}

		await connectDatabase();
		const runtimeDb = db as any;
		const user = await runtimeDb.orm.public.User.where({ email }).first();
		if (!user || typeof user.password !== 'string' || !(await verifyPassword(password, user.password))) {
			return fail(400, { message: 'Invalid email or password.' });
		}

		// The one place the session picks up an identity.
		await signIn(locals, user.id);
		throw redirect(303, `/${user.id}`);
	}
};
;null as any as Actions;