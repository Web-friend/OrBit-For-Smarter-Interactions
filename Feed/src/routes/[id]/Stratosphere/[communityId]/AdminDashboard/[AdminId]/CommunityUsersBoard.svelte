<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import type { AdminBoardMember, AdminMode } from '$lib/types/stratosphere';

	type Props = {
		/** The members of the community, seats first then the newest first. */
		members: AdminBoardMember[];
		/** The id of the community creator — their row is untouchable in every seat. */
		communityCreatorId: number;
		/** The acting admin's user id, so the roster never offers their own row. */
		viewerId: string;
		/** Whether the seat may kick a member out. */
		mayKick: boolean;
		/** Whether the seat may hand out or take away the other seats. */
		mayAssign: boolean;
	};

	let { members, communityCreatorId, viewerId, mayKick, mayAssign }: Props = $props();

	/** Deterministic month names, so server and browser spell them the same. */
	const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

	function shortDate(iso: string): string {
		const [year, month, day] = iso.split('-');
		const index = Math.min(Math.max(Number(month) - 1, 0), MONTHS.length - 1);
		return `${MONTHS[index]} ${Number(day)}`;
	}

	function initial(name: string | null): string {
		return name?.trim()?.[0]?.toUpperCase() ?? '·';
	}

	/** The label a seat gets, and the tone of its badge. */
	const MODE_LABEL: Record<AdminMode, string> = {
		absolute: 'Absolute',
		partial: 'Partial',
		view_only: 'View-only'
	};

	const MODE_TONE: Record<AdminMode, string> = {
		absolute: 'border-amber-300/25 bg-amber-300/10 text-amber-100',
		partial: 'border-sky-300/25 bg-sky-300/10 text-sky-100',
		view_only: 'border-violet-300/25 bg-violet-300/10 text-violet-100'
	};

	/** A role with nothing to say on the roster — plain membership is a quiet row. */
	function membershipBadge(role: string): string | null {
		return role === 'member' ? null : role;
	}

	function isCreator(member: AdminBoardMember): boolean {
		return member.userId === communityCreatorId;
	}

	function isViewerRow(member: AdminBoardMember): boolean {
		return String(member.userId) === viewerId;
	}

	function refresh() {
		return async () => {
			await invalidateAll();
		};
	}
</script>

{#if members.length}
	<ul class="flex flex-col gap-2">
		{#each members as member (member.userId)}
			<li
				class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
			>
				<div class="flex min-w-0 items-center gap-3">
					<span
						class="grid size-9 shrink-0 place-items-center rounded-lg border border-white/10 bg-gradient-to-br from-slate-400/20 to-slate-500/10 text-xs font-bold text-white/90"
						aria-hidden="true"
					>
						{initial(member.name)}
					</span>
					<div class="min-w-0">
						<div class="flex flex-wrap items-center gap-2">
							<p class="truncate text-sm font-medium text-slate-100">
								{member.name ?? 'A removed account'}
							</p>
							{#if member.username}
								<span class="truncate text-xs text-slate-500">@{member.username}</span>
							{/if}
							{#if isCreator(member)}
								<span
									class="rounded-full border border-emerald-300/25 bg-emerald-300/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-100"
								>
									Creator
								</span>
							{/if}
							{#if member.adminMode}
								<span
									class="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] {MODE_TONE[member.adminMode]}"
								>
									{MODE_LABEL[member.adminMode]} admin
								</span>
							{:else if membershipBadge(member.membershipRole)}
								<span
									class="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400"
								>
									{membershipBadge(member.membershipRole)}
								</span>
							{/if}
						</div>
						<p class="mt-0.5 text-xs text-slate-600">joined {shortDate(member.joinedAt)}</p>
					</div>
				</div>

				{#if mayKick || mayAssign}
					<div class="flex flex-wrap items-center justify-end gap-2">
						{#if isCreator(member) || isViewerRow(member) || member.membershipRole === 'owner'}
							{#if isCreator(member)}
								<span class="text-xs text-slate-600">The board's owner</span>
							{:else if isViewerRow(member)}
								<span class="text-xs text-slate-600">You</span>
							{/if}
						{:else}
							{#if mayAssign && !member.adminMode}
								<form method="POST" action="?/assignAdmin" use:enhance={refresh}>
									<input type="hidden" name="userId" value={member.userId} />
									<input type="hidden" name="mode" value="partial" />
									<button
										type="submit"
										class="inline-flex h-8 items-center rounded-lg border border-sky-300/25 bg-sky-400/10 px-3 text-xs font-semibold text-sky-100 transition hover:border-sky-200/50 hover:bg-sky-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
									>
										Make partial
									</button>
								</form>
								<form method="POST" action="?/assignAdmin" use:enhance={refresh}>
									<input type="hidden" name="userId" value={member.userId} />
									<input type="hidden" name="mode" value="view_only" />
									<button
										type="submit"
										class="inline-flex h-8 items-center rounded-lg border border-violet-300/25 bg-violet-400/10 px-3 text-xs font-semibold text-violet-100 transition hover:border-violet-200/50 hover:bg-violet-300/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-300"
									>
										Make view-only
									</button>
								</form>
							{:else if mayAssign && (member.adminMode === 'partial' || member.adminMode === 'view_only')}
								<form method="POST" action="?/revokeAdmin" use:enhance={refresh}>
									<input type="hidden" name="userId" value={member.userId} />
									<button
										type="submit"
										class="inline-flex h-8 items-center rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs font-semibold text-slate-300 transition hover:border-rose-300/40 hover:bg-rose-300/[0.08] hover:text-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
									>
										Revoke seat
									</button>
								</form>
							{/if}
							{#if mayKick}
								<form method="POST" action="?/kickMember" use:enhance={refresh}>
									<input type="hidden" name="userId" value={member.userId} />
									<button
										type="submit"
										class="inline-flex h-8 items-center rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs font-semibold text-slate-400 transition hover:border-rose-300/40 hover:bg-rose-300/[0.08] hover:text-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-300"
									>
										Kick
									</button>
								</form>
							{/if}
						{/if}
					</div>
				{/if}
			</li>
		{/each}
	</ul>
{:else}
	<p class="rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center text-xs text-slate-500">
		No members yet.
	</p>
{/if}
