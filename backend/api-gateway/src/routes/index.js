/** Mounts all versioned API routers. Everything except health and auth requires a signed-in user. */
import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { createConcurrencyGate } from '../middleware/concurrency.js';
import { createAuthRoutes } from './authRoutes.js';
import { createHealthRoutes } from './healthRoutes.js';
import { createImageRoutes, createJobRoutes } from './imageRoutes.js';
import { createModelRoutes } from './modelRoutes.js';
import { createAssetRoutes, createExperimentRoutes, createInsightRoutes, createRunRoutes } from './researchRoutes.js';

export function createApiRouter(controllers, config) {
  const router = Router();
  // Shared by every upload route so the in-memory upload budget is global, not per router.
  const gates = {
    upload: createConcurrencyGate(config.upload.maxConcurrent, 'Too many uploads in progress, please retry shortly'),
    report: createConcurrencyGate(config.reports.maxConcurrent, 'Report generator is busy, please retry shortly'),
  };
  router.use('/health', createHealthRoutes(controllers));
  router.use('/auth', createAuthRoutes(controllers, config));

  router.use(requireAuth);
  router.use('/models', createModelRoutes(controllers));
  router.use('/images', createImageRoutes(controllers, config, gates));
  router.use('/jobs', createJobRoutes(controllers));
  router.use('/assets', createAssetRoutes(controllers, config, gates));
  router.use('/experiments', createExperimentRoutes(controllers));
  router.use('/', createRunRoutes(controllers, config));
  router.use('/', createInsightRoutes(controllers, config, gates));
  return router;
}
