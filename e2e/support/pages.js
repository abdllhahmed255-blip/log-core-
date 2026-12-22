import { expect } from '@playwright/test';

/** Sidebar destinations and the heading each page must render. */
export const APP_PAGES = [
  { label: 'Dashboard', path: '/', heading: /SOC Security Dashboard/ },
  { label: 'Logs', path: '/logs', heading: /SIEM Log Analysis & Search Engine/ },
  { label: 'Devices', path: '/devices', heading: /Infrastructure Device Management/ },
  { label: 'Alerts', path: '/alerts', heading: /Security Alerts & Incident Center/ },
  { label: 'Rules', path: '/rules', heading: /SIEM Detection & Correlation Rules/ },
  { label: 'Collectors', path: '/collectors', heading: /Telemetry Collector Nodes/ },
  { label: 'Log Sources', path: '/log-sources', heading: /Log Sources & Collection Pipeline/ },
  { label: 'Dashboards', path: '/dashboards', heading: /Custom SOC Dashboards/ },
  { label: 'Reports', path: '/reports', heading: /Compliance & SIEM Security Reports/ },
  { label: 'Users', path: '/users', heading: /User & Access Control Management/ },
  { label: 'Settings', path: '/settings', heading: /Platform Settings & Configuration/ },
];

/** Record uncaught page exceptions so a blank render still fails the test. */
export function collectPageErrors(page) {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

export async function expectNoPageErrors(errors) {
  expect(errors, 'uncaught browser exceptions').toEqual([]);
}

/** Open the avatar menu. The name is hidden below the `sm` breakpoint, so match the avatar too. */
export function profileButton(page) {
  return page.locator('header').getByRole('button').filter({ hasText: /Alex Rivera|Sarah Chen|^AR$|^SC$/ });
}

/**
 * Sign in through the real login form.
 * The console accepts any non-empty email and password; there is no server check yet.
 */
export async function signIn(page, email, password) {
  await page.goto('/login');
  await labeledControl(page, 'Work Email Address').fill(email);
  await labeledControl(page, 'Password').fill(password);
  await page.getByRole('button', { name: /sign in to console/i }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { name: /SOC Security Dashboard/ })).toBeVisible();
}

/** Sign out from the profile menu and wait until the login screen is shown. */
export async function signOut(page) {
  await profileButton(page).click();
  await page.getByRole('button', { name: /sign out/i }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: /logcore/i })).toBeVisible();
}

/** The modal is not a dialog element, so scope it by its heading. */
export function modal(page, title) {
  return page.locator('.fixed.inset-0').filter({
    has: page.getByRole('heading', { name: title }),
  });
}

/**
 * The forms use a label beside the control, without htmlFor.
 * Take the next input, select, or textarea after that label.
 */
export function labeledControl(scope, labelText) {
  const pattern = new RegExp(`^${labelText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\*?$`);
  return scope
    .locator('label')
    .filter({ hasText: pattern })
    .first()
    .locator('xpath=following::*[self::input or self::select or self::textarea][1]');
}
