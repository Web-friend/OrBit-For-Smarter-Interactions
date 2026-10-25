<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { enhance } from '$app/forms';
	import TurnstileWidget from '$lib/components/TurnstileWidget.svelte';
	import type { PublicProfile } from '$lib/types/public-profile';
	import { PASSWORD_HINT } from '$lib/password-policy';
	import { MAX_DESCRIPTION_LENGTH, MAX_USERNAME_LENGTH } from '$lib/limits';
	import {
		MAX_VERIFICATION_EMAIL_LENGTH,
		VERIFICATION_CODE_LENGTH,
		VERIFICATION_CODE_TTL_MS
	} from '$lib/email-verification';

	type FormResult = { success?: boolean; message?: string } | null;

	type Props = {
		profile: PublicProfile;
		form: FormResult;
		accountEmail?: string | null;
		verifiedEmails?: string[];
		mailConfigured?: boolean;
	};

	let {
		profile,
		form,
		accountEmail = null,
		verifiedEmails = [],
		mailConfigured = false
	}: Props = $props();

	const expiresInMinutes = Math.round(VERIFICATION_CODE_TTL_MS / 60_000);
	const codePattern = `[0-9]{${VERIFICATION_CODE_LENGTH}}`;
</script>

{#if form?.message}
	<p
		class="rounded-lg border px-4 py-3 text-sm {form.success
			? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200'
			: 'border-red-400/30 bg-red-400/10 text-red-200'}"
		role="status"
	>
		{form.message}
	</p>
{/if}

<section class="flex flex-col gap-6 rounded-xl border border-white/10 bg-black/10 p-6">
	<div>
		<h1 class="h2 border-b border-white/10 pb-3">Profile Settings</h1>
		<p class="mt-2 text-sm text-surface-400">
			These changes are saved to your account and are visible on your public profile.
		</p>
	</div>

	<form method="POST" action="?/updateAccount" class="flex max-w-md flex-col gap-3">
		<h3 class="h5 text-surface-300">Account details</h3>

		<label class="flex flex-col gap-1 text-sm">
			<span class="text-surface-300">Display name</span>
			<input
				type="text"
				name="name"
				value={profile.name ?? ''}
				required
				maxlength={MAX_USERNAME_LENGTH}
				autocomplete="name"
				class="input"
			/>
		</label>

		<label class="flex flex-col gap-1 text-sm">
			<span class="text-surface-300">Username</span>
			<input
				type="text"
				name="username"
				value={profile.username ?? ''}
				required
				maxlength={MAX_USERNAME_LENGTH}
				autocomplete="username"
				class="input"
			/>
			<span class="text-xs text-surface-500">Your profile link uses your numeric id, so changing this does not break links.</span>
		</label>

		<label class="flex flex-col gap-1 text-sm">
			<span class="text-surface-300">Bio</span>
			<textarea
				name="description"
				value={profile.description ?? ''}
				rows="5"
				maxlength={MAX_DESCRIPTION_LENGTH}
				class="input resize-y"
			></textarea>
		</label>

		<button
			type="submit"
			class="mt-1 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
		>
			Save profile
		</button>
	</form>
</section>

<section class="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/10 p-6">
	<h2 class="h3">Change Password</h2>

	<form method="POST" action="?/changePassword" class="flex max-w-md flex-col gap-3">
		<label class="flex flex-col gap-1 text-sm">
			<span class="text-surface-300">Current password</span>
			<input
				type="password"
				name="currentPassword"
				required
				autocomplete="current-password"
				class="input"
			/>
		</label>

		<label class="flex flex-col gap-1 text-sm">
			<span class="text-surface-300">New password</span>
			<input
				type="password"
				name="newPassword"
				required
				minlength="12"
				autocomplete="new-password"
				aria-describedby="password-hint"
				class="input"
			/>
		</label>

		<label class="flex flex-col gap-1 text-sm">
			<span class="text-surface-300">Confirm new password</span>
			<input
				type="password"
				name="confirmPassword"
				required
				minlength="12"
				autocomplete="new-password"
				class="input"
			/>
		</label>

		<p id="password-hint" class="text-xs text-surface-500">{PASSWORD_HINT}</p>

		<button
			type="submit"
			class="mt-1 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500"
		>
			Change password
		</button>
	</form>
