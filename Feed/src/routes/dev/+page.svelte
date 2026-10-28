<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	type Status = { label: string; ok: boolean; detail: string };

	const statuses: Status[] = $derived([
		{
			label: 'Supabase secret key',
			ok: data.hasSupabaseSecretKey,
			detail: data.hasSupabaseSecretKey
				? 'Configured. Posts can be written under RLS.'
				: data.serviceKeyLooksLikePersonalToken
					? 'A personal access token is set. Move it to SUPABASE_ACCESS_TOKEN; writes will be rejected.'
					: 'Missing. Reads fall back to the publishable key and writes will be rejected under RLS.'
		},
		{
			label: 'Valkey / Upstash',
			ok: data.hasValkey,
			detail: data.hasValkey
				? 'A connection is configured.'
				: 'No connection configured. Rate limits and realtime will not work.'
		},
		{
			label: 'Password recovery',
			ok: data.hasPasswordRecovery,
			detail: data.hasPasswordRecovery
				? 'Gmail SMTP sender and origin are configured.'
				: 'Optional. Set GMAIL_USER and GMAIL_APP_PASSWORD (or SMTP_USER and SMTP_PASS) and ORIGIN together to enable it.'
		},
		{
			label: 'Email verification mail',
			ok: data.hasMailDelivery,
			detail: data.hasMailDelivery
				? 'Gmail SMTP credentials are configured. Verification codes can be sent.'
				: 'Set GMAIL_USER and GMAIL_APP_PASSWORD (or SMTP_USER and SMTP_PASS) to send verification codes.'
		},
		{
			label: 'Cloudflare Turnstile',
			ok: data.hasTurnstile,
			detail: data.hasTurnstile
				? 'Site and secret keys are configured. Login, signup and reset requests are protected.'
				: 'Set PUBLIC_TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY. Development skips the check; production refuses it.'
		},
		{
			label: 'Test-account seeding',
			ok: data.seedsTestAccounts,
			detail: data.seedsTestAccounts
				? 'SEED_TEST_ACCOUNTS is on. Known-password accounts will be created at startup.'
				: 'Off, which is the production-safe default.'
		},
		{
			label: 'DATABASE_URL',
			ok: data.hasDatabaseUrl,
			detail: data.hasDatabaseUrl
				? 'Set for direct Prisma/Vite use.'
				: 'Not set. Composer supplies its own binding; direct dev needs it.'
		}
	]);

	const tools = [
		{
			href: '/dev/search',
			title: 'Search debug',
			description: 'Run the people search and inspect the raw relation and request id for each result.'
		},
		{
			href: '/dev/playground',
			title: 'Post playground',
			description: 'List the Supabase posts with the development-only card prototype.'
		},
		{
			href: '/healthz',
			title: 'Liveness probe',
			description: 'Returns 200 without touching Postgres or Valkey.'
		},
		{
			href: '/readyz',
			title: 'Readiness probe',
			description: 'Checks Postgres and Valkey, and reports 503 when either is unavailable.'
		},
		{
			href: '/ws/health',
			title: 'Realtime health',
			description: 'Reports the Valkey source and connection state without exposing the token.'
		}
	];
</script>

<svelte:head>
	<title>Dev overview · Orbit</title>
</svelte:head>

<div class="space-y-10">
	<section class="space-y-3">
		<p class="text-[11px] font-medium uppercase tracking-[0.24em] text-amber-300/80">Development area</p>
		<h1 class="text-3xl font-semibold tracking-tight">Orbit dev tools</h1>
		<p class="max-w-3xl text-sm leading-relaxed text-slate-400">
			This area is served only by <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs">bun run dev</code>.
			A production build returns 404 for every <code class="rounded bg-white/10 px-1.5 py-0.5 text-xs">/dev</code> route.
			No secret values are rendered here.
		</p>
	</section>

	<section aria-labelledby="config-heading" class="space-y-4">
		<h2 id="config-heading" class="text-lg font-semibold">Runtime configuration</h2>
		<div class="grid gap-3 sm:grid-cols-2">
			{#each statuses as status (status.label)}
				<article class="rounded-xl border p-4 {status.ok ? 'border-emerald-300/20 bg-emerald-400/[0.04]' : 'border-amber-300/20 bg-amber-400/[0.04]'}">
					<div class="flex items-center justify-between gap-3">
						<h3 class="text-sm font-medium text-slate-100">{status.label}</h3>
						<span class="rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] {status.ok ? 'border-emerald-300/30 text-emerald-200' : 'border-amber-300/30 text-amber-200'}">
							{status.ok ? 'Ready' : 'Check'}
						</span>
					</div>
					<p class="mt-2 text-xs leading-relaxed text-slate-400">{status.detail}</p>
				</article>
			{/each}
		</div>
		<p class="text-xs text-slate-500">
			Supabase project: <span class="text-slate-300">{data.supabaseHost}</span> · Node environment:
			<span class="text-slate-300">{data.nodeEnv}</span>
		</p>
	</section>

	<section aria-labelledby="tools-heading" class="space-y-4">
		<h2 id="tools-heading" class="text-lg font-semibold">Tools</h2>
		<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
			{#each tools as tool (tool.href)}
				<a href={tool.href} class="group rounded-xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-cyan-300/30 hover:bg-cyan-400/[0.04]">
					<h3 class="text-sm font-medium text-slate-100 group-hover:text-cyan-100">{tool.title}</h3>
					<p class="mt-2 text-xs leading-relaxed text-slate-400">{tool.description}</p>
					<span class="mt-3 inline-block text-xs text-cyan-300/80">{tool.href} →</span>
				</a>
			{/each}
		</div>
	</section>
</div>
