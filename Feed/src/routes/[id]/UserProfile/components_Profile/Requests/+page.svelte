<script lang="ts">
	import { Menu, Portal } from '@skeletonlabs/skeleton-svelte';
	import FriendRequestCard from './RequestCard/card.svelte';

	let showPending = $state(true);
	let showReceived = $state(true);
	let selectedType = $state('Friends');
</script>

<div class="rounded-xl border border-white/10 bg-white/5 p-6 text-white backdrop-blur-xl">
	<!-- Top card -->
	<section class="relative mb-6 rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
		<div class="flex flex-wrap items-start justify-between gap-4 pr-32">
			<div class="flex flex-wrap items-start gap-4">
				<!-- Toggleable ul: Pending -->
				<div class="flex flex-col gap-2">
					<button
						type="button"
						class="text-xs font-semibold uppercase tracking-wider text-surface-300 hover:text-white"
						onclick={() => (showPending = !showPending)}
						aria-expanded={showPending}
					>
						Pending Requests
					</button>
					{#if showPending}
						<ul class="flex flex-col gap-1 text-sm text-surface-200">
							<li class="rounded-md px-2 py-1 hover:bg-white/5">Alice</li>
							<li class="rounded-md px-2 py-1 hover:bg-white/5">Bob</li>
						</ul>
					{/if}
				</div>

				<!-- Toggleable ul: Received -->
				<div class="flex flex-col gap-2">
					<button
						type="button"
						class="text-xs font-semibold uppercase tracking-wider text-surface-300 hover:text-white"
						onclick={() => (showReceived = !showReceived)}
						aria-expanded={showReceived}
					>
						Received Requests
					</button>
					{#if showReceived}
						<ul class="flex flex-col gap-1 text-sm text-surface-200">
							<li class="rounded-md px-2 py-1 hover:bg-white/5">Charlie</li>
							<li class="rounded-md px-2 py-1 hover:bg-white/5">Diana</li>
						</ul>
					{/if}
				</div>
			</div>

			<!-- Dropdown menu hovering on the right -->
			<div class="absolute right-4 top-4">
				<Menu>
					<Menu.Trigger class="btn preset-filled btn-sm">{selectedType}</Menu.Trigger>
					<Portal>
						<Menu.Positioner>
							<Menu.Content>
								<Menu.Item value="friends" onclick={() => (selectedType = 'Friends')}>
									<Menu.ItemText>Friends</Menu.ItemText>
								</Menu.Item>
								<Menu.Item value="communities" onclick={() => (selectedType = 'Communities')}>
									<Menu.ItemText>Communities</Menu.ItemText>
								</Menu.Item>
							</Menu.Content>
						</Menu.Positioner>
					</Portal>
				</Menu>
			</div>
		</div>
	</section>

	<!-- Under card: friend request template -->
	<section class="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-md">
		<h2 class="mb-3 text-sm font-semibold text-white">Friend Requests</h2>
		<div class="flex flex-col gap-3">
			<FriendRequestCard username="Alice Martin" name="alice" status="Pending" />
			<FriendRequestCard username="Bob Ray" name="bobray" status="Received" />
		</div>
	</section>
</div>