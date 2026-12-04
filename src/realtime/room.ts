import { create } from 'zustand';
import { useSession, PLAYER_COLORS } from '@/store/session';
import { useMusic } from '@/store/music';
import { useMood } from '@/store/mood';
import { useProfiles, type ProfileCard } from '@/store/profiles';
import { usePhotos } from '@/store/photos';
import { useEvenings } from '@/store/evenings';
import { buildEvening } from '@/lib/evening';
import { dataUrlToBlob } from '@/lib/image';
import { uid } from '@/lib/id';
import { cryptoAvailable, decryptJson, deriveSharedKey, encryptJson, generateKeyPair, type KeyPair } from './crypto';
import { openTransport, transportKind, type Transport, type TransportKind } from './transport';
import type {
  GuestEnvelope,
  GuestPrivate,
  PublicEvent,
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
  /** Aktuelle Foto-Challenge/Überraschung für alle Geräte */
  event: PublicEvent | null;
  // Gast
  guestId: string | null;
  guestName: string | null;
  publicState: PublicState | null;
  secrets: GuestSecret[];
  requests: Record<string, PlayerPrompt>;
  notice: { text: string; tone: 'ok' | 'error'; at: number } | null;
  /** Gast: verwendetes eigenes Profil */
  guestProfileId: string | null;
  /** Gast: Status der Profil-Verknüpfung */
  profileLink: 'none' | 'pending' | 'ok' | 'failed';
  /** Gast: Anzahl wartender Nachrichten (Verbindung unterbrochen) */
  queued: number;
}

export const useRoom = create<RoomState>()(() => ({
  role: 'none',
  status: 'idle',
  error: null,
  code: null,
  kind: transportKind(),
  responses: {},
  screen: null,
  event: null,
  guestId: null,
  guestName: null,
  publicState: null,
  secrets: [],
  requests: {},
  notice: null,
  guestProfileId: null,
  profileLink: 'none',
  queued: 0,
}));

// ---------- interner Zustand (nicht reaktiv) ----------
let transport: Transport | null = null;
let keyPair: KeyPair | null = null;
let unsubs: Array<() => void> = [];
const peerKeys = new Map<string, CryptoKey>();
const activeRequests = new Map<string, PlayerPrompt>();
const sentSecrets = new Map<string, HostPrivate[]>();
const moodSubmitted = new Set<string>();
const seenNonces = new Set<string>();
let guestProfile: { card: ProfileCard; secret: string } | null = null;
let pending: GuestPrivate[] = [];
let savedSummaryFor = '';
let lastProfileAt = 0;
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
    sessionId: s.id,
    groupName: s.groupName,
    players: s.players.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      avatar: p.avatar,
      hasProfile: !!p.profileId,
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
    event: useRoom.getState().event,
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
        ...(existing ?? {}),
        id: m.playerId,
        name: existing?.name ?? name,
        color: existing?.color ?? PLAYER_COLORS[session.players.length % PLAYER_COLORS.length],
        remote: true,
        online: true,
      });
      if (!existing) sessionApi.addTimeline('join', `👋 ${name} ist beigetreten`);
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
      let msg: GuestEnvelope;
      try {
        msg = await decryptJson<GuestEnvelope>(key, m.iv, m.data);
      } catch {
        return;
      }
      // Schutz vor doppelten Aktionen (Wiederholungen nach Verbindungsabbruch)
      if (msg.nonce) {
        const nk = m.from + ':' + msg.nonce;
        if (seenNonces.has(nk)) return;
        seenNonces.add(nk);
        if (seenNonces.size > 2000) seenNonces.delete(seenNonces.values().next().value as string);
      }
      const player = session.players.find((p) => p.id === m.from);
      if (!player) return;
      if (msg.type === 'response') {
        const prompt = activeRequests.get(msg.requestId);
        if (!prompt || prompt.playerId !== m.from) return;
        // Erste Antwort zählt – nichts wird überschrieben
        if (useRoom.getState().responses[msg.requestId]?.[m.from]) return;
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
      } else if (msg.type === 'profile') {
        const res = await useProfiles.getState().linkRemote(msg.card, msg.secret);
        if (!res.ok) {
          await hostSend(m.from, { type: 'profileLinked', ok: false, reason: res.reason });
          return;
        }
        const cur = useSession.getState().session;
        const clash = cur?.players.find((p) => p.id !== m.from && p.profileId === res.profile.id && (p.isHost || !p.remote || peerKeys.has(p.id)));
        if (clash) {
          await hostSend(m.from, { type: 'profileLinked', ok: false, reason: 'Dieses Profil spielt in der Runde bereits mit – du bist als Gast dabei.' });
          return;
        }
        const me = cur?.players.find((p) => p.id === m.from);
        if (me) useSession.getState().upsertPlayer({ ...me, profileId: res.profile.id, name: res.profile.name, avatar: res.profile.avatar, color: res.profile.color || me.color });
        await hostSend(m.from, { type: 'profileLinked', ok: true });
      } else if (msg.type === 'photo_share') {
        if (typeof msg.image !== 'string' || msg.image.length > 450000 || !/^data:image\/(jpeg|webp|png);base64,/.test(msg.image)) {
          await hostSend(m.from, { type: 'notice', text: 'Foto zu groß oder ungültig.', tone: 'error' });
          return;
        }
        if (!msg.consent) {
          await hostSend(m.from, { type: 'notice', text: 'Ohne Zustimmung aller Abgebildeten wird kein Foto geteilt.', tone: 'error' });
          return;
        }
        try {
          const cur = useSession.getState().session!;
          const meta = await usePhotos.getState().add({
            file: await dataUrlToBlob(msg.image),
            eveningId: cur.id,
            eveningName: cur.groupName,
            groupId: cur.groupId,
            challenge: msg.challenge ? { ...msg.challenge, kind: 'frei' } : undefined,
            profileIds: player.profileId ? [player.profileId] : [],
            names: [player.name],
            by: player.name,
            consent: true,
            takenAt: Math.min(Date.now(), Number(msg.takenAt) || Date.now()),
          });
          useSession.getState().addTimeline('photo', `📸 ${player.name} hat ein Erinnerungsfoto geteilt${msg.challenge ? ` („${msg.challenge.title}“)` : ''}`, { photoId: meta.id });
          await hostSend(m.from, { type: 'notice', text: 'Foto wurde ins gemeinsame Album übernommen. 📸', tone: 'ok' });
        } catch {
          await hostSend(m.from, { type: 'notice', text: 'Foto konnte beim Gastgeber nicht gespeichert werden.', tone: 'error' });
        }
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

/** final = Abend endet (Gäste speichern die Ergebnisse); false = nur unterbrochen. */
export function stopHosting(final = true): void {
  if (useRoom.getState().role === 'host' && transport) {
    const st = buildState();
    const s = useSession.getState().session;
    // Ergebnisse gehen am Ende an alle Gäste (nur Namen, Punkte, Spiele – keine Fotos)
    if (st) transport.send({ t: 'state', state: { ...st, ended: true, event: null, music: [], summary: s && final ? { ...buildEvening(s), history: [] } : undefined } });
  }
  teardown();
  useRoom.setState({ role: 'none', status: 'idle', code: null, responses: {}, screen: null, event: null });
}

/** Zeigt allen Geräten eine Foto-Challenge/Überraschung (oder blendet sie aus). */
export function setRoomEvent(event: PublicEvent | null): void {
  useRoom.setState({ event });
  scheduleBroadcast();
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

function sendProfile() {
  if (!guestProfile) return;
  lastProfileAt = Date.now();
  useRoom.setState({ profileLink: 'pending' });
  void guestSend({ type: 'profile', card: guestProfile.card, secret: guestProfile.secret });
}

/** Ergebnisse eines beendeten Abends in der eigenen Chronik speichern (einmalig). */
function saveGuestSummary(summary: NonNullable<PublicState['summary']>) {
  if (savedSummaryFor === summary.id) return;
  savedSummaryFor = summary.id;
  const myId = useRoom.getState().guestId ?? undefined;
  const participants = summary.participants.map((p) => (p.playerId === myId && guestProfile ? { ...p, profileId: guestProfile.card.id } : p));
  useEvenings.getState().save({ ...summary, participants, asGuest: true, myPlayerId: myId });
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
      const meInState = m.state.players.find((p) => p.id === st.guestId);
      const link = useRoom.getState().profileLink;
      if (meInState && guestProfile && !meInState.hasProfile && link !== 'failed' && (link !== 'pending' || Date.now() - lastProfileAt > 4000)) sendProfile();
      if (meInState) void flushPending();
      if (m.state.ended && m.state.summary) saveGuestSummary(m.state.summary);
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
      } else if (msg.type === 'profileLinked') {
        useRoom.setState({ profileLink: msg.ok ? 'ok' : 'failed' });
        if (!msg.ok && msg.reason) useRoom.setState({ notice: { text: msg.reason, tone: 'error', at: Date.now() } });
      }
      return;
    }
    default:
      return;
  }
}

