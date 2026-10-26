/**
 * Shared length limits for user-supplied text.
 *
 * The browser forms enforce these with `maxlength`, but the attribute is a
 * convenience, not a guarantee — a request can be crafted without it. The
 * server action re-checks every limit, so the constants live in one place
 * that both sides import.
 */

export const MAX_DESCRIPTION_LENGTH = 2_000;
export const MAX_USERNAME_LENGTH = 64;
export const MAX_EMAIL_LENGTH = 254;
export const MAX_WORKSPACE_TYPE_LENGTH = 64;
export const MAX_SKILL_LENGTH = 64;
export const MAX_MESSAGE_LENGTH = 2_000;
export const MAX_COMMENT_LENGTH = 2_000;
