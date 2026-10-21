<script lang="ts">
	import Header from '../../Header.svelte';
	import type { ConversationsPageData } from '$lib/types/chat';

	let { data }: { data: ConversationsPageData } = $props();

	function displayName(friend: { name: string | null; username: string | null; id: number }): string {
		return friend.name ?? friend.username ?? `User ${friend.id}`;
	}
</script>

<svelte:head>
	<title>Conversations · Orbit</title>
</svelte:head>

<Header data={{ isGuest: false, userId: String(data.viewerId) }} />

<main class="mx-auto w-full max-w-4xl px-4 pb-16 pt-12 sm:px-6">
	<section aria-labelledby="conversations-heading" class="flex flex-col gap-5">
		<div class="flex flex-col gap-2">
			<p class="text-[11px] font-medium uppercase tracking-[0.24em] text-cyan-300/70">
				Your orbit
			</p>
			<h1 id="conversations-heading" class="text-2xl font-semibold tracking-tight text-slate-100 sm:text-3xl">
				Conversations
			</h1>
		</div>

		{#if data.friends.length}
			<ul class="flex flex-col gap-2">
				{#each data.friends as friend (friend.id)}
					<li>
						<a
							href={`/${data.viewerId}/main/${friend.id}`}
							class="flex min-w-0 items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-4 transition hover:bg-white/10"
						>
							<span
								aria-hidden="true"
								class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 font-semibold text-white"
							>
								{displayName(friend).slice(0, 1).toUpperCase()}
							</span>
							<span class="flex min-w-0 flex-col">
								<span class="truncate text-sm font-medium text-white">
									{displayName(friend)}
								</span>
								{#if friend.username}
									<span class="truncate text-xs text-surface-400">@{friend.username}</span>
								{/if}
							</span>
							<span class="ml-auto text-xs text-surface-400">Open chat</span>
						</a>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="py-10 text-center text-sm text-surface-400">
				You don't have any friends yet, so there is nobody to talk to yet.
			</p>
		{/if}
	</section>
</main>
