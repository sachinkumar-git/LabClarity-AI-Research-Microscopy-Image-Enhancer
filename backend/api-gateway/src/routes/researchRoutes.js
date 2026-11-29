/** Routers for the research workspace: experiments, source images (assets), runs and batches. */
import { Router } from 'express';
import { createBatchUploadMiddleware, verifyImageFiles } from '../middleware/upload.js';
import { createExpensiveLimiter, createUploadLimiter } from '../middleware/rateLimiter.js';
import {
  validateExperimentBody,
  validateRunBody,
  validateUuidParam,
} from '../middleware/validateResearch.js';

export function createExperimentRoutes({ experimentController: c }) {
  const router = Router();
  router.get('/', c.list);
  router.post('/', validateExperimentBody(), c.create);
  router.get('/:id', validateUuidParam, c.show);
  router.patch('/:id', validateUuidParam, validateExperimentBody({ partial: true }), c.update);
  router.delete('/:id', validateUuidParam, c.destroy);
  return router;
}

export function createAssetRoutes({ assetController: c }, config, gates) {
  const router = Router();
  router.get('/', c.list);
  router.post(
    '/',
    createUploadLimiter(config.rateLimit),
    gates.upload,
    createBatchUploadMiddleware(config.upload),
    verifyImageFiles,
    c.create,
  );
  router.get('/:id', validateUuidParam, c.show);
  router.get('/:id/original', validateUuidParam, c.original);
  router.get('/:id/preview', validateUuidParam, c.preview);
  router.get('/:id/verify', validateUuidParam, c.verify);
  router.delete('/:id', validateUuidParam, c.destroy);
  return router;
}

export function createRunRoutes({ runController }, config) {
  const router = Router();
  const expensive = createExpensiveLimiter(config.rateLimit);
  router.post('/runs', createUploadLimiter(config.rateLimit), validateRunBody, runController.create);
  router.get('/batches/:id', validateUuidParam, runController.batch);
  router.post('/batches/:id/retry', expensive, validateUuidParam, runController.retryBatch);
  router.post('/batches/:id/cancel', expensive, validateUuidParam, runController.cancelBatch);
  router.post('/jobs/:id/retry', expensive, validateUuidParam, runController.retryJob);
  return router;
}

export function createInsightRoutes({ insightController: c }, config, gates) {
  const router = Router();
  const report = [createExpensiveLimiter(config.rateLimit), validateUuidParam, gates.report];
  router.get('/reports/jobs/:id', ...report, c.jobReport);
  router.get('/reports/batches/:id', ...report, c.batchReport);
  router.get('/reports/experiments/:id', ...report, c.experimentReport);
  router.get('/stats', c.stats);
  return router;
}
