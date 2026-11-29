/** Sign-up, sign-in, sign-out and current-session endpoints. Sessions live in HttpOnly cookies. */
import { toUserView } from '../services/authService.js';
import { auditLog } from '../utils/auditLog.js';
import { serializeSessionCookie, sessionCookieName } from '../utils/cookies.js';
import { sendSuccess } from '../views/responseView.js';

export function createAuthController({ authService, cookieSecure }) {
  const name = sessionCookieName(cookieSecure);
  const meta = (req) => ({ ip: req.ip, userAgent: req.get('user-agent') });
  const setCookie = (res, token, maxAgeSeconds) =>
    res.append('Set-Cookie', serializeSessionCookie(name, token, { secure: cookieSecure, maxAgeSeconds }));
  const noStore = (res) => res.set('Cache-Control', 'no-store');

  return {
    async session(req, res) {
      noStore(res);
      return sendSuccess(res, { user: req.user ?? null, registrationOpen: authService.registrationOpen() });
    },

    async register(req, res) {
      const { user, session } = await authService.register(req.body ?? {}, meta(req));
      setCookie(res, session.token, session.maxAgeSeconds);
      auditLog(req, 'auth.register', { role: user.role }, user.publicId);
      noStore(res);
      return sendSuccess(res, { user: toUserView(user) }, { status: 201 });
    },

    async login(req, res) {
      try {
        const { user, session } = await authService.login(req.body ?? {}, meta(req));
        if (req.sessionToken) await authService.logout(req.sessionToken); // rotate: no session fixation
        setCookie(res, session.token, session.maxAgeSeconds);
        auditLog(req, 'auth.login', {}, user.publicId);
        noStore(res);
        return sendSuccess(res, { user: toUserView(user) });
      } catch (err) {
        auditLog(req, 'auth.login_failed', { code: err.code });
        throw err;
      }
    },

    async logout(req, res) {
      await authService.logout(req.sessionToken);
      setCookie(res, '', 0);
      if (req.user) auditLog(req, 'auth.logout');
      return res.status(204).end();
    },
  };
}
