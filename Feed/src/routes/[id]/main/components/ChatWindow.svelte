<script lang="ts">
	import { enhance } from '$app/forms';
	import type { SubmitFunction } from '@sveltejs/kit';
	import type { ChatMessage, ChatPartner } from '$lib/types/chat';
	import { MAX_MESSAGE_LENGTH } from '$lib/limits';

	type Props = {
		/** The account the conversation runs as. */
		viewerId: number;
		/** The other person in the conversation. */
		partner: ChatPartner;
		/** The messages of the conversation, oldest first. */
		messages: ChatMessage[];
	};

	let { viewerId, partner, messages }: Props = $props();

	let body = $state('');
	let sending = $state(false);
	let errorMessage = $state('');
	let transcript: HTMLDivElement | undefined = $state();

	const displayName = $derived(partner.name ?? partner.username ?? `User ${partner.id}`);
	const initial = $derived(displayName.slice(0, 1).toUpperCase());

	/**
	 * Keeps the newest message in view.
	 *
	 * The effect reads the length of the list, so it runs again whenever a
	 * message arrives, which is what the websocket layer will trigger later.
	 */
	$effect(() => {
		messages.length;
		if (transcript) transcript.scrollTop = transcript.scrollHeight;
	});

	function formatTime(iso: string): string {
		return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	}

	function formatDay(iso: string): string {
		return new Date(iso).toLocaleDateString([], {
			weekday: 'long',
			month: 'short',
			day: 'numeric'
		});
	}

	/** True when the message starts a new day, so the day can be announced. */
	function startsNewDay(index: number): boolean {
		if (index === 0) return true;

		const previous = new Date(messages[index - 1].sentAt);
		const current = new Date(messages[index].sentAt);
		return previous.toDateString() !== current.toDateString();
	}

	/** Enter sends the message, shift and enter start a new line. */
	function handleKeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' || event.shiftKey) return;
		event.preventDefault();

		const field = event.currentTarget;
		if (field instanceof HTMLTextAreaElement) field.form?.requestSubmit();
	}

	const send: SubmitFunction = () => {
		sending = true;
		errorMessage = '';

		return async ({ result, update }) => {
			sending = false;

			if (result.type === 'success') {
				body = '';
				await update({ reset: false });
				return;
			}

			await update({ reset: false });
			if (result.type === 'failure') {
				const message = result.data?.message;
				errorMessage = typeof message === 'string' ? message : 'Could not send the message.';
			}
		};
	};
</script>

<section
	aria-label="Conversation"
	class="flex h-[min(78vh,42rem)] flex-col overflow-hidden rounded-xl border border-white/10 bg-white/5 backdrop-blur-md"
>
	<header class="flex items-center gap-3 border-b border-white/10 p-4">
		<span
			role="img"
			aria-label={`${displayName} avatar`}
			class="grid size-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 font-semibold text-white"
		>
			{initial}
		</span>
		<div class="flex min-w-0 flex-col">
			<p class="truncate font-semibold text-white">{displayName}</p>
			<p class="truncate text-xs text-surface-400">
				{partner.username ? `@${partner.username}` : `User ${partner.id}`}
			</p>
		</div>
		<a
			href={`/${partner.id}/UserProfile`}
			class="btn btn-sm preset-tonal ml-auto shrink-0"
		>
			View profile
		</a>
	</header>

	<div bind:this={transcript} class="flex-1 overflow-y-auto p-4">
		{#if messages.length}
			<ol class="flex flex-col gap-1">
				{#each messages as message, index (message.id)}
					{#if startsNewDay(index)}
						<li class="my-3 text-center text-[11px] uppercase tracking-[0.2em] text-surface-400">
							{formatDay(message.sentAt)}
						</li>
					{/if}
					<li
						class="flex {message.senderId === viewerId
							? 'justify-end'
							: 'justify-start'}"
					>
						<div
							class="max-w-[85%] rounded-xl border px-3 py-2 {message.senderId ===
							viewerId
								? 'border-cyan-300/25 bg-cyan-400/10'
								: 'border-white/10 bg-white/5'}"
						>
							<p class="text-sm whitespace-pre-wrap text-surface-100">{message.body}</p>
							<p class="mt-1 text-right text-[10px] text-surface-400">
								{formatTime(message.sentAt)}
							</p>
						</div>
					</li>
				{/each}
			</ol>
		{:else}
			<div class="flex h-full flex-col items-center justify-center gap-2 text-center">
				<p class="text-sm text-surface-300">No messages yet.</p>
				<p class="text-xs text-surface-400">Say hello to {displayName}.</p>
			</div>
		{/if}
	</div>

	<form
		method="POST"
		action="?/sendMessage"
		class="flex flex-col gap-2 border-t border-white/10 p-3"
		use:enhance={send}
	>
		<label class="sr-only" for="chat-message">Write a message</label>
		<textarea
			id="chat-message"
			name="body"
			rows="2"
			maxlength={MAX_MESSAGE_LENGTH}
			placeholder="Write a message…"
			class="textarea w-full resize-y bg-slate-950/60 text-sm text-white placeholder:text-surface-400"
			bind:value={body}
			onkeydown={handleKeydown}
		></textarea>

		{#if errorMessage}
			<p role="alert" class="rounded-lg border border-rose-300/20 bg-rose-400/10 p-2 text-sm text-rose-200">
				{errorMessage}
			</p>
		{/if}

		<div class="flex items-center justify-end gap-3">
			<span class="text-xs text-surface-400">Enter sends · Shift + Enter adds a line</span>
			<button
				type="submit"
				class="btn btn-sm preset-filled-primary-500"
				disabled={sending || body.trim().length === 0}
			>
				{sending ? 'Sending…' : 'Send'}
			</button>
		</div>
	</form>
</section>
