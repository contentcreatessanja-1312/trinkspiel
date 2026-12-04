import type { MoodValues, MusicStatus, MusicWish } from '@/types';
import type { NewWish } from '@/store/music';

export interface PublicPlayer {
  id: string;
  name: string;
  color: string;
  online: boolean;
  isHost?: boolean;
}

export interface PublicScreen {
  title: string;
  text?: string;
  sub?: string;
}

export interface PublicState {
  hostPub: JsonWebKey;
  groupName: string;
  players: PublicPlayer[];
  scores: Record<string, number> | null;
  gameName: string | null;
  screen: PublicScreen | null;
  paused: boolean;
  music: MusicWish[];
  moodCheckId: string | null;
  ended: boolean;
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
  | { type: 'clearSecrets' };

export type GuestPrivate =
  | { type: 'response'; requestId: string; response: PromptResponse }
  | { type: 'music_add'; wish: NewWish }
  | { type: 'music_like'; wishId: string }
  | { type: 'mood'; checkId: string; values: MoodValues };

export type WireMsg =
  | { t: 'join'; playerId: string; name: string; pub: JsonWebKey }
  | { t: 'leave'; playerId: string }
  | { t: 'hello' }
  | { t: 'state'; state: PublicState }
  | { t: 'priv'; to: string; iv: string; data: string }
  | { t: 'gpriv'; from: string; iv: string; data: string }
  | { t: 'kick'; playerId: string; reason: string }
  | { t: 'host_status'; status: MusicStatus; wishId: string };
