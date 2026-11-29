/**
 * Brand mark: an eyepiece (field stop + reticle) with a chartreuse specimen in focus, and an editorial
 * wordmark (roman "Lab", italic "Clarity"). The reticle turns a quarter on hover.
 */
export function LogoMark({ className = 'size-8' }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="16" cy="16" r="14.5" fill="var(--fg)" />
      <g className="origin-center [transform-box:fill-box] transition-transform duration-700 ease-out group-hover:rotate-90" stroke="var(--ink-950)" strokeWidth="1" opacity="0.55">
        <path d="M16 4.5v5M16 22.5v5M4.5 16h5M22.5 16h5" />
        <circle cx="16" cy="16" r="9" fill="none" strokeDasharray="1.2 2.4" />
      </g>
      <circle cx="16" cy="16" r="4.2" fill="var(--mark)" />
      <circle cx="17.4" cy="14.6" r="1.1" fill="var(--fg)" opacity="0.5" />
    </svg>
  );
}

export function Wordmark({ className = '' }) {
  return (
    <span className={`font-display text-[1.35rem] leading-none tracking-[-0.02em] text-white ${className}`}>
      Lab<em className="font-normal italic">Clarity</em>
      <span className="ml-1.5 inline-block -translate-y-[0.55em] rounded-full border border-line-strong px-1.5 py-px align-baseline font-mono text-[9px] font-medium tracking-[0.12em] text-slate-500 not-italic">
        AI
      </span>
    </span>
  );
}
