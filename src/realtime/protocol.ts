import type { Evening, MoodValues, MusicStatus, MusicWish } from '@/types';
import type { ProfileCard } from '@/store/profiles';
import type { NewWish } from '@/store/music';

export interface PublicPlayer {
  id: string;
  name: string;
  color: string;
  online: boolean;
  isHost?: boolean;
  avatar?: string;
  /** Mit dauerhaftem Profil verknüpft */
  hasProfile?: boolean;
}

/** Aktuelles Gruppenereignis (Foto-Aufgabe oder Überraschung) – für alle sichtbar. */
export interface PublicEvent {
  id: string;
  kind: 'foto' | 'surprise';
  title: string;
  text: string;
  names: string[];
  playerIds: string[];
}

export interface PublicScreen {
  title: string;
  text?: string;
  sub?: string;
}

export interface PublicState {
  hostPub: JsonWebKey;
  sessionId: string;
  groupName: string;
  players: PublicPlayer[];
  scores: Record<string, number> | null;
  gameName: string | null;
  screen: PublicScreen | null;
  paused: boolean;
  music: MusicWish[];
  moodCheckId: string | null;
  ended: boolean;
  event: PublicEvent | null;
  /** Nur am Ende: Ergebnisse für die Abend-Chronik der Gäste */
  summary?: Evening;
  rev: number;
}

export type PromptKind = 'info' | 'choice' | 'text';

export interface PromptOption {
  id: string;
  label: string;
}

/** Eine Aufforderung an genau einen Spieler (geheim). */
export interface PlayerPrompt {
  playerId: string;
  title: string;
  text?: string;
  /** Hervorgehobene geheime Information (z. B. Rolle oder Wort) */
  secret?: string;
  kind: PromptKind;
  options?: PromptOption[];
  fields?: string[];
  confirmLabel?: string;
  /** Zeitlimit in Sekunden: läuft ab Anzeige, danach wird automatisch abgegeben */
  seconds?: number;
}

export interface PromptResponse {
  choice?: string;
  values?: string[];
}

export type HostPrivate =
  | { type: 'secret'; id: string; title: string; text: string; at: number }
  | { type: 'request'; requestId: string; prompt: PlayerPrompt }
  | { type: 'cancel'; requestId: string }
  | { type: 'notice'; text: string; tone: 'ok' | 'error' }
  | { type: 'clearSecrets' }
  | { type: 'profileLinked'; ok: boolean; reason?: string };

export type GuestPrivate =
  | { type: 'response'; requestId: string; response: PromptResponse }
  | { type: 'music_add'; wish: NewWish }
  | { type: 'music_like'; wishId: string }
  | { type: 'mood'; checkId: string; values: MoodValues }
  /** Profil verknüpfen – der Schlüssel beweist die Identität und reist nur verschlüsselt. */
  | { type: 'profile'; card: ProfileCard; secret: string }
  /** Freiwillig geteiltes Erinnerungsfoto (verkleinert, data-URL) */
  | { type: 'photo_share'; image: string; challenge?: { title: string; text: string }; consent: boolean; takenAt: number };

/** Jede Gast-Nachricht trägt eine Einmal-ID – doppelte Zustellungen werden ignoriert. */
export type GuestEnvelope = GuestPrivate & { nonce: string };

export type WireMsg =
  | { t: 'join'; playerId: string; name: string; pub: JsonWebKey }
  | { t: 'leave'; playerId: string }
  | { t: 'hello' }
  | { t: 'state'; state: PublicState }
  | { t: 'priv'; to: string; iv: string; data: string }
  | { t: 'gpriv'; from: string; iv: string; data: string }
  | { t: 'kick'; playerId: string; reason: string }
  | { t: 'host_status'; status: MusicStatus; wishId: string };
