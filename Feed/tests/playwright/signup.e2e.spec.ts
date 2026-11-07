import { expect, test } from '@playwright/test';

test('signup wizard validates and advances without creating an account', async ({ page }) => {
	await page.goto('/sign-up');
	await expect(page.getByRole('heading', { name: 'Make it yours' })).toBeVisible();

	await page.getByLabel('Username').fill('playwright-user');
	await page.getByLabel('Email').fill('playwright@example.test');
	await page.getByLabel('Password').fill('StrongPass!123');
	await page.getByLabel('What brings you here?').selectOption('personal');
	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(page.getByRole('alert')).toHaveText('Please accept the terms to continue.');

	await page.getByRole('checkbox', { name: 'I agree to the terms of use.' }).check();
	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(page.getByRole('heading', { name: 'Pick your skills' })).toBeVisible();

	await page.getByRole('button', { name: 'Continue' }).click();
	await expect(page.getByText('Select at least one skill to continue.')).toBeVisible();
	await page.getByRole('button', { name: 'Development' }).click();
	await page
		.getByLabel('Describe yourself')
		.fill(Array.from({ length: 100 }, (_, index) => `word${index}`).join(' '));
	await page.getByRole('button', { name: 'Continue' }).click();

	await expect(page.getByRole('heading', { name: 'Choose your membership' })).toBeVisible();
	await page.getByRole('button', { name: /Basic/ }).click();
	await expect(page.getByRole('button', { name: 'Finish setup' })).toBeEnabled();
});