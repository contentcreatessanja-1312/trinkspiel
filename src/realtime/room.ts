import { create } from 'zustand';
import { useSession, PLAYER_COLORS } from '@/store/session';
import { useMusic } from '@/store/music';
import { useMood } from '@/store/mood';
import { uid } from '@/lib/id';
import { cryptoAvailable, decryptJson, deriveSharedKey, encryptJson, generateKeyPair, type KeyPair } from './crypto';
import { openTransport, transportKind, type Transport, type TransportKind } from './transport';
import type {
  GuestPrivate,
  HostPrivate,
  PlayerPrompt,
  PromptResponse,
  PublicScreen,
  PublicState,
  WireMsg,
} from './protocol';
import type { MoodValues } from '@/types';
import type { NewWish } from '@/store/music';

export type RoomRole = 'none' | 'host' | 'guest';
export type RoomStatus = 'idle' | 'connecting' | 'connected' | 'waiting' | 'error' | 'kicked' | 'ended';

export interface GuestSecret {
  id: string;
  title: string;
  text: string;
  at: number;
}

interface RoomState {
  role: RoomRole;
  status: RoomStatus;
  error: string | null;
  code: string | null;
  kind: TransportKind;
  // Gastgeber
  responses: Record<string, Record<string, PromptResponse>>;
  screen: PublicScreen | null;
  // Gast
  guestId: string | null;
  guestName: string | null;
  publicState: PublicState | null;
  secrets: GuestSecret[];
  requests: Record<string, PlayerPrompt>;
  notice: { text: string; tone: 'ok' | 'error'; at: number } | null;
}

export const useRoom = create<RoomState>()(() => ({
  role: 'none',
  status: 'idle',
  error: null,
  code: null,
  kind: transportKind(),
  responses: {},
  screen: null,
  guestId: null,
  guestName: null,
  publicState: null,
  secrets: [],
  requests: {},
  notice: null,
}));

// ---------- interner Zustand (nicht reaktiv) ----------
let transport: Transport | null = null;
let keyPair: KeyPair | null = null;
let unsubs: Array<() => void> = [];
const peerKeys = new Map<string, CryptoKey>();
const activeRequests = new Map<string, PlayerPrompt>();
const sentSecrets = new Map<string, HostPrivate[]>();
const moodSubmitted = new Set<string>();
let hostKey: CryptoKey | null = null;
let hostKeyFor = '';
let hostKeyPromise: Promise<CryptoKey> | null = null;
let rev = 0;
let broadcastTimer: ReturnType<typeof setTimeout> | null = null;
let gameNameResolver: (id: string) => string = (id) => id;

export function setGameNameResolver(fn: (id: string) => string): void {
  gameNameResolver = fn;
}

function teardown() {
  unsubs.forEach((u) => u());
  unsubs = [];
  transport?.close();
  transport = null;
  peerKeys.clear();
  activeRequests.clear();
  sentSecrets.clear();
  hostKey = null;
  hostKeyFor = '';
  hostKeyPromise = null;
  if (broadcastTimer) clearTimeout(broadcastTimer);
}

// ================= GASTGEBER =================

function buildState(): PublicState | null {
  const s = useSession.getState().session;
  if (!s || !keyPair) return null;
  const gameId = s.playlist[s.currentIndex];
  const openCheck = useMood.getState().checks.find((c) => !c.closed);
  return {
    hostPub: keyPair.publicJwk,
    groupName: s.groupName,
    players: s.players.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      online: p.isHost ? true : p.remote ? peerKeys.has(p.id) && p.online !== false : true,
      isHost: p.isHost,
    })),
    scores: s.scoringEnabled ? s.scores : null,
    gameName: gameId ? gameNameResolver(gameId) : null,
    screen: useRoom.getState().screen,
    paused: s.paused,
    music: useMusic.getState().bySession[s.id] ?? [],
    moodCheckId: openCheck ? openCheck.id : null,
    ended: !!s.ended,
    rev: ++rev,
  };
}

function scheduleBroadcast() {
  if (useRoom.getState().role !== 'host') return;
  if (broadcastTimer) clearTimeout(broadcastTimer);
  broadcastTimer = setTimeout(() => {
    const st = buildState();
    if (st && transport) transport.send({ t: 'state', state: st });
  }, 120);
}

async function hostSend(playerId: string, payload: HostPrivate): Promise<boolean> {
  const key = peerKeys.get(playerId);
  if (!key || !transport) return false;
  const enc = await encryptJson(key, payload);
  transport.send({ t: 'priv', to: playerId, ...enc });
  return true;
}

