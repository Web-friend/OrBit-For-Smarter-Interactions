// @ts-expect-error -- bun:test ships with the Bun runtime; @types/bun is not a dependency.
import { describe, expect, test } from 'bun:test';
import { PASSWORD_MIN_LENGTH, PASSWORD_PATTERN, passwordProblem } from './password-policy';

describe('passwordProblem', () => {
	test('accepts a valid password', () => {
		expect(passwordProblem('Correct-Horse9')).toBeNull();
	});

	test('rejects a password that is too short', () => {
		const problem = passwordProblem('Short1!');
		expect(problem).not.toBeNull();
		expect(problem).toContain(`at least ${PASSWORD_MIN_LENGTH} characters`);
	});

	test('rejects a password without an uppercase letter', () => {
		const problem = passwordProblem('lowercase123!');
		expect(problem).not.toBeNull();
		expect(problem).toContain('uppercase');
	});

	test('rejects a password without a number', () => {
		const problem = passwordProblem('NoNumbersHere!');
		expect(problem).not.toBeNull();
		expect(problem).toContain('number');
	});

	test('rejects a password without a special character', () => {
		const problem = passwordProblem('NoSpecial12345');
		expect(problem).not.toBeNull();
		expect(problem).toContain('special');
	});
});

describe('PASSWORD_PATTERN', () => {
	test('matches a valid password', () => {
		expect(PASSWORD_PATTERN.test('Correct-Horse9')).toBe(true);
	});

	test('does not match a weak password', () => {
		expect(PASSWORD_PATTERN.test('weakpassword')).toBe(false);
	});
});
