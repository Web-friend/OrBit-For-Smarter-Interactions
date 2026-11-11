export type LayaModerationResult = {
	flags: Array<'guidelines' | 'spam' | 'toxicity'>;
	confidence: number;
	scores: { guidelines: number; spam: number; toxicity: number };
	modelVersion: string;
};

const MAX_TITLE_LENGTH = 500;
const MAX_CONTENT_LENGTH = 10_000;
const MAX_RULES_LENGTH = 4_000;
const REQUEST_TIMEOUT_MS = 45_000;

function isProbability(value: unknown): value is number {
	return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;
}

export function parseLayaModerationResult(value: unknown): LayaModerationResult {
	if (typeof value !== 'object' || value === null) throw new Error('Invalid Laya response.');
	const response = value as Record<string, unknown>;
	const scores = response.scores;
	if (
		!Array.isArray(response.flags) ||
		!response.flags.every((flag) => flag === 'guidelines' || flag === 'spam' || flag === 'toxicity') ||
		!isProbability(response.confidence) ||
		typeof scores !== 'object' ||
		scores === null ||
		!isProbability((scores as Record<string, unknown>).guidelines) ||
		!isProbability((scores as Record<string, unknown>).spam) ||
		!isProbability((scores as Record<string, unknown>).toxicity) ||
		typeof response.model_version !== 'string' ||
		response.model_version.length === 0 ||
		response.model_version.length > 100
	) {
		throw new Error('Invalid Laya response.');
	}

	return {
		flags: [...new Set(response.flags as Array<'guidelines' | 'spam' | 'toxicity'>)],
		confidence: response.confidence,
		scores: {
			guidelines: (scores as Record<string, number>).guidelines,
			spam: (scores as Record<string, number>).spam,
			toxicity: (scores as Record<string, number>).toxicity
		},
		modelVersion: response.model_version
	};
}

export async function evaluateCommunityContent(input: {
	title: string;
	content: string;
	rules: string;
}): Promise<LayaModerationResult> {
	if (
		input.title.length > MAX_TITLE_LENGTH ||
		input.content.length > MAX_CONTENT_LENGTH ||
		input.rules.length > MAX_RULES_LENGTH
	) {
		throw new Error('Moderation input exceeds the accepted size.');
	}

	const baseUrl = process.env.LAYA_SERVICE_URL?.trim();
	if (!baseUrl) throw new Error('LAYA_SERVICE_URL is not configured.');

	let endpoint: URL;
	try {
		endpoint = new URL('/v1/moderate', baseUrl);
	} catch {
		throw new Error('LAYA_SERVICE_URL is invalid.');
	}
	if (endpoint.protocol !== 'http:' && endpoint.protocol !== 'https:') {
		throw new Error('LAYA_SERVICE_URL must use HTTP or HTTPS.');
	}

	const headers = new Headers({ 'content-type': 'application/json' });
	const apiKey = process.env.LAYA_API_KEY?.trim();
	if (apiKey) headers.set('authorization', `Bearer ${apiKey}`);

	const response = await fetch(endpoint, {
		method: 'POST',
		headers,
		body: JSON.stringify(input),
		signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
	});
	if (!response.ok) throw new Error(`Laya returned HTTP ${response.status}.`);
	return parseLayaModerationResult(await response.json());
}

export const evaluateCommunityPost = evaluateCommunityContent;
