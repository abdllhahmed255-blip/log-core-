import { test, expect } from '@playwright/test';
import { APP_PAGES, collectPageErrors, expectNoPageErrors } from '../support/pages.js';

test.describe('UI and navigation', () => {
  test.beforeEach(async ({ page }) => {
    // The app boots as a signed-in analyst, so protected pages are reachable.
    await page.goto('/');
  });

  test('public and console pages render their main heading', async ({ page }) => {
    const errors = collectPageErrors(page);

    for (const entry of APP_PAGES) {
      await page.goto(entry.path);
      await expect(page).toHaveURL(new RegExp(`${entry.path === '/' ? '/$' : entry.path}$`));
      await expect(page.getByRole('heading', { name: entry.heading })).toBeVisible();
      await expect(page.locator('header')).toBeVisible();
      await expect(page.locator('aside')).toBeVisible();
    }

    await page.goto('/profile');
    await expect(page.getByRole('heading', { name: /Analyst Profile & Security Credentials/ })).toBeVisible();

    await page.goto('/devices/1');
    await expect(page.getByRole('heading', { name: 'FW-EDGE-01', exact: true })).toBeVisible();
    await expect(page.getByText('fortigate-60f.corp.internal')).toBeVisible();

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /logcore/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /sign in to console/i })).toBeVisible();

    await page.goto('/forgot-password');
    await expect(page.getByRole('heading', { name: 'Reset Account Access' })).toBeVisible();

    await expectNoPageErrors(errors);
  });

  test('sidebar links open the matching page', async ({ page }) => {
    for (const entry of APP_PAGES) {
      await page.getByRole('link', { name: entry.label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${entry.path === '/' ? '/$' : entry.path}$`));
      await expect(page.getByRole('heading', { name: entry.heading })).toBeVisible();
    }
  });

  test('login links, profile menu, notifications, and search navigate correctly', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('link', { name: /forgot password/i }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);

    await page.getByRole('link', { name: /back to sign in/i }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto('/');
    await page.locator('header').getByTitle('System Settings').click();
    await expect(page).toHaveURL(/\/settings$/);

    await page.goto('/');
    await page.locator('header').getByRole('button').filter({ hasText: /Alex Rivera/ }).click();
    await page.getByRole('button', { name: /my profile/i }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText('alex.rivera@logcore.sec')).toBeVisible();

    await page.goto('/');
    await page.locator('header button').filter({ has: page.locator('svg') }).nth(1).click();
    await page.getByRole('button', { name: 'View All', exact: true }).click();
    await expect(page).toHaveURL(/\/alerts$/);

    await page.goto('/');
    const search = page.getByPlaceholder(/global search logs/i);
    await search.fill('10.0.0.1');
    await search.press('Enter');
    await expect(page).toHaveURL(/\/logs\?q=10\.0\.0\.1$/);
    await expect(page.getByRole('heading', { name: /SIEM Log Analysis & Search Engine/ })).toBeVisible();
  });

  test('an unknown path falls back to the dashboard', async ({ page }) => {
    await page.goto('/this-route-does-not-exist');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: /SOC Security Dashboard/ })).toBeVisible();
  });

  test('device card opens the detail page and the back control returns to the list', async ({ page }) => {
    await page.goto('/devices');
    await page.getByRole('heading', { name: 'FW-EDGE-01', level: 3 }).click();
    await expect(page).toHaveURL(/\/devices\/1$/);
    await expect(page.getByRole('heading', { name: 'FW-EDGE-01', level: 1 })).toBeVisible();

    await page.locator('main').getByRole('button').first().click();
    await expect(page).toHaveURL(/\/devices$/);
  });
});
