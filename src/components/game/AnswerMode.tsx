import { Segmented } from '@/components/ui/Field';
import { useSettings, type AnswerMode } from '@/store/settings';
import { useSession } from '@/store/session';

/**
 * Standard-Antwortmodus für ein Spiel.
 * - always: Spiele, die sonst Papier bräuchten → immer die Einstellung.
 * - multi: schnelle Spiele → „Am Handy“ nur, wenn jeder ein eigenes Handy hat (sonst würde das Gerät ständig herumgereicht).
 */
export function defaultAnswerMode(kind: 'always' | 'multi'): AnswerMode {
  const pref = useSettings.getState().answerMode ?? 'handy';
  if (kind === 'always') return pref;
  return pref === 'handy' && useSession.getState().session?.mode === 'multi' ? 'handy' : 'laut';
}

/** Einheitliche Auswahl „Am Handy“ / „Laut“ bzw. „Auf Papier“ für alle Spiele mit Antworten. */
export function AnswerModePicker({ value, onChange, lautLabel = '🗣️ Laut & Handzeichen', handyHint, lautHint }: {
  value: AnswerMode;
  onChange: (v: AnswerMode) => void;
  lautLabel?: string;
  handyHint: string;
  lautHint: string;
}) {
  const multi = useSession((s) => s.session?.mode === 'multi');
  return (
    <div className="py-3">
      <div className="text-sm font-semibold mb-2">So wird geantwortet</div>
      <Segmented<AnswerMode> value={value} onChange={onChange} options={[{ value: 'handy', label: '📱 Am Handy' }, { value: 'laut', label: lautLabel }]} />
      <p className="text-xs text-muted mt-2">
        {value === 'handy' ? handyHint : lautHint}
        {value === 'handy' && !multi && ' Auf einem gemeinsamen Gerät wird das Handy dafür kurz weitergegeben.'}
      </p>
    </div>
  );
}
