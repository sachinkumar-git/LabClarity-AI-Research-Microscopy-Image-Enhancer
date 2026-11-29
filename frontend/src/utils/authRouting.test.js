import { describe, expect, it } from 'vitest';
import { isPublicPath, privateRouteView, safeRedirect } from './authRouting.js';

describe('isPublicPath', () => {
  it('allows only the overview and the sign-in screens without a session', () => {
    expect(isPublicPath('/')).toBe(true);
    expect(isPublicPath('/signin')).toBe(true);
    expect(isPublicPath('/register')).toBe(true);
    for (const p of ['/dashboard', '/enhance', '/projects', '/projects/abc', '/history', '/runs/1', '/models']) {
      expect(isPublicPath(p)).toBe(false);
    }
  });
});

describe('privateRouteView', () => {
  it('waits for the session check, then shows sign-in or the page', () => {
    expect(privateRouteView('loading')).toBe('loading');
    expect(privateRouteView('signedOut')).toBe('signin');
    expect(privateRouteView(undefined)).toBe('signin');
    expect(privateRouteView('signedIn')).toBe('content');
  });
});

describe('safeRedirect', () => {
  it('keeps in-app paths with their query', () => {
    expect(safeRedirect('/projects/42')).toBe('/projects/42');
    expect(safeRedirect('/enhance?model=bicubic')).toBe('/enhance?model=bicubic');
  });

  it('rejects external, protocol-relative and malformed targets', () => {
    for (const bad of ['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '', null, 42]) {
      expect(safeRedirect(bad)).toBe('/');
    }
  });

  it('never loops back to the sign-in screens', () => {
    expect(safeRedirect('/signin')).toBe('/');
    expect(safeRedirect('/register?x=1')).toBe('/');
  });
});
