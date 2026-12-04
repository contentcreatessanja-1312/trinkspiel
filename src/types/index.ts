export type ID = string;

export interface Player {
  id: ID;
  name: string;
  color: string;
  /** Im Mehrgeräte-Modus: ist dieser Spieler mit eigenem Gerät verbunden? */
  remote?: boolean;
  online?: boolean;
  isHost?: boolean;
}

export type Difficulty = 'leicht' | 'mittel' | 'hart';
export type SessionMode = 'shared' | 'multi';

export interface HistoryEntry {
  id: ID;
  at: number;
  gameId: string;
  text: string;
}

export interface Session {
  id: ID;
  groupName: string;
  mode: SessionMode;
  players: Player[];
  scoringEnabled: boolean;
  difficulty: Difficulty;
  /** Optionale Gesamtspielzeit in Minuten (0 = aus) */
  timeLimitMin: number;
  startedAt: number;
  /** Spielplan (IDs aus der Spielebibliothek) */
  playlist: string[];
  currentIndex: number;
  scores: Record<ID, number>;
  history: HistoryEntry[];
  /** Persistenter Zustand pro Spiel – damit nichts beim Seitenwechsel verloren geht */
  gameStates: Record<string, unknown>;
  paused: boolean;
  roomCode?: string;
  ended?: boolean;
}

export type MusicStatus = 'neu' | 'vorgeschlagen' | 'spielt' | 'gespielt' | 'uebersprungen';

export interface MusicWish {
  id: ID;
  title: string;
  artist: string;
  message?: string;
  link?: string;
  by: string;
  byId?: ID;
  at: number;
  likes: ID[];
  status: MusicStatus;
}

export interface MoodValues {
  wellbeing: number;
  comfort: number;
  energy: number;
}

export interface MoodCheck {
  id: ID;
  at: number;
  /** Anonyme Antworten – bewusst ohne Spielerzuordnung gespeichert */
  answers: MoodValues[];
  closed: boolean;
}