async function resendTo(playerId: string) {
  for (const s of sentSecrets.get(playerId) ?? []) await hostSend(playerId, s);
  for (const [requestId, prompt] of activeRequests) {
    if (prompt.playerId === playerId && !useRoom.getState().responses[requestId]?.[playerId]) {
      await hostSend(playerId, { type: 'request', requestId, prompt });
    }
  }
}

async function handleHostMessage(m: WireMsg) {
  const sessionApi = useSession.getState();
  const session = sessionApi.session;
  if (!session || !keyPair) return;
  switch (m.t) {
    case 'join': {
      const existing = session.players.find((p) => p.id === m.playerId);
      if (!existing && session.players.length >= 20) {
        transport?.send({ t: 'kick', playerId: m.playerId, reason: 'Die Runde ist voll (max. 20 Personen).' });
        return;
      }
      const name = m.name.trim().slice(0, 24) || 'Gast';
      try {
        peerKeys.set(m.playerId, await deriveSharedKey(keyPair.privateKey, m.pub));
      } catch {
        return;
      }
      sessionApi.upsertPlayer({
        id: m.playerId,
        name: existing?.name ?? name,
        color: existing?.color ?? PLAYER_COLORS[session.players.length % PLAYER_COLORS.length],
        remote: true,
        online: true,
      });
      scheduleBroadcast();
      await resendTo(m.playerId);
      return;
    }
    case 'leave': {
      const p = session.players.find((x) => x.id === m.playerId);
      if (p) sessionApi.upsertPlayer({ ...p, online: false });
      peerKeys.delete(m.playerId);
      scheduleBroadcast();
      return;
    }
    case 'gpriv': {
      const key = peerKeys.get(m.from);
      if (!key) return;
      let msg: GuestPrivate;
      try {
        msg = await decryptJson<GuestPrivate>(key, m.iv, m.data);
      } catch {
        return;
      }
      const player = session.players.find((p) => p.id === m.from);
      if (!player) return;
      if (msg.type === 'response') {
        const prompt = activeRequests.get(msg.requestId);
        if (!prompt || prompt.playerId !== m.from) return;
        useRoom.setState((st) => ({
          responses: { ...st.responses, [msg.requestId]: { ...(st.responses[msg.requestId] ?? {}), [m.from]: msg.response } },
        }));
      } else if (msg.type === 'music_add') {
        const res = useMusic.getState().add(session.id, { ...msg.wish, by: player.name, byId: player.id });
        await hostSend(m.from, res.ok
          ? { type: 'notice', text: 'Dein Musikwunsch ist auf der Liste! 🎵', tone: 'ok' }
          : { type: 'notice', text: res.error, tone: 'error' });
      } else if (msg.type === 'music_like') {
        useMusic.getState().toggleLike(session.id, msg.wishId, player.id);
      } else if (msg.type === 'mood') {
        const k = msg.checkId + ':' + m.from;
        const open = useMood.getState().checks.find((c) => c.id === msg.checkId && !c.closed);
        if (!open || moodSubmitted.has(k)) return;
        moodSubmitted.add(k);
        useMood.getState().submit(msg.checkId, sanitizeMood(msg.values));
      }
      return;
    }
    default:
      return;
  }
}

function sanitizeMood(v: MoodValues): MoodValues {
  const c = (n: number) => Math.min(10, Math.max(1, Math.round(Number(n) || 5)));
  return { wellbeing: c(v.wellbeing), comfort: c(v.comfort), energy: c(v.energy) };
}

export async function startHosting(code: string): Promise<void> {
  const cur = useRoom.getState();
  if (cur.role === 'host' && cur.code === code && transport) return;
  teardown();
  useRoom.setState({ role: 'host', status: 'connecting', code, error: null, responses: {}, kind: transportKind() });
  try {
    if (!cryptoAvailable()) throw new Error('Verschlüsselung ist nur über HTTPS oder localhost verfügbar.');
    keyPair = await generateKeyPair();
    transport = await openTransport(code);
    unsubs.push(transport.subscribe((m) => void handleHostMessage(m)));
    unsubs.push(useSession.subscribe(scheduleBroadcast));
    unsubs.push(useMusic.subscribe(scheduleBroadcast));
    unsubs.push(useMood.subscribe(scheduleBroadcast));
    useRoom.setState({ status: 'connected' });
    transport.send({ t: 'hello' });
    scheduleBroadcast();
  } catch (e) {
    useRoom.setState({ status: 'error', error: e instanceof Error ? e.message : 'Unbekannter Verbindungsfehler.' });
  }
}

