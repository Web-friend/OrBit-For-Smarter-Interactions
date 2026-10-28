import { error, json } from '@sveltejs/kit';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { ImapFlow } from 'imapflow';
import { render } from 'svelte/server';
import { getViewerId } from '$lib/server/session';
import PasswordResetMail from './mail.svelte';

/**
 * Two development tools share this route:
 *
 *  - `?preview=1` renders the password reset template in a browser, so the
 *    Gmail-friendly markup can be checked without sending mail;
 *  - the default response lists the newest messages in the configured Gmail
 *    inbox, which is how a developer reads the code that was just sent.
 *
 * Both expose private mail, so outside development they require a signed-in
 * account and return a 404 for everyone else.
 */
function guard(locals: App.Locals): void {
	if (dev) return;
	if (getViewerId(locals) === null) error(404, 'Not found');
}

export async function GET({ url, locals }) {
	guard(locals);

	if (url.searchParams.get('preview') === '1') {
		const { body } = render(PasswordResetMail, {
			props: {
				resetUrl: 'https://example.com/reset-password?token=preview-reset-token',
				resetPageUrl: 'https://example.com/reset-password',
				resetCode: '12345678',
				email: env.GMAIL_USER?.trim() || 'you@example.com',
				name: 'Orbit member',
				expiresInMinutes: 30
			}
		});

		return new Response(body, {
			headers: {
				'content-type': 'text/html; charset=utf-8',
				'cache-control': 'no-store'
			}
		});
	}

	const user = env.GMAIL_USER?.trim();
	const pass = env.GMAIL_APP_PASSWORD?.trim();
	if (!user || !pass) {
		error(503, 'GMAIL_USER and GMAIL_APP_PASSWORD are not configured.');
	}

	const client = new ImapFlow({
		host: 'imap.gmail.com',
		port: 993,
		secure: true,
		auth: { user, pass },
		logger: false
	});

	try {
		await client.connect();

		const lock = await client.getMailboxLock('INBOX');
		const emails = [];

		try {
			for await (const message of client.fetch('*:newest-10', { envelope: true })) {
				emails.push({
					uid: message.uid,
					subject: message.envelope?.subject ?? '(no subject)',
					from: message.envelope?.from?.[0]?.address || 'Unknown Sender',
					date: message.envelope?.date ?? null
				});
			}
		} finally {
			lock.release();
		}

		await client.logout();

		return json(emails.reverse(), { headers: { 'cache-control': 'no-store' } });
	} catch (cause) {
		console.error('IMAP API Error:', cause);
		error(500, 'Could not fetch emails from IMAP server.');
	}
}
