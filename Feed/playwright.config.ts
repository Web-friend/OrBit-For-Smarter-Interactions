import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4173';
const isCI = Boolean(process.env.CI);

export default defineConfig({
	testDir: './tests/playwright',
	timeout: 30_000,
	expect: { timeout: 5_000 },
	fullyParallel: true,
	forbidOnly: isCI,
	retries: isCI ? 1 : 0,
	reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
	outputDir: 'test-results',
	use: {
		baseURL,
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure'
	},
	projects: [
		{
			name: 'api',
			testMatch: '**/*.api.spec.ts'
		},
		{
			name: 'chromium',
			testMatch: '**/*.e2e.spec.ts',
			use: { ...devices['Desktop Chrome'] }
		}
	],
	webServer: {
		command: 'bun run dev --mode test --host 127.0.0.1 --port 4173 --strictPort',
		url: `${baseURL}/healthz`,
		reuseExistingServer: false,
		timeout: 120_000,
		env: {
			DATABASE_URL: 'postgresql://playwright:playwright@127.0.0.1:5432/playwright',
			ORIGIN: baseURL,
			PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
			PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_playwright_test',
			PUBLIC_TURNSTILE_SITE_KEY: '',
			SESSION_PASSWORD: 'playwright-session-secret-that-is-never-reused-12345',
			TURNSTILE_SECRET_KEY: '',
			VALKEY_URL: 'redis://127.0.0.1:6379'
		}
	}
});