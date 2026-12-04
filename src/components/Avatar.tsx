import { cn } from '@/lib/cn';

export function Avatar({ name, color, size = 40, className }: { name: string; color: string; size?: number; className?: string }) {
  const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
  return (
    <span
      className={cn('inline-flex items-center justify-center rounded-full font-bold text-black shrink-0 ring-2 ring-white/10', className)}
      style={{ width: size, height: size, background: `linear-gradient(135deg, ${color}, ${color}aa)`, fontSize: size * 0.38 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}
