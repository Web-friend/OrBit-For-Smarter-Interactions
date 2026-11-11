// @ts-expect-error -- bun:test ships with the Bun runtime; @types/bun is not a dependency.
import { describe, expect, test } from 'bun:test';
import { parseLayaModerationResult } from './laya-moderator';

describe('parseLayaModerationResult', () => {
	test('accepts independent category scores with no flags', () => {
		expect(
			parseLayaModerationResult({
				flags: [],
				confidence: 0.8,
				scores: { guidelines: 0.1, spam: 0.2, toxicity: 0.3 },
				model_version: 'laya-english-test'
			})
		).toEqual({
			flags: [],
			confidence: 0.8,
			scores: { guidelines: 0.1, spam: 0.2, toxicity: 0.3 },
			modelVersion: 'laya-english-test'
		});
	});

	test('accepts multiple moderation flags', () => {
		const result = parseLayaModerationResult({
			flags: ['spam', 'toxicity'],
			confidence: 0.91,
			scores: { guidelines: 0.12, spam: 0.91, toxicity: 0.76 },
			model_version: 'laya-english-test'
		});
		expect(result.flags).toEqual(['spam', 'toxicity']);
		expect(result.scores.toxicity).toBe(0.76);
	});

	test('rejects unknown flags and malformed probabilities', () => {
		expect(() =>
			parseLayaModerationResult({
				flags: ['unknown'],
				confidence: 0.8,
				scores: { guidelines: 0.1, spam: 0.2, toxicity: 0.3 },
				model_version: 'laya-english-test'
			})
		).toThrow('Invalid Laya response.');

		expect(() =>
			parseLayaModerationResult({
				flags: ['guidelines'],
				confidence: 1.4,
				scores: { guidelines: 0.7, spam: 0.2, toxicity: 0.3 },
				model_version: 'laya-english-test'
			})
		).toThrow('Invalid Laya response.');
	});
});
