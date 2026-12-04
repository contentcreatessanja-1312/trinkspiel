import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { haptic } from '@/lib/haptics';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'cyan';
type Size = 'sm' | 'md' | 'lg' | 'xl';

const variants: Record<Variant, string> = {
  primary: 'bg-gradient-to-r from-[#6d28d9] via-[#8b2cf5] to-[#c026d3] text-white glow-violet hover:brightness-110',
  secondary: 'bg-surface-2 text-ink border border-line hover:border-neon-violet/60',
  ghost: 'bg-transparent text-muted hover:text-ink hover:bg-surface-2',
  danger: 'bg-rose-600/90 text-white hover:bg-rose-600',
  success: 'bg-emerald-500 text-black hover:bg-emerald-400',
  cyan: 'bg-neon-cyan text-black glow-cyan hover:brightness-110',
};
const sizes: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm rounded-xl gap-1.5',
  md: 'h-12 px-5 text-base rounded-2xl gap-2',
  lg: 'h-14 px-6 text-lg rounded-2xl gap-2',
  xl: 'h-16 px-7 text-xl rounded-3xl gap-3',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  block?: boolean;
}

export function Button({ variant = 'primary', size = 'md', icon, block, className, children, type = 'button', onClick, ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition active:scale-[.97] disabled:opacity-40 disabled:pointer-events-none select-none',
        variants[variant],
        sizes[size],
        block && 'w-full',
        className,
      )}
      onClick={(e) => { haptic('tap'); onClick?.(e); }}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
