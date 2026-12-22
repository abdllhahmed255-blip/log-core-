import { test, expect } from '@playwright/test';

/**
 * Backend contract for the LogCore API.
 *
 * Smoke checks hit routes Laravel already serves (`/` and `/up`).
 * Resource checks are the GET, POST, PUT, and DELETE contract the console
 * expects. They skip while `routes/api.php` is not registered, because those
 * URLs currently 404 before a controller can return 200, 201, 400, or 401.
 */

const RESOURCES = [
  { name: 'devices', path: '/api/devices' },
  { name: 'alerts', path: '/api/alerts' },
  { name: 'rules', path: '/api/rules' },
  { name: 'logs', path: '/api/logs' },
  { name: 'log sources', path: '/api/log-sources' },
  { name: 'collectors', path: '/api/collectors' },
];

async function skipUntilApiIsMounted(request) {
  const probe = await request.get('/api/devices');
  test.skip(
    probe.status() === 404,
    'API routes are not mounted. Add routes/api.php and register it in bootstrap/app.php.'
  );
}

test.describe('Laravel smoke', () => {
  test('health endpoint returns 200', async ({ request }) => {
    const response = await request.get('/up');
    expect(response.status()).toBe(200);
  });

  test('web root returns 200', async ({ request }) => {
    const response = await request.get('/');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/html');
  });

  test('an unknown API path returns 404', async ({ request }) => {
    const response = await request.get('/api/does-not-exist');
    expect(response.status()).toBe(404);
  });
});

for (const resource of RESOURCES) {
  test.describe(`${resource.name} API`, () => {
    test.beforeEach(async ({ request }) => {
      await skipUntilApiIsMounted(request);
    });

    test('GET collection returns 200', async ({ request }) => {
      const response = await request.get(resource.path, {
        headers: { Authorization: 'Bearer e2e-token', Accept: 'application/json' },
      });
      expect(response.status()).toBe(200);
      const body = await response.json();
      expect(body).toBeTruthy();
    });

    test('GET without a bearer token returns 401', async ({ request }) => {
      const response = await request.get(resource.path, {
        headers: { Accept: 'application/json' },
      });
      expect(response.status()).toBe(401);
    });

    test('POST with an empty body returns 400 or 422', async ({ request }) => {
      const response = await request.post(resource.path, {
        headers: { Authorization: 'Bearer e2e-token', Accept: 'application/json' },
        data: {},
      });
      expect([400, 422]).toContain(response.status());
    });

    test('POST, PUT, and DELETE complete a record lifecycle', async ({ request }) => {
      const headers = { Authorization: 'Bearer e2e-token', Accept: 'application/json' };
      const created = await request.post(resource.path, {
        headers,
        data: {
          name: `E2E ${resource.name}`,
          email: 'e2e@logcore.sec',
          ip: '10.50.0.20',
          hostname: 'e2e.corp.internal',
          severity: 'High',
          status: 'Online',
        },
      });
      expect(created.status()).toBe(201);

      const createdBody = await created.json();
      const id = createdBody.id ?? createdBody.data?.id;
      expect(id, 'created record id').toBeTruthy();

      const updated = await request.put(`${resource.path}/${id}`, {
        headers,
        data: { name: `E2E ${resource.name} updated` },
      });
      expect(updated.status()).toBe(200);

      const removed = await request.delete(`${resource.path}/${id}`, { headers });
      expect([200, 204]).toContain(removed.status());

      const missing = await request.get(`${resource.path}/${id}`, { headers });
      expect(missing.status()).toBe(404);
    });
  });
}
