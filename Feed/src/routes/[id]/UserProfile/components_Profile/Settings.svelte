<script lang="ts">
	let username = $state('');
	let password = $state('');
	let phone = $state('');
	let usernameKey = $state('');
	let passwordKey = $state('');
</script>

<section class="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/10 p-6">
	<h2 class="h3">Verify your mail to join communities</h2>
	<form method="POST" action="/VerifyMail">
		<button type="submit" class="rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-zinc-200">
			Send verification key
		</button>
	</form>
</section>

<section class="flex flex-col gap-4 rounded-xl border border-white/10 bg-black/10 p-6">
	<h2 class="h3">2 Steps verification</h2>
	<form method="POST" action="/VerifyMail" class="flex max-w-md flex-col gap-3 sm:flex-row">
		<input type="tel" placeholder="Enter your phone" bind:value={phone} class="input min-w-0 flex-1" />
		<button type="submit" class="whitespace-nowrap rounded-lg bg-white px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-zinc-200">
			Send verification key
		</button>
	</form>
</section>

<section class="flex flex-col gap-6 rounded-xl border border-white/10 bg-black/10 p-6">
	<h1 class="h2 border-b border-white/10 pb-3">Profile Settings</h1>

	<div class="flex flex-col gap-2">
		<h3 class="h5 text-surface-300">Change Profile picture</h3>
		<form method="POST" action="/ChangePfp" enctype="multipart/form-data">
			<input type="file" accept="image/*" class="input w-full max-w-sm text-xs file:mr-4 file:rounded-lg file:border-0 file:bg-surface-700 file:px-4 file:py-2 file:font-semibold file:text-white hover:file:bg-surface-600" />
		</form>
	</div>

	<div class="mt-2 flex max-w-sm flex-col gap-3 rounded-lg border border-white/5 bg-white/[0.03] p-5">
		<h3 class="h5 text-surface-300">Change username</h3>
		<form method="POST" action="/ChangeUsername" class="flex flex-col gap-3">
			<input type="text" placeholder="New Username" bind:value={username} class="input" />
			<button type="button" class="self-start rounded-lg bg-zinc-800 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-700">Send verification key</button>
			<input type="number" placeholder="Enter verification key" bind:value={usernameKey} class="input" />
			<button type="submit" class="mt-1 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500">Confirm changes</button>
		</form>
	</div>

	<div class="mt-2 flex max-w-sm flex-col gap-3 rounded-lg border border-white/5 bg-white/[0.03] p-5">
		<h3 class="h5 text-surface-300">Change Password</h3>
		<form method="POST" action="/ChangePassword" class="flex flex-col gap-3">
			<input type="password" placeholder="New Password" bind:value={password} class="input" />
			<button type="button" class="self-start rounded-lg bg-zinc-800 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-700">Send verification key</button>
			<input type="number" placeholder="Enter verification key" bind:value={passwordKey} class="input" />
			<button type="submit" class="mt-1 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-500">Confirm changes</button>
		</form>
	</div>
</section>
