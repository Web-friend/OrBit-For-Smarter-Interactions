<script lang="ts">
	import { enhance } from '$app/forms';
	import type { NotificationItem } from '$lib/types/notification';

	/** How many notifications the dropdown keeps in view at once. */
	const MAX_LISTED = 20;

	/** How often the socket says it is still there, through a quiet proxy. */
	const KEEPALIVE_MS = 30_000;

	/** How long the socket waits before trying again, each try further apart. */
	const RECONNECT_DELAYS = [1_000, 2_000, 4_000, 8_000, 15_000, 30_000];

	let { action, notifications = [], unreadCount = 0 } = $props<{
		action: string;
		notifications?: NotificationItem[];
		unreadCount?: number;
	}>();

	let open = $state(false);

	// The page is the truth about what has happened so far, and the socket
	// is the truth about what happens while it is open. The list starts as
	// the page left it and the props win again every time the page answers,
	// which is why marking one as read falls back to the server's answer.
	let list = $state<NotificationItem[]>([]);
	let unread = $state(0);
	$effect.pre(() => {
		list = notifications;
		unread = unreadCount;
	});

	let socket: WebSocket | null = null;
	let retryAttempt = 0;
	let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	let keepaliveTimer: ReturnType<typeof setInterval> | null = null;

	$effect(() => {
		connect();

		return () => {
			if (reconnectTimer) clearTimeout(reconnectTimer);
			if (keepaliveTimer) clearInterval(keepaliveTimer);
			socket?.close();
			socket = null;
		};
	});

	function connect(): void {
		if (typeof window === 'undefined') return;

		// A socket that is already open, or still opening, is the one this
		// component wants: a second one would hear every notification twice.
		if (
			socket &&
			(socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)
		) {
			return;
		}

		const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
		const url = `${protocol}//${window.location.host}/ws/notifications`;

		try {
			socket = new WebSocket(url);
		} catch {
			scheduleReconnect();
			return;
		}

		socket.onopen = () => {
			retryAttempt = 0;
			if (reconnectTimer) clearTimeout(reconnectTimer);
			reconnectTimer = null;
			startKeepalive();
		};

		socket.onmessage = (event) => {
			let frame: { type: string; notification?: NotificationItem };
			try {
				frame = JSON.parse(String(event.data));
			} catch {
				return;
			}

			if (frame.type === 'notification' && frame.notification) {
				receive(frame.notification);
			}
		};

		socket.onerror = () => {
			// The close handler does the rest.
		};

		socket.onclose = () => {
			socket = null;
			stopKeepalive();
			scheduleReconnect();
		};
	}

	/** Drops a live notification into the list, newest first. */
	function receive(notification: NotificationItem): void {
		if (list.some((listed) => listed.id === notification.id)) return;

		list = [notification, ...list].slice(0, MAX_LISTED);
		unread += 1;
	}

	/** Tries the socket again, further apart after each failure. */
	function scheduleReconnect(): void {
		if (reconnectTimer) return;

		const delay = RECONNECT_DELAYS[Math.min(retryAttempt, RECONNECT_DELAYS.length - 1)];
		retryAttempt += 1;
		reconnectTimer = setTimeout(() => {
			reconnectTimer = null;
			connect();
		}, delay);
	}

	function startKeepalive(): void {
		stopKeepalive();

		keepaliveTimer = setInterval(() => {
			if (!socket || socket.readyState !== WebSocket.OPEN) return;
			socket.send(JSON.stringify({ type: 'ping' }));
		}, KEEPALIVE_MS);
	}

	function stopKeepalive(): void {
		if (keepaliveTimer) clearInterval(keepaliveTimer);
		keepaliveTimer = null;
	}
</script>

<div class="relative">
	<button
		type="button"
		aria-label="Notifications"
		onclick={() => (open = !open)}
		class="relative flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition hover:border-cyan-300/40 hover:bg-cyan-300/[0.08] hover:text-cyan-100 hover:shadow-[0_0_18px_rgba(34,211,238,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
	>
		<svg viewBox="0 0 24 24" fill="none" class="size-5" aria-hidden="true">
			<path
				d="M4 5.5h16v13H4v-13Z"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linejoin="round"
			/>
			<path
				d="M4 13h4l1.5 2h5L16 13h4"
				stroke="currentColor"
				stroke-width="1.5"
				stroke-linejoin="round"
			/>
		</svg>
		{#if unread > 0}
			<span
				class="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-cyan-300 px-1 text-[10px] font-semibold text-slate-950 shadow-[0_0_8px_rgba(103,232,249,0.9)]"
				aria-hidden="true"
			>
				{unread > 9 ? '9+' : unread}
			</span>
		{/if}
		<span class="sr-only">Notifications</span>
	</button>

	{#if open}
		<div
			class="absolute right-0 top-12 z-50 w-80 max-h-96 overflow-y-auto rounded-xl border border-violet-300/20 bg-slate-950/95 shadow-[0_0_28px_rgba(167,139,250,0.16),0_16px_40px_rgba(2,6,23,0.7)] backdrop-blur-xl"
		>
			<div class="border-b border-violet-300/20 px-4 py-2">
				<h3 class="text-sm font-semibold text-slate-100">Notifications</h3>
			</div>
			{#if list.length === 0}
				<div class="px-4 py-6 text-center text-sm text-slate-400">
					No notifications
				</div>
			{:else}
				<ul>
					{#each list as notification (notification.id)}
						<li class="border-b border-violet-300/10 last:border-0">
							<form method="POST" {action} use:enhance>
								<input type="hidden" name="notificationId" value={notification.id} />
								<button
									type="submit"
									class="w-full px-4 py-3 text-left text-sm transition hover:bg-violet-300/10 {notification.isRead ? 'text-slate-400' : 'text-slate-100'}"
								>
									<p class="line-clamp-2">{notification.message}</p>
									<p class="mt-1 text-xs text-slate-500">
										{new Date(notification.createdAt).toLocaleDateString()}
									</p>
								</button>
							</form>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
</div>
