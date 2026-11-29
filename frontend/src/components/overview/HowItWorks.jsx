import { ArrowRight, FileText, GitCompare, Upload, Workflow } from 'lucide-react';
import { motion, useScroll, useSpring } from 'motion/react';
import { useRef } from 'react';
import { Link } from 'react-router';
import { Stagger, StaggerItem } from '../motion/Reveal.jsx';
import { SectionHeading } from './SectionHeading.jsx';

const STEPS = [
  { icon: Upload, title: 'Upload & analyse', text: 'Originals are fingerprinted (SHA-256) and stored read-only. Noise, blur and contrast are measured and a pipeline is recommended, with reasons.', to: '/enhance', cta: 'Open workspace' },
  { icon: Workflow, title: 'Build pipelines', text: 'Combine denoising, deblurring, super-resolution and contrast steps with pretrained AI models or classical methods.', to: '/models', cta: 'Browse models' },
  { icon: GitCompare, title: 'Compare & measure', text: 'Inspect results with synchronised zoom, slider and difference maps, scored with PSNR/SSIM and no-reference metrics.', to: '/compare', cta: 'Compare results' },
  { icon: FileText, title: 'Report & reproduce', text: 'Every run records models, weights hashes and parameters. Export PDF reports for your lab notebook.', to: '/history', cta: 'View history' },
];

/** The protocol: four steps on a rail that draws itself as the section scrolls into view. */
export function HowItWorks() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 60%'] });
  const scaleX = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });

  return (
    <section className="mx-auto max-w-[1440px] scroll-mt-28 px-4 pt-20 pb-8 sm:px-6 lg:pt-28" id="how-it-works">
      <SectionHeading
        index={3} label="Protocol" title={<>From raw micrograph to <em className="font-light italic">reproducible</em> result</>}
        aside="Four steps, each recorded. Nothing in a result is generated text: reports are built from measured data."
      />
      <div ref={ref} className="relative mt-12">
        <div className="absolute top-[1.375rem] right-0 left-0 hidden h-px bg-line xl:block" aria-hidden />
        <motion.div style={{ scaleX }} className="absolute top-[1.375rem] right-0 left-0 hidden h-px origin-left bg-brand-400 xl:block" aria-hidden />
        <Stagger className="grid gap-x-8 gap-y-12 sm:grid-cols-2 xl:grid-cols-4" stagger={0.12}>
          {STEPS.map(({ icon: Icon, title, text, to, cta }, i) => (
            <StaggerItem key={title} className="group relative flex flex-col">
              <span className="relative z-10 grid size-11 place-items-center rounded-full border border-line-strong bg-ink-950 text-slate-300 transition-all duration-300 group-hover:border-transparent group-hover:bg-mark group-hover:text-mark-ink">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="mt-7 font-display text-6xl leading-none font-light text-slate-700 italic transition-colors duration-300 group-hover:text-brand-400">0{i + 1}</span>
              <h3 className="mt-4 text-xl font-semibold tracking-tight text-white">{title}</h3>
              <p className="mt-2.5 flex-1 text-[0.95rem] leading-relaxed text-slate-400">{text}</p>
              <Link to={to} className="mt-5 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-brand-300">
                <span className="link-draw">{cta}</span>
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
              </Link>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
