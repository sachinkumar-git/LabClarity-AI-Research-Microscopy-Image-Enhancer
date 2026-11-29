import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { rm } from 'node:fs/promises';
import { withMongoCredentials } from '../src/config/env.js';
import { toAppError } from '../src/services/aiClientService.js';
import { parseCookies, serializeSessionCookie } from '../src/utils/cookies.js';
import { hashPassword, passwordProblem, verifyPassword } from '../src/utils/password.js';
import { buildTestApp, signIn, startMemoryDb, stopMemoryDb } from './helpers/testApp.js';
import { PNG_BYTES } from './helpers/fixtures.js';

const aiResponse = (status, code, message) =>
  new Response(JSON.stringify({ success: false, error: { code, message } }), { status, headers: { 'Content-Type': 'application/json' } });

describe('AI error masking (L1)', () => {
  it('never forwards raw AI-service text to clients', async () => {
    const leaky = "Invalid pipeline: steps.0.model: pattern mismatch; weights '/app/weights/x.pth' 4096x4096";
    const rejected = await toAppError(aiResponse(400, 'VALIDATION_ERROR', leaky));
    assert.equal(rejected.status, 422);
    assert.equal(rejected.message, 'The processing request was rejected as invalid');
    const crash = await toAppError(aiResponse(500, 'INFERENCE_FAILED', 'CUDA error at /opt/torch/x.cu:12'));
    assert.equal(crash.message, 'AI processing failed');
    const unknown = await toAppError(new Response('<html>proxy</html>', { status: 413 }));
    assert.equal(unknown.message, 'The AI service rejected the input');
    assert.equal((await toAppError(aiResponse(422, 'MODEL_UNAVAILABLE', 'x'))).code, 'MODEL_UNAVAILABLE');
  });
});

describe('Input type confusion (L3)', () => {
  let app;
  let agent;
  let container;
  before(async () => {
    await startMemoryDb();
    ({ app, container } = buildTestApp());
    await container.services.storage.init();
    agent = await signIn(app, 'types@lab.test');
  });
  after(async () => {
    await stopMemoryDb();
    await rm(container.services.storage.root, { recursive: true, force: true });
  });

  it('rejects repeated (array) parameters instead of coercing them', async () => {
    const id = '3f2b8c1e-1a2b-4c3d-8e9f-0a1b2c3d4e5f';
    assert.equal((await agent.get(`/api/v1/assets?experimentId=${id}&experimentId=${id}`)).status, 400);
    assert.equal((await agent.get('/api/v1/jobs?model=bicubic&model=bicubic')).status, 400);
    assert.equal((await agent.get('/api/v1/jobs?limit=5&limit=5')).status, 400);
    const upload = await agent.post('/api/v1/assets').field('experimentId', id).field('experimentId', id).attach('images', PNG_BYTES, 'a.png');
    assert.equal(upload.status, 400);
    const legacy = await agent.post('/api/v1/images').field('model', 'bicubic').field('scale', '2').field('scale', '2')
      .attach('image', PNG_BYTES, 'a.png');
    assert.equal(legacy.status, 400);
  });
});

describe('Security utilities', () => {
  it('hashes passwords with scrypt and verifies them in constant time', async () => {
    const hash = await hashPassword('correct horse battery staple');
    assert.notEqual(hash, await hashPassword('correct horse battery staple'), 'salted');
    assert.equal(await verifyPassword('correct horse battery staple', hash), true);
    assert.equal(await verifyPassword('correct horse battery stapl3', hash), false);
    assert.equal(await verifyPassword('anything', 'garbage'), false);
    assert.equal(passwordProblem('a'.repeat(129)), 'password must be at most 128 characters');
  });

  it('parses cookies defensively and serialises hardened session cookies', () => {
    assert.deepEqual(parseCookies('a=1; b=%E0%A4%A; a=2'), { a: '1' });
    assert.deepEqual(parseCookies(undefined), {});
    assert.equal(serializeSessionCookie('s', 'v', { secure: true, maxAgeSeconds: 60 }),
      's=v; Path=/; HttpOnly; SameSite=Strict; Max-Age=60; Secure');
  });

  it('percent-encodes MongoDB credentials', () => {
    const uri = withMongoCredentials('mongodb://mongo:27017/labclarity?authSource=labclarity', 'app', 'p@ss:/word');
    assert.equal(uri, 'mongodb://app:p%40ss%3A%2Fword@mongo:27017/labclarity?authSource=labclarity');
  });

  it('refuses insecure production configuration at startup', () => {
    const run = (env) => spawnSync(process.execPath, ['-e', "import('./src/config/env.js')"], {
      env: { PATH: process.env.PATH, NODE_ENV: 'production', MONGODB_URI: 'mongodb://mongo/db', ...env }, encoding: 'utf8',
    });
    const res = run({ AI_SERVICE_TOKEN: 'short' });
    assert.notEqual(res.status, 0);
    for (const needle of ['AI_SERVICE_TOKEN', 'ALLOWED_HOSTS', 'MONGODB_URI must authenticate']) assert.match(res.stderr, new RegExp(needle));
    const ok = run({ AI_SERVICE_TOKEN: 'x'.repeat(40), ALLOWED_HOSTS: 'lab.example.org', MONGODB_USERNAME: 'app', MONGODB_PASSWORD: 'pw' });
    assert.equal(ok.status, 0, ok.stderr);
    const insecureCookie = run({ AI_SERVICE_TOKEN: 'x'.repeat(40), ALLOWED_HOSTS: 'h', MONGODB_USERNAME: 'a', COOKIE_SECURE: 'false' });
    assert.match(insecureCookie.stderr, /COOKIE_SECURE/);
  });
});
