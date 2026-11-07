import { defineConfig } from '@playwright/test';

export default defineConfig({
	testDir: './tests/playwright',
	testMatch: '**/*.unit.spec.ts',
	timeout: 10_000,
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	reporter: 'list',
	outputDir: 'test-results/unit'
});