/** Structured security audit trail: who did what to which resource, from where. */
import { logger } from './logger.js';

/** `actor` defaults to the signed-in user; pass it explicitly when the session is created mid-request. */
export function auditLog(req, action, details = {}, actor = req?.user?.id ?? null) {
  logger.info('audit', {
    audit: true,
    action,
    actor,
    ip: req?.ip ?? null,
    requestPath: req?.originalUrl ?? null,
    ...details,
  });
}
