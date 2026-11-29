/** Minimal cookie parsing/serialisation (avoids a cookie-parser dependency). */

/** `__Host-` cookies are bound to this exact host, HTTPS-only and path "/" (browser-enforced). */
export const sessionCookieName = (secure) => (secure ? '__Host-lc_session' : 'lc_session');

export function parseCookies(header) {
  const out = {};
  if (typeof header !== 'string' || header.length > 8192) return out;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 1) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (!(name in out)) {
      try {
        out[name] = decodeURIComponent(value);
      } catch {
        /* malformed value: ignore */
      }
    }
  }
  return out;
}

export function serializeSessionCookie(name, value, { secure, maxAgeSeconds }) {
  const attrs = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Strict', `Max-Age=${maxAgeSeconds}`];
  if (secure) attrs.push('Secure');
  return attrs.join('; ');
}
