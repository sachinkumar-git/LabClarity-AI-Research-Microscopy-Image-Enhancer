import { ArrowUp } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { LogoMark } from './Logo.jsx';

const COLUMNS = [
  { title: 'Workspace', links: [{ to: '/enhance', label: 'Enhance' }, { to: '/compare', label: 'Compare' }, { to: '/batches', label: 'Batch Processing' }] },
  { title: 'Library', links: [{ to: '/models', label: 'Models' }, { to: '/projects', label: 'Projects' }, { to: '/history', label: 'History' }] },
];

/** Colophon: oversized wordmark, link columns and the research-use disclaimer. */
export function Footer() {
  // The oversized colophon wordmark belongs to the landing page; work pages keep a compact footer.
  const landing = useLocation().pathname === '/';
  const toTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  return (
    <footer className="mt-12 border-t border-line bg-ink-900/60">
      <div className="mx-auto max-w-[1440px] px-4 pt-14 pb-8 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_auto]">
          <div>
            <LogoMark className="size-10" />
            <p className="mt-5 max-w-sm font-display text-2xl leading-snug text-white">
              Restoration you can <em className="font-light italic">audit</em>, for images you can trust.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 md:contents">
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <p className="font-mono text-[10.5px] tracking-[0.16em] text-slate-500 uppercase">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.to}><Link to={l.to} className="link-draw text-sm text-slate-300 hover:text-white">{l.label}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
          </div>
          <button type="button" onClick={toTop} className="group grid size-12 place-items-center self-start rounded-full border border-line-strong text-slate-300 transition hover:border-transparent hover:bg-mark hover:text-mark-ink" aria-label="Back to top">
            <ArrowUp className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5" />
          </button>
        </div>

        {landing && <p aria-hidden className="mt-14 font-display text-[clamp(4rem,15vw,13rem)] leading-[0.8] font-medium tracking-[-0.045em] text-white/[0.07] select-none">
          Lab<em className="font-light italic">Clarity</em>
        </p>}

        <div className={`${landing ? 'mt-6' : 'mt-12'} flex flex-col gap-3 border-t border-line pt-6 text-xs text-slate-500 md:flex-row md:items-center md:justify-between`}>
          <p>© {new Date().getFullYear()} LabClarity AI · For research use only.</p>
          <p className="max-w-xl md:text-right">
            AI output may contain hallucinated structures. Always validate against the original data before drawing scientific conclusions.
          </p>
        </div>
      </div>
    </footer>
  );
}
