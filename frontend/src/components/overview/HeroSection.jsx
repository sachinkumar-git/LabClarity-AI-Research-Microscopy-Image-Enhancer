import { ArrowRight, ArrowDown } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { Button } from '../common/Button.jsx';
import { EASE } from '../motion/Reveal.jsx';
import { HeroShowcase } from './HeroShowcase.jsx';

/** What the platform does, stated as facts (no invented numbers). */
const SPECS = [
  { term: 'Restore', detail: 'Denoise · deblur · super-resolve · contrast' },
  { term: 'Measure', detail: 'PSNR · SSIM · no-reference quality' },
  { term: 'Prove', detail: 'SHA-256 audit trail on every run' },
];
const rise = (delay) => ({ initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0, transition: { duration: 0.8, delay, ease: EASE } } });

/** Headline words rise one after another from behind a mask. */
function Line({ children, delay }) {
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <motion.span className="block" initial={{ y: '105%' }} animate={{ y: 0, transition: { duration: 0.9, delay, ease: EASE } }}>{children}</motion.span>
    </span>
  );
}

export function HeroSection() {
  const scrollToHow = () => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <section className="mx-auto grid max-w-[1440px] items-center gap-14 overflow-x-clip px-4 pt-14 pb-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pt-20 lg:pb-24">
      <div>
        <motion.p {...rise(0)} className="eyebrow">Fig. 01 — Microscopy restoration platform</motion.p>
        <h1 className="mt-7 text-[clamp(2.75rem,6.4vw,5.75rem)] leading-[0.94] font-medium text-white">
          <Line delay={0.05}>Uncover the detail</Line>
          <Line delay={0.15}><em className="font-light text-brand-400 italic">hidden</em> in every</Line>
          <Line delay={0.25}><span className="mark-swipe">micrograph.</span></Line>
        </h1>
        <motion.p {...rise(0.35)} className="mt-7 max-w-lg text-lg leading-relaxed text-pretty text-slate-400">
          Enhance, restore and analyse microscopy images with state-of-the-art deep learning models, with
          measured quality metrics and a full audit trail behind every result.
        </motion.p>
        <motion.div {...rise(0.45)} className="mt-9 flex flex-wrap items-center gap-3">
          <Button as={Link} to="/enhance" size="lg" iconRight={ArrowRight}>Open Workspace</Button>
          <Button variant="secondary" size="lg" icon={ArrowDown} onClick={scrollToHow}>See How it Works</Button>
        </motion.div>
        <motion.dl {...rise(0.55)} className="mt-12 grid max-w-xl grid-cols-1 border-t border-line sm:grid-cols-3">
          {SPECS.map(({ term, detail }, i) => (
            <div key={term} className={`py-4 sm:pr-5 ${i ? 'border-t border-line sm:border-t-0 sm:border-l sm:pl-5' : ''}`}>
              <dt className="font-mono text-[10.5px] tracking-[0.16em] text-slate-500 uppercase">0{i + 1} · {term}</dt>
              <dd className="mt-1.5 text-sm leading-snug text-slate-300">{detail}</dd>
            </div>
          ))}
        </motion.dl>
      </div>
      <HeroShowcase />
    </section>
  );
}
