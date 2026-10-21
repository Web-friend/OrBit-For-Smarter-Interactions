<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import type { SocialUser } from '$lib/types/social';

	type Props = {
		/**
		 * The account the panel belongs to.
		 *
		 * With it, every friend links straight to the conversation with them.
		 * Without it, the panel falls back to their profile.
		 */
		viewerId?: number | null;
	};

	let { viewerId = null }: Props = $props();

	let isOpen = $state(false);
	let isLoading = $state(false);
	let hasLoaded = $state(false);
	let friends = $state<SocialUser[]>([]);
	let errorMessage = $state('');

	/** Where a friend in the list leads. */
	function friendHref(friendId: number): string {
		return viewerId === null ? `/${friendId}/UserProfile` : `/${viewerId}/main/${friendId}`;
	}

	function isSocialUser(value: unknown): value is SocialUser {
		return (
			typeof value === 'object' &&
			value !== null &&
			'id' in value &&
			typeof value.id === 'number' &&
			'name' in value &&
			(value.name === null || typeof value.name === 'string') &&
			'username' in value &&
			(value.username === null || typeof value.username === 'string')
		);
	}

	function isFriendsPayload(value: unknown): value is { success: true; friends: SocialUser[] } {
		return (
			typeof value === 'object' &&
			value !== null &&
			'success' in value &&
			value.success === true &&
			'friends' in value &&
			Array.isArray(value.friends) &&
			value.friends.every(isSocialUser)
		);
	}

	function getMessage(value: unknown): string | null {
		if (typeof value !== 'object' || value === null || !('message' in value)) return null;
		return typeof value.message === 'string' ? value.message : null;
	}

	const loadFriends: SubmitFunction = () => {
		isLoading = true;
		errorMessage = '';

		return async ({ result, update }) => {
			await update({ reset: false, invalidateAll: false });
			isLoading = false;

			if (result.type === 'success' && isFriendsPayload(result.data)) {
				friends = result.data.friends;
				hasLoaded = true;
				return;
			}

			if (result.type === 'failure') {
				errorMessage = getMessage(result.data) ?? 'Could not load your friends.';
				return;
			}

			errorMessage =
				result.type === 'redirect'
					? 'The friends request was redirected.'
					: 'Could not load your friends.';
		};
	};
</script>

<div class="fixed bottom-4 left-4 z-40">
	<button
		type="button"
		class="btn preset-filled-primary-500 shadow-lg"
		aria-expanded={isOpen}
		aria-controls="friends-panel"
		onclick={() => (isOpen = !isOpen)}
	>
		{isOpen ? 'Close friends' : 'Friends'}
	</button>

	{#if isOpen}
		<aside
			id="friends-panel"
			aria-labelledby="friends-heading"
			class="absolute bottom-14 left-0 flex max-h-[min(70vh,36rem)] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-white/10 bg-slate-950 text-white shadow-2xl"
		>
			<div class="flex items-center justify-between border-b border-white/10 p-4">
				<div>
					<h2 id="friends-heading" class="text-lg font-semibold">Friends</h2>
					<p class="text-sm text-surface-400">Your accepted connections</p>
				</div>
				<button
					type="button"
					class="btn btn-sm preset-tonal"
					aria-label="Close friends panel"
					onclick={() => (isOpen = false)}
				>
					Close
				</button>
			</div>

			<div class="overflow-y-auto p-4">
				{#if !hasLoaded}
					<p class="mb-4 text-sm text-surface-300">Load your friends to see who's here.</p>
				{:else if friends.length}
					<ul class="flex flex-col gap-2">
						{#each friends as friend (friend.id)}
							<li>
								<a
									href={friendHref(friend.id)}
									class="flex min-w-0 items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-3 transition hover:bg-white/10"
								>
									<span
										aria-hidden="true"
										class="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-sm font-semibold"
									>
										{(friend.name ?? friend.username ?? `User ${friend.id}`)
											.slice(0, 1)
											.toUpperCase()}
									</span>
									<span class="flex min-w-0 flex-col">
										<span class="truncate text-sm font-medium">
											{friend.name ?? friend.username ?? `User ${friend.id}`}
										</span>
										{#if friend.username}
											<span class="truncate text-xs text-surface-400">@{friend.username}</span>
										{/if}
									</span>
								</a>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="py-6 text-center text-sm text-surface-400">You don't have any friends yet.</p>
				{/if}

				<form method="POST" action="?/loadFriends" class="mt-4" use:enhance={loadFriends}>
					<button
						type="submit"
						class="btn btn-sm {hasLoaded ? 'preset-tonal' : 'preset-filled-primary-500'}"
						disabled={isLoading}
					>
						{isLoading ? 'Loading…' : hasLoaded ? 'Refresh' : 'Load friends'}
					</button>
				</form>

				{#if errorMessage}
					<p role="alert" class="mt-4 rounded-lg border border-rose-300/20 bg-rose-400/10 p-3 text-sm text-rose-200">
						{errorMessage}
					</p>
				{/if}
			</div>
		</aside>
	{/if}
</div>
