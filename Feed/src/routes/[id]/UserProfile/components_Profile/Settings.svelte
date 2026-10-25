<script lang="ts">
	import type { PublicProfile } from '$lib/types/public-profile';
	import { PASSWORD_HINT } from '$lib/password-policy';
	import { MAX_DESCRIPTION_LENGTH, MAX_USERNAME_LENGTH } from '$lib/limits';

	type FormResult = { success?: boolean; message?: string } | null;

	let { profile, form }: { profile: PublicProfile; form: FormResult } = $props();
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
			E-mail verification — not available in this build.
		</li>
		<li class="rounded-lg border border-white/5 bg-white/[0.03] px-4 py-3 opacity-70">
			Two-step verification — not available in this build.
		</li>
	</ul>
</section>
