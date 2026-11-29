import { describe, expect, it } from 'vitest';
import { NAV_ITEMS, activeItemFor } from './navItems.js';

describe('activeItemFor', () => {
  const label = (path) => activeItemFor(path)?.label ?? null;

  it('matches top-level destinations exactly', () => {
    expect(label('/')).toBe('Overview');
    expect(label('/enhance')).toBe('Enhance');
    expect(label('/models')).toBe('Models');
  });

  it('maps detail routes to their section', () => {
    expect(label('/runs/abc')).toBe('History');
    expect(label('/batches/abc')).toBe('Batch Processing');
    expect(label('/projects/abc')).toBe('Projects');
  });

  it('does not treat every path as the overview', () => {
    expect(label('/signin')).toBeNull();
    expect(label('/no-such-page')).toBeNull();
  });

  it('keeps four primary items for the tablet row and an icon on every item', () => {
    expect(NAV_ITEMS.filter((i) => i.primary).map((i) => i.label)).toEqual(['Overview', 'Dashboard', 'Enhance', 'Compare']);
    expect(NAV_ITEMS.every((i) => i.icon && i.group)).toBe(true);
  });
});
