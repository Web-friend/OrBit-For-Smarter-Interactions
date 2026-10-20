<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import PostComposer from '$lib/components/PostComposer.svelte';

	let open = $state(false);
	let container: HTMLDivElement | undefined;
	let createPostOpen = $state(false);

	type Props = {
		publishAction?: string;
		onAddPost?: () => void;
		onCreateCommunity?: () => void;
		onAddCommunityPost?: () => void;
	};

	let { publishAction = '/add-post?/publish', onAddPost, onCreateCommunity, onAddCommunityPost }: Props =
		$props();

	async function handlePostPublished() {
		createPostOpen = false;
		await invalidateAll();
	}

	function portal(node: HTMLElement) {
		if (typeof document === 'undefined') return;
		document.body.appendChild(node);
		return {
			destroy() {
				if (node.parentNode) node.parentNode.removeChild(node);
			}
		};
	}

	function toggle() {
		open = !open;
	}

	function close() {
		open = false;
	}

	function handleWindowClick(event: MouseEvent) {
		if (container && !container.contains(event.target as Node)) {
			open = false;
		}
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape') open = false;
	}

	function runAction(action?: () => void) {
		open = false;
		action?.();
	}
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleKeydown} />

<div class="relative inline-block" bind:this={container}>
	<button
		type="button"
		aria-haspopup="menu"
		aria-expanded={open}
		aria-controls="add-button-menu"
		onclick={toggle}
		class="inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-white/10 focus:ring-4 focus:ring-brand-medium focus:outline-none"
	>
		<svg
			class="h-4 w-4"
			aria-hidden="true"
			xmlns="http://www.w3.org/2000/svg"
			width="24"
			height="24"
			fill="none"
			viewBox="0 0 24 24"
		>
			<path
				stroke="currentColor"
				stroke-linecap="round"
				stroke-linejoin="round"
				stroke-width="2"
				d="M12 5v14m-7-7h14"
			/>
		</svg>
		Add
	</button>

	{#if open}
		<div
			id="add-button-menu"
			role="menu"
			aria-label="Add actions"
			class="absolute right-0 z-10 mt-2 w-56 overflow-hidden rounded-xl border border-white/10 bg-slate-950/95 shadow-lg backdrop-blur-xl"
		>
			<ul class="p-2 text-sm font-medium text-slate-200">
				<li>
					<button
						type="button"
						role="menuitem"
						class="flex w-full items-center rounded-lg px-3 py-2 text-left transition hover:bg-white/10 hover:text-white"
						onclick={() =>
							runAction(() => {
								if (onAddPost) onAddPost();
								else createPostOpen = true;
							})}
					>
						Add Post
					</button>
				</li>
				{#if onCreateCommunity}
					<li>
						<button
							type="button"
							role="menuitem"
							class="flex w-full items-center rounded-lg px-3 py-2 text-left transition hover:bg-white/10 hover:text-white"
							onclick={() => runAction(onCreateCommunity)}
						>
							Create Community
						</button>
					</li>
				{/if}
				{#if onAddCommunityPost}
					<li>
						<button
							type="button"
							role="menuitem"
							class="flex w-full items-center rounded-lg px-3 py-2 text-left transition hover:bg-white/10 hover:text-white"
							onclick={() => runAction(onAddCommunityPost)}
						>
							Add Community Post
						</button>
					</li>
				{/if}
				<li class="mt-1 border-t border-white/10 pt-1">
					<form method="POST" action="/logout">
						<button
							type="submit"
							role="menuitem"
							class="flex w-full items-center rounded-lg px-3 py-2 text-left text-red-300 transition hover:bg-red-400/10 hover:text-red-200"
							onclick={close}
						>
							Log out
						</button>
					</form>
				</li>
			</ul>
		</div>
	{/if}

	{#if createPostOpen}
		<div class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm" use:portal>
			<div class="w-full max-w-2xl" role="dialog" aria-modal="true" aria-labelledby="create-post-title" tabindex="-1">
				<PostComposer action={publishAction} onPublished={handlePostPublished} onCancel={() => (createPostOpen = false)} />
			</div>
		</div>
	{/if}
</div>