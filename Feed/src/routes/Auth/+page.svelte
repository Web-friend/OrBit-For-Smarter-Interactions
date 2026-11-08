<script lang="ts">
	import TurnstileWidget from '$lib/components/TurnstileWidget.svelte';

	type Props = {
		data: { passwordReset: boolean; needsTwoFactor: boolean };
		form?: { message?: string; needsTwoFactor?: boolean } | null;
	};

	let { data, form }: Props = $props();
	const needsTwoFactor = $derived(form?.needsTwoFactor ?? data.needsTwoFactor);
</script>

<svelte:head>
	<title>Log in · Orbit</title>
	<meta name="description" content="Log in to your Orbit account and pick up where you left off." />
</svelte:head>

<main class="auth-page">
	<div class="flicker-grid" aria-hidden="true"></div>
	<div class="auth-frame">
		<section class="visual-panel" aria-label="Welcome to Orbit">
			<div class="coastline-art" aria-hidden="true"><div class="sun"></div><div class="rocks"></div></div>
			<div class="visual-copy">
				<h1>ORBIT</h1>
				<p class="eyebrow">Begin your journey</p>
				<h2>Make space for what matters.</h2>
			</div>
		</section>

		<section class="form-panel" aria-labelledby="login-heading">
			<div class="form-content">
				<div class="heading-block">
					<p class="welcome">Welcome back</p>
					<h2 id="login-heading">Log into your <span>Orbit</span> account</h2>
					<p>Start your next chapter in just a few minutes.</p>
				</div>

				{#if needsTwoFactor}
					<form class="auth-form" method="POST" action="?/verify-two-factor">
						<label>Authenticator or recovery code<input type="text" name="code" inputmode="text" autocomplete="one-time-code" required /></label>
						<button class="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-4 rounded" type="submit">Verify and log in</button>
					</form>
					<form method="POST" action="?/cancel-two-factor">
						<button class="mode-switch w-full" type="submit">Use another account</button>
					</form>
				{:else}
					<form class="auth-form" method="POST" action="?/log-in">
						<label>Email address<input type="email" name="email" placeholder="you@example.com" autocomplete="email" required /></label>
						<label>Password<input type="password" name="password" placeholder="Your password" autocomplete="current-password" required /></label>
						<TurnstileWidget resetKey={form} theme="light" action="login" />
						<button class="bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-2 px-4 rounded" type="submit">Log in</button>
					</form>
				{/if}

				{#if data.passwordReset}<p class="success-message" role="status">Your password has been changed. Log in with your new password.</p>{/if}
				{#if form?.message}<p class="error-message" role="alert">{form.message}</p>{/if}
				<p class="mode-switch"><a href="/reset-password">Forgot your password?</a></p>
				<p class="mode-switch">New here, create a new account <a href="/sign-up">Sign up</a></p>
			</div>
		</section>
	</div>
</main>

<style>
	:global(body) { margin: 0; }
	.auth-page { position: relative; display: grid; min-height: 100vh; place-items: center; overflow: hidden; padding: 1rem; background: #edf2ef; color: #0f172a; }
	.flicker-grid { position: absolute; inset: 0; opacity: .28; background-image: linear-gradient(#94a3b822 1px, transparent 1px), linear-gradient(90deg, #94a3b822 1px, transparent 1px); background-size: 28px 28px; mask-image: radial-gradient(ellipse at center, black, transparent 75%); animation: flicker 4s steps(2, end) infinite; pointer-events: none; }
	@keyframes flicker { 50% { opacity: .12; } }
	.auth-frame { position: relative; display: grid; width: min(100%, 80rem); min-height: min(850px, calc(100vh - 2rem)); grid-template-columns: 1fr 1fr; overflow: hidden; border-radius: 2rem; background: white; box-shadow: 0 24px 80px #0f172a29; isolation: isolate; }
	.auth-frame::before { position: absolute; z-index: -1; inset: -50%; background: conic-gradient(transparent 65%, #f97316, #ec4899, transparent 82%); animation: beam 12s linear infinite; content: ''; }
	.auth-frame::after { position: absolute; z-index: -1; inset: 2px; border-radius: calc(2rem - 2px); background: white; content: ''; }
	@keyframes beam { to { transform: rotate(360deg); } }
	.visual-panel { position: relative; min-height: 36rem; overflow: hidden; background: linear-gradient(180deg, #7dd3fc 0%, #bae6fd 34%, #0e7490 35%, #155e75 100%); color: white; }
	.coastline-art { position: absolute; inset: 0; overflow: hidden; background: linear-gradient(165deg, transparent 40%, #0e7490 40.5% 54%, transparent 54.5%), linear-gradient(12deg, #0c4a6e 0 42%, transparent 42.5%); }
	.sun { position: absolute; top: 13%; right: 21%; width: 5rem; height: 5rem; border-radius: 50%; background: #fef3c7; box-shadow: 0 0 75px 35px #fde68a66; }
	.rocks { position: absolute; right: -8%; bottom: -15%; left: -8%; height: 45%; clip-path: polygon(0 44%, 12% 33%, 21% 38%, 33% 17%, 44% 29%, 55% 6%, 68% 23%, 80% 8%, 100% 27%, 100% 100%, 0 100%); background: linear-gradient(155deg, #475569, #1e293b 65%, #0f172a); }
	.visual-panel::after { position: absolute; inset: 0; background: linear-gradient(180deg, transparent 35%, #020617bb); content: ''; }
	.visual-copy { position: absolute; z-index: 1; right: 2.5rem; bottom: 2.5rem; left: 2.5rem; }
	.visual-copy h1 { margin: 0 0 2rem; font-size: 3rem; font-weight: 800; letter-spacing: -.05em; }
	.eyebrow { margin: 0 0 .8rem; color: #99f6e4; font-size: .75rem; font-weight: 700; letter-spacing: .25em; text-transform: uppercase; }
	.visual-copy h2 { max-width: 26rem; margin: 0; font-size: clamp(2rem, 4vw, 3.3rem); font-weight: 750; letter-spacing: -.04em; line-height: 1.1; }
	.visual-copy > p:last-child { max-width: 25rem; margin: 1rem 0 0; color: #ffffffc9; font-size: .95rem; line-height: 1.6; }
	.form-panel { display: flex; align-items: center; justify-content: center; padding: clamp(2rem, 5vw, 4.5rem); }
	.form-content { width: 100%; max-width: 27rem; }
	.heading-block { margin-bottom: 2rem; }
	.welcome { margin: 0 0 .7rem; color: #0f766e; font-size: .875rem; font-weight: 650; }
	.heading-block h2 { margin: 0; color: #0f172a; font-size: clamp(2.1rem, 4vw, 3rem); font-weight: 750; letter-spacing: -.05em; line-height: 1.1; }
	.heading-block h2 span { color: #2563eb; }
	.heading-block > p:last-child { margin: .8rem 0 0; color: #64748b; font-size: .9rem; line-height: 1.6; }
	.auth-form { display: grid; gap: 1.15rem; }
	.auth-form label { display: grid; gap: .5rem; color: #334155; font-size: .85rem; font-weight: 600; }
	.auth-form input:not([type='checkbox']) { width: 100%; height: 3rem; box-sizing: border-box; border: 1px solid #e2e8f0; border-radius: .75rem; padding: 0 1rem; outline: none; background: #f8fafc; color: #0f172a; font: inherit; font-weight: 400; }
	.auth-form input:focus { border-color: #0d9488; box-shadow: 0 0 0 4px #0d94881a; }
	.mode-switch { margin: 1.7rem 0 0; color: #64748b; font-size: .85rem; text-align: center; }
	.mode-switch a { color: #0f766e; font-weight: 700; text-decoration: none; }
	.mode-switch a:hover { color: #134e4a; text-decoration: underline; }
	.error-message { margin: 1rem 0 0; color: #dc2626; font-size: .85rem; text-align: center; }
	.success-message { margin: 1rem 0 0; color: #0f766e; font-size: .85rem; text-align: center; }
	@media (max-width: 900px) { .auth-frame { width: min(100%, 42rem); grid-template-columns: 1fr; } .visual-panel { min-height: 18rem; } .visual-copy { right: 1.5rem; bottom: 1.5rem; left: 1.5rem; } .visual-copy h1 { margin-bottom: .7rem; font-size: 2rem; } .visual-copy h2 { max-width: 25rem; font-size: 2rem; } .visual-copy > p:last-child { margin-top: .5rem; } }
	@media (max-width: 480px) { .auth-page { padding: .5rem; } .auth-frame { min-height: calc(100vh - 1rem); border-radius: 1.4rem; } .visual-panel { min-height: 14rem; } .visual-copy { right: 1.2rem; bottom: 1rem; left: 1.2rem; } .visual-copy h1 { margin-bottom: .4rem; font-size: 1.65rem; } .visual-copy h2 { font-size: 1.65rem; } .visual-copy > p:last-child { font-size: .8rem; } .form-panel { padding: 2rem 1.2rem; } }
	@media (prefers-color-scheme: dark) { .auth-page { background: #020617; } .auth-frame, .auth-frame::after { background: #0f172a; } .heading-block h2 { color: white; } .heading-block > p:last-child, .auth-form label { color: #cbd5e1; } .auth-form input:not([type='checkbox']) { border-color: #ffffff1a; background: #1e293b; color: white; } .mode-switch { color: #94a3b8; } }
	@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; } }
</style>
