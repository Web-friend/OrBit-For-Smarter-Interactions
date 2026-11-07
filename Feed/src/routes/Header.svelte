<script lang="ts">
	import { page } from '$app/state';
	import { dev } from '$app/environment';
	import AddButton from '$lib/components/AddButton.svelte';
	import Notifications from '$lib/components/Notifications.svelte';
	import { MAX_SEARCH_QUERY_LENGTH } from '$lib/search';

	let menuOpen = $state(false);
	let searchInput: HTMLInputElement | undefined;

	type Props = { data: { isGuest: boolean; userId?: string | null; notifications?: any[]; unreadCount?: number } };
	let { data }: Props = $props();

	function tabHref(tab: string) {
		return data.userId ? `/${data.userId}/UserProfile?tab=${tab}` : '/Auth';
	}

	/** Cmd/Ctrl+K focuses the search field from anywhere in the app. */
	function focusSearch(event: KeyboardEvent) {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			searchInput?.focus();
		}
	}
</script>

<svelte:window onkeydown={focusSearch} />

<header class="mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
	<nav
		aria-label="Main navigation"
		class="relative flex min-h-20 items-center gap-4 rounded-2xl border border-white/10 bg-slate-950/75 px-4 shadow-[0_0_32px_rgba(34,211,238,0.12),0_18px_60px_rgba(2,6,23,0.65)] backdrop-blur-xl sm:gap-6 sm:px-6"
	>
		<a href="/" class="group flex shrink-0 items-center gap-3" aria-label="Orbit home">
			<span
				class="flex size-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 text-cyan-200 shadow-[0_0_22px_rgba(34,211,238,0.18)] transition group-hover:border-cyan-200/50 group-hover:shadow-[0_0_28px_rgba(34,211,238,0.32)]"
				aria-hidden="true"
			>
				<svg viewBox="0 0 24 24" fill="none" class="size-5">
					<path
						d="M12 3.5 14.5 9.5 20.5 12l-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5L12 3.5Z"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linejoin="round"
					/>
					<circle cx="18.5" cy="5.5" r="1" fill="currentColor" />
				</svg>
			</span>
			<span class="hidden text-sm font-semibold tracking-[0.22em] text-slate-100 sm:block">ORBIT</span>
		</a>

		<form
			method="GET"
			action="/search"
			role="search"
			class="mx-auto flex h-11 min-w-0 max-w-xl flex-1 items-center gap-3 rounded-xl border border-white/10 bg-slate-900/50 px-3.5 text-slate-300 transition focus-within:border-cyan-300/40 focus-within:bg-slate-900/70"
		>
			<svg viewBox="0 0 24 24" fill="none" class="size-[18px] shrink-0 text-slate-500" aria-hidden="true">
				<circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" stroke-width="1.6" />
				<path d="m16 16 4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
			</svg>
			<label for="header-search" class="sr-only">Search people</label>
			<input
				bind:this={searchInput}
				id="header-search"
				name="q"
				type="search"
				value={page.url.searchParams.get('q') ?? ''}
				maxlength={MAX_SEARCH_QUERY_LENGTH}
				placeholder="Search people"
				autocomplete="off"
				class="w-full min-w-0 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
			/>
			<kbd
				class="hidden shrink-0 rounded-md border border-white/10 bg-slate-950 px-1.5 py-0.5 text-[10px] tracking-[0.16em] text-slate-500 uppercase sm:inline"
				aria-hidden="true">⌘ K</kbd
			>
		</form>

		<div class="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
			<a
				href={data.userId ? `/${data.userId}/Stratosphere` : '/Auth'}
				aria-label="Stratosphere communities"
				title="Stratosphere communities"
				class="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-violet-300/25 bg-violet-400/10 px-2.5 text-xs font-semibold text-violet-100 shadow-[0_0_16px_rgba(167,139,250,0.1)] transition hover:border-violet-200/50 hover:bg-violet-300/15 hover:shadow-[0_0_22px_rgba(167,139,250,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300 sm:px-4 sm:text-sm"
			>
				<svg viewBox="0 0 24 24" fill="none" class="size-[18px] shrink-0" aria-hidden="true">
					<circle cx="12" cy="12" r="5.25" stroke="currentColor" stroke-width="1.5" />
					<ellipse
						cx="12"
						cy="12"
						rx="9.5"
						ry="4.1"
						stroke="currentColor"
						stroke-width="1.25"
						transform="rotate(-22 12 12)"
					/>
					<circle cx="19.7" cy="6.1" r="1.1" fill="currentColor" />
				</svg>
				<span class="hidden sm:inline">Stratosphere</span>
			</a>

			{#if data.isGuest}
				<a
					href="/Auth"
					class="inline-flex h-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-3 text-xs font-semibold text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.1)] transition hover:border-cyan-200/50 hover:bg-cyan-300/15 hover:shadow-[0_0_22px_rgba(34,211,238,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:px-4 sm:text-sm"
				>
					Log in
				</a>
			{:else}
				<form method="POST" action="/logout">
					<button
						type="submit"
						class="inline-flex h-10 items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-3 text-xs font-semibold text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.1)] transition hover:border-cyan-200/50 hover:bg-cyan-300/15 hover:shadow-[0_0_22px_rgba(34,211,238,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:px-4 sm:text-sm"
					>
						Log out
					</button>
				</form>
			{/if}

			{#if data.isGuest}
				<button
					type="button"
					disabled
					aria-label="Inbox (sign in required)"
					title="Sign in to see notifications"
					class="flex size-10 cursor-not-allowed items-center justify-center rounded-xl border border-white/5 bg-white/[0.02] text-slate-500 opacity-60"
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
				</button>
			{:else}
				<Notifications
					action={`/${data.userId}?/markNotificationRead`}
					notifications={data.notifications ?? []}
					unreadCount={data.unreadCount ?? 0}
				/>
			{/if}

			{#if dev}
				<a
					href="/dev"
					title="Development tools (dev server only)"
					class="hidden h-10 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-300/10 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-200 transition hover:bg-amber-300/15 sm:inline-flex"
				>
					Dev
				</a>
			{/if}

			<AddButton />

			<a
				href={data.userId ? `/${data.userId}/UserProfile` : '/Auth'}
				aria-label="User profile"
				class="flex size-10 items-center justify-center overflow-hidden rounded-xl border border-violet-300/30 bg-gradient-to-br from-violet-400/20 to-cyan-300/10 text-violet-100 shadow-[0_0_16px_rgba(167,139,250,0.12)] transition hover:border-violet-200/60 hover:shadow-[0_0_22px_rgba(167,139,250,0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
			>
				<svg viewBox="0 0 24 24" fill="none" class="size-5" aria-hidden="true">
					<circle cx="12" cy="8" r="3.25" stroke="currentColor" stroke-width="1.5" />
					<path
						d="M5.5 20c.8-3.1 3-4.75 6.5-4.75s5.7 1.65 6.5 4.75"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
					/>
				</svg>
			</a>

			<div class="relative">
				<button
					type="button"
					aria-label="Open menu"
					aria-expanded={menuOpen}
					aria-controls="empty-menu"
					onclick={() => (menuOpen = !menuOpen)}
					class="flex size-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.03] text-slate-300 transition hover:border-violet-300/40 hover:bg-violet-300/[0.08] hover:text-violet-100 hover:shadow-[0_0_18px_rgba(167,139,250,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
				>
					<svg viewBox="0 0 24 24" fill="none" class="size-5" aria-hidden="true">
						<circle cx="5" cy="12" r="1" fill="currentColor" />
						<circle cx="12" cy="12" r="1" fill="currentColor" />
						<circle cx="19" cy="12" r="1" fill="currentColor" />
					</svg>
				</button>
				{#if menuOpen}
					<div
						id="empty-menu"
						role="menu"
						aria-label="Additional options"
						class=" flex flex-col absolute right-0 top-12 z-10 h-min w-48 rounded-xl border border-violet-300/20 bg-slate-950/95 shadow-[0_0_28px_rgba(167,139,250,0.16),0_16px_40px_rgba(2,6,23,0.7)] backdrop-blur-xl"
					>
					<ul>
						<li><a href={tabHref('friends')} class="block px-4 py-2 text-sm text-slate-300 hover:bg-violet-300/10 hover:text-violet-100">Friends</a></li>
						<li><a href={tabHref('communities')} class="block px-4 py-2 text-sm text-slate-300 hover:bg-violet-300/10 hover:text-violet-100">Communities</a></li>
						<li><a href={tabHref('settings')} class="block px-4 py-2 text-sm text-slate-300 hover:bg-violet-300/10 hover:text-violet-100">Settings</a></li>
						<li>
							<span
								class="block cursor-not-allowed px-4 py-2 text-sm text-slate-500"
								title="Client Service is not available in this build"
							>
								Client Service
								<span class="block text-[11px] text-slate-500">(not available in this build)</span>
							</span>
						</li>
						<li class="border-t border-violet-300/20 items-center justify-center px-4 py-2 text-sm text-slate-300 hover:bg-violet-300/10 hover:text-violet-100">
						{#if data.isGuest}
						<a
						href="/Auth"
						class="inline-flex items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-3 text-xs font-semibold text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.1)] transition hover:border-cyan-200/50 hover:bg-cyan-300/15 hover:shadow-[0_0_22px_rgba(34,211,238,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:px-4 sm:text-sm"
						>
						Log in
						</a>
						{:else}
						<form method="POST" action="/logout">
						<button
						type="submit"
						class="inline-flex items-center justify-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 px-3 text-xs font-semibold text-cyan-100 shadow-[0_0_16px_rgba(34,211,238,0.1)] transition hover:border-cyan-200/50 hover:bg-cyan-300/15 hover:shadow-[0_0_22px_rgba(34,211,238,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 sm:px-4 sm:text-sm"
						>
						Log out
						</button>
						</form>
						{/if}
						</li>
					</ul>
					</div>
				{/if}
			</div>
		</div>
	</nav>
</header>
