import type { WireMsg } from './protocol';

export type TransportKind = 'local' | 'supabase';

export interface Transport {
  kind: TransportKind;
  send: (m: WireMsg) => void;
  subscribe: (cb: (m: WireMsg) => void) => () => void;
  close: () => void;
}

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export function onlineConfigured(): boolean {
  return !!(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function transportKind(): TransportKind {
  return onlineConfigured() ? 'supabase' : 'local';
}

/** Demo-Transport: funktioniert nur zwischen Tabs/Fenstern desselben Browsers auf demselben Gerät. */
function localTransport(code: string): Transport {
  if (typeof BroadcastChannel === 'undefined') {
    throw new Error('Dein Browser unterstützt den lokalen Demo-Kanal nicht.');
  }
  const ch = new BroadcastChannel('pz-room-' + code);
  const listeners = new Set<(m: WireMsg) => void>();
  ch.onmessage = (e) => listeners.forEach((l) => l(e.data as WireMsg));
  return {
    kind: 'local',
    send: (m) => ch.postMessage(m),
    subscribe: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    close: () => ch.close(),
  };
}

async function supabaseTransport(code: string): Promise<Transport> {
  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const listeners = new Set<(m: WireMsg) => void>();
  const channel = client.channel('pz-room-' + code, { config: { broadcast: { self: false, ack: false } } });
  channel.on('broadcast', { event: 'm' }, ({ payload }) => listeners.forEach((l) => l(payload as WireMsg)));
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Zeitüberschreitung beim Verbinden mit dem Server.')), 10000);
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        clearTimeout(timer);
        resolve();
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        clearTimeout(timer);
        reject(new Error('Verbindung zum Echtzeit-Server fehlgeschlagen.'));
      }
    });
  });
  return {
    kind: 'supabase',
    send: (m) => {
      void channel.send({ type: 'broadcast', event: 'm', payload: m });
    },
    subscribe: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    close: () => {
      void client.removeChannel(channel);
    },
  };
}

export async function openTransport(code: string): Promise<Transport> {
  return onlineConfigured() ? supabaseTransport(code) : localTransport(code);
}
