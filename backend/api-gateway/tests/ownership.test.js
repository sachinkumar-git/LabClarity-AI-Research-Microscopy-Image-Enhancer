import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { rm } from 'node:fs/promises';
import { Asset } from '../src/models/Asset.js';
import { Experiment } from '../src/models/Experiment.js';
import { Job } from '../src/models/Job.js';
import { User } from '../src/models/User.js';
import { claimLegacyData, countLegacyData } from '../src/services/legacyData.js';
import { SYSTEM, ownerFilter } from '../src/utils/ownership.js';
import { buildTestApp, signIn, startMemoryDb, stopMemoryDb } from './helpers/testApp.js';
import { PNG_BYTES } from './helpers/fixtures.js';

const SR = { op: 'super_resolution', model: 'bicubic', scale: 2 };

describe('User-level data ownership (C1 / IDOR)', () => {
  let app;
  let container;
  let alice;
  let mallory;
  let seed;

  before(async () => {
    await startMemoryDb();
    ({ app, container } = buildTestApp());
    await container.services.storage.init();
    alice = await signIn(app, 'alice@lab.test');
    mallory = await signIn(app, 'mallory@lab.test');
    const exp = (await alice.post('/api/v1/experiments').send({ name: 'Private' }).expect(201)).body.data;
    const [asset] = (await alice.post('/api/v1/assets').field('experimentId', exp.id).attach('images', PNG_BYTES, 'a.png')).body.data;
    const batch = (await alice.post('/api/v1/runs').send({ assetIds: [asset.id], pipelines: [{ steps: [SR] }] }).expect(202)).body.data;
    await container.services.queue.onIdle();
    seed = { exp, asset, batch, job: batch.jobs[0] };
  });
  after(async () => {
    await stopMemoryDb();
    await rm(container.services.storage.root, { recursive: true, force: true });
  });

  it('lists only the caller’s own data', async () => {
    assert.equal((await mallory.get('/api/v1/experiments')).body.data.length, 0);
    assert.equal((await mallory.get('/api/v1/assets')).body.data.length, 0);
    assert.equal((await mallory.get('/api/v1/jobs')).body.meta.total, 0);
    const stats = (await mallory.get('/api/v1/stats')).body.data;
    assert.deepEqual([stats.totals.experiments, stats.totals.images, stats.totals.runs, stats.recent.length], [0, 0, 0, 0]);
    assert.equal((await alice.get('/api/v1/experiments')).body.data.length, 1);
    assert.equal((await alice.get('/api/v1/stats')).body.data.totals.runs, 1);
  });

  it('returns 404 for another user’s resources (no existence oracle)', async () => {
    const { exp, asset, batch, job } = seed;
    const paths = [
      `/api/v1/experiments/${exp.id}`, `/api/v1/assets/${asset.id}`, `/api/v1/assets/${asset.id}/original`,
      `/api/v1/assets/${asset.id}/preview`, `/api/v1/assets/${asset.id}/verify`, `/api/v1/jobs/${job.id}`,
      `/api/v1/images/${job.id}/enhanced`, `/api/v1/images/${job.id}/original`, `/api/v1/batches/${batch.id}`,
      `/api/v1/reports/jobs/${job.id}`, `/api/v1/reports/batches/${batch.id}`, `/api/v1/reports/experiments/${exp.id}`,
    ];
    for (const path of paths) assert.equal((await mallory.get(path)).status, 404, path);
    for (const path of paths.slice(0, 2)) assert.equal((await alice.get(path)).status, 200, path);
  });

  it('blocks modifying, deleting or reusing another user’s data', async () => {
    const { exp, asset, batch, job } = seed;
    assert.equal((await mallory.patch(`/api/v1/experiments/${exp.id}`).send({ name: 'pwned' })).status, 404);
    assert.equal((await mallory.delete(`/api/v1/experiments/${exp.id}`)).status, 404);
    assert.equal((await mallory.delete(`/api/v1/assets/${asset.id}`)).status, 404);
    assert.equal((await mallory.delete(`/api/v1/jobs/${job.id}`)).status, 404);
    assert.equal((await mallory.post(`/api/v1/batches/${batch.id}/retry`)).status, 404);
    assert.equal((await mallory.post(`/api/v1/batches/${batch.id}/cancel`)).status, 404);
    assert.equal((await mallory.post(`/api/v1/jobs/${job.id}/retry`)).status, 404);
    assert.equal((await mallory.post('/api/v1/runs').send({ assetIds: [asset.id], pipelines: [{ steps: [SR] }] })).status, 404);
    assert.equal((await mallory.post('/api/v1/assets').field('experimentId', exp.id).attach('images', PNG_BYTES, 'x.png')).status, 404);

    const [own] = (await mallory.post('/api/v1/assets').attach('images', PNG_BYTES, 'm.png')).body.data;
    const ref = await mallory.post('/api/v1/runs').send({ assetIds: [own.id], pipelines: [{ steps: [SR] }], referenceAssetId: asset.id });
    assert.equal(ref.status, 404, 'cannot use another user’s image as a reference');
    assert.equal((await Experiment.findOne({ publicId: exp.id })).name, 'Private');
    assert.ok(await Asset.exists({ publicId: asset.id }));
    assert.ok(await Job.exists({ publicId: job.id }));
  });

  it('hides legacy (ownerless) data until an operator claims it', async () => {
    await Experiment.create({ name: 'Pre-accounts study' });
    assert.ok(!(await alice.get('/api/v1/experiments')).body.data.some((e) => e.name === 'Pre-accounts study'));
    assert.equal((await countLegacyData()).experiments, 1);
    const owner = await User.findOne({ email: 'alice@lab.test' });
    assert.equal((await claimLegacyData(owner.publicId)).experiments, 1);
    assert.ok((await alice.get('/api/v1/experiments')).body.data.some((e) => e.name === 'Pre-accounts study'));
  });

  it('fails closed when a query has no owner scope', () => {
    assert.throws(() => ownerFilter(undefined), /owner scope/);
    assert.throws(() => ownerFilter(''), /owner scope/);
    assert.deepEqual(ownerFilter(SYSTEM), {});
    assert.deepEqual(ownerFilter('u1'), { ownerId: 'u1' });
  });
});
