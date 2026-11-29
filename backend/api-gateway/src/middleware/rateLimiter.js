/**
 * Rate limiting. Authenticated requests are budgeted per user (so users behind one NAT do not
 * starve each other and a user cannot dodge limits by rotating IPs); anonymous ones per IP.
 * Reads (polled by the UI) get a generous budget, writes a strict one, and uploads, expensive
 * work (reports, retries) and authentication attempts their own, stricter limits.
 */
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { ERROR_CODES } from '../config/constants.js';
import { sendError } from '../views/responseView.js';

const isRead = (req) => req.method === 'GET' || req.method === 'HEAD';
const clientKey = (req) => (req.user ? `user:${req.user.id}` : `ip:${ipKeyGenerator(req.ip ?? '')}`);

function createLimiter({ windowMs, max, message, skip, keyGenerator = clientKey }) {
  return rateLimit({
    windowMs,
    limit: max,
    skip,
    keyGenerator,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (req, res) => sendError(res, { status: 429, code: ERROR_CODES.RATE_LIMITED, message }),
  });
}

/** Two independent budgets: one for reads, one for writes. */
export function createApiLimiter({ windowMs, max, readMax }) {
  const reads = createLimiter({
    windowMs, max: readMax, skip: (req) => !isRead(req),
    message: 'Too many requests, please slow down and try again shortly.',
  });
  const writes = createLimiter({
    windowMs, max, skip: isRead,
    message: 'Too many changes in a short time, please try again later.',
  });
  return [reads, writes];
}

export const createUploadLimiter = ({ windowMs, uploadMax }) =>
  createLimiter({ windowMs, max: uploadMax, message: 'Upload limit reached, please try again later.' });

/** PDF reports, retries and cancellations: CPU/GPU-heavy, so tightly budgeted. */
export const createExpensiveLimiter = ({ windowMs, expensiveMax }) =>
  createLimiter({ windowMs, max: expensiveMax, message: 'Too many expensive requests, please try again later.' });

/** Login/registration: per IP *and* per IP+email, so password guessing is throttled both ways. */
export function createAuthLimiter({ windowMs, authMax }) {
  const message = 'Too many sign-in attempts, please try again later.';
  const perIp = createLimiter({ windowMs, max: authMax * 3, message, keyGenerator: (req) => ipKeyGenerator(req.ip ?? '') });
  const perAccount = createLimiter({
    windowMs, max: authMax, message,
    keyGenerator: (req) => `${ipKeyGenerator(req.ip ?? '')}|${String(req.body?.email ?? '').toLowerCase().slice(0, 254)}`,
  });
  return [perIp, perAccount];
}
