/**
 * Pointer spotlight: one passive document listener writes the pointer position (relative to the
 * panel under it) into --mx/--my on that `.glass` element; the CSS draws the light. Fine pointers only.
 */
import { useEffect } from 'react';

export function useSpotlight(selector = '.glass') {
  useEffect(() => {
    if (!window.matchMedia?.('(pointer: fine)').matches) return undefined;
    let frame = 0;
    let last = null;
    const onMove = (event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = event.target instanceof Element ? event.target.closest(selector) : null;
        if (last && last !== el) last.style.removeProperty('--mx');
        if (!el) { last = null; return; }
        const rect = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        el.style.setProperty('--my', `${event.clientY - rect.top}px`);
        last = el;
      });
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('pointermove', onMove);
    };
  }, [selector]);
}
