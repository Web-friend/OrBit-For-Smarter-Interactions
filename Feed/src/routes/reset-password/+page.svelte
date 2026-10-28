<script lang="ts">
	import TurnstileWidget from '$lib/components/TurnstileWidget.svelte';
	import { PASSWORD_HINT, PASSWORD_PATTERN } from '$lib/password-policy';

	type Props = {
		data: { token: string };
		form?: { message?: string } | null;
	};

	let { data, form }: Props = $props();
</script>

<svelte:head>
	<title>Reset password · Orbit</title>
	<meta name="description" content="Request a password reset or choose a new password for your Orbit account." />
	<meta name="referrer" content="no-referrer" />
</svelte:head>

<main class="reset-page">
	<section class="reset-card">
		<a class="brand" href="/">ORBIT</a>
		{#if data.token}
			<h1>Choose a new password</h1>
			<p>Use at least 12 characters, including an uppercase letter, a number, and a special character.</p>
			<form method="POST" action="?/reset-password">
				<input type="hidden" name="token" value={data.token} />
				<label>
					New password
					<input type="password" name="password" autocomplete="new-password" minlength="12" pattern={PASSWORD_PATTERN.source} title={PASSWORD_HINT} required />
				</label>
				<label>
					Confirm new password
					<input type="password" name="confirmPassword" autocomplete="new-password" minlength="12" required />
				</label>
				<button type="submit">Set new password</button>
			</form>
		{:else}
			<h1>Forgot your password?</h1>
			<p>Enter your account email. If it matches an account, we’ll send a secure reset link and an eight-digit recovery code.</p>
			<form method="POST" action="?/request-reset">
				<label>
					Email address
					<input type="email" name="email" autocomplete="email" maxlength="254" required />
				</label>
				<TurnstileWidget resetKey={form} theme="light" action="password-reset" />
				<button type="submit">Send reset instructions</button>
			</form>
			<details>
				<summary>Already have a recovery code?</summary>
				<form method="POST" action="?/reset-password">
					<label>
						Email address
						<input type="email" name="email" autocomplete="email" maxlength="254" required />
					</label>
					<label>
						Recovery code
						<input type="text" name="code" inputmode="numeric" pattern="[0-9]{8}" maxlength="8" autocomplete="one-time-code" required />
					</label>
					<label>
						New password
						<input type="password" name="password" autocomplete="new-password" minlength="12" pattern={PASSWORD_PATTERN.source} title={PASSWORD_HINT} required />
					</label>
					<label>
						Confirm new password
						<input type="password" name="confirmPassword" autocomplete="new-password" minlength="12" required />
					</label>
					<button type="submit">Set new password</button>
				</form>
			</details>
		{/if}
		{#if form?.message}<p class="message" role="status">{form.message}</p>{/if}
		<p class="back-link"><a href="/Auth">Return to log in</a></p>
	</section>
</main>

<style>
	:global(body) { margin: 0; }
	.reset-page { display: grid; min-height: 100vh; place-items: center; padding: 1rem; background: #edf2ef; color: #0f172a; }
	.reset-card { width: min(100%, 28rem); box-sizing: border-box; border-radius: 1.5rem; padding: clamp(1.5rem, 5vw, 3rem); background: white; box-shadow: 0 24px 80px #0f172a29; }
	.brand { color: #0f766e; font-size: 1rem; font-weight: 800; letter-spacing: .15em; text-decoration: none; }
	h1 { margin: 2rem 0 .75rem; font-size: clamp(1.8rem, 6vw, 2.5rem); letter-spacing: -.04em; }
	.reset-card > p { color: #64748b; line-height: 1.6; }
	form { display: grid; gap: 1.25rem; margin-top: 2rem; }
	label { display: grid; gap: .5rem; color: #334155; font-size: .9rem; font-weight: 600; }
	input { width: 100%; height: 3rem; box-sizing: border-box; border: 1px solid #cbd5e1; border-radius: .75rem; padding: 0 .9rem; background: #f8fafc; color: #0f172a; font: inherit; }
	input:focus { border-color: #0d9488; outline: 3px solid #0d94881a; }
	button { min-height: 3rem; border: 0; border-radius: .75rem; padding: .75rem 1rem; background: #0f766e; color: white; cursor: pointer; font: inherit; font-weight: 700; }
	button:hover { background: #115e59; }
	.message { color: #0f766e !important; }
	details { margin-top: 1.5rem; color: #334155; }
	summary { cursor: pointer; font-weight: 700; }
	.back-link { margin-top: 1.5rem; }
	.back-link a { color: #0f766e; font-weight: 700; }
	@media (prefers-color-scheme: dark) {
		.reset-page { background: #020617; color: #f8fafc; }
		.reset-card { background: #0f172a; }
		label { color: #cbd5e1; }
		input { border-color: #334155; background: #1e293b; color: white; }
		details { color: #cbd5e1; }
	}
</style>
