<script lang="ts">
	import { enhance } from '$app/forms';
	
	type Notification = {
		id: number;
		userId: number;
		type: string;
		message: string;
		isRead: boolean;
		createdAt: string;
		updatedAt: string;
	};
	
	let { action, notifications = [], unreadCount = 0 } = $props<{
		action: string;
		notifications?: Notification[];
		unreadCount?: number;
	}>();
	
	let open = $state(false);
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
		{#if unreadCount > 0}
			<span
				class="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-cyan-300 px-1 text-[10px] font-semibold text-slate-950 shadow-[0_0_8px_rgba(103,232,249,0.9)]"
				aria-hidden="true"
			>
				{unreadCount > 9 ? '9+' : unreadCount}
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
			{#if notifications.length === 0}
				<div class="px-4 py-6 text-center text-sm text-slate-400">
					No notifications
				</div>
			{:else}
				<ul>
					{#each notifications as notification}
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
