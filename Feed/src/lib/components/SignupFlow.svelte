<script lang="ts">
	import { enhance } from '$app/forms';
	import TurnstileWidget from '$lib/components/TurnstileWidget.svelte';
	import { MAX_DESCRIPTION_LENGTH, MAX_EMAIL_LENGTH, MAX_USERNAME_LENGTH } from '$lib/limits';
	import { PASSWORD_HINT, PASSWORD_MIN_LENGTH, PASSWORD_PATTERN } from '$lib/password-policy';

	type Props = {
		form?: { success?: boolean; message?: string } | null;
	};

	let { form }: Props = $props();

	const skills = [
		'Design',
		'Development',
		'Writing',
		'Marketing',
		'Research',
		'Product',
		'Leadership',
		'Photography',
		'Finance',
		'Analytics',
		'Sales',
		'Strategy',
		'Communication',
		'Project management',
		'Music'
	];

	const plans = [
		{
			name: 'Basic',
			price: '$0',
			description: 'A focused start for personal projects.',
			features: ['3 active projects', 'Core planning tools', 'Basic support'],
			accent: 'cyan'
		},
		{
			name: 'Elegant Member',
			price: '$12',
			description: 'More room to build, organize, and collaborate.',
			features: ['Unlimited projects', 'Team collaboration', 'Smart summaries'],
			accent: 'violet'
		},
		{
			name: 'Master Member',
			price: '$29',
			description: 'The complete toolkit for serious momentum.',
			features: ['Advanced workflows', 'Priority support', 'AI-powered insights'],
			accent: 'amber'
		}
	];

	let step = $state(0);
	let email = $state('');
	let username = $state('');
	let password = $state('');
	let workspaceType = $state('');
	let termsAccepted = $state(false);
	let detailsSubmitted = $state(false);
	let selectedSkills = $state<string[]>([]);
	let description = $state('');
	let skillsSubmitted = $state(false);
	let selectedPlan = $state('');

	let wordCount = $derived(description.trim() ? description.trim().split(/\s+/).length : 0);

	function continueFromDetails(event: SubmitEvent) {
		event.preventDefault();
		detailsSubmitted = true;
		if (termsAccepted) step = 1;
	}

	function toggleSkill(skill: string) {
		selectedSkills = selectedSkills.includes(skill)
			? selectedSkills.filter((item) => item !== skill)
			: [...selectedSkills, skill];
	}

	function continueFromSkills(event: SubmitEvent) {
		event.preventDefault();
		skillsSubmitted = true;
		if (selectedSkills.length > 0 && wordCount >= 100) step = 2;
	}
</script>

<svelte:head>
	<title>Set up your account · Orbit</title>
	<meta
		name="description"
		content="Personalize your Orbit account in a few quick steps."
	/>
</svelte:head>

