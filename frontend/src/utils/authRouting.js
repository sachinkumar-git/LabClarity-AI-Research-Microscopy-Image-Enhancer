/** Pure routing decisions for public vs. private pages (kept free of React so they are unit-testable). */

/** Paths a signed-out visitor may open. Every other route needs a session. */
export const PUBLIC_PATHS = Object.freeze(['/', '/signin', '/register']);

export const isPublicPath = (pathname) => PUBLIC_PATHS.includes(pathname);

/** What a private route renders for an auth status: wait, ask to sign in, or show the page. */
export function privateRouteView(status) {
  if (status === 'loading') return 'loading';
  return status === 'signedIn' ? 'content' : 'signin';
}

/**
 * Where to go after signing in. Only same-app paths are accepted ("/x", not "//host" or "https://..."),
 * so a crafted link cannot turn the sign-in page into an open redirect.
 */
export function safeRedirect(target, fallback = '/') {
  if (typeof target !== 'string' || !target.startsWith('/') || target.startsWith('//') || target.includes('\\')) {
    return fallback;
  }
  return PUBLIC_PATHS.includes(target.split(/[?#]/)[0]) && target !== '/' ? fallback : target;
}
