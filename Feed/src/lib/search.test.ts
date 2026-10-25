// @ts-expect-error -- bun:test ships with the Bun runtime; @types/bun is not a dependency.
import { describe, expect, test } from 'bun:test';
import {
	MAX_SEARCH_QUERY_LENGTH,
	normaliseSearchQuery
} from './search';

describe('normaliseSearchQuery', () => {
	test('trims surrounding whitespace', () => {
		expect(normaliseSearchQuery('  alice  ')).toBe('alice');
	});

	test('treats null and undefined as an empty query', () => {
		expect(normaliseSearchQuery(null)).toBe('');
		expect(normaliseSearchQuery(undefined)).toBe('');
	});

	test('caps a long query at the accepted length', () => {
		const long = 'a'.repeat(MAX_SEARCH_QUERY_LENGTH + 20);
		expect(normaliseSearchQuery(long)).toHaveLength(MAX_SEARCH_QUERY_LENGTH);
	});

	test('leaves a normal query untouched', () => {
		expect(normaliseSearchQuery('100%_test')).toBe('100%_test');
	});
});
