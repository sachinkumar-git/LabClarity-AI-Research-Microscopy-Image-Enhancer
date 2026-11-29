/**
 * Request-origin defences.
 *  - hostGuard: rejects unexpected Host headers (blocks DNS-rebinding against the API).
 *  - csrfGuard: state-changing requests must carry a custom header (forcing a CORS preflight,
 *    which only allowlisted origins pass) and, when the browser sends Origin, an allowed one.
 */
import { AppError } from '../utils/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
export const CSRF_HEADER = 'x-requested-with';
export const CSRF_VALUE = 'XMLHttpRequest';

const forbidden = (message) => new AppError(message, { status: 403, code: 'FORBIDDEN' });

/** Host header without port, lower-cased; supports bracketed IPv6. */
export function hostOf(header) {
  if (typeof header !== 'string' || !header) return '';
  const value = header.trim().toLowerCase();
  if (value.startsWith('[')) return value.slice(0, value.indexOf(']') + 1);
  return value.split(':')[0];
}

export function createHostGuard({ allowedHosts }) {
  const allowed = new Set(allowedHosts);
  return function hostGuard(req, res, next) {
    if (allowed.size === 0) return next(); // development/test only: production requires ALLOWED_HOSTS
    // Raw Host header on purpose: X-Forwarded-Host is client-controllable.
    if (!allowed.has(hostOf(req.headers.host))) {
      return next(new AppError('Unrecognised host', { status: 421, code: 'MISDIRECTED_REQUEST' }));
    }
    return next();
  };
}

export function createCsrfGuard({ corsOrigins }) {
  const origins = new Set(corsOrigins);
  return function csrfGuard(req, res, next) {
    if (SAFE_METHODS.has(req.method)) return next();
    if (req.get(CSRF_HEADER) !== CSRF_VALUE) return next(forbidden('Missing anti-CSRF header'));
    const origin = req.get('origin');
    if (origin && origin !== 'null') {
      let sameHost = false;
      try {
        sameHost = new URL(origin).host === String(req.headers.host ?? '').toLowerCase();
      } catch {
        return next(forbidden('Malformed Origin header'));
      }
      if (!sameHost && !origins.has(origin)) return next(forbidden('Cross-origin request blocked'));
    } else if (origin === 'null') {
      return next(forbidden('Opaque origin blocked'));
    }
    return next();
  };
}
