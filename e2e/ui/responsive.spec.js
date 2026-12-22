import { test, expect } from '@playwright/test';
import { labeledControl } from '../support/pages.js';

/**
 * The same console flows at three widths.
 * Tailwind breakpoints used by the shell: sm 640px, md 768px.
 */
const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'desktop', width: 1440, height: 900 },
];

for (const viewport of VIEWPORTS) {
  test.describe(`responsive layout: ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test('login controls stay usable', async ({ page }) => {
      await page.goto('/login');
      await expect(page.getByRole('heading', { name: /logcore/i })).toBeVisible();

      const email = labeledControl(page, 'Work Email Address');
      const password = labeledControl(page, 'Password');
      const submit = page.getByRole('button', { name: /sign in to console/i });

      await expect(email).toBeVisible();
      await expect(password).toBeVisible();
      await expect(submit).toBeVisible();

      const box = await submit.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThan(120);
      expect(box?.x ?? -1).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(viewport.width + 1);

      await email.fill(`soc.${viewport.name}@logcore.sec`);
      await password.fill('Responsive!2026');
      await submit.click();
      await expect(page.getByRole('heading', { name: /SOC Security Dashboard/ })).toBeVisible();
    });

    test('shell chrome matches the breakpoint', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('heading', { name: /SOC Security Dashboard/ })).toBeVisible();
      await expect(page.getByPlaceholder(/global search logs/i)).toBeVisible();
      await expect(page.locator('aside').getByRole('link', { name: 'Logs', exact: true })).toBeVisible();

      const status = page.getByText(/System Normal/);
      if (viewport.width < 768) {
        await expect(status).toBeHidden();
      } else {
        await expect(status).toBeVisible();
      }

      const analystName = page.locator('header').getByText('Alex Rivera');
      if (viewport.width < 640) {
        await expect(analystName).toBeHidden();
      } else {
        await expect(analystName).toBeVisible();
      }
    });

    test('a form modal can be completed', async ({ page }) => {
      await page.goto('/devices');
      await page.getByRole('button', { name: /add device/i }).click();

      const dialog = page.locator('.fixed.inset-0').filter({
        has: page.getByRole('heading', { name: 'Register New Infrastructure Device' }),
      });
      await expect(labeledControl(dialog, 'Device Name')).toBeVisible();

      const nameBox = await labeledControl(dialog, 'Device Name').boundingBox();
      expect(nameBox?.width ?? 0).toBeGreaterThan(80);
      expect((nameBox?.x ?? 0) + (nameBox?.width ?? 0)).toBeLessThanOrEqual(viewport.width + 1);

      await labeledControl(dialog, 'Device Name').fill(`EDGE-${viewport.name}`);
      await labeledControl(dialog, 'IP Address').fill('10.9.0.15');
      await dialog.getByRole('button', { name: /register device/i }).click();
      await expect(page.getByRole('heading', { name: `EDGE-${viewport.name}`, level: 3 })).toBeVisible();
    });

    test('sidebar navigation still reaches a secondary page', async ({ page }) => {
      await page.goto('/');
      await page.locator('aside').getByRole('link', { name: 'Alerts', exact: true }).click();
      await expect(page).toHaveURL(/\/alerts$/);
      await expect(page.getByRole('heading', { name: /Security Alerts & Incident Center/ })).toBeVisible();

      await page.locator('aside').getByRole('link', { name: 'Reports', exact: true }).click();
      await expect(page).toHaveURL(/\/reports$/);
      await expect(page.getByRole('heading', { name: /Compliance & SIEM Security Reports/ })).toBeVisible();
    });
  });
}
