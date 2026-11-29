/**
 * Hero specimen: the before/after slider framed as a microscope viewfinder (crop marks, label strip,
 * graduation ruler) with the pipeline as a pinned note. Guests see the bundled demo sample; a signed-in
 * user sees their own latest completed run.
 */
import { motion, useScroll, useTransform } from 'motion/react';
import { useRef } from 'react';
import { Link } from 'react-router';
import { assetUrl } from '../../api/imageApi.js';
import { listRuns } from '../../api/researchApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useZoomPan } from '../../hooks/useZoomPan.js';
import { CompareSlider } from '../compare/CompareSlider.jsx';
import { EASE } from '../motion/Reveal.jsx';

const DEMO = {
  original: '/demo/demo-original.png',
  enhanced: '/demo/demo-enhanced.png',
  label: 'Synthetic demo sample',
  pipeline: 'NLM denoise → bicubic ×4',
  scale: 4,
};

export function HeroShowcase() {
  const view = useZoomPan();
  const ref = useRef(null);
  const signedIn = useAuth().status === 'signedIn';
  // Guests get the bundled demo sample; only a signed-in user's own latest result is fetched.
  const { data } = useApi((signal) => (signedIn ? listRuns({ status: 'completed', limit: 1 }, signal) : null), `hero:${signedIn}`);
  const latest = data?.[0];
  const sample = latest
    ? { original: assetUrl(latest.links.preview), enhanced: assetUrl(latest.links.enhanced), label: 'Your latest result', pipeline: latest.label ?? latest.model, scale: latest.scale, runId: latest.id }
    : DEMO;

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [28, -28]);
  const noteY = useTransform(scrollYProgress, [0, 1], [40, -50]);

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.9, delay: 0.2, ease: EASE } }}
      className="relative lg:pl-4"
    >
      <motion.div style={{ y }} className="viewfinder">
        <div className="overflow-hidden rounded-[1.4rem] border border-line bg-ink-900 shadow-[var(--panel-shadow-hover)]">
          <div className="flex items-center justify-between border-b border-line px-4 py-2.5 font-mono text-[10.5px] tracking-[0.14em] text-slate-500 uppercase">
            <span className="flex items-center gap-2">
              <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-mark opacity-70" /><span className="relative size-2 rounded-full bg-mark ring-1 ring-black/20" /></span>
              {sample.label}
            </span>
            <span>Scale ×{sample.scale}</span>
          </div>
          <div className="p-2">
            <CompareSlider
              key={sample.enhanced}
              originalSrc={sample.original}
              enhancedSrc={sample.enhanced}
              aspect="22 / 15"
              view={view}
              pixelated
              sweep
              labels={{ original: 'Original', enhanced: `Enhanced (${sample.scale}×)` }}
              className="rounded-[1rem]"
            />
          </div>
          <div className="ticks mx-4 mb-2.5" aria-hidden />
        </div>
      </motion.div>

      <motion.div
        style={{ y: noteY }}
        className="absolute -bottom-8 left-0 hidden w-auto max-w-72 -rotate-3 rounded-2xl border border-line bg-ink-900 p-4 shadow-[var(--panel-shadow-hover)] transition-transform duration-500 hover:rotate-0 sm:block lg:-left-6"
      >
        <p className="font-mono text-[10px] tracking-[0.16em] text-slate-500 uppercase">Pipeline</p>
        <p className="mt-1.5 font-display text-lg leading-snug whitespace-nowrap text-white">{sample.pipeline}</p>
        {sample.runId
          ? <Link to={`/runs/${sample.runId}`} className="link-draw mt-2 inline-block text-xs font-medium text-brand-300">Open the audit trail →</Link>
          : <p className="mt-2 text-xs text-slate-500">Processed by LabClarity</p>}
      </motion.div>
    </motion.div>
  );
}
