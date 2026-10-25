// @ts-expect-error -- bun:test ships with the Bun runtime; @types/bun is not a dependency.
import { describe, expect, test } from 'bun:test';
import {
	buildMimeMessage,
	encodeHeader,
	envelopeAddress,
	wrapBase64
} from './mail-mime';

describe('mail envelope helpers', () => {
	test('extracts the address from a display-name value', () => {
		expect(envelopeAddress('Orbit <no-reply@example.com>')).toBe('no-reply@example.com');
		expect(envelopeAddress('plain@example.com')).toBe('plain@example.com');
		expect(envelopeAddress('  spaced@example.com  ')).toBe('spaced@example.com');
	});
});

describe('wrapBase64', () => {
	test('breaks at 76 characters without dropping any data', () => {
		const input = 'a'.repeat(200);
		const wrapped = wrapBase64(input);
		const lines = wrapped.split('\r\n');

		expect(lines.every((line) => line.length <= 76)).toBe(true);
		expect(lines.join('')).toBe(input);
	});
});

describe('buildMimeMessage', () => {
	const message = {
		to: 'person@example.com',
		subject: 'Your Orbit verification code',
		text: 'Your code is 123456.',
		html: '<p>Your code is <strong>123456</strong>.</p>'
	};
	const config = { from: 'Orbit <sender@example.com>', user: 'sender@example.com' };
	const options = {
		boundary: 'test-boundary',
		date: new Date('2026-10-25T12:00:00Z'),
		messageId: '<fixed@example.com>'
	};

	test('includes the required headers and both alternatives', () => {
		const mime = buildMimeMessage(message, config, options);

		expect(mime).toContain('From: Orbit <sender@example.com>');
		expect(mime).toContain('To: person@example.com');
		expect(mime).toContain('Subject: =?UTF-8?B?');
		expect(mime).toContain('Date: Sun, 25 Oct 2026 12:00:00 GMT');
		expect(mime).toContain('Message-ID: <fixed@example.com>');
		expect(mime).toContain('Content-Type: multipart/alternative; boundary="test-boundary"');
		expect(mime).toContain('Content-Type: text/plain; charset=UTF-8');
		expect(mime).toContain('Content-Type: text/html; charset=UTF-8');
		expect(mime.trimEnd().endsWith('--test-boundary--')).toBe(true);
	});

	test('base64-encodes the body so non-ASCII text survives', () => {
		const mime = buildMimeMessage(
			{ ...message, text: 'Héllo — your code is 123456.' },
			config,
			options
		);
		const encoded = Buffer.from('Héllo — your code is 123456.', 'utf8').toString('base64');

		expect(mime).toContain(encoded);
	});

	test('encodes a non-ASCII subject as UTF-8 base64', () => {
		expect(encodeHeader('Vérifiez votre e-mail')).toBe(
			`=?UTF-8?B?${Buffer.from('Vérifiez votre e-mail', 'utf8').toString('base64')}?=`
		);
	});
});
