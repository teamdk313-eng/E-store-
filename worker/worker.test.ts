import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './index';

const mockEnv = {
  ADMIN_PASSCODE: 'test-only-runtime-passcode',
  ADMIN_TOKEN_SECRET: 'test-only-signing-secret',
  ASSETS: {
    fetch: async (req: Request) => new Response(`ASSET:${new URL(req.url).pathname}`, { status: 200 }),
  },
};

test('Worker routes /api/health and delegates static/SPA routes to ASSETS', async () => {
  const healthRes = await worker.fetch(new Request('https://example.com/api/health'), mockEnv);
  assert.equal(healthRes.status, 200);
  const healthJson = (await healthRes.json()) as { ok: boolean; service: string };
  assert.equal(healthJson.ok, true);
  assert.equal(healthJson.service, 'winterwear-pk-worker');

  const spaRes = await worker.fetch(new Request('https://example.com/product/ww-prod-1'), mockEnv);
  assert.equal(spaRes.status, 200);
  assert.equal(await spaRes.text(), 'ASSET:/product/ww-prod-1');
});

test('Worker blocks unauthenticated /api/admin/orders and verifies HMAC admin tokens', async () => {
  const unauthRes = await worker.fetch(new Request('https://example.com/api/admin/orders'), mockEnv);
  assert.equal(unauthRes.status, 401);

  const loginRes = await worker.fetch(
    new Request('https://example.com/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@winterwear.pk',
        password: mockEnv.ADMIN_PASSCODE,
      }),
    }),
    mockEnv,
  );
  assert.equal(loginRes.status, 200);
  const loginJson = (await loginRes.json()) as { token: string; email: string };
  assert.ok(loginJson.token);

  const sessionRes = await worker.fetch(
    new Request('https://example.com/api/admin/session', {
      headers: { Authorization: `Bearer ${loginJson.token}` },
    }),
    mockEnv,
  );
  assert.equal(sessionRes.status, 200);
  const sessionJson = (await sessionRes.json()) as { authenticated: boolean; email: string };
  assert.equal(sessionJson.authenticated, true);
  assert.equal(sessionJson.email, 'admin@winterwear.pk');

  const unauthProfileRes = await worker.fetch(new Request('https://example.com/api/admin/profile'), mockEnv);
  assert.equal(unauthProfileRes.status, 401);

  const authProfileRes = await worker.fetch(
    new Request('https://example.com/api/admin/profile', {
      headers: { Authorization: `Bearer ${loginJson.token}` },
    }),
    mockEnv,
  );
  assert.equal(authProfileRes.status, 200);
});
