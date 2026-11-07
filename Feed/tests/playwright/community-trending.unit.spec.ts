import { expect, test } from '@playwright/test';
import { communityPostTrendScore } from '../../src/lib/community-trending';

test('newer posts rank higher when their net votes are equal', () => {
	const now = Date.parse('2026-11-07T12:00:00.000Z');
	const recent = communityPostTrendScore(12, 2, '2026-11-07T11:00:00.000Z', now);
	const older = communityPostTrendScore(12, 2, '2026-11-04T12:00:00.000Z', now);

	expect(recent).toBeGreaterThan(older);
});

test('net downvotes lower a post trend score', () => {
	const now = Date.parse('2026-11-07T12:00:00.000Z');
	const positive = communityPostTrendScore(8, 1, '2026-11-07T11:00:00.000Z', now);
	const negative = communityPostTrendScore(1, 8, '2026-11-07T11:00:00.000Z', now);

	expect(positive).toBeGreaterThan(negative);
});