export function stopHosting(): void {
  if (useRoom.getState().role === 'host' && transport) {
    const st = buildState();
    if (st) transport.send({ t: 'state', state: { ...st, ended: true } });
  }
  teardown();
  useRoom.setState({ role: 'none', status: 'idle', code: null, responses: {}, screen: null });
}

export function setScreen(screen: PublicScreen | null): void {
  const cur = useRoom.getState().screen;
  if (JSON.stringify(cur) === JSON.stringify(screen)) return;
  useRoom.setState({ screen });
  scheduleBroadcast();
}

export function isRemote(playerId: string): boolean {
  if (useRoom.getState().role !== 'host') return false;
  const p = useSession.getState().session?.players.find((x) => x.id === playerId);
  return !!p?.remote;
}

export function isPeerOnline(playerId: string): boolean {
  return peerKeys.has(playerId);
}

export async function hostRequest(requestId: string, prompt: PlayerPrompt): Promise<boolean> {
  activeRequests.set(requestId, prompt);
  return hostSend(prompt.playerId, { type: 'request', requestId, prompt });
}

export function hostCancel(requestId: string): void {
  const p = activeRequests.get(requestId);
  activeRequests.delete(requestId);
  if (p) void hostSend(p.playerId, { type: 'cancel', requestId });
}

export function hostIsRequestActive(requestId: string): boolean {
  return activeRequests.has(requestId);
}

export async function hostSecret(playerId: string, title: string, text: string): Promise<boolean> {
  const payload: HostPrivate = { type: 'secret', id: uid('sec_'), title, text, at: Date.now() };
  sentSecrets.set(playerId, [...(sentSecrets.get(playerId) ?? []), payload].slice(-10));
  return hostSend(playerId, payload);
}

export function hostClearSecrets(): void {
  for (const id of peerKeys.keys()) {
    sentSecrets.delete(id);
    void hostSend(id, { type: 'clearSecrets' });
  }
}

export function hostKick(playerId: string): void {
  transport?.send({ t: 'kick', playerId, reason: 'Der Gastgeber hat dich aus der Runde entfernt.' });
  peerKeys.delete(playerId);
  useSession.getState().removePlayer(playerId);
}

// ================= GAST =================

// Pro Browser-Tab (sessionStorage): Reload behält die Identität,
// mehrere Tabs im selben Browser (Demo-Modus) sind getrennte Personen.
const memIds = new Map<string, string>();
function guestIdFor(code: string): string {
  const k = 'pz-guest-' + code;
  let id: string | null = null;
  try { id = sessionStorage.getItem(k); } catch { id = memIds.get(k) ?? null; }
  if (!id) {
    id = uid('p_');
    try { sessionStorage.setItem(k, id); } catch { memIds.set(k, id); }
  }
  return id;
}

function persistGuestSecrets() {
  const st = useRoom.getState();
  if (st.code) {
    try {
      sessionStorage.setItem('pz-secrets-' + st.code, JSON.stringify(st.secrets));
    } catch {
      /* egal */
    }
  }
}

async function getHostKey(pub: JsonWebKey): Promise<CryptoKey> {
  const fp = JSON.stringify(pub);
  if (hostKey && hostKeyFor === fp) return hostKey;
  if (!hostKeyPromise || hostKeyFor !== fp) {
    hostKeyFor = fp;
    hostKeyPromise = deriveSharedKey(keyPair!.privateKey, pub).then((k) => (hostKey = k));
  }
  return hostKeyPromise;
}

function sendJoin() {
  const st = useRoom.getState();
  if (!transport || !keyPair || !st.guestId) return;
  transport.send({ t: 'join', playerId: st.guestId, name: st.guestName ?? 'Gast', pub: keyPair.publicJwk });
}

