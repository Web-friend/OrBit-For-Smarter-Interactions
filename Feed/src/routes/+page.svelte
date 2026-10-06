<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';

	onMount(() => {
		const storageKey = 'feed.guestId';
		let guestId = sessionStorage.getItem(storageKey);

		if (!guestId) {
			guestId = crypto.randomUUID();
			sessionStorage.setItem(storageKey, guestId);
		}

		void goto(`/${guestId}`, { replaceState: true });
	});
</script>

<svelte:head>
	<title>Loading · Feed</title>
</svelte:head>

<main class="flex min-h-screen items-center justify-center text-sm text-slate-400">
	Opening your guest session…
</main>
