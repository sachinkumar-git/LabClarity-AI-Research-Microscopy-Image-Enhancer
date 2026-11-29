/** Session authentication: resolves the session cookie to `req.user`; `requireAuth` enforces it. */
import { AppError } from '../utils/AppError.js';
import { parseCookies, sessionCookieName } from '../utils/cookies.js';

export function createSessionLoader({ authService, cookieSecure }) {
  const name = sessionCookieName(cookieSecure);
  return async function loadSession(req, res, next) {
    try {
      const token = parseCookies(req.headers.cookie)[name];
      req.sessionToken = token;
      const user = token ? await authService.userForToken(token) : null;
      req.user = user ? { id: user.publicId, email: user.email, role: user.role } : null;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

export function requireAuth(req, res, next) {
  if (!req.user) return next(new AppError('Authentication required', { status: 401, code: 'UNAUTHORIZED' }));
  return next();
}
