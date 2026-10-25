<script lang="ts">
	import { page } from '$app/state';

	const heading = $derived(
		page.status === 404
			? 'Page not found'
			: page.status === 403
				? 'Access denied'
				: 'Something went wrong'
	);
	const message = $derived(
		page.error?.message ?? 'The page could not be loaded. Please try again.'
	);
</script>

<svelte:head>
	<title>{page.status} · Orbit</title>
</svelte:head>

<main class="mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center gap-6 px-6 py-16 text-center">
	<p class="text-6xl font-semibold tracking-tight text-cyan-300 sm:text-7xl">{page.status}</p>
	<h1 class="text-2xl font-semibold text-surface-50 sm:text-3xl">{heading}</h1>
	<p class="max-w-prose text-sm leading-relaxed text-surface-300 sm:text-base">{message}</p>
	<a
		href="/"
		class="btn preset-filled-primary-500 mt-2"
	>Go back home</a>
</main>
