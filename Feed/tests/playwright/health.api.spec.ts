import { expect, test } from '@playwright/test';

test('liveness endpoint reports the HTTP process is up', async ({ request }) => {
	const response = await request.get('/healthz');

	expect(response.status()).toBe(200);
	expect(response.headers()['cache-control']).toBe('no-store');
	await expect(response).toBeOK();
	await expect(response.json()).resolves.toEqual({ status: 'ok' });
});