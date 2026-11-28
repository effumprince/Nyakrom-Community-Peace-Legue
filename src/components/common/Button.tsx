import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'live';

export function Button({
  className,
  variant = 'primary',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary' && 'bg-accent text-ink-950 hover:bg-cyan-300',
        variant === 'secondary' && 'border border-line bg-ink-700 text-white hover:bg-ink-600',
        variant === 'ghost' && 'text-slate-200 hover:bg-ink-700',
        variant === 'danger' && 'bg-danger text-white hover:bg-rose-500',
        variant === 'live' && 'bg-live text-ink-950 hover:bg-emerald-300',
        className,
      )}
      {...props}
    />
  );
}
