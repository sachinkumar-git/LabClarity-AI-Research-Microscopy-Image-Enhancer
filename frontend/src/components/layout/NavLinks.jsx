/**
 * Navigation link sets for each breakpoint: the full pill row (desktop), the primary row plus a
 * "More" menu (tablet / small laptop), and the grouped sheet (phones). One sliding ink pill marks
 * the active destination in each.
 */
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { NavLink, useLocation } from 'react-router';
import { Dropdown } from '../common/Dropdown.jsx';
import { NAV_ITEMS, activeItemFor } from './navItems.js';

const PILL_SPRING = { type: 'spring', stiffness: 380, damping: 32 };

function Pill({ id }) {
  return <motion.span layoutId={id} className="absolute inset-0 rounded-full bg-white shadow-[0_6px_16px_-8px_rgb(0_0_0/0.5)]" transition={PILL_SPRING} />;
}

function RowLink({ item, active, pillId }) {
  return (
    <NavLink
      to={item.to}
      end={item.end}
      aria-current={active ? 'page' : undefined}
      className={`relative rounded-full px-3.5 py-2 text-[0.83rem] font-semibold tracking-[-0.005em] whitespace-nowrap transition-colors duration-300
        ${active ? 'text-ink-950' : 'text-slate-400 hover:text-white'}`}
    >
      {active && <Pill id={pillId} />}
      <span className="relative">{item.label}</span>
    </NavLink>
  );
}

/** Desktop: every destination. Tablet: primary destinations + "More". */
export function NavRow({ compact = false }) {
  const { pathname } = useLocation();
  const active = activeItemFor(pathname);
  const shown = compact ? NAV_ITEMS.filter((i) => i.primary) : NAV_ITEMS;
  const overflow = compact ? NAV_ITEMS.filter((i) => !i.primary) : [];
  const overflowActive = overflow.includes(active);
  const pillId = compact ? 'nav-pill-compact' : 'nav-pill';

  return (
    <>
      {shown.map((item) => <RowLink key={item.to} item={item} active={active === item} pillId={pillId} />)}
      {overflow.length > 0 && (
        <Dropdown
          width="w-60"
          trigger={(props, open) => (
            <button {...props} className={`relative flex items-center gap-1 rounded-full py-2 pr-2.5 pl-3.5 text-[0.83rem] font-semibold whitespace-nowrap transition-colors duration-300 ${overflowActive ? 'text-ink-950' : 'text-slate-400 hover:text-white'}`}>
              {overflowActive && <Pill id={pillId} />}
              <span className="relative">{overflowActive ? active.label : 'More'}</span>
              <ChevronDown className={`relative size-3.5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden />
            </button>
          )}
        >
          {(close) => overflow.map((item) => <MenuLink key={item.to} item={item} active={active === item} onNavigate={close} />)}
        </Dropdown>
      )}
    </>
  );
}

function MenuLink({ item, active, onNavigate }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      role="menuitem"
      onClick={onNavigate}
      aria-current={active ? 'page' : undefined}
      className={`group/item flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-colors focus:outline-none
        ${active ? 'bg-white/[0.06] text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white focus:bg-white/5'}`}
    >
      <span className={`grid size-8 place-items-center rounded-lg border transition-colors ${active ? 'border-transparent bg-mark text-mark-ink' : 'border-line text-slate-400 group-hover/item:text-brand-400'}`}>
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="flex-1">{item.label}</span>
      <span className={`size-1.5 rounded-full bg-brand-400 transition-opacity ${active ? 'opacity-100' : 'opacity-0'}`} aria-hidden />
    </NavLink>
  );
}

/** Phones: grouped sheet; items cascade in. */
export function NavSheet({ open, onNavigate, footer }) {
  const { pathname } = useLocation();
  const active = activeItemFor(pathname);
  const groups = [...new Set(NAV_ITEMS.map((i) => i.group))];
  return (
    <AnimatePresence>
      {open && (
        <motion.nav
          aria-label="Main"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden border-t border-line md:hidden"
        >
          <motion.div className="grid gap-4 p-3 pb-4" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.035, delayChildren: 0.05 } } }}>
            {groups.map((group) => (
              <div key={group}>
                <p className="px-2.5 pb-1.5 font-mono text-[10px] tracking-[0.16em] text-slate-500 uppercase">{group}</p>
                <div className="grid gap-0.5 sm:grid-cols-2">
                  {NAV_ITEMS.filter((i) => i.group === group).map((item) => (
                    <motion.div key={item.to} variants={{ hidden: { opacity: 0, x: -8 }, show: { opacity: 1, x: 0 } }}>
                      <MenuLink item={item} active={active === item} onNavigate={onNavigate} />
                    </motion.div>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
          {footer}
        </motion.nav>
      )}
    </AnimatePresence>
  );
}
