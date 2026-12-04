import { cn } from '@/lib/cn';

/** Initialen, Emoji oder kleines Profilbild. */
export function Avatar({ name, color, size = 40, className, avatar }: { name: string; color: string; size?: number; className?: string; avatar?: string }) {
  const initials = name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
  const base = cn('inline-flex items-center justify-center rounded-full font-bold text-black shrink-0 ring-2 ring-white/10 overflow-hidden', className);
  if (avatar?.startsWith('data:image/')) {
    return <img src={avatar} alt="" aria-hidden className={base} style={{ width: size, height: size, objectFit: 'cover' }} />;
  }
  return (
    <span className={base} style={{ width: size, height: size, background: `linear-gradient(135deg, ${color}, ${color}aa)`, fontSize: avatar ? size * 0.55 : size * 0.38 }} aria-hidden>
      {avatar || initials}
    </span>
  );
}
