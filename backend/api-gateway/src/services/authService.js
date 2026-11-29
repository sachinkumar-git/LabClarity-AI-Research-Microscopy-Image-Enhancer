/**
 * Accounts and sessions. Login failures are deliberately indistinguishable (same message and
 * the same scrypt cost for unknown emails), and repeated failures lock the account temporarily.
 */
import { createHash, randomBytes } from 'node:crypto';
import { Session } from '../models/Session.js';
import { EMAIL_PATTERN, ROLES, User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { hashPassword, passwordProblem, verifyDecoy, verifyPassword } from '../utils/password.js';

const INVALID = 'Invalid email or password';
export const hashToken = (token) => createHash('sha256').update(token).digest('hex');
export const toUserView = (user) => ({ id: user.publicId, email: user.email, role: user.role });

export function normaliseEmail(email) {
  const value = typeof email === 'string' ? email.trim().toLowerCase() : '';
  return EMAIL_PATTERN.test(value) && value.length <= 254 ? value : null;
}

export function createAuthService({ sessionTtlHours, registrationMode, maxFailedLogins, lockoutMinutes }) {
  const ttlMs = sessionTtlHours * 60 * 60 * 1000;

  async function createUser({ email, password, role }) {
    const normalised = normaliseEmail(email);
    const problem = normalised ? passwordProblem(password) : 'email must be a valid address';
    if (problem) throw AppError.badRequest('Invalid account details', [problem]);
    if (await User.exists({ email: normalised })) throw AppError.conflict('An account with this email already exists');
    const first = !(await User.exists({}));
    return User.create({
      email: normalised,
      passwordHash: await hashPassword(password),
      role: role ?? (first ? ROLES.ADMIN : ROLES.USER),
    });
  }

  async function startSession(user, meta = {}) {
    const token = randomBytes(32).toString('base64url');
    await Session.create({
      tokenHash: hashToken(token),
      userId: user.publicId,
      expiresAt: new Date(Date.now() + ttlMs),
      ip: meta.ip?.slice(0, 64),
      userAgent: meta.userAgent?.slice(0, 256),
    });
    return { token, maxAgeSeconds: Math.floor(ttlMs / 1000) };
  }

  return {
    registrationOpen: () => registrationMode === 'open',
    createUser,

    async register({ email, password }, meta) {
      if (registrationMode !== 'open') throw new AppError('Self-registration is disabled', { status: 403, code: 'FORBIDDEN' });
      const user = await createUser({ email, password });
      return { user, session: await startSession(user, meta) };
    },

    async login({ email, password }, meta) {
      const normalised = normaliseEmail(email);
      const user = normalised && typeof password === 'string' && password.length <= 128
        ? await User.findOne({ email: normalised }).select('+passwordHash')
        : null;
      if (!user) {
        await verifyDecoy(typeof password === 'string' ? password.slice(0, 128) : '');
        throw new AppError(INVALID, { status: 401, code: 'UNAUTHORIZED' });
      }
      if (user.lockedUntil && user.lockedUntil > new Date()) {
        throw new AppError('Too many failed attempts; account temporarily locked', { status: 423, code: 'ACCOUNT_LOCKED' });
      }
      if (!(await verifyPassword(password, user.passwordHash))) {
        const failed = user.failedLogins + 1;
        const lock = failed >= maxFailedLogins;
        await User.updateOne({ _id: user._id }, {
          failedLogins: lock ? 0 : failed,
          lockedUntil: lock ? new Date(Date.now() + lockoutMinutes * 60_000) : null,
        });
        throw new AppError(INVALID, { status: 401, code: 'UNAUTHORIZED' });
      }
      await User.updateOne({ _id: user._id }, { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() });
      return { user, session: await startSession(user, meta) };
    },

    /** Resolves a raw cookie token to its user, or null. */
    async userForToken(token) {
      if (typeof token !== 'string' || token.length < 32 || token.length > 128) return null;
      const session = await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
      if (!session) return null;
      return User.findOne({ publicId: session.userId });
    },

    async logout(token) {
      if (typeof token === 'string' && token) await Session.deleteOne({ tokenHash: hashToken(token) });
    },
  };
}
