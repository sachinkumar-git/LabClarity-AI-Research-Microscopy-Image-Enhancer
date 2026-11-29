/** A slowly sliding band of the platform's real methods and models; pauses on hover. */
const ITEMS = [
  'Real-ESRGAN', 'SwinIR', 'SCUNet', 'Non-local means', 'Total variation', 'Richardson–Lucy',
  'Unsharp masking', 'CLAHE', 'PSNR', 'SSIM', 'Tiled inference', 'SHA-256 provenance', '16-bit TIFF',
];

function Row({ hidden = false }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {ITEMS.map((item, i) => (
        <li key={item} className="flex items-center whitespace-nowrap">
          <span className={`px-6 font-display text-2xl sm:text-[1.75rem] ${i % 3 === 1 ? 'italic text-slate-400' : 'text-white'}`}>{item}</span>
          <span className="size-2 rotate-45 bg-mark ring-1 ring-black/10" aria-hidden />
        </li>
      ))}
    </ul>
  );
}

export function CapabilityMarquee() {
  return (
    <section aria-label="Methods and models" className="border-y border-line bg-ink-900/60 py-5">
      <div className="marquee overflow-hidden">
        <div className="marquee-track">
          <Row />
          <Row hidden />
        </div>
      </div>
    </section>
  );
}
