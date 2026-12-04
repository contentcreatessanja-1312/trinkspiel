import { EMPTY_ARRAY } from '@/lib/empty';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EyeOff, Smartphone, Check, Loader2 } from 'lucide-react';
import { useGameState, useSession } from '@/store/session';
import { useRoom, hostRequest, hostCancel, hostIsRequestActive, isRemote } from '@/realtime/room';
import type { PlayerPrompt, PromptResponse } from '@/realtime/protocol';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PromptForm } from './PromptForm';
import { playSound } from '@/lib/sound';

interface FlowState {
  idx: number;
  stage: 'pass' | 'show';
  responses: Record<string, PromptResponse>;
}

/**
 * Verteilt geheime Informationen/Abfragen an einzelne Spieler.
 * - Gemeinschaftsgerät: „Gib das Gerät an …“ → Bestätigung → Anzeige → verbergen.
 * - Mehrgeräte-Modus: verbundene Spieler erhalten die Abfrage verschlüsselt auf ihr Handy.
 */
export function PlayerPromptsFlow({
  flowKey,
  prompts,
  onComplete,
  heading,
}: {
  flowKey: string;
  prompts: PlayerPrompt[];
  onComplete: (responses: Record<string, PromptResponse>) => void;
  heading?: string;
}) {
  const [st, setSt] = useGameState<FlowState>(flowKey, { idx: 0, stage: 'pass', responses: {} });
  const players = useSession((s) => s.session?.players ?? EMPTY_ARRAY);
  const remoteResponses = useRoom((s) => s.responses);
  const roomRole = useRoom((s) => s.role);
  const done = useRef(false);
  const [, setTick] = useState(0);

  const local = useMemo(() => prompts.filter((p) => !isRemote(p.playerId)), [prompts, roomRole]); // eslint-disable-line
  const remote = useMemo(() => prompts.filter((p) => isRemote(p.playerId)), [prompts, roomRole]); // eslint-disable-line
  const reqId = (pid: string) => `${flowKey}:${pid}`;

  // Remote-Abfragen verschicken (idempotent)
  useEffect(() => {
    for (const p of remote) {
      const id = reqId(p.playerId);
      if (!hostIsRequestActive(id) && !remoteResponses[id]?.[p.playerId]) void hostRequest(id, p);
    }
    const iv = setInterval(() => setTick((n) => n + 1), 1500);
    return () => clearInterval(iv);
  }, [remote]); // eslint-disable-line

  const remoteGot: Record<string, PromptResponse> = {};
  for (const p of remote) {
    const r = remoteResponses[reqId(p.playerId)]?.[p.playerId];
    if (r) remoteGot[p.playerId] = r;
  }
  const localDone = st.idx >= local.length;
  const remoteMissing = remote.filter((p) => !remoteGot[p.playerId]);

  const finish = (force = false) => {
    if (done.current) return;
    if (!force && (!localDone || remoteMissing.length > 0)) return;
    done.current = true;
    remote.forEach((p) => hostCancel(reqId(p.playerId)));
    playSound('success');
    onComplete({ ...st.responses, ...remoteGot });
    useSession.getState().clearGameState(flowKey);
  };

  useEffect(() => {
    finish();
  });

  const nameOf = (id: string) => players.find((p) => p.id === id);

  if (!localDone) {
    const cur = local[st.idx];
    const pl = nameOf(cur.playerId);
    if (st.stage === 'pass') {
      return (
        <Card className="text-center py-10 anim-pop">
          {heading && <div className="text-sm text-muted mb-4">{heading}</div>}
          <div className="text-xs uppercase tracking-widest text-muted mb-1">Geheim · {st.idx + 1} von {local.length}</div>
          <div className="flex justify-center my-4">{pl && <Avatar name={pl.name} color={pl.color} avatar={pl.avatar} size={84} className="anim-pulse" />}</div>
          <h2 className="text-2xl font-black mb-2">Gib das Gerät an {pl?.name ?? 'den nächsten Spieler'}</h2>
          <p className="text-muted mb-8">Alle anderen schauen bitte weg. 🙈</p>
          <Button size="xl" block onClick={() => setSt({ ...st, stage: 'show' })}>
            Ich bin {pl?.name} – anzeigen
          </Button>
        </Card>
      );
    }
    return (
      <Card className="py-6">
        <div className="flex items-center gap-2 mb-4 text-sm text-muted">
          <EyeOff size={16} /> Nur für {pl?.name}
        </div>
        <PromptForm
          key={cur.playerId + st.idx}
          prompt={cur}
          onSubmit={(r) => {
            playSound('pop');
            setSt({ idx: st.idx + 1, stage: 'pass', responses: { ...st.responses, [cur.playerId]: r } });
          }}
        />
      </Card>
    );
  }

  // Warten auf Handys
  return (
    <Card className="py-8 text-center">
      <Smartphone className="mx-auto mb-3 text-neon-cyan" size={40} />
      <h2 className="text-xl font-black mb-1">Warte auf die Handys …</h2>
      <p className="text-muted mb-5">Die Spieler antworten jetzt geheim auf ihren eigenen Geräten.</p>
      <div className="grid gap-2 text-left mb-6">
        {remote.map((p) => {
          const pl = nameOf(p.playerId);
          const ok = !!remoteGot[p.playerId];
          return (
            <div key={p.playerId} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2">
              {pl && <Avatar name={pl.name} color={pl.color} avatar={pl.avatar} size={32} />}
              <span className="flex-1 font-semibold">{pl?.name ?? 'Unbekannt'}</span>
              {ok ? <Check className="text-emerald-400" /> : <Loader2 className="animate-spin text-muted" size={18} />}
            </div>
          );
        })}
      </div>
      <Button variant="secondary" onClick={() => finish(true)}>
        Ohne fehlende Antworten fortfahren
      </Button>
    </Card>
  );
}
