/**
 * A small SMTP client for outgoing verification mail.
 *
 * The project already has a Gmail account configured for IMAP, and Gmail's
 * SMTP endpoint accepts the same address and app password. Rather than add a
 * mail package, this module speaks the small part of SMTP that sending one
 * message needs: EHLO, AUTH LOGIN, MAIL FROM, RCPT TO, DATA and QUIT over
 * implicit TLS (port 465).
 *
 * It is deliberately server-only. Nothing here reads a request or a session;
 * callers decide who may send what.
 */
import { connect as connectNet, type Socket } from 'node:net';
import { connect as connectTls } from 'node:tls';
import { env } from '$env/dynamic/private';
import { buildMimeMessage, envelopeAddress, type MailMessage } from '$lib/mail-mime';

export type { MailMessage } from '$lib/mail-mime';
export { buildMimeMessage, wrapBase64 } from '$lib/mail-mime';

export type MailConfig = {
	host: string;
	port: number;
	secure: boolean;
	user: string;
	pass: string;
	from: string;
};

const SMTP_TIMEOUT_MS = 20_000;

/**
 * Reads the mail configuration from the environment.
 *
 * `GMAIL_USER` / `GMAIL_APP_PASSWORD` are the primary names because that is
 * what the existing IMAP reader uses. `SMTP_USER` / `SMTP_PASS` and
 * `SMTP_HOST` / `SMTP_PORT` exist for another provider without changing the
 * Gmail setup.
 */
export function getMailConfig(): MailConfig {
	const user = env.GMAIL_USER?.trim() || env.SMTP_USER?.trim();
	const pass = env.GMAIL_APP_PASSWORD?.trim() || env.SMTP_PASS?.trim();
	if (!user || !pass) {
		throw new Error(
			'GMAIL_USER and GMAIL_APP_PASSWORD (or SMTP_USER and SMTP_PASS) must be set to send verification mail.'
		);
	}
	if (!user.includes('@')) {
		throw new Error(
			'GMAIL_USER (or SMTP_USER) must be the full email address used to sign in, not a display name.'
		);
	}

	const host = env.SMTP_HOST?.trim() || 'smtp.gmail.com';
	const port = Number(env.SMTP_PORT?.trim() || '465');
	if (!Number.isInteger(port) || port < 1 || port > 65_535) {
		throw new Error('SMTP_PORT must be a valid TCP port.');
	}

	// Gmail refuses a normal account password with 534/535. Catching the
	// wrong shape here keeps the Settings page from offering a send that
	// cannot succeed and points the operator at the real fix.
	if (host === 'smtp.gmail.com' && !looksLikeGoogleAppPassword(pass)) {
		throw new Error(
			'GMAIL_APP_PASSWORD must be the 16-character app password from https://myaccount.google.com/apppasswords, not the normal Google account password.'
		);
	}

	const from = env.MAIL_FROM?.trim() || `Orbit <${user}>`;

	// Google displays app passwords in four groups of four, so whitespace is
	// formatting rather than part of the secret. Normalise before authenticating
	// and before the shape check, otherwise a pasted value like
	// `xxxx xxxx xxxx xxxx` fails both the check and the AUTH LOGIN itself.
	const normalisedPass = pass.replace(/\s+/g, '');

	return {
		host,
		port,
		secure: env.SMTP_SECURE?.trim() !== 'false',
		user,
		pass: normalisedPass,
		from
	};
}

/**
 * Gmail app passwords are 16 characters; Google displays them in four groups
 * of four, so spaces are ignored.
 */
export function looksLikeGoogleAppPassword(value: string): boolean {
	return value.replace(/\s+/g, '').length === 16;
}

/** True when enough configuration exists to attempt delivery. */
export function isMailConfigured(): boolean {
	try {
		getMailConfig();
		return true;
	} catch {
		return false;
	}
}

type SmtpReply = { code: number; text: string };

/**
 * One SMTP conversation. Replies are read one at a time; SMTP is strictly
 * request/response, so there is never more than one pending read.
 */
class SmtpSession {
	private buffer = '';
	private lines: string[] = [];
	private pending:
		| { resolve: (reply: SmtpReply) => void; reject: (error: Error) => void }
		| null = null;

	constructor(private readonly socket: Socket) {
		socket.setEncoding('utf8');
		socket.on('data', (chunk: string) => {
			this.buffer += chunk;
			this.flush();
		});
		socket.on('error', (error) => this.fail(error));
		socket.on('close', () => this.fail(new Error('The SMTP connection closed unexpectedly.')));
	}

