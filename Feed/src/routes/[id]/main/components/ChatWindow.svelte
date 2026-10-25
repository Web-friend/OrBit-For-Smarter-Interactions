<script lang="ts">
	import { enhance } from '$app/forms';
	import { tick } from 'svelte';
	import type { SubmitFunction } from '@sveltejs/kit';
	import type {
		ChatMessage,
		ChatPageData,
		ChatStatus,
		ClientFrame,
		ServerFrame
	} from '$lib/types/chat';
	import { MAX_MESSAGE_LENGTH } from '$lib/limits';

	type Props = {
		viewerId: number;
		chatId: number;
		partner: ChatPageData['partner'];
		status: ChatPageData['status'];
		token: string;
		initialMessages: ChatMessage[];
		requested: boolean;
		canSend: boolean;
	};

	let {
		viewerId,
		chatId,
		partner,
		status,
		token,
		initialMessages,
		requested,
		canSend
	}: Props = $props();

	/** How many messages stay in the page at once. */
	const MAX_RENDERED = 300;

	/** How close to the top the page has to be before older messages are asked for. */
	const SCROLL_TRIGGER = 80;

	/** How often the fallback asks for what it has not seen. */
	const POLL_INTERVAL = 4_000;

	/**
	 * How long to wait before trying the socket again, in milliseconds.
	 *
	 * The last value is the cap, so a page that has been away for an hour
	 * still tries once every half minute instead of giving up.
	 */
	const RECONNECT_DELAYS = [1_000, 2_000, 4_000, 8_000, 15_000, 30_000];

	/** How often an open socket is pinged, to notice one that died quietly. */
	const KEEPALIVE_INTERVAL = 25_000;

	/** How long a ping waits for its pong before the socket is abandoned. */
	const PONG_TIMEOUT = 10_000;

	let messages = $state<ChatMessage[]>([]);
	let seeded = false;
	let body = $state('');
	let sending = $state(false);
	let loadingOlder = $state(false);
	let hasMore = $state(true);
	let errorMessage = $state('');
	let notice = $state('');
	let transcript: HTMLDivElement | undefined = $state();
	let olderForm: HTMLFormElement | undefined = $state();

	/**
	 * How the page is getting new messages.
	 *
	 * `live` means the socket is open. `polling` means it could not be, and
	 * the page is asking for what it has not seen instead. `connecting` is
	 * the moment before we know.
	 */
	let connection = $state<'connecting' | 'live' | 'polling'>('connecting');

	/**
	 * Which end of the conversation the page is showing.
	 *
	 * While the visitor is reading their way back through the conversation,
	 * the page keeps the oldest messages and lets the newest ones fall out
	 * of the page, so the page never grows without bound. Scrolling back to
	 * the bottom brings them back.
	 */
	let anchoredToTop = $state(false);

	let socket: WebSocket | null = null;
	let pollTimer: ReturnType<typeof setInterval> | null = null;
	let retryTimer: ReturnType<typeof setTimeout> | null = null;
	let keepaliveTimer: ReturnType<typeof setInterval> | null = null;
	let pongTimer: ReturnType<typeof setTimeout> | null = null;
	let awaitingPong = false;
	let polling = false;
	let retryAttempt = 0;
	let disposed = false;

	const displayName = $derived(partner.name ?? partner.username ?? `User ${partner.id}`);
	const initial = $derived(displayName.slice(0, 1).toUpperCase());
	const oldestId = $derived(messages.length ? messages[0].id : 0);
	const newestId = $derived(messages.length ? messages[messages.length - 1].id : 0);

	/** The messages that are on the page, within the window. */
	const visible = $derived(
		anchoredToTop ? messages.slice(0, MAX_RENDERED) : messages.slice(-MAX_RENDERED)
	);

	/** Why the composer is disabled, when it is. */
	const composerHint = $derived(
		status === 'declined'
			? 'This conversation was declined. Messages can no longer be sent.'
			: 'You cannot write in this conversation yet.'
	);

	// The server sends the first page of messages with the page. They seed the
	// transcript once; everything after that arrives over the socket or the
	// fallback, so a later load does not overwrite what is already on screen.
	$effect.pre(() => {
		if (seeded) return;
		seeded = true;
		messages = [...initialMessages];
	});

	$effect(() => {
		// Keep the newest message in view when the page is at the bottom.
		if (!transcript) return;
		if (anchoredToTop) return;

		const distance = transcript.scrollHeight - transcript.scrollTop - transcript.clientHeight;
		if (distance < 120) transcript.scrollTop = transcript.scrollHeight;
	});

	$effect(() => {
		return () => {
			disposed = true;
			if (retryTimer) clearTimeout(retryTimer);
			retryTimer = null;
			stopKeepalive();
			socket?.close();
			socket = null;
			if (pollTimer) clearInterval(pollTimer);
			pollTimer = null;
		};
	});

	/**
	 * Catches up the moment the page is looked at again.
	 *
	 * A hidden page does not ask for messages: the cursor means the same
	 * request can be made once when the visitor comes back, instead of a
	 * round trip every few seconds to a tab nobody is reading.
	 */
	$effect(() => {
		if (typeof document === 'undefined') return;

		const catchUp = () => {
			if (document.visibilityState === 'visible' && pollTimer) void poll();
		};

		document.addEventListener('visibilitychange', catchUp);
		return () => document.removeEventListener('visibilitychange', catchUp);
	});

	/**
	 * Opens the socket for this conversation.
	 *
	 * The token in the address is the secret of the conversation, and the
	 * session cookie says who is opening it. When the socket cannot be
	 * opened the page falls back to asking for what it has not seen, and
	 * tries the socket again in a moment.
	 */
	function connect(): void {
		if (typeof window === 'undefined' || disposed) return;

		// A socket that is already open, or still opening, is the one this
		// page wants: a second one would join the conversation twice.
		if (
			socket &&
			(socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
		) {
			return;
		}

		const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
		const url = `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;

		try {
			socket = new WebSocket(url);
		} catch {
			startPolling();
			scheduleReconnect();
			return;
		}

		socket.onopen = () => {
			if (disposed) return;
			retryAttempt = 0;
			if (retryTimer) clearTimeout(retryTimer);
			retryTimer = null;
			connection = 'live';
			stopPolling();
			startKeepalive();
		};

		socket.onmessage = (event) => {
			let frame: ServerFrame;
			try {
				frame = JSON.parse(String(event.data)) as ServerFrame;
			} catch {
				return;
			}
			handleFrame(frame);
		};

		socket.onerror = () => {
			// The close handler does the rest.
		};

		socket.onclose = () => {
			socket = null;
			stopKeepalive();
			if (disposed) return;

			// The socket was open a moment ago, or it never opened at all.
			// Either way the page must not go quiet: keep asking for what it
			// has not seen, and put the socket back when the edge lets it.
			startPolling();
			scheduleReconnect();
		};
	}

	/** Tries the socket again, further apart after each failure. */
	function scheduleReconnect(): void {
		if (disposed || retryTimer) return;

		const delay = RECONNECT_DELAYS[Math.min(retryAttempt, RECONNECT_DELAYS.length - 1)];
		retryAttempt += 1;
		retryTimer = setTimeout(() => {
			retryTimer = null;
			connect();
		}, delay);
	}

	/**
	 * Keeps an open socket honest.
	 *
	 * A connection can die without either end noticing — a proxy forgets the
	 * state, the machine sleeps, the network changes — and the browser sits
	 * on a socket that still looks open and carries nothing. A ping the
	 * server answers proves the path is still there. A ping that is not
	 * answered closes the socket, which puts the page back on the fallback
	 * and starts the reconnect.
	 */
	function startKeepalive(): void {
		stopKeepalive();

		keepaliveTimer = setInterval(() => {
			if (!socket || socket.readyState !== WebSocket.OPEN) return;

			awaitingPong = true;
			const frame: ClientFrame = { type: 'ping' };
			socket.send(JSON.stringify(frame));

			pongTimer = setTimeout(() => {
				pongTimer = null;
				if (awaitingPong) socket?.close();
			}, PONG_TIMEOUT);
		}, KEEPALIVE_INTERVAL);
	}

	function stopKeepalive(): void {
		if (keepaliveTimer) clearInterval(keepaliveTimer);
		if (pongTimer) clearTimeout(pongTimer);
		keepaliveTimer = null;
		pongTimer = null;
		awaitingPong = false;
	}

	function handleFrame(frame: ServerFrame): void {
		switch (frame.type) {
			case 'message':
				addMessage(frame.message);
				return;
			case 'sent':
				addMessage(frame.message);
				return;
			case 'request':
				notice = 'Somebody asked to talk to you. Open the conversation to answer.';
				return;
			case 'error':
				errorMessage = frame.message;
				return;
			case 'pong':
				awaitingPong = false;
				if (pongTimer) clearTimeout(pongTimer);
				pongTimer = null;
				return;
			default:
				return;
		}
	}

	/** Adds a message, unless it is already there. */
	function addMessage(message: ChatMessage): void {
		if (messages.some((existing) => existing.id === message.id)) return;
		messages = [...messages, message].sort((a, b) => a.id - b.id);
	}

	/**
	 * The fallback: ask for the messages that came after the newest one on
	 * the page.
	 */
	async function poll(): Promise<void> {
		if (disposed || polling) return;
		if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

		polling = true;
		try {
			const response = await fetch(
				`/${viewerId}/main/${partner.id}/messages?after=${newestId}`,
				{ headers: { accept: 'application/json' } }
			);
			if (!response.ok) return;

			const payload = (await response.json()) as { messages?: ChatMessage[] };
			for (const message of payload.messages ?? []) addMessage(message);
		} catch {
			// The next round tries again.
		} finally {
			polling = false;
		}
	}

	function startPolling(): void {
		if (disposed || pollTimer) return;
		connection = 'polling';
		pollTimer = setInterval(() => void poll(), POLL_INTERVAL);
		void poll();
	}

	function stopPolling(): void {
		if (!pollTimer) return;
		clearInterval(pollTimer);
		pollTimer = null;
	}

	/**
	 * Sends a message.
	 *
	 * The socket carries it when it is open, and the form action carries it
	 * when it is not. Both write through the same place, so a message is a
	 * message either way.
	 */
	const send: SubmitFunction = ({ cancel }) => {
		sending = true;
		errorMessage = '';

		return async ({ result, update }) => {
			if (socket && socket.readyState === WebSocket.OPEN) {
				cancel();

				const frame: ClientFrame = {
					type: 'send',
					body,
					clientId: crypto.randomUUID()
				};
				socket.send(JSON.stringify(frame));
				body = '';
				sending = false;
				return;
			}

			await update({ reset: false });
			sending = false;

			if (result.type === 'failure') {
				const message = result.data?.message;
				errorMessage = typeof message === 'string' ? message : 'Could not send the message.';
				return;
			}

			body = '';
		};
	};

	/**
	 * Asks for the page of messages before the oldest one on screen.
	 *
	 * The cursor is the id of the oldest message, so the pages follow one
	 * another without a gap and without a repeat. The scroll position is put
	 * back afterwards, so the message the visitor was reading stays under the
	 * cursor.
	 */
	const loadOlder: SubmitFunction = () => {
		return async ({ result, update }) => {
			await update({ reset: false });
			loadingOlder = false;

			if (result.type !== 'success') return;

			const payload = result.data as { messages?: ChatMessage[]; hasMore?: boolean };
			const older = payload.messages ?? [];
			if (!older.length) {
				hasMore = false;
				return;
			}

			const element = transcript;
			const beforeHeight = element?.scrollHeight ?? 0;
			const beforeTop = element?.scrollTop ?? 0;

			messages = [...older, ...messages];
			hasMore = payload.hasMore ?? true;
			anchoredToTop = true;

			await tick();
			if (element) {
				element.scrollTop = beforeTop + (element.scrollHeight - beforeHeight);
			}
		};
	};

	function requestOlder(): void {
		if (loadingOlder || !hasMore || !olderForm) return;
		loadingOlder = true;
		olderForm.requestSubmit();
	}

	/** Asks for older messages when the visitor reaches the top. */
	function handleScroll(): void {
		const element = transcript;
		if (!element) return;

		if (element.scrollTop < SCROLL_TRIGGER) {
			requestOlder();
		}

		const distance = element.scrollHeight - element.scrollTop - element.clientHeight;
		if (distance < SCROLL_TRIGGER) anchoredToTop = false;
	}

	const answer: SubmitFunction = () => {
		return async ({ result, update }) => {
			await update();
			if (result.type !== 'success') return;

			notice = '';
			const next = (result.data as { status?: ChatStatus } | null | undefined)?.status;
			if (next === 'active' || next === 'pending' || next === 'declined') status = next;
		};
	};

	$effect(() => {
		connect();
	});
</script>

<section
	aria-label="Conversation"
	class="flex h-[min(78vh,42rem)] flex-col overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-md"
>
	<header class="flex items-center gap-3 border-b border-white/10 p-4">
		<span
			role="img"
			aria-label={`${displayName} avatar`}
			class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 font-semibold text-white"
		>
			{initial}
		</span>
		<div class="flex min-w-0 flex-col">
			<p class="truncate font-semibold text-white">{displayName}</p>
			<p class="truncate text-xs text-surface-400">
				{partner.username ? `@${partner.username}` : `User ${partner.id}`}
			</p>
		</div>

		<span
			class="ml-auto flex shrink-0 items-center gap-2 text-[11px] uppercase tracking-widest"
			class:text-emerald-300={connection === 'live'}
			class:text-amber-300={connection === 'polling'}
			class:text-surface-400={connection === 'connecting'}
		>
			<span
				class="size-1.5 rounded-full"
				class:bg-emerald-300={connection === 'live'}
				class:bg-amber-300={connection === 'polling'}
				class:bg-surface-400={connection === 'connecting'}
			></span>
			{connection === 'live' ? 'Live' : connection === 'polling' ? 'Polling' : 'Connecting'}
		</span>

		<a href={`/${partner.id}/UserProfile`} class="btn btn-sm preset-tonal shrink-0">
			View profile
		</a>
	</header>

	{#if status === 'pending'}
		<div
			class="flex flex-wrap items-center gap-3 border-b border-amber-300/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-100"
		>
			{#if requested}
				<p class="min-w-0 flex-1">
					{displayName} has not answered yet. Your messages are held until they do.
				</p>
			{:else}
				<p class="min-w-0 flex-1">{displayName} would like to talk to you.</p>
				<form method="POST" action="?/acceptChat" use:enhance={answer}>
					<button type="submit" class="btn btn-sm preset-filled-primary-500">Accept</button>
				</form>
				<form method="POST" action="?/declineChat" use:enhance={answer}>
					<button type="submit" class="btn btn-sm preset-tonal">Decline</button>
				</form>
			{/if}
		</div>
	{:else if status === 'declined'}
		<div
			class="flex flex-wrap items-center gap-3 border-b border-rose-300/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-100"
		>
			{#if requested}
				<p class="min-w-0 flex-1">
					{displayName} declined your request. This conversation is closed.
				</p>
			{:else}
				<p class="min-w-0 flex-1">
					You declined this request. This conversation is closed.
				</p>
			{/if}
		</div>
	{/if}

	{#if notice}
		<p role="status" class="border-b border-cyan-300/20 bg-cyan-400/10 px-4 py-2 text-sm text-cyan-100">
			{notice}
		</p>
	{/if}

	<div bind:this={transcript} onscroll={handleScroll} class="flex-1 overflow-y-auto p-4">
		{#if visible.length}
			<ol class="flex flex-col gap-1">
				{#each visible as message (message.id)}
					<li
						class="flex {message.senderId === viewerId ? 'justify-end' : 'justify-start'}"
					>
						<div
							class="max-w-[85%] rounded-xl border px-3 py-2 {message.senderId ===
							viewerId
								? 'border-cyan-300/25 bg-cyan-400/10'
								: 'border-white/10 bg-white/5'}"
						>
							<p class="text-sm whitespace-pre-wrap text-surface-100">{message.body}</p>
							<p class="mt-1 text-right text-[10px] text-surface-400">
								{new Date(message.sentAt).toLocaleTimeString([], {
									hour: '2-digit',
									minute: '2-digit'
								})}
							</p>
						</div>
					</li>
				{/each}
			</ol>
		{:else}
			<div class="flex h-full flex-col items-center justify-center gap-2 text-center">
				<p class="text-sm text-surface-300">No messages yet.</p>
				<p class="text-xs text-surface-400">Say hello to {displayName}.</p>
			</div>
		{/if}
	</div>

	<form
		method="POST"
		action="?/loadOlder"
		bind:this={olderForm}
		class="hidden"
		use:enhance={loadOlder}
	>
		<input type="hidden" name="before" value={oldestId} />
	</form>

	<form
		method="POST"
		action="?/sendMessage"
		class="flex flex-col gap-2 border-t border-white/10 p-3"
		use:enhance={send}
	>
		<label class="sr-only" for="chat-message">Write a message</label>
		{#if !canSend}
			<p class="text-xs text-surface-400">{composerHint}</p>
		{/if}
		<textarea
			id="chat-message"
			name="body"
			rows="2"
			maxlength={MAX_MESSAGE_LENGTH}
			disabled={!canSend}
			placeholder={canSend
				? 'Write a message…'
				: status === 'declined'
					? 'This conversation was declined'
					: 'You cannot write in this conversation yet'}
			class="textarea w-full resize-y bg-slate-950/60 text-sm text-white placeholder:text-surface-400 disabled:opacity-60"
			bind:value={body}
			onkeydown={(event) => {
				if (event.key !== 'Enter' || event.shiftKey) return;
				event.preventDefault();
				event.currentTarget.form?.requestSubmit();
			}}
		></textarea>

		{#if errorMessage}
			<p role="alert" class="rounded-lg border border-rose-300/20 bg-rose-400/10 p-2 text-sm text-rose-200">
				{errorMessage}
			</p>
		{/if}

		<div class="flex items-center justify-end gap-3">
			<span class="text-xs text-surface-400">Enter sends · Shift + Enter adds a line</span>
			<button
				type="submit"
				class="btn btn-sm preset-filled-primary-500"
				disabled={sending || body.trim().length === 0 || !canSend}
			>
				{sending ? 'Sending…' : 'Send'}
			</button>
		</div>
	</form>
</section>
