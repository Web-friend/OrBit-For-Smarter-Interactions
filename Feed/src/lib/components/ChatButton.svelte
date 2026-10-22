<script lang="ts">
	/**
	 * The button that opens a conversation.
	 *
	 * It is a link rather than a script, so the conversation is opened by
	 * the server when the page loads: the conversation row is created if it
	 * is not there yet, and its token goes into the session. Nothing about
	 * the conversation is decided in the browser.
	 */
	type Props = {
		/** The account the conversation would be with. */
		userId: number;
		/** The account opening the conversation. */
		viewerId: number;
		/** The text on the button. */
		label?: string;
		/** The size of the button. */
		size?: 'sm' | 'md';
	};

	let { userId, viewerId, label = 'Chat', size = 'sm' }: Props = $props();

	const href = $derived(`/${viewerId}/main/${userId}`);
	const classes = $derived(
		`btn ${size === 'sm' ? 'btn-sm' : ''} preset-tonal whitespace-nowrap`
	);
</script>

<a {href} class={classes}>
	<svg class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
		<path stroke-linecap="round" d="M20 11.5a7.5 7.5 0 0 1-10.9 6.7L4 20l1.8-4.6A7.5 7.5 0 1 1 20 11.5Z" />
	</svg>
	<span>{label}</span>
</a>
