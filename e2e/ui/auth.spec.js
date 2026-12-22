import { test, expect } from '@playwright/test';
import { labeledControl, profileButton, signIn, signOut } from '../support/pages.js';

test.describe('Authentication and accounts', () => {
  test('signs in with the prefilled analyst credentials', async ({ page }) => {
    await page.goto('/login');
    await expect(labeledControl(page, 'Work Email Address')).toHaveValue('alex.rivera@logcore.sec');

    await page.getByRole('button', { name: /sign in to console/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { name: /SOC Security Dashboard/ })).toBeVisible();
    await expect(profileButton(page)).toContainText('Alex Rivera');
  });

  test('signs in with the demo SOC analyst shortcut', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /demo soc analyst credentials/i }).click();
    await expect(labeledControl(page, 'Work Email Address')).toHaveValue('sarah.chen@logcore.sec');
    await expect(labeledControl(page, 'Password')).toHaveValue('CyberAnalyst2026!');

    await page.getByRole('button', { name: /sign in to console/i }).click();
    await expect(page).toHaveURL(/\/$/);

    await profileButton(page).click();
    await expect(page.getByText('sarah.chen@logcore.sec')).toBeVisible();
  });

  test('signs in with a typed email and password', async ({ page }) => {
    await signIn(page, 'jordan.hale@logcore.sec', 'ValidPassword!2026');
    await profileButton(page).click();
    await expect(page.getByText('jordan.hale@logcore.sec')).toBeVisible();
  });

  test('keeps the user on login when the email or password is blank', async ({ page }) => {
    await page.goto('/login');
    const email = labeledControl(page, 'Work Email Address');
    const password = labeledControl(page, 'Password');

    await email.fill('');
    await password.fill('');
    await page.getByRole('button', { name: /sign in to console/i }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect.poll(() => email.evaluate((input) => input.validationMessage)).not.toBe('');
  });

  test('rejects an email that is not a valid address', async ({ page }) => {
    await page.goto('/login');
    const email = labeledControl(page, 'Work Email Address');
    await email.fill('not-an-email');
    await labeledControl(page, 'Password').fill('some-password');
    await page.getByRole('button', { name: /sign in to console/i }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect.poll(() => email.evaluate((input) => input.validity.typeMismatch)).toBe(true);
  });

  test('shows the application error when both fields are submitted empty', async ({ page }) => {
    // HTML5 blocks an empty submit. Turning validation off reaches the handler message.
    await page.goto('/login');
    await page.locator('form').evaluate((form) => {
      form.noValidate = true;
    });
    await labeledControl(page, 'Work Email Address').fill('');
    await labeledControl(page, 'Password').fill('');
    await page.getByRole('button', { name: /sign in to console/i }).click();

    await expect(page.getByText('Please provide valid credentials.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('there is no public sign-up page; unknown account routes do not open a register form', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('link', { name: /sign up|register|create account/i })).toHaveCount(0);

    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /create account|sign up/i })).toHaveCount(0);
  });

  test('sign-out clears the session and returns to login', async ({ page }) => {
    await signIn(page, 'alex.rivera@logcore.sec', 'console-password');
    await signOut(page);

    const token = await page.evaluate(() => localStorage.getItem('logcore_auth_token'));
    expect(token).toBeNull();
    await expect(page.getByRole('button', { name: /sign in to console/i })).toBeVisible();
  });

  test('the in-memory session blocks a protected page after sign-out', async ({ page }) => {
    await page.goto('/devices');
    await expect(page.getByRole('heading', { name: /Infrastructure Device Management/ })).toBeVisible();

    await signOut(page);
    // History navigation stays inside the same React tree, so logout state is still active.
    await page.goBack();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: /Infrastructure Device Management/ })).toHaveCount(0);
  });

  test('a fresh visit without a token is sent to login', async ({ page }) => {
    // Known defect: useAuth sets isAuthenticated to true even when no token exists.
    // This assertion is the contract. Remove test.fail once the initializer reads the token.
    test.fail(true, 'useAuth initializes every visitor as authenticated');

    await page.addInitScript(() => localStorage.clear());
    await page.goto('/users');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: /User & Access Control Management/ })).toHaveCount(0);
  });
});
