import { LoaderCircle } from 'lucide-react';

const VARIANTS = {
  primary: 'btn-sheen bg-brand-600 text-on-brand shadow-[0_8px_20px_-10px_var(--brand-600)] hover:-translate-y-px hover:shadow-[0_14px_28px_-12px_var(--brand-600)]',
  secondary: 'border border-line-strong bg-ink-900/80 text-slate-100 hover:border-white/60 hover:bg-ink-900',
  ghost: 'text-slate-300 hover:bg-white/5 hover:text-white',
  danger: 'border border-rose-500/30 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20',
};

const SIZES = {
  sm: 'h-8 gap-1.5 px-3.5 text-xs',
  md: 'h-10 gap-2 px-5 text-sm',
  lg: 'h-12 gap-2.5 px-7 text-[0.95rem]',
};

/** Button / link with hover, press and loading feedback. `as="a"` renders a link. */
export function Button({
  as: Component = 'button',
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  disabled,
  className = '',
  children,
  ...props
}) {
  const isDisabled = disabled || loading;
  return (
    <Component
      className={`group/btn inline-flex items-center justify-center rounded-full font-semibold tracking-[-0.005em] whitespace-nowrap transition-all duration-200 ease-out
        select-none active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none disabled:active:scale-100
        ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      disabled={Component === 'button' ? isDisabled : undefined}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      {...(Component === 'button' && !props.type ? { type: 'button' } : {})}
      {...props}
    >
      {loading ? <LoaderCircle className="size-4 animate-spin" /> : Icon && <Icon className="size-4" />}
      {children}
      {IconRight && <IconRight className="size-4 transition-transform duration-200 group-hover/btn:translate-x-1" />}
    </Component>
  );
}
