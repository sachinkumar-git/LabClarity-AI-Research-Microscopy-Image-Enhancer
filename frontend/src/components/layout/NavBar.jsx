import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../../context/AuthContext.jsx';
import { useSettings } from '../../context/SettingsContext.jsx';
import { Tooltip } from '../common/Tooltip.jsx';
import { AccountMenu } from './AccountMenu.jsx';
import { GuestActions } from './GuestActions.jsx';
import { LogoMark, Wordmark } from './Logo.jsx';
import { NavRow, NavSheet } from './NavLinks.jsx';
import { NotificationsMenu } from './NotificationsMenu.jsx';

/** Hairline under the bar that fills as the page scrolls. */
function ScrollProgress({ scrollYProgress }) {
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.3 });
  return <motion.span style={{ scaleX }} className="absolute inset-x-6 -bottom-px h-px origin-left bg-gradient-to-r from-brand-400 via-brand-400 to-accent-400" aria-hidden />;
}

function ThemeToggle() {
  const { resolvedTheme, toggleTheme } = useSettings();
  const dark = resolvedTheme === 'dark';
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <span className="hidden sm:inline-flex"><Tooltip label={label}>
      <button type="button" onClick={toggleTheme} className="grid size-10 place-items-center rounded-full border border-line text-slate-300 transition duration-300 hover:rotate-12 hover:border-line-strong hover:text-white active:scale-90" aria-label={label}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={dark ? 'moon' : 'sun'} initial={{ opacity: 0, rotate: -90, scale: 0.6 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 90, scale: 0.6 }} transition={{ duration: 0.25 }}>
            {dark ? <Moon className="size-4.5" /> : <Sun className="size-4.5" />}
          </motion.span>
        </AnimatePresence>
      </button>
    </Tooltip></span>
  );
}

export function NavBar() {
  const signedIn = useAuth().status === 'signedIn';
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const { scrollY, scrollYProgress } = useScroll();
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 8));

  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMobileOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-5">
      <div className={`relative mx-auto max-w-[1440px] rounded-[1.6rem] border backdrop-blur-xl backdrop-saturate-150 transition-[background-color,box-shadow,border-color] duration-500
        ${scrolled ? 'border-line-strong bg-ink-900/85 shadow-[var(--panel-shadow-hover)]' : 'border-line bg-ink-900/70 shadow-[var(--panel-shadow)]'}`}
      >
        <div className="flex h-16 items-center gap-2 pr-2.5 pl-4 sm:gap-3 sm:pl-5">
          <Link to="/" className="group flex shrink-0 items-center gap-2.5 rounded-full" aria-label="LabClarity AI overview">
            <LogoMark className="size-8 transition-transform duration-500 group-hover:scale-105" />
            <Wordmark className="md:hidden lg:inline" />
          </Link>
          <nav className="ml-3 hidden items-center gap-0.5 rounded-full border border-line bg-ink-950/60 p-1 md:flex xl:hidden" aria-label="Main"><NavRow compact /></nav>
          <nav className="ml-4 hidden items-center gap-0.5 rounded-full border border-line bg-ink-950/60 p-1 xl:flex" aria-label="Main"><NavRow /></nav>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            {signedIn ? (<><NotificationsMenu /><AccountMenu /></>) : <GuestActions />}
            <button
              type="button" onClick={() => setMobileOpen((o) => !o)}
              className="grid size-10 place-items-center rounded-full border border-line text-slate-300 transition hover:border-line-strong hover:text-white active:scale-90 md:hidden"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={mobileOpen ? 'x' : 'menu'} initial={{ opacity: 0, rotate: -45 }} animate={{ opacity: 1, rotate: 0 }} exit={{ opacity: 0, rotate: 45 }} transition={{ duration: 0.18 }}>
                  {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>
        <NavSheet
          open={mobileOpen}
          onNavigate={() => setMobileOpen(false)}
          footer={!signedIn && <div className="border-t border-line p-3"><GuestActions stacked onNavigate={() => setMobileOpen(false)} /></div>}
        />
        <ScrollProgress scrollYProgress={scrollYProgress} />
      </div>
    </header>
  );
}
