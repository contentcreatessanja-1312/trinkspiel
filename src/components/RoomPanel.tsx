import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Link2, RefreshCw, UserX } from 'lucide-react';
import { useRoom, hostKick, startHosting, isPeerOnline } from '@/realtime/room';
import { useSession } from '@/store/session';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/Avatar';
import { toast } from '@/components/ui/Toast';
import { ConfirmDialog } from '@/components/ui/Modal';

export function joinUrl(code: string): string {
  const base = window.location.href.split('#')[0];
  return `${base}#/beitreten?code=${code}`;
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Kopiert!');
  } catch {
    toast('Kopieren nicht möglich – bitte manuell abschreiben.', 'error');
  }
}

export function RoomPanel() {
  const session = useSession((s) => s.session);
  const room = useRoom();
  const [qr, setQr] = useState<string | null>(null);
  const [kick, setKick] = useState<string | null>(null);
  const code = session?.roomCode;

  useEffect(() => {
    if (!code) return;
    QRCode.toDataURL(joinUrl(code), { margin: 1, width: 360, color: { dark: '#0a0820', light: '#ffffff' } }).then(setQr).catch(() => setQr(null));
  }, [code]);

  if (!session || !code) return null;
  const remote = session.players.filter((p) => p.remote);

  return (
    <Card className="text-center">
      <h3 className="text-xl font-black mb-1">Mehrere Handys</h3>
      <p className="text-sm text-muted mb-4">Mitspieler scannen den QR-Code oder geben den Code unter „Beitreten“ ein.</p>
      {room.kind === 'local' && (
        <p className="text-xs rounded-xl bg-amber-950/50 text-amber-100 p-3 mb-4 text-left">
          <b>Probemodus:</b> Es ist kein Verbindungsserver eingerichtet. Beitreten funktioniert nur in einem weiteren Fenster dieses Browsers (z. B. Link unten in neuem Fenster öffnen). Für echte Handys siehe README → Supabase.
        </p>
      )}
      {qr && <img src={qr} alt={`QR-Code zum Beitreten, Code ${code}`} className="mx-auto w-48 h-48 rounded-2xl bg-white p-2" />}
      <div className="mt-3 text-sm text-muted">Oder mit Code:</div>
      <div className="text-4xl font-black tracking-[0.3em] my-1">{code}</div>
      <div className="flex flex-wrap justify-center gap-2 mt-2">
        <Button size="sm" icon={<Copy size={16} />} onClick={() => copy(code)}>Code kopieren</Button>
        <Button size="sm" variant="secondary" icon={<Link2 size={16} />} onClick={() => copy(joinUrl(code))}>Link kopieren</Button>
        {room.kind === 'local' && <Button size="sm" variant="secondary" onClick={() => window.open(joinUrl(code), '_blank')}>In neuem Fenster testen</Button>}
      </div>
      <div className="mt-4 text-sm">
        Status:{' '}
        {room.status === 'connected' ? <b className="text-emerald-300">verbunden</b> : room.status === 'connecting' ? <b>verbinde …</b> : <b className="text-rose-300">{room.error ?? 'getrennt'}</b>}
        {room.status !== 'connected' && room.status !== 'connecting' && (
          <Button size="sm" variant="ghost" icon={<RefreshCw size={14} />} onClick={() => void startHosting(code)}>Neu verbinden</Button>
        )}
      </div>
      {remote.length > 0 && (
        <div className="grid gap-2 mt-4 text-left">
          {remote.map((p) => {
            const online = isPeerOnline(p.id) && p.online !== false;
            return (
              <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2">
                <Avatar name={p.name} color={p.color} avatar={p.avatar} size={30} />
                <span className="flex-1 font-semibold">{p.name}</span>
                <span className={online ? 'text-emerald-300 text-xs' : 'text-muted text-xs'}>{online ? '📱 online' : 'offline'}</span>
                <button className="p-2 text-muted hover:text-rose-300" onClick={() => setKick(p.id)} aria-label={`${p.name} entfernen`}><UserX size={18} /></button>
              </div>
            );
          })}
        </div>
      )}
      <ConfirmDialog open={!!kick} onClose={() => setKick(null)} title="Person entfernen?" text="Die Person wird aus der Runde entfernt und vom Raum getrennt." danger confirmLabel="Entfernen" onConfirm={() => kick && hostKick(kick)} />
    </Card>
  );
}