	/** Reads the server greeting that arrives before any command. */
	async greeting(): Promise<SmtpReply> {
		const reply = await this.read();
		if (reply.code !== 220) {
			throw new Error(`SMTP greeting failed (${reply.code}): ${reply.text}`);
		}
		return reply;
	}

	/** Sends one command line and resolves with its complete reply. */
	async command(line: string, expected: number[], label?: string): Promise<SmtpReply> {
		this.socket.write(`${line}\r\n`);
		const reply = await this.read();
		if (!expected.includes(reply.code)) {
			// `label` keeps credentials out of the message: the AUTH lines are
			// base64 of the username and password, and must never be logged.
			throw new Error(
				`SMTP ${label ?? (line.split(' ')[0] || 'command')} failed (${reply.code}): ${reply.text}`
			);
		}
		return reply;
	}

	/** Sends a raw DATA payload, dot-stuffed and terminated by itself. */
	async data(payload: string): Promise<void> {
		const stuffed = payload
			.split('\r\n')
			.map((line) => (line.startsWith('.') ? `.${line}` : line))
			.join('\r\n');
		this.socket.write(`${stuffed}\r\n.\r\n`);
		const reply = await this.read();
		if (reply.code !== 250) {
			throw new Error(`SMTP DATA failed (${reply.code}): ${reply.text}`);
		}
	}

	async quit(): Promise<void> {
		try {
			this.socket.write('QUIT\r\n');
			await this.read();
		} catch {
			// The message is already accepted; a failed QUIT is not a delivery failure.
		} finally {
			this.socket.end();
		}
	}

	private read(): Promise<SmtpReply> {
		return new Promise((resolve, reject) => {
			this.pending = { resolve, reject };
			this.flush();
		});
	}

	private flush(): void {
		if (!this.pending) return;

		for (;;) {
			const separator = this.buffer.indexOf('\r\n');
			if (separator === -1) return;

			const line = this.buffer.slice(0, separator);
			this.buffer = this.buffer.slice(separator + 2);
			this.lines.push(line);

			// A final line is `NNN text`; continuation lines are `NNN-text`.
			if (/^\d{3} /.test(line)) {
				const reply = {
					code: Number(line.slice(0, 3)),
					text: this.lines.join('\n')
				};
				this.lines = [];
				const pending = this.pending;
				this.pending = null;
				pending.resolve(reply);
				return;
			}
		}
	}

	private fail(error: Error): void {
		const pending = this.pending;
		this.pending = null;
		if (pending) pending.reject(error);
	}
}

function connectSocket(config: MailConfig): Promise<Socket> {
	return new Promise((resolve, reject) => {
		const socket = config.secure
			? connectTls({ host: config.host, port: config.port, servername: config.host })
			: connectNet({ host: config.host, port: config.port });

		socket.setTimeout(SMTP_TIMEOUT_MS, () => {
			socket.destroy(new Error('The SMTP connection timed out.'));
		});

		const event = config.secure ? 'secureConnect' : 'connect';
		const onError = (error: Error) => {
			socket.destroy();
			reject(error);
		};

		socket.once('error', onError);
		socket.once(event, () => {
			socket.off('error', onError);
			socket.setTimeout(SMTP_TIMEOUT_MS, () => {
				socket.destroy(new Error('The SMTP connection timed out.'));
			});
			resolve(socket);
		});
	});
}

/**
 * Delivers one message over SMTP.
 *
 * The caller gets an exception when any step is refused, so a route can tell
 * the visitor that the code was not sent rather than leaving a token behind
 * that nobody can receive.
 */
export async function sendMail(message: MailMessage): Promise<void> {
	const config = getMailConfig();
	const socket = await connectSocket(config);
	const session = new SmtpSession(socket);

	try {
		await session.greeting();

		await session.command(`EHLO ${config.host}`, [250]);

		await session.command('AUTH LOGIN', [334]);
		await session.command(Buffer.from(config.user, 'utf8').toString('base64'), [334], 'AUTH username');
		await session.command(Buffer.from(config.pass, 'utf8').toString('base64'), [235], 'AUTH password');

		// Gmail authorises the authenticated account, not an arbitrary From
		// header, so the envelope sender is the account itself.
		await session.command(`MAIL FROM:<${config.user}>`, [250]);
		await session.command(`RCPT TO:<${envelopeAddress(message.to)}>`, [250, 251]);

		await session.command('DATA', [354]);
		await session.data(buildMimeMessage(message, config));
		await session.quit();
	} catch (error) {
		socket.destroy();
		throw error;
	}
}
