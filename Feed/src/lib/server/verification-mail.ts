/**
 * Renders the Gmail/IMAP-friendly verification mail and hands it to SMTP.
 *
 * The template lives beside the existing mail-service route so the same file
 * can be previewed from `/api/Email_Services/Verification_Mail?preview=1`.
 * Rendering happens on the server only.
 */
import { render } from 'svelte/server';
import VerificationMail from '../../routes/api/Email_Services/Verification_Mail/mail.svelte';
import { sendMail } from '$lib/server/mailer';
import { VERIFICATION_CODE_TTL_MS } from '$lib/email-verification';

export type VerificationMailInput = {
	code: string;
	email: string;
	name?: string | null;
};

const EXPIRES_IN_MINUTES = Math.round(VERIFICATION_CODE_TTL_MS / 60_000);

/** Builds the HTML and the plain-text alternative for one code. */
export function renderVerificationEmail(input: VerificationMailInput): {
	subject: string;
	html: string;
	text: string;
} {
	const { body } = render(VerificationMail, {
		props: {
			code: input.code,
			email: input.email,
			name: input.name ?? null,
			expiresInMinutes: EXPIRES_IN_MINUTES
		}
	});

	const greeting = input.name ? `Hi ${input.name},` : 'Hi,';
	const text = [
		greeting,
		'',
		`Your Orbit verification code is ${input.code}.`,
		`It expires in ${EXPIRES_IN_MINUTES} minutes.`,
		'',
		`Enter it in your profile settings to verify ${input.email}.`,
		'',
		'If you did not request this, you can ignore this email.',
		'Nobody can access your account with this code alone.',
		'',
		'Orbit - Make space for what matters.'
	].join('\n');

	return {
		subject: 'Your Orbit verification code',
		html: body,
		text
	};
}

/** Renders and delivers one verification message. */
export async function sendVerificationEmail(input: VerificationMailInput): Promise<void> {
	const message = renderVerificationEmail(input);
	await sendMail({
		to: input.email,
		subject: message.subject,
		text: message.text,
		html: message.html
	});
}
