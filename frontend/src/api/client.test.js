import { afterEach, describe, expect, it, vi } from 'vitest';
import { CSRF_HEADERS, UNAUTHORIZED_EVENT, parseEnvelope, request } from './client.js';

describe('API client security behaviour', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the anti-CSRF header and same-origin credentials on every request', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ success: true, data: { ok: 1 } }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await request('/experiments', { method: 'POST', body: { name: 'x' } });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.headers['X-Requested-With']).toBe(CSRF_HEADERS['X-Requested-With']);
    expect(init.credentials).toBe('same-origin');
  });

  it('broadcasts an expired session (401) so the app returns to sign-in', () => {
    const target = new EventTarget();
    const seen = vi.fn();
    target.addEventListener(UNAUTHORIZED_EVENT, seen);
    vi.stubGlobal('window', target);
    const body = JSON.stringify({ success: false, error: { code: 'UNAUTHORIZED', message: 'Authentication required' } });
    expect(() => parseEnvelope(401, body, { path: '/experiments' })).toThrow('Authentication required');
    expect(seen).toHaveBeenCalledTimes(1);
  });

  it('does not treat a failed sign-in attempt as an expired session', () => {
    const target = new EventTarget();
    const seen = vi.fn();
    target.addEventListener(UNAUTHORIZED_EVENT, seen);
    vi.stubGlobal('window', target);
    expect(() => parseEnvelope(401, '{}', { path: '/auth/login' })).toThrow();
    expect(seen).not.toHaveBeenCalled();
  });
});