async function handleGuestMessage(m: WireMsg) {
  const st = useRoom.getState();
  switch (m.t) {
    case 'hello':
      sendJoin();
      return;
    case 'state': {
      const prevPub = st.publicState?.hostPub;
      useRoom.setState({
        publicState: m.state,
        status: m.state.ended ? 'ended' : st.status === 'kicked' ? 'kicked' : 'connected',
      });
      if (!prevPub || JSON.stringify(prevPub) !== JSON.stringify(m.state.hostPub)) {
        void getHostKey(m.state.hostPub);
        // Gastgeber neu gestartet → erneut anmelden, falls wir nicht in der Liste stehen
        if (!m.state.players.some((p) => p.id === st.guestId)) sendJoin();
      }
      return;
    }
    case 'kick':
      if (m.playerId === st.guestId) {
        useRoom.setState({ status: 'kicked', error: m.reason });
        teardown();
      }
      return;
    case 'priv': {
      if (m.to !== st.guestId || !st.publicState) return;
      let msg: HostPrivate;
      try {
        const key = await getHostKey(st.publicState.hostPub);
        msg = await decryptJson<HostPrivate>(key, m.iv, m.data);
      } catch {
        return;
      }
      if (msg.type === 'secret') {
        const exists = useRoom.getState().secrets.some((s) => s.id === msg.id);
        if (!exists) {
          useRoom.setState((s) => ({ secrets: [{ id: msg.id, title: msg.title, text: msg.text, at: msg.at }, ...s.secrets].slice(0, 10) }));
          persistGuestSecrets();
        }
      } else if (msg.type === 'clearSecrets') {
        useRoom.setState({ secrets: [] });
        persistGuestSecrets();
      } else if (msg.type === 'request') {
        useRoom.setState((s) => ({ requests: { ...s.requests, [msg.requestId]: msg.prompt } }));
      } else if (msg.type === 'cancel') {
        useRoom.setState((s) => {
          const r = { ...s.requests };
          delete r[msg.requestId];
          return { requests: r };
        });
      } else if (msg.type === 'notice') {
        useRoom.setState({ notice: { text: msg.text, tone: msg.tone, at: Date.now() } });
      }
      return;
    }
    default:
      return;
  }
}

export async function joinRoom(code: string, name: string): Promise<void> {
  teardown();
  const clean = code.trim().toUpperCase();
  let secrets: GuestSecret[] = [];
  try {
    secrets = JSON.parse(sessionStorage.getItem('pz-secrets-' + clean) ?? '[]');
  } catch {
    secrets = [];
  }
  useRoom.setState({
    role: 'guest',
    status: 'connecting',
    code: clean,
    error: null,
    guestId: guestIdFor(clean),
    guestName: name.trim().slice(0, 24),
    publicState: null,
    secrets,
    requests: {},
    kind: transportKind(),
  });
  try {
    if (!cryptoAvailable()) throw new Error('Verschlüsselung ist nur über HTTPS oder localhost verfügbar.');
    keyPair = await generateKeyPair();
    transport = await openTransport(clean);
    unsubs.push(transport.subscribe((m) => void handleGuestMessage(m)));
    useRoom.setState({ status: 'waiting' });
    sendJoin();
  } catch (e) {
    useRoom.setState({ status: 'error', error: e instanceof Error ? e.message : 'Verbindung fehlgeschlagen.' });
  }
}

export function leaveRoom(): void {
  const st = useRoom.getState();
  if (st.role === 'guest' && transport && st.guestId) transport.send({ t: 'leave', playerId: st.guestId });
  teardown();
  useRoom.setState({ role: 'none', status: 'idle', code: null, publicState: null, secrets: [], requests: {} });
}

async function guestSend(payload: GuestPrivate): Promise<boolean> {
  const st = useRoom.getState();
  if (!transport || !st.publicState || !st.guestId) return false;
  const key = await getHostKey(st.publicState.hostPub);
  const enc = await encryptJson(key, payload);
  transport.send({ t: 'gpriv', from: st.guestId, ...enc });
  return true;
}

export async function guestRespond(requestId: string, response: PromptResponse): Promise<boolean> {
  const ok = await guestSend({ type: 'response', requestId, response });
  if (ok) {
    useRoom.setState((s) => {
      const r = { ...s.requests };
      delete r[requestId];
      return { requests: r };
    });
  }
  return ok;
}

export const guestAddMusic = (wish: NewWish) => guestSend({ type: 'music_add', wish });
export const guestLikeMusic = (wishId: string) => guestSend({ type: 'music_like', wishId });
export const guestSubmitMood = (checkId: string, values: MoodValues) => guestSend({ type: 'mood', checkId, values });

/** Merkt sich eine bestätigte geheime Info auf dem eigenen Handy (z. B. Rolle). */
export function guestRememberSecret(title: string, text: string): void {
  useRoom.setState((s) => ({ secrets: [{ id: uid('sec_'), title, text, at: Date.now() }, ...s.secrets].slice(0, 10) }));
  persistGuestSecrets();
}
