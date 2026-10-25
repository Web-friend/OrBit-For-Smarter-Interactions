/**
 * Password rules shared by the signup form and the server action.
 *
 * The browser uses `PASSWORD_PATTERN` to reject weak passwords before they are
 * submitted. The server always calls `passwordProblem` again because a request
 * can be crafted without the browser's validation.
 */

export const PASSWORD_MIN_LENGTH = 12;

export const PASSWORD_HINT = `At least ${PASSWORD_MIN_LENGTH} characters, including an uppercase letter, a number, and a special character.`;

export const PASSWORD_PATTERN = /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{12,}$/;

export function passwordProblem(password: string): string | null {
	if (password.length < PASSWORD_MIN_LENGTH) {
		return `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`;
	}
	if (!/[A-Z]/.test(password)) {
		return 'Password must include at least one uppercase letter.';
	}
	if (!/\d/.test(password)) {
		return 'Password must include at least one number.';
	}
	if (!/[^A-Za-z0-9\s]/.test(password)) {
		return 'Password must include at least one special character.';
	}
	return null;
}
