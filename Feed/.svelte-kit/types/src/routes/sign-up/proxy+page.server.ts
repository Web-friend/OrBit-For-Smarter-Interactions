// @ts-nocheck
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { connectDatabase, db } from '$lib/server/db';
import { hashPassword } from '$lib/server/password';

export const load = ({ locals }: Parameters<PageServerLoad>[0]) => {
	if (locals.session.userId) throw redirect(303, `/${locals.session.userId}`);
	return {};
};

export const actions = {
	register: async ({ request, locals }: import('./$types').RequestEvent) => {
		const formData = await request.formData();
		const firstName = String(formData.get('firstName') ?? '').trim();
		const lastName = String(formData.get('lastName') ?? '').trim();
		const email = String(formData.get('email') ?? '').trim().toLowerCase();
		const password = String(formData.get('password') ?? '');

		if (!firstName || !lastName || !email || !password || !formData.get('termsAccepted')) {
			return fail(400, { message: 'Please complete all fields and accept the terms.' });
		}
		if (password.length < 8) {
			return fail(400, { message: 'Password must be at least 8 characters long.' });
		}

		await connectDatabase();
		const runtimeDb = db as any;
		const existingUser = await runtimeDb.orm.public.User.where({ email }).first();
		if (existingUser) return fail(400, { message: 'An account with that email already exists.' });

		const name = `${firstName} ${lastName}`.trim();
		const user = await runtimeDb.orm.public.User.create({
			email,
			name,
			password: await hashPassword(password)
		});

		locals.session.userId = String(user.id);
		await locals.session.save();
		throw redirect(303, `/${user.id}`);
	}
};
;null as any as Actions;