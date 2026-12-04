import { Link } from 'react-router-dom';
import { AREAS } from '@/components/navAreas';
import { PageHeader } from '@/components/Layout';


export default function More() {
  return (
    <div>
      <PageHeader title="Mehr" />
      <div className="grid sm:grid-cols-2 gap-2">
        {AREAS.filter((a) => a.to !== '/').map((a) => (
          <Link key={a.to} to={a.to} className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 hover:border-neon-violet">
            <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#5b21b6] to-[#a21caf] flex items-center justify-center shrink-0"><a.icon size={22} /></span>
            <span><span className="block font-bold">{a.label}</span><span className="block text-xs text-muted">{a.sub}</span></span>
          </Link>
        ))}
      </div>
    </div>
  );
}
