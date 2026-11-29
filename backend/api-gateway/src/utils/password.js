/**
 * Password hashing with Node's built-in scrypt (memory-hard; no native dependency).
 * Stored format: scrypt$N$r$p$<salt b64>$<hash b64>, so parameters can be raised later.
 */
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const PARAMS = { N: 2 ** 15, r: 8, p: 1 };
const KEY_LENGTH = 64;
const MAX_MEM = 128 * PARAMS.N * PARAMS.r * 2;

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

const derive = (password, salt, { N, r, p }) =>
  new Promise((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, KEY_LENGTH, { N, r, p, maxmem: MAX_MEM * 2 }, (err, key) =>
      err ? reject(err) : resolve(key));
  });

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, PARAMS);
  return ['scrypt', PARAMS.N, PARAMS.r, PARAMS.p, salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifyPassword(password, stored) {
  const parts = String(stored ?? '').split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, N, r, p, salt, hash] = parts;
  const expected = Buffer.from(hash, 'base64');
  const actual = await derive(password, Buffer.from(salt, 'base64'), { N: Number(N), r: Number(r), p: Number(p) });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** A real hash of a random secret: verifying against it costs the same as a genuine check. */
let decoy;
export async function verifyDecoy(password) {
  decoy ??= await hashPassword(randomBytes(32).toString('hex'));
  await verifyPassword(password, decoy);
  return false;
}

export function passwordProblem(password) {
  if (typeof password !== 'string') return 'password is required';
  if (password.length < PASSWORD_MIN) return `password must be at least ${PASSWORD_MIN} characters`;
  if (password.length > PASSWORD_MAX) return `password must be at most ${PASSWORD_MAX} characters`;
  if (new Set(password).size < 5) return 'password is too repetitive';
  return null;
}
