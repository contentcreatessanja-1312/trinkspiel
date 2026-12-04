import { useSettings } from '@/store/settings';
import { useSession } from '@/store/session';
import { useProfiles } from '@/store/profiles';

/** Zeigt (nur wenn aktiviert) einen freiwilligen Trink- bzw. alkoholfreien Hinweis. */
export function DrinkHint({ who }: { who?: string }) {
  const globalMode = useSettings((s) => s.drinkMode);
  const blocked = useSession((s) => s.drinkBlocked);
  // Möchte jemand aus der Runde keine Trink-Hinweise, gibt es für alle nur alkoholfreie Varianten – ohne Namen zu nennen
  const someoneOptsOut = useSession((s) => s.session?.players.some((p) => p.profileId && useProfiles.getState().profiles.find((x) => x.id === p.profileId)?.settings.noDrinkHints) ?? false);
  const mode = globalMode === 'optional' && someoneOptsOut ? 'alkoholfrei' : globalMode;
  if (mode === 'aus') return null;
  if (blocked)
    return <p className="text-xs text-muted text-center mt-3">💧 Trinkhinweise sind gerade pausiert – Wasser-Runde für alle, die mögen.</p>;
  const prefix = who ? `${who}: ` : '';
  return (
    <p className="text-xs text-center mt-3 rounded-xl bg-surface-2/70 border border-line px-3 py-2 text-muted">
      {mode === 'optional'
        ? `${prefix}Freiwillig: 1 Schluck deines Getränks – oder alkoholfrei, oder einfach „Pass“. Niemand muss.`
        : `${prefix}Freiwillige alkoholfreie Mini-Aufgabe: einen Schluck Wasser, 5 Kniebeugen oder ein Kompliment verteilen – oder „Pass“.`}
    </p>
  );
}
