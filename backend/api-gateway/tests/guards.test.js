import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { Asset } from '../src/models/Asset.js';
import { hostOf } from '../src/middleware/requestGuards.js';
import { TEST_PASSWORD, buildTestApp, signIn, startMemoryDb, stopMemoryDb } from './helpers/testApp.js';
import { PNG_BYTES } from './helpers/fixtures.js';

describe('Host validation and CSRF protection (H2)', () => {
  before(startMemoryDb);
  after(stopMemoryDb);

  it('rejects state-changing requests without the anti-CSRF header', async () => {
    const { app } = buildTestApp();
    const res = await request(app).post('/api/v1/auth/login').send({ email: 'x@lab.test', password: TEST_PASSWORD });
    assert.equal(res.status, 403);
    assert.equal(res.body.error.code, 'FORBIDDEN');
  });

  it('blocks a cross-site multipart upload (a "simple" request) even with a valid session cookie', async () => {
    const { app, container } = buildTestApp();
    await container.services.storage.init();
    const agent = await signIn(app, 'victim@lab.test');
    const csrf = await request(app).post('/api/v1/assets')
      .set('Cookie', (await agent.post('/api/v1/auth/login').send({ email: 'victim@lab.test', password: TEST_PASSWORD }))
        .headers['set-cookie'][0].split(';')[0])
      .set('Origin', 'https://evil.test')
      .attach('images', PNG_BYTES, 'a.png');
    assert.equal(csrf.status, 403);
    assert.equal(await Asset.countDocuments(), 0, 'nothing was stored');
  });

  it('checks Origin on state-changing requests', async () => {
    const { app } = buildTestApp();
    const agent = await signIn(app, 'origin@lab.test');
    const post = (origin) => agent.post('/api/v1/experiments').set('Origin', origin).send({ name: 'x' });
    assert.equal((await post('https://evil.test')).status, 403);
    assert.equal((await post('null')).status, 403);
    assert.equal((await post('not a url')).status, 403);
    assert.equal((await post('http://localhost:5173')).status, 201, 'allowlisted origin');
    const sameHost = await agent.post('/api/v1/experiments').send({ name: 'y' });
    assert.equal(sameHost.status, 201, 'no Origin header (same-origin non-CORS) is allowed');
  });

  it('rejects requests whose Host is not allowlisted (DNS rebinding)', async () => {
    const { app } = buildTestApp({}, { allowedHosts: ['lab.example.org'] });
    const evil = await request(app).get('/api/v1/health/live').set('Host', 'rebind.evil.test');
    assert.equal(evil.status, 421);
    const spoof = await request(app).get('/api/v1/health/live').set('Host', 'rebind.evil.test').set('X-Forwarded-Host', 'lab.example.org');
    assert.equal(spoof.status, 421, 'X-Forwarded-Host cannot bypass the check');
    assert.equal((await request(app).get('/api/v1/health/live').set('Host', 'lab.example.org:8443')).status, 200);
  });

  it('parses Host headers safely', () => {
    assert.equal(hostOf('Lab.Example.org:8443'), 'lab.example.org');
    assert.equal(hostOf('[::1]:5000'), '[::1]');
    assert.equal(hostOf(undefined), '');
  });

  it('serves resources same-site only and advertises the CSRF header in CORS', async () => {
    const { app } = buildTestApp();
    const res = await request(app).get('/api/v1/health/live');
    assert.equal(res.headers['cross-origin-resource-policy'], 'same-site');
    const pre = await request(app).options('/api/v1/experiments')
      .set('Origin', 'http://localhost:5173').set('Access-Control-Request-Method', 'POST');
    assert.match(pre.headers['access-control-allow-headers'], /X-Requested-With/);
    assert.equal(pre.headers['access-control-allow-credentials'], 'true');
    const bad = await request(app).options('/api/v1/experiments')
      .set('Origin', 'https://evil.test').set('Access-Control-Request-Method', 'POST');
    assert.equal(bad.headers['access-control-allow-origin'], undefined);
  });
});
