import { and } from '@prisma/orm-postgres/orm-client';
import { connectDatabase, db } from '$lib/server/db';
import type { AdminMode } from '$lib/types/stratosphere';

/**
 * The admin side of a community, shared by the community page and the
 * board.
 *
 * A community hands out three seats. The seat a member holds lives in the
 * `Admin` table, one row per user per community, and every power below is
 * a question about the mode on that row:
 *
 *  - `absolute`  — the creator's seat, one per community. Decides
 *                  everything: join requests, kicks, other admins, reports.
 *  - `partial`   — watches the content and the reports. May not decide.
 *  - `view_only` — looks in and may pin its own posts as super posts.
 */

/** The row of an admin seat, as the pages below hold it. */
export type CommunityAdminRow = {
	id: number;
	userId: number;
	communityId: number;
	mode: AdminMode;
	/** When the seat was handed out, as an ISO timestamp. */
	createdAt: string;
	updatedAt: string;
};

/** Every mode an admin row may carry, checked against data read back. */
export const ADMIN_MODES: readonly AdminMode[] = ['absolute', 'partial', 'view_only'];

/** The two seats the absolute admin may hand out: never a second absolute. */
export const ASSIGNABLE_MODES: readonly AdminMode[] = ['partial', 'view_only'];

/** The single character label a seat gets on the board and the badges. */
export function adminModeLabel(mode: AdminMode): string {
	if (mode === 'absolute') return 'Absolute';
	if (mode === 'partial') return 'Partial';
	return 'View-only';
}

/** Whether a mode read back from the database is one the app knows. */
export function isAdminMode(value: string): value is AdminMode {
	return (ADMIN_MODES as readonly string[]).includes(value);
}

/**
 * The viewer's seat in one community, or null when they hold none.
 *
 * Reads the one row the user can have here — the unique pair on the table
 * guarantees at most one — and maps it into the shape above so callers get
 * a mode they can trust. A seat read back in a mode the app no longer
 * knows counts as no seat at all.
 */
export async function getCommunityAdmin(
	communityId: number,
	userId: number
): Promise<CommunityAdminRow | null> {
	await connectDatabase();

	const row = await db.orm.public.Admin.where((admin) =>
		and(admin.communityId.eq(communityId), admin.userId.eq(userId))
	).first();

	if (!row) return null;

	const mode = String(row.mode);
	if (!isAdminMode(mode)) return null;

	return {
		id: row.id,
		userId: row.userId,
		communityId: row.communityId,
		mode,
		createdAt: new Date(row.createdAt).toISOString(),
		updatedAt: new Date(row.updatedAt).toISOString()
	};
}

/** Whether the seat may answer join requests: the absolute seat only. */
export function canDecideJoinRequests(mode: AdminMode): boolean {
	return mode === 'absolute';
}

/** Whether the seat may kick members out: the absolute seat only. */
export function canKickMembers(mode: AdminMode): boolean {
	return mode === 'absolute';
}

/** Whether the seat may hand out or take away other seats: absolute only. */
export function canAssignAdmins(mode: AdminMode): boolean {
	return mode === 'absolute';
}

/** Whether the seat may act on a report: the absolute seat only. */
export function canResolveReports(mode: AdminMode): boolean {
	return mode === 'absolute';
}

/** Whether the seat watches the reports: absolute and partial do. */
export function canViewReports(mode: AdminMode): boolean {
	return mode === 'absolute' || mode === 'partial';
}

/** Whether the seat may pin its own posts as super posts. */
export function canPinOwnPosts(mode: AdminMode): boolean {
	return mode === 'absolute' || mode === 'view_only';
}
