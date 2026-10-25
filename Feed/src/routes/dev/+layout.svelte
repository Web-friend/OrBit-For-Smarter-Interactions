<script lang="ts">
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const links = [
		{ href: '/dev', label: 'Overview' },
		{ href: '/dev/search', label: 'Search' },
		{ href: '/dev/playground', label: 'Post playground' },
		{ href: '/healthz', label: 'Liveness' },
		{ href: '/readyz', label: 'Readiness' },
		{ href: '/ws/health', label: 'Realtime health' }
	];

	const isActive = (href: string) =>
		href === '/dev' ? page.url.pathname === '/dev' : page.url.pathname.startsWith(href);
</script>

<svelte:head>
	<title>Dev tools · Orbit</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div class="min-h-screen bg-slate-950 text-slate-100">
	<header class="border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">
		<div class="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-4 px-4 py-4 sm:px-6 lg:px-8">
			<a href="/" class="flex items-center gap-3 text-sm font-semibold tracking-[0.18em] text-slate-200">
				<span class="grid size-9 place-items-center rounded-xl border border-cyan-300/25 bg-cyan-400/10 text-cyan-200" aria-hidden="true">
					<svg viewBox="0 0 24 24" fill="none" class="size-4">
						<path d="M12 3.5 14.5 9.5 20.5 12l-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5L12 3.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" />
					</svg>
				</span>
				ORBIT
			</a>
			<span class="rounded-md border border-amber-300/30 bg-amber-300/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-200">
				Dev only
			</span>
			<nav aria-label="Developer tools" class="ml-auto flex flex-wrap items-center gap-1">
				{#each links as link (link.href)}
					<a
						href={link.href}
						aria-current={isActive(link.href) ? 'page' : undefined}
						class="rounded-lg px-3 py-2 text-xs font-medium transition {isActive(link.href)
							? 'bg-cyan-400/10 text-cyan-200'
							: 'text-slate-400 hover:bg-white/5 hover:text-slate-200'}"
					>
						{link.label}
					</a>
				{/each}
			</nav>
		</div>
	</header>

	<main class="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
		{@render children()}
	</main>
</div>
