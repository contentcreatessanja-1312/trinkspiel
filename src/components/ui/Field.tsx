import type { InputHTMLAttributes, TextareaHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'w-full h-12 rounded-2xl bg-surface-2 border border-line px-4 text-base text-ink placeholder:text-muted/70 outline-none focus:border-neon-violet focus:ring-2 focus:ring-neon-violet/30',
        className,
      )}
      {...rest}
    />
  );
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full min-h-24 rounded-2xl bg-surface-2 border border-line px-4 py-3 text-base text-ink placeholder:text-muted/70 outline-none focus:border-neon-violet focus:ring-2 focus:ring-neon-violet/30',
        className,
      )}
      {...rest}
    />
  );
}

export function Label({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block mb-1.5">
      <span className="text-sm font-semibold">{children}</span>
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode; hint?: ReactNode }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-4 py-3 text-left"
    >
      <span>
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted mt-0.5">{hint}</span>}
      </span>
      <span className={cn('relative shrink-0 w-12 h-7 rounded-full transition', checked ? 'bg-[#3b82f6]' : 'bg-line')}>
        <span className={cn('absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition', checked && 'translate-x-5')} />
      </span>
    </button>
  );
}

export function Segmented<T extends string | number>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: ReactNode }>;
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-2xl bg-surface-2 p-1 border border-line">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            'flex-1 min-w-fit h-10 px-3 rounded-xl text-sm font-semibold transition',
            o.value === value ? 'bg-gradient-to-r from-[#6d28d9] to-[#c026d3] text-white' : 'text-muted hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stepper({ value, onChange, min, max, step = 1, suffix }: { value: number; onChange: (v: number) => void; min: number; max: number; step?: number; suffix?: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-2xl bg-surface-2 border border-line p-1">
      <button type="button" className="w-10 h-10 rounded-xl text-xl font-bold hover:bg-line disabled:opacity-30" disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))} aria-label="Weniger">−</button>
      <span className="min-w-14 text-center font-bold tabular-nums">{value}{suffix}</span>
      <button type="button" className="w-10 h-10 rounded-xl text-xl font-bold hover:bg-line disabled:opacity-30" disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))} aria-label="Mehr">+</button>
    </div>
  );
}
