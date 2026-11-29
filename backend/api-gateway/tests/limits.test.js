import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { rm } from 'node:fs/promises';
import express from 'express';
import request from 'supertest';
import { Job } from '../src/models/Job.js';
import { createConcurrencyGate } from '../src/middleware/concurrency.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { CSRF_HEADERS, buildTestApp, clearDb, signIn, startMemoryDb, stopMemoryDb } from './helpers/testApp.js';
import { PNG_BYTES } from './helpers/fixtures.js';

const SR = { op: 'super_resolution', model: 'bicubic', scale: 2 };
const noop = () => {}; // keep jobs queued: nothing processes them

describe('Resource limits (M1)', () => {
  const roots = [];
  before(startMemoryDb);
  beforeEach(clearDb);
  after(async () => {
    await stopMemoryDb();
    for (const root of new Set(roots)) await rm(root, { recursive: true, force: true });
  });

  async function setup(configPatch, overrides = {}) {
    const { app, container } = buildTestApp({ onJobCreated: noop, ...overrides }, configPatch);
    await container.services.storage.init();
    roots.push(container.services.storage.root);
    const agent = await signIn(app, `user${roots.length}@lab.test`);
    const [asset] = (await agent.post('/api/v1/assets').attach('images', PNG_BYTES, 'a.png')).body.data;
    return { app, container, agent, asset };
  }

  it('enforces a per-user quota of active runs (429) without queuing anything', async () => {
    const { agent, asset } = await setup({ jobs: { maxActivePerUser: 2 } });
    const pipelines = [{ steps: [SR] }, { steps: [{ op: 'denoise' }] }, { steps: [{ op: 'contrast' }] }];
    const res = await agent.post('/api/v1/runs').send({ assetIds: [asset.id], pipelines });
    assert.equal(res.status, 429);
    assert.equal(res.body.error.code, 'QUOTA_EXCEEDED');
    assert.equal(await Job.countDocuments(), 0);
    await agent.post('/api/v1/runs').send({ assetIds: [asset.id], pipelines: pipelines.slice(0, 2) }).expect(202);
    assert.equal((await agent.post('/api/v1/runs').send({ assetIds: [asset.id], pipelines: [{ steps: [SR] }] })).status, 429);
  });

  it('refuses new work when the global queue is full (503)', async () => {
    const { agent, asset, container } = await setup({ jobs: { maxQueued: 3 } });
    for (let i = 0; i < 3; i += 1) container.services.queue.pending.push(noop); // simulate a saturated queue
    const res = await agent.post('/api/v1/runs').send({ assetIds: [asset.id], pipelines: [{ steps: [SR] }] });
    container.services.queue.pending.length = 0;
    assert.equal(res.status, 503);
    assert.equal(res.body.error.code, 'SERVER_BUSY');
  });

  it('budgets expensive endpoints (reports, retries) separately and strictly', async () => {
    const { agent, asset } = await setup({ rateLimit: { expensiveMax: 2 } });
    const batch = (await agent.post('/api/v1/runs').send({ assetIds: [asset.id], pipelines: [{ steps: [SR] }] })).body.data;
    await agent.post(`/api/v1/batches/${batch.id}/cancel`).expect(200);
    await agent.post(`/api/v1/batches/${batch.id}/retry`).expect(200);
    assert.equal((await agent.post(`/api/v1/batches/${batch.id}/cancel`)).status, 429);
  });

  it('throttles sign-in attempts per account', async () => {
    const { app } = buildTestApp({}, { rateLimit: { authMax: 2 } });
    const login = () => request(app).post('/api/v1/auth/login').set(CSRF_HEADERS).send({ email: 'z@lab.test', password: 'x'.repeat(12) });
    assert.equal((await login()).status, 401);
    assert.equal((await login()).status, 401);
    assert.equal((await login()).status, 429);
  });

  it('caps concurrent expensive requests with 503 + Retry-After', async () => {
    const gate = createConcurrencyGate(1);
    let release;
    const app = express();
    app.get('/slow', gate, (req, res) => { release = () => res.json({ ok: true }); });
    app.use(errorHandler);
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    const url = `http://127.0.0.1:${server.address().port}/slow`;
    const first = fetch(url);
    await new Promise((r) => setTimeout(r, 50));
    const second = await fetch(url);
    assert.equal(second.status, 503);
    assert.equal(second.headers.get('retry-after'), '5');
    release();
    assert.equal((await first).status, 200);
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(gate.active(), 0, 'slot released after the response');
    server.closeAllConnections();
    server.close();
  });
});
