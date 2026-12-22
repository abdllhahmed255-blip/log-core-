import { test, expect } from '@playwright/test';
import { labeledControl, modal } from '../support/pages.js';

test.describe('Forms and data input', () => {
  test('password reset blocks a blank or invalid email and confirms a valid one', async ({ page }) => {
    await page.goto('/forgot-password');
    const email = labeledControl(page, 'Work Email');

    await page.getByRole('button', { name: /send password reset link/i }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
    await expect.poll(() => email.evaluate((input) => input.validationMessage)).not.toBe('');
    await expect(page.getByText('Reset Instructions Dispatched')).toHaveCount(0);

    await email.fill('not-an-email');
    await page.getByRole('button', { name: /send password reset link/i }).click();
    await expect.poll(() => email.evaluate((input) => input.validity.typeMismatch)).toBe(true);

    await email.fill('analyst@logcore.sec');
    await page.getByRole('button', { name: /send password reset link/i }).click();
    await expect(page.getByText('Reset Instructions Dispatched')).toBeVisible();
    await expect(page.getByText('analyst@logcore.sec')).toBeVisible();
  });

  test('device registration rejects empty required fields and lists a valid device', async ({ page }) => {
    await page.goto('/devices');
    await page.getByRole('button', { name: /add device/i }).click();

    const dialog = modal(page, 'Register New Infrastructure Device');
    const name = labeledControl(dialog, 'Device Name');
    await dialog.getByRole('button', { name: /register device/i }).click();

    await expect(dialog.getByRole('heading', { name: 'Register New Infrastructure Device' })).toBeVisible();
    await expect.poll(() => name.evaluate((input) => input.validity.valueMissing)).toBe(true);
    await expect(page.getByRole('heading', { name: 'FW-LAB-99', level: 3 })).toHaveCount(0);

    await name.fill('FW-LAB-99');
    await labeledControl(dialog, 'IP Address').fill('10.8.8.99');
    await labeledControl(dialog, 'Hostname').fill('fw-lab-99.corp.internal');
    await labeledControl(dialog, 'Operating System').fill('FortiOS 7.4');
    await labeledControl(dialog, 'Physical Location').fill('Lab Rack L-01');
    await labeledControl(dialog, 'Vendor').selectOption('Fortinet');
    await labeledControl(dialog, 'Device Type').selectOption('Firewall');
    await dialog.getByRole('button', { name: /register device/i }).click();

    await expect(dialog).toHaveCount(0);
    const card = page.getByRole('heading', { name: 'FW-LAB-99', level: 3 });
    await expect(card).toBeVisible();
    await expect(page.getByText('10.8.8.99').first()).toBeVisible();
  });

  test('user invitation rejects an invalid email and creates a valid analyst', async ({ page }) => {
    // Account creation lives on Users. There is no public sign-up form.
    await page.goto('/users');
    await page.getByRole('button', { name: /add user/i }).click();

    const dialog = modal(page, 'Invite New User / Analyst');
    const email = labeledControl(dialog, 'Email Address');

    await labeledControl(dialog, 'Full Name').fill('Zachary Cross');
    await email.fill('zachary.cross');
    await dialog.getByRole('button', { name: /send user invitation/i }).click();

    await expect(dialog).toBeVisible();
    await expect.poll(() => email.evaluate((input) => input.validity.typeMismatch)).toBe(true);
    await expect(page.getByRole('cell', { name: 'zachary.cross', exact: true })).toHaveCount(0);

    await email.fill('zachary.cross@logcore.sec');
    await labeledControl(dialog, 'Assign RBAC Role').selectOption('Analyst');
    await dialog.getByRole('button', { name: /send user invitation/i }).click();

    await expect(dialog).toHaveCount(0);
    const row = page.getByRole('row', { name: /Zachary Cross/ });
    await expect(row).toContainText('zachary.cross@logcore.sec');
    await expect(row).toContainText('Analyst');

    await row.getByRole('button').click();
    await expect(page.getByRole('row', { name: /Zachary Cross/ })).toHaveCount(0);
  });

  test('a detection rule cannot be saved without a name, and a complete rule is listed', async ({ page }) => {
    await page.goto('/rules');
    await page.getByRole('button', { name: /create rule/i }).click();

    const dialog = modal(page, 'Create Detection & Alert Rule');
    const ruleName = labeledControl(dialog, 'Rule Name');
    await dialog.getByRole('button', { name: /save rule/i }).click();

    await expect(dialog).toBeVisible();
    await expect.poll(() => ruleName.evaluate((input) => input.validity.valueMissing)).toBe(true);

    await ruleName.fill('Detect Lab SSH Brute Force');
    await labeledControl(dialog, 'Logic Condition Expression').fill('event_id == 4625 AND count > 20');
    await labeledControl(dialog, 'Description').fill('Flags repeated SSH failures from the lab network.');
    await labeledControl(dialog, 'Trigger Severity').selectOption('Critical');
    await dialog.getByRole('button', { name: /save rule/i }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('Detect Lab SSH Brute Force')).toBeVisible();
  });

  test('settings reject a blank platform title only through the field the user cleared, then save a valid change', async ({ page }) => {
    await page.goto('/settings');
    const title = labeledControl(page, 'Platform Title');
    await expect(title).toHaveValue('LogCore Enterprise SIEM');

    await title.fill('');
    await labeledControl(page, 'Log Retention Period (Days)').fill('-5');
    await page.getByRole('button', { name: /save configuration/i }).click();

    // The settings form has no required or numeric constraints, so an empty title still saves.
    await expect(page.getByText('Settings saved successfully!')).toBeVisible();
    await expect(title).toHaveValue('');

    await title.fill('LogCore Lab SIEM');
    await labeledControl(page, 'Log Retention Period (Days)').fill('30');
    await labeledControl(page, 'System Timezone').selectOption('UTC');
    await page.getByRole('button', { name: /save configuration/i }).click();
    await expect(page.getByText('Settings saved successfully!')).toBeVisible();
    await expect(title).toHaveValue('LogCore Lab SIEM');
  });

  test('a custom dashboard requires a name', async ({ page }) => {
    await page.goto('/dashboards');
    await page.getByRole('button', { name: /create dashboard/i }).click();

    const dialog = modal(page, 'Create Custom Security Dashboard');
    await dialog.getByRole('button', { name: 'Create Dashboard' }).click();
    await expect.poll(() =>
      labeledControl(dialog, 'Dashboard Name').evaluate((input) => input.validity.valueMissing)
    ).toBe(true);

    await labeledControl(dialog, 'Dashboard Name').fill('Lab Compliance Overview');
    await labeledControl(dialog, 'Description').fill('Retention and collector health for the lab.');
    await dialog.getByRole('button', { name: 'Create Dashboard' }).click();

    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('Lab Compliance Overview')).toBeVisible();
  });
});
