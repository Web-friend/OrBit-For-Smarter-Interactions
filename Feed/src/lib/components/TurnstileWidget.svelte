<script lang="ts">
	/**
	 * A thin wrapper around `svelte-turnstile`.
	 *
	 * `resetKey` is usually the `form` object from a SvelteKit action. When it
	 * changes, the widget remounts and obtains a fresh token: Cloudflare
	 * tokens are single-use, so a rejected form must not reuse the old one.
	 *
	 * Without a public site key the wrapper renders a short notice instead of
	 * an empty gap. The server helper skips verification in development, so
	 * the rest of the form still works.
	 */
	import { Turnstile } from 'svelte-turnstile';
	import { env } from '$env/dynamic/public';

	type Props = {
		resetKey?: unknown;
		theme?: 'auto' | 'light' | 'dark';
		action?: string;
	};

	let { resetKey = 0, theme = 'auto', action }: Props = $props();

	const siteKey = env.PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? '';
</script>

{#if siteKey}
	{#key resetKey}
		<div class="flex min-h-[65px] items-center justify-center">
			<Turnstile {siteKey} {theme} {action} />
		</div>
	{/key}
{:else}
	<p class="rounded-lg border border-amber-300/20 bg-amber-400/[0.06] px-3 py-2 text-xs text-amber-200/80">
		CAPTCHA is not configured in this environment.
	</p>
{/if}