</section>

<section class="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/10 p-6">
	<div>
		<h2 class="h3">Email verification</h2>
		<p class="mt-2 text-sm text-surface-400">
			Verify an address to prove it belongs to you. We send a {VERIFICATION_CODE_LENGTH}-digit
			code that stays valid for {expiresInMinutes} minutes; enter it here to finish.
		</p>
	</div>

	{#if verifiedEmails.length > 0}
		<ul class="flex flex-col gap-2 text-sm">
			{#each verifiedEmails as email (email)}
				<li
					class="flex items-center justify-between gap-3 rounded-lg border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 text-emerald-100"
				>
					<span class="truncate">{email}</span>
					<span class="shrink-0 text-xs uppercase tracking-wide text-emerald-300/80">Verified</span>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="text-sm text-surface-500">No addresses verified yet.</p>
	{/if}

	{#if !mailConfigured}
		<p class="rounded-lg border border-amber-400/25 bg-amber-400/[0.06] px-4 py-3 text-sm text-amber-200">
			Email delivery is not configured on this server, so codes cannot be sent yet.
		</p>
	{/if}

	<form
		method="POST"
		action="?/sendEmailVerification"
		use:enhance={() =>
			async ({ result, update }) => {
				await update();
				if (result.type === 'success') await invalidateAll();
			}}
		class="flex max-w-md flex-col gap-3"
	>
		<label class="flex flex-col gap-1 text-sm">
			<span class="text-surface-300">Address to verify</span>
			<input
				type="email"
				name="email"
				value={accountEmail ?? ''}
				required
				maxlength={MAX_VERIFICATION_EMAIL_LENGTH}
				autocomplete="email"
				class="input"
			/>
			<span class="text-xs text-surface-500">
				This can be your account address or another mailbox you control.
			</span>
		</label>

		<TurnstileWidget resetKey={form} theme="auto" action="verify-email" />

		<button
			type="submit"
			disabled={!mailConfigured}
			class="mt-1 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
		>
			Send verification code
		</button>
	</form>

	<form
		method="POST"
		action="?/verifyEmail"
		use:enhance={() =>
			async ({ result, update }) => {
				await update();
				if (result.type === 'success') await invalidateAll();
			}}
		class="flex max-w-md flex-col gap-3 border-t border-white/10 pt-4"
	>
		<label class="flex flex-col gap-1 text-sm">
			<span class="text-surface-300">Email address</span>
			<input
				type="email"
				name="email"
				value={accountEmail ?? ''}
				required
				maxlength={MAX_VERIFICATION_EMAIL_LENGTH}
				autocomplete="email"
				class="input"
			/>
		</label>

		<label class="flex flex-col gap-1 text-sm">
			<span class="text-surface-300">Verification code</span>
			<input
				type="text"
				name="verificationKey"
				required
				inputmode="numeric"
				pattern={codePattern}
				maxlength={VERIFICATION_CODE_LENGTH}
				autocomplete="one-time-code"
				placeholder="123456"
				class="input tracking-[0.4em]"
			/>
		</label>

		<button
			type="submit"
			class="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/[0.08]"
		>
			Verify address
		</button>
	</form>
</section>

<section class="flex flex-col gap-3 rounded-xl border border-white/10 bg-black/10 p-6">
	<h2 class="h3">Not available in this build</h2>
	<p class="text-sm text-surface-400">
		The following account features are not implemented yet. They are listed here so the page does
		not offer controls that do nothing.
	</p>

	<ul class="flex flex-col gap-2 text-sm text-surface-500">
		<li class="rounded-lg border border-white/5 bg-white/[0.03] px-4 py-3 opacity-70">
			Profile picture upload — not available in this build.
		</li>
		<li class="rounded-lg border border-white/5 bg-white/[0.03] px-4 py-3 opacity-70">
			Two-step verification — not available in this build.
		</li>
	</ul>
</section>
