<script lang="ts">
	import AddButton from '$lib/components/AddButton.svelte';

	let menuOpen = $state(false);

	type Props = { data: { isGuest: boolean; userId?: string | null } };
	let { data }: Props = $props();

	function tabHref(tab: string) {
		return data.userId ? `/${data.userId}/UserProfile?tab=${tab}` : '/Auth';
	}
</script>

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
			role="search"
			onsubmit={(event) => event.preventDefault()}
			class="mx-auto flex h-11 min-w-0 max-w-xl flex-1 items-center gap-3 rounded-xl border border-white/10 bg-slate-900/80 px-3.5 text-slate-400 transition focus-within:border-cyan-300/50 focus-within:shadow-[0_0_20px_rgba(34,211,238,0.12)]"
		>
			<svg viewBox="0 0 24 24" fill="none" class="size-[18px] shrink-0" aria-hidden="true">
				<circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" stroke-width="1.6" />
				<path d="m16 16 4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
			</svg>
			<input
				type="search"
				name="search"
				placeholder="Search anything..."
				aria-label="Search anything"
				class="w-full min-w-0 bg-transparent text-sm text-slate-100 outline-none placeholder:text-slate-500"
			/>
			<kbd
				class="hidden shrink-0 rounded-md border border-white/10 bg-slate-950 px-1.5 py-0.5 font-sans text-[10px] text-slate-500 sm:inline"
				>⌘ K</kbd
			>
		</form>

		<div class="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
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

			<button
				type="button"
				aria-label="Inbox"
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
				<span
					class="absolute right-2 top-2 size-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]"
					aria-hidden="true"
				></span>
			</button>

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
						<li><a href="/services" class="block px-4 py-2 text-sm text-slate-300 hover:bg-violet-300/10 hover:text-violet-100">Client Service</a></li>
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
