import { Reveal } from '../motion/Reveal.jsx';

/** Journal-style section opener: numbered mono label, serif title, optional aside on the right. */
export function SectionHeading({ index, label, title, aside, id }) {
  return (
    <Reveal className="flex flex-col gap-4 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="font-mono text-[11px] tracking-[0.18em] text-slate-500 uppercase">
          <span className="text-brand-400">§ {String(index).padStart(2, '0')}</span> — {label}
        </p>
        <h2 id={id} className="font-display mt-3 max-w-2xl text-[clamp(1.9rem,3.6vw,3rem)] leading-[1.02] font-medium text-white">{title}</h2>
      </div>
      {aside && <div className="max-w-sm text-sm leading-relaxed text-slate-400">{aside}</div>}
    </Reveal>
  );
}