<main class="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-10 text-white sm:px-8">
	<div
		aria-hidden="true"
		class="pointer-events-none absolute -left-40 top-10 size-[28rem] rounded-full bg-cyan-400/[0.07] blur-[110px]"
	></div>
	<div
		aria-hidden="true"
		class="pointer-events-none absolute -right-40 bottom-0 size-[30rem] rounded-full bg-violet-500/[0.08] blur-[120px]"
	></div>

	<section
		aria-labelledby="setup-title"
		class="relative z-10 w-full max-w-2xl rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-[0_0_50px_rgba(34,211,238,0.08),0_30px_100px_rgba(2,6,23,0.65)] backdrop-blur-2xl sm:p-10"
	>
		<a
			href="/"
			class="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
		>
			<svg viewBox="0 0 24 24" fill="none" class="size-4" aria-hidden="true">
				<path
					d="m15 18-6-6 6-6M9 12h11"
					stroke="currentColor"
					stroke-width="1.6"
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			</svg>
			Back to feed
		</a>

		{#if form?.success}
			<div class="py-10 text-center">
				<div
					class="mx-auto flex size-14 items-center justify-center rounded-2xl border border-emerald-300/25 bg-emerald-400/10 text-emerald-200 shadow-[0_0_24px_rgba(52,211,153,0.15)]"
					aria-hidden="true"
				>
					<svg viewBox="0 0 24 24" fill="none" class="size-7">
						<path
							d="m5 12.5 4.5 4L19 7"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
							stroke-linejoin="round"
						/>
					</svg>
				</div>
				<p class="mt-6 text-xs font-semibold uppercase tracking-[0.25em] text-emerald-300">
					Setup complete
				</p>
				<h1 id="setup-title" class="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
					You’re all set, {username}!
				</h1>
				<p class="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">
					Your account details and preferences have been saved.
				</p>
				<a
					href="/"
					class="mt-8 inline-flex h-12 items-center justify-center rounded-xl bg-cyan-300 px-6 text-sm font-bold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.18)] transition hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
				>
					Return to Orbit
				</a>
			</div>
		{:else}
			<div class="mb-8 flex items-start justify-between gap-5">
				<div>
					<p class="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300">
						{#if step === 0}Account setup{:else}Step {step + 1}{/if}
					</p>
					<h1 id="setup-title" class="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
						{#if step === 0}
							Make it yours
						{:else if step === 1}
							Pick your skills
						{:else}
							Choose your membership
						{/if}
					</h1>
					<p class="mt-3 max-w-md text-sm leading-6 text-slate-400">
						{#if step === 0}
							Add a few details so your workspace is ready when you arrive.
						{:else if step === 1}
							Choose the skills that describe what you bring to the table.
						{:else}
							Pick the plan that fits the way you want to work.
						{/if}
					</p>
				</div>
				<div
					class="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-400/10 text-lg font-semibold text-cyan-200 shadow-[0_0_22px_rgba(34,211,238,0.1)]"
					aria-hidden="true"
				>
					{#if step === 0}O{:else if step === 1}✳{:else}✦{/if}
				</div>
			</div>

			<div
				class="mb-8 flex items-center gap-3"
				role="group"
				aria-label={`Step ${step + 1} of 3`}
			>
				{#each [0, 1, 2] as index}
					<div
						class="h-1.5 flex-1 rounded-full transition-colors {index <= step
							? 'bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.45)]'
							: 'bg-white/10'}"
					></div>
				{/each}
				<span class="text-xs text-slate-500">{step + 1} of 3</span>
			</div>

			{#if form?.message}
				<p class="mb-5 rounded-xl border border-rose-300/20 bg-rose-400/10 p-4 text-sm text-rose-200" role="alert">
					{form.message}
				</p>
			{/if}

			{#if step === 0}
				<form class="space-y-5" onsubmit={continueFromDetails}>
					<label class="block text-sm font-medium text-slate-200">
						Username
						<input
							type="text"
							name="username"
							bind:value={username}
							placeholder="Choose a username"
							maxlength={MAX_USERNAME_LENGTH}
							required
							class="mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60 focus:ring-4 focus:ring-cyan-300/10"
						/>
					</label>
					<label class="block text-sm font-medium text-slate-200">
						Email
						<input
							type="email"
							name="email"
							bind:value={email}
							placeholder="you@example.com"
							autocomplete="email"
							maxlength={MAX_EMAIL_LENGTH}
							required
							class="mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60 focus:ring-4 focus:ring-cyan-300/10"
						/>
					</label>
					<label class="block text-sm font-medium text-slate-200">
						Password
						<input
							type="password"
							name="password"
							bind:value={password}
							placeholder="Choose a strong password"
							autocomplete="new-password"
							minlength={PASSWORD_MIN_LENGTH}
							pattern={PASSWORD_PATTERN.source}
							title={PASSWORD_HINT}
							aria-describedby="password-hint"
							required
							class="mt-2 h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60 focus:ring-4 focus:ring-cyan-300/10"
						/>
						<span id="password-hint" class="mt-1 block text-xs font-normal leading-5 text-slate-500">
							{PASSWORD_HINT}
						</span>
					</label>

					<label class="block text-sm font-medium text-slate-200">
						What brings you here?
						<select
							name="workspaceType"
							bind:value={workspaceType}
							required
							class="mt-2 h-12 w-full rounded-xl border border-white/10 bg-slate-900 px-4 text-white outline-none transition focus:border-cyan-300/60 focus:ring-4 focus:ring-cyan-300/10"
						>
							<option value="" disabled>Select a focus</option>
							<option value="personal">Personal projects</option>
							<option value="team">Team projects</option>
							<option value="business">Business operations</option>
							<option value="other">Other reasons</option>
						</select>
					</label>

					<label
						class="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-slate-300"
					>
						<input
							type="checkbox"
							bind:checked={termsAccepted}
							class="mt-0.5 size-4 accent-cyan-400"
						/>
						<span>I agree to the terms of use.</span>
					</label>
					{#if detailsSubmitted && !termsAccepted}
						<p class="text-sm text-rose-300" role="alert">Please accept the terms to continue.</p>
					{/if}

					<button
						type="submit"
						class="h-12 w-full rounded-xl bg-cyan-300 px-5 text-sm font-bold text-slate-950 shadow-[0_0_22px_rgba(34,211,238,0.14)] transition hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
					>
						Continue
					</button>
				</form>
				<p class="mt-6 text-center text-xs leading-5 text-slate-500">
					You can update these details anytime from your workspace settings.
				</p>
			{:else if step === 1}
				<form class="space-y-8" onsubmit={continueFromSkills}>
					<fieldset>
						<legend class="mb-3 text-sm font-medium text-slate-200">Select all that apply</legend>
						<div class="flex flex-wrap gap-2">
							{#each skills as skill}
								<button
									type="button"
									aria-pressed={selectedSkills.includes(skill)}
									onclick={() => toggleSkill(skill)}
									class="rounded-full border px-4 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 {selectedSkills.includes(
										skill
									)
										? 'border-cyan-300 bg-cyan-300 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.16)]'
										: 'border-white/15 bg-white/[0.03] text-slate-300 hover:border-cyan-300/50 hover:bg-cyan-300/[0.08] hover:text-white'}"
								>
									<span class="mr-2" aria-hidden="true"
										>{selectedSkills.includes(skill) ? '✓' : '·'}</span
									>
									{skill}
								</button>
							{/each}
						</div>
						{#if skillsSubmitted && selectedSkills.length === 0}
							<p class="mt-3 text-sm text-rose-300" role="alert">
								Select at least one skill to continue.
							</p>
						{/if}
					</fieldset>

					<label class="block text-sm font-medium text-slate-200">
						Describe yourself
						<textarea
							bind:value={description}
							rows="5"
							maxlength={MAX_DESCRIPTION_LENGTH}
							placeholder="Tell us about your experience, interests, and the kind of work you enjoy..."
							class="mt-2 w-full resize-y rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300/60 focus:ring-4 focus:ring-cyan-300/10"
						></textarea>
						<span class="mt-2 block text-xs text-slate-500">
							{wordCount} / 100 words minimum &middot; {description.length} / {MAX_DESCRIPTION_LENGTH} characters
						</span>
					</label>
					{#if skillsSubmitted && wordCount < 100}
						<p class="-mt-5 text-sm text-rose-300" role="alert">
							Please write at least 100 words about yourself.
						</p>
					{/if}

					<div class="flex gap-3">
						<button
							type="button"
							onclick={() => (step = 0)}
							class="h-12 flex-1 rounded-xl border border-white/15 px-5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
						>
							Back
						</button>
						<button
							type="submit"
							class="h-12 flex-[2] rounded-xl bg-cyan-300 px-5 text-sm font-bold text-slate-950 transition hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
						>
							Continue
						</button>
					</div>
				</form>
			{:else}
				<form method="POST" action="?/register" use:enhance class="space-y-6">
					<input type="hidden" name="email" value={email} />
					<input type="hidden" name="username" value={username} />
					<input type="hidden" name="password" value={password} />
					<input type="hidden" name="workspaceType" value={workspaceType} />
					<input type="hidden" name="description" value={description} />
					<input type="hidden" name="selectedPlan" value={selectedPlan} />
					<input type="hidden" name="termsAccepted" value={termsAccepted ? 'true' : 'false'} />
					{#each selectedSkills as skill}
						<input type="hidden" name="skills" value={skill} />
					{/each}

					<fieldset class="space-y-4">
						<legend class="sr-only">Choose a membership plan</legend>
						{#each plans as plan}
							<button
								type="button"
								aria-pressed={selectedPlan === plan.name}
								onclick={() => (selectedPlan = plan.name)}
								class="w-full rounded-2xl border p-5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 {selectedPlan ===
								plan.name
									? 'border-cyan-300/60 bg-cyan-300/[0.08] shadow-[0_0_26px_rgba(34,211,238,0.1)]'
									: 'border-white/10 bg-white/[0.025] hover:border-white/25'}"
							>
								<div class="flex items-start justify-between gap-4">
									<div>
										<h2 class="text-lg font-semibold text-white">{plan.name}</h2>
										<p class="mt-1 text-sm text-slate-400">{plan.description}</p>
									</div>
									<p
										class="text-xl font-bold {plan.accent === 'violet'
											? 'text-violet-300'
											: plan.accent === 'amber'
												? 'text-amber-300'
												: 'text-cyan-300'}"
									>
										{plan.price}<span class="text-xs font-normal text-slate-500">/mo</span>
									</p>
								</div>
								<div class="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-300">
									{#each plan.features as feature}
										<span><span class="mr-1 text-cyan-300" aria-hidden="true">·</span>{feature}</span>
									{/each}
								</div>
							</button>
						{/each}
					</fieldset>

					{#if !selectedPlan}
						<p class="mt-4 text-sm text-slate-500">Choose a membership to continue.</p>
					{/if}

					<TurnstileWidget resetKey={form} theme="dark" action="signup" />

					<div class="mt-6 flex gap-3">
						<button
							type="button"
							onclick={() => (step = 1)}
							class="h-12 flex-1 rounded-xl border border-white/15 px-5 text-sm font-semibold text-slate-200 transition hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
						>
							Back
						</button>
						<button
							type="submit"
							disabled={!selectedPlan}
							class="h-12 flex-[2] rounded-xl bg-cyan-300 px-5 text-sm font-bold text-slate-950 transition hover:bg-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
						>
							Finish setup
						</button>
					</div>
				</form>
				<p class="mt-5 text-center text-xs leading-5 text-slate-500">
					Your signup information is submitted to the server when you finish.
				</p>
			{/if}
		{/if}

		<p class="mt-8 text-center text-sm text-slate-400">
			Already have an account?
			<a
				href="/Auth"
				class="font-semibold text-cyan-300 transition hover:text-cyan-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
			>
				Log in
			</a>
		</p>
	</section>
</main>
