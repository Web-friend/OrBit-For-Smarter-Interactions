// @ts-expect-error -- bun:test ships with the Bun runtime; @types/bun is not a dependency.
import { describe, expect, test } from 'bun:test';
import { isSupabaseApiKey, isSupabasePersonalAccessToken } from './supabase-key';

describe('isSupabaseApiKey', () => {
	test('accepts publishable, secret, and legacy JWT keys', () => {
		expect(isSupabaseApiKey('sb_publishable_abc123')).toBe(true);
		expect(isSupabaseApiKey('sb_secret_abc123')).toBe(true);
		expect(isSupabaseApiKey('eyJhbGciOiJIUzI1NiJ9.payload.signature')).toBe(true);
	});

	test('accepts surrounding whitespace', () => {
		expect(isSupabaseApiKey('  sb_secret_abc123  ')).toBe(true);
	});

	test('rejects personal access tokens', () => {
		expect(isSupabaseApiKey('sbp_fcdcfb1234')).toBe(false);
	});

	test('rejects empty and unrelated values', () => {
		expect(isSupabaseApiKey(undefined)).toBe(false);
		expect(isSupabaseApiKey(null)).toBe(false);
		expect(isSupabaseApiKey('')).toBe(false);
		expect(isSupabaseApiKey('   ')).toBe(false);
		expect(isSupabaseApiKey('not-a-key')).toBe(false);
	});
});

describe('isSupabasePersonalAccessToken', () => {
	test('detects the CLI token prefix', () => {
		expect(isSupabasePersonalAccessToken('sbp_fcdcfb1234')).toBe(true);
		expect(isSupabasePersonalAccessToken('  sbp_fcdcfb1234  ')).toBe(true);
	});

	test('does not flag project API keys', () => {
		expect(isSupabasePersonalAccessToken('sb_secret_abc123')).toBe(false);
		expect(isSupabasePersonalAccessToken('sb_publishable_abc123')).toBe(false);
		expect(isSupabasePersonalAccessToken(undefined)).toBe(false);
	});
});
