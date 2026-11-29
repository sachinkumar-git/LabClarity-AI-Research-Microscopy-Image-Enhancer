import { Router } from 'express';
import { createAuthLimiter } from '../middleware/rateLimiter.js';

export function createAuthRoutes({ authController: c }, config) {
  const router = Router();
  const limit = createAuthLimiter(config.rateLimit);
  router.get('/session', c.session);
  router.post('/register', limit, c.register);
  router.post('/login', limit, c.login);
  router.post('/logout', c.logout);
  return router;
}
