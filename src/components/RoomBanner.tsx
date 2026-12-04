import { Link } from 'react-router-dom';
import { Wifi, WifiOff } from 'lucide-react';
import { useRoom } from '@/realtime/room';
import { useSession } from '@/store/session';

export function RoomBanner() {
  const role = useRoom((s) => s.role);
  const status = useRoom((s) => s.status);
  const code = useRoom((s) => s.code);
  const kind = useRoom((s) => s.kind);
  const remote = useSession((s) => s.session?.players.filter((p) => p.remote && p.online !== false).length ?? 0);
  if (role !== 'host') return null;
  return (
    <Link to="/runde" className="block bg-gradient-to-r from-[#1e1b4b] to-[#3b0764] border-b border-line px-4 py-2 text-xs sm:text-sm">
      <div className="max-w-3xl mx-auto flex items-center gap-2">
        {status === 'connected' ? <Wifi size={16} className="text-emerald-400" /> : <WifiOff size={16} className="text-rose-400" />}
        <span className="font-semibold">Raum {code}</span>
        <span className="text-muted">· {remote} Handy{remote === 1 ? '' : 's'} verbunden</span>
        {kind === 'local' && <span className="ml-auto rounded-full bg-amber-400/20 text-amber-200 px-2 py-0.5 font-semibold">Probemodus: nur dieser Browser</span>}
        {status === 'error' && <span className="ml-auto text-rose-300">Verbindungsfehler</span>}
      </div>
    </Link>
  );
}
