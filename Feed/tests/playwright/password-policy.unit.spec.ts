import { expect, test } from '@playwright/test';
import { PASSWORD_MIN_LENGTH, PASSWORD_PATTERN, passwordProblem } from '../../src/lib/password-policy';
import { MAX_SEARCH_QUERY_LENGTH, normaliseSearchQuery } from '../../src/lib/search';

test('password policy accepts valid credentials and rejects weak ones', () => {
	expect(passwordProblem('Correct-Horse9')).toBeNull();
	expect(passwordProblem('lowercase123!')).toContain('uppercase');
	expect(passwordProblem('NoNumbersHere!')).toContain('number');
	expect(passwordProblem('NoSpecial12345')).toContain('special');
	expect(passwordProblem('Short1!')).toContain(`at least ${PASSWORD_MIN_LENGTH} characters`);
	expect(PASSWORD_PATTERN.test('Correct-Horse9')).toBe(true);
	expect(PASSWORD_PATTERN.test('weakpassword')).toBe(false);
});

test('search queries are trimmed and capped to the supported length', () => {
	expect(normaliseSearchQuery('  alice  ')).toBe('alice');
	expect(normaliseSearchQuery(null)).toBe('');
	expect(normaliseSearchQuery(undefined)).toBe('');
	expect(normaliseSearchQuery('a'.repeat(MAX_SEARCH_QUERY_LENGTH + 20))).toHaveLength(
		MAX_SEARCH_QUERY_LENGTH
	);
});