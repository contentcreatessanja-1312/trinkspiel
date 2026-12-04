import { useRef } from 'react';
import { ImagePlus } from 'lucide-react';
import { Avatar } from '@/components/Avatar';
import { toast } from '@/components/ui/Toast';
import { AVATAR_EMOJIS } from '@/store/profiles';
import { PLAYER_COLORS } from '@/lib/colors';
import { avatarFromFile } from '@/lib/image';
import { cn } from '@/lib/cn';

/** Auswahl aus Emojis, Farbe oder eigenem Profilbild (wird auf 96 px verkleinert). */
export function AvatarPicker({ name, color, avatar, onChange }: { name: string; color: string; avatar?: string; onChange: (p: { color?: string; avatar?: string | undefined }) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div>
      <div className="flex items-center gap-4 mb-3">
        <Avatar name={name || '?'} color={color} avatar={avatar} size={72} />
        <div className="grid gap-2">
          <button type="button" className="h-10 px-3 rounded-xl bg-surface-2 border border-line text-sm font-semibold flex items-center gap-2" onClick={() => fileRef.current?.click()}><ImagePlus size={16} /> Profilbild wählen</button>
          {avatar && <button type="button" className="text-sm text-muted text-left" onClick={() => onChange({ avatar: undefined })}>Bild/Emoji entfernen</button>}
        </div>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            onChange({ avatar: await avatarFromFile(f) });
          } catch {
            toast('Bild konnte nicht geladen werden.', 'error');
          }
        }} />
      </div>
      <div className="flex flex-wrap gap-1.5 mb-3" role="group" aria-label="Emoji wählen">
        {AVATAR_EMOJIS.map((e) => (
          <button type="button" key={e} onClick={() => onChange({ avatar: e })} className={cn('w-10 h-10 rounded-xl text-xl', avatar === e ? 'bg-neon-violet/40 ring-2 ring-neon-violet' : 'bg-surface-2')}>{e}</button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Farbe wählen">
        {PLAYER_COLORS.map((c) => (
          <button type="button" key={c} aria-label={`Farbe ${c}`} onClick={() => onChange({ color: c })} className={cn('w-8 h-8 rounded-full', color === c && 'ring-2 ring-white ring-offset-2 ring-offset-surface')} style={{ background: c }} />
        ))}
      </div>
    </div>
  );
}
