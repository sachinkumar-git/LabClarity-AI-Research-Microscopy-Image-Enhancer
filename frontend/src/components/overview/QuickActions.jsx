import { ArrowUpRight, Cpu, Image, Layers, Network } from 'lucide-react';
import { Link } from 'react-router';
import { Stagger, StaggerItem } from '../motion/Reveal.jsx';

const ACTIONS = [
  { to: '/enhance', icon: Image, title: 'Enhance', text: 'Upscale and restore detail with AI models' },
  { to: '/compare', icon: Layers, title: 'Compare', text: 'Synchronised zoom, slider and difference maps' },
  { to: '/batches', icon: Network, title: 'Batch', text: 'Many images × many pipelines in one job' },
  { to: '/models', icon: Cpu, title: 'Models', text: 'Explore and choose pretrained networks' },
];

/** "Instruments": four tiles; on hover ink floods up from the bottom and the tile inverts. */
export function QuickActions() {
  return (
    <Stagger as="section" className="mx-auto grid max-w-[1440px] gap-3 px-4 sm:grid-cols-2 sm:px-6 xl:grid-cols-4" aria-label="Quick actions">
      {ACTIONS.map(({ to, icon: Icon, title, text }, i) => (
        <StaggerItem key={to} className="min-w-0">
          <Link to={to} className="glass flood group flex h-full min-h-44 flex-col justify-between p-6">
            <div className="flex items-start justify-between">
              <span className="font-mono text-xs text-slate-500 transition-colors duration-300 group-hover:text-ink-950 group-focus-visible:text-ink-950">0{i + 1}</span>
              <span className="grid size-10 place-items-center rounded-full border border-line text-slate-300 transition-all duration-300 group-hover:rotate-45 group-hover:border-transparent group-hover:bg-mark group-hover:text-mark-ink group-focus-visible:bg-mark group-focus-visible:text-mark-ink">
                <ArrowUpRight className="size-4.5" aria-hidden />
              </span>
            </div>
            <div>
              <Icon className="mb-3 size-5 text-brand-400 transition-colors duration-300 group-hover:text-ink-950 group-focus-visible:text-ink-950" aria-hidden />
              <span className="block font-display text-[1.9rem] leading-none font-medium text-white transition-colors duration-300 group-hover:text-ink-950 group-focus-visible:text-ink-950">{title}</span>
              <span className="mt-2 block text-sm text-slate-400 transition-colors duration-300 group-hover:text-ink-950 group-focus-visible:text-ink-950">{text}</span>
            </div>
          </Link>
        </StaggerItem>
      ))}
    </Stagger>
  );
}
