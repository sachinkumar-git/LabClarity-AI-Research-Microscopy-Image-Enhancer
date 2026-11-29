/**
 * Accessible dropdown menu: animated open/close, closes on outside click and Escape,
 * arrow-key navigation between items. `trigger` receives props to spread on a button.
 */
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useRef, useState } from 'react';

export function Dropdown({ trigger, align = 'right', width = 'w-56', children }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const menuRef = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !rootRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = [...(menuRef.current?.querySelectorAll('[role="menuitem"]:not([disabled])') ?? [])];
        const index = items.indexOf(document.activeElement);
        const next = e.key === 'ArrowDown' ? index + 1 : index - 1;
        items[(next + items.length) % items.length]?.focus();
      }
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => setOpen(false);
  const triggerProps = { 'aria-haspopup': 'menu', 'aria-expanded': open, 'aria-controls': id, onClick: () => setOpen((o) => !o) };

  return (
    <div ref={rootRef} className="relative">
      {trigger(triggerProps, open)}
      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            id={id}
            role="menu"
            initial={{ opacity: 0, y: -8, scale: 0.96, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', transition: { type: 'spring', stiffness: 520, damping: 34 }, transitionEnd: { filter: 'none' } }}
            exit={{ opacity: 0, y: -4, scale: 0.97, filter: 'blur(2px)', transition: { duration: 0.14, ease: 'easeIn' } }}
            className={`glass menu-cascade absolute bg-ink-900 z-40 mt-2.5 max-w-[calc(100vw-1.5rem)] rounded-2xl p-1.5 shadow-[var(--panel-shadow-hover)] ${width} ${align === 'right' ? 'right-0 origin-top-right' : 'left-0 origin-top-left'}`}
          >
            {typeof children === 'function' ? children(close) : children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function MenuItem({ icon: Icon, onSelect, close, danger = false, disabled = false, hint, children }) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={() => {
        onSelect?.();
        close?.();
      }}
      className={`group/mi flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed disabled:opacity-45
        ${danger ? 'text-rose-300 hover:bg-rose-500/10 focus:bg-rose-500/10' : 'text-slate-200 hover:bg-white/[0.06] hover:text-white focus:bg-white/[0.06]'}`}
    >
      {Icon && <Icon className="size-4 shrink-0 opacity-75 transition-transform duration-200 group-hover/mi:translate-x-0.5 group-hover/mi:opacity-100" aria-hidden />}
      <span className="min-w-0 flex-1">
        {children}
        {hint && <span className="block text-[11px] text-slate-500">{hint}</span>}
      </span>
    </button>
  );
}