export async function joinRoom(code: string, name: string, profile?: { card: ProfileCard; secret: string } | null): Promise<void> {
  teardown();
  guestProfile = profile ?? null;
  pending = [];
  lastProfileAt = 0;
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
    profileLink: 'none',
    guestProfileId: profile?.card.id ?? null,
    queued: 0,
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

async function guestSendNow(payload: GuestPrivate): Promise<boolean> {
  const st = useRoom.getState();
  if (!transport || !st.publicState || !st.guestId) return false;
  const key = await getHostKey(st.publicState.hostPub);
  const envelope: GuestEnvelope = { ...payload, nonce: uid('n_') };
  const enc = await encryptJson(key, envelope);
  transport.send({ t: 'gpriv', from: st.guestId, ...enc });
  return true;
}

/** Sendet sofort – oder merkt sich die Nachricht, bis die Verbindung wieder steht. */
async function guestSend(payload: GuestPrivate): Promise<boolean> {
  const online = typeof navigator === 'undefined' || navigator.onLine !== false;
  if (online && (await guestSendNow(payload))) return true;
  if (useRoom.getState().role !== 'guest') return false;
  if (payload.type === 'response' || payload.type === 'profile') return false;
  pending = [...pending, payload].slice(-20);
  useRoom.setState({ queued: pending.length });
  return true;
}

async function flushPending() {
  if (!pending.length) return;
  const list = pending;
  pending = [];
  useRoom.setState({ queued: 0 });
  for (const p of list) if (!(await guestSendNow(p))) pending.push(p);
  useRoom.setState({ queued: pending.length });
}

// Nach Verbindungsabbruch: neu anmelden bzw. Stand erneut senden
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    const st = useRoom.getState();
    if (st.role === 'guest') sendJoin();
    if (st.role === 'host') {
      transport?.send({ t: 'hello' });
      scheduleBroadcast();
    }
  });
}

export const guestSharePhoto = (image: string, challenge: { title: string; text: string } | undefined, consent: boolean, takenAt: number) =>
  guestSendNow({ type: 'photo_share', image, challenge, consent, takenAt });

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
