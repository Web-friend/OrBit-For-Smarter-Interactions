/**
 * Pure MIME construction for outgoing mail.
 *
 * Kept apart from the SMTP client so it can be unit-tested without reading
 * environment variables or opening a socket.
 */
import { randomUUID } from 'node:crypto';

export type MailMessage = {
	to: string;
	subject: string;
	text: string;
	html: string;
};

export type MailMimeConfig = {
	from: string;
	user: string;
};

/** Encodes a header value as UTF-8 base64 so non-ASCII subjects survive. */
export function encodeHeader(value: string): string {
	return `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=`;
}

/** Wraps base64 at 76 characters, as RFC 2045 asks. */
export function wrapBase64(value: string): string {
	return value.replace(/(.{76})/g, '$1\r\n');
}

/** The address inside a `Name <address>` value, for the SMTP envelope. */
export function envelopeAddress(value: string): string {
	const match = value.match(/<([^>]+)>/);
	return (match?.[1] ?? value).trim();
}

/**
 * Builds the RFC 5322 message. The boundary, date and message id are
 * injectable so a test can assert on a stable document.
 */
export function buildMimeMessage(
	message: MailMessage,
	config: Pick<MailMimeConfig, 'from' | 'user'>,
	options: { boundary?: string; date?: Date; messageId?: string } = {}
): string {
	const boundary = options.boundary ?? `orbit-${randomUUID()}`;
	const date = options.date ?? new Date();
	const messageId =
		options.messageId ??
		`<${randomUUID()}@${envelopeAddress(config.user).split('@')[1] ?? 'orbit'}>`;

	const text = wrapBase64(Buffer.from(message.text, 'utf8').toString('base64'));
	const html = wrapBase64(Buffer.from(message.html, 'utf8').toString('base64'));

	return [
		`From: ${config.from}`,
		`To: ${message.to}`,
		`Subject: ${encodeHeader(message.subject)}`,
		`Date: ${date.toUTCString()}`,
		`Message-ID: ${messageId}`,
		'MIME-Version: 1.0',
		`Content-Type: multipart/alternative; boundary="${boundary}"`,
		'',
		`--${boundary}`,
		'Content-Type: text/plain; charset=UTF-8',
		'Content-Transfer-Encoding: base64',
		'',
		text,
		`--${boundary}`,
		'Content-Type: text/html; charset=UTF-8',
		'Content-Transfer-Encoding: base64',
		'',
		html,
		`--${boundary}--`,
		''
	].join('\r\n');
}
