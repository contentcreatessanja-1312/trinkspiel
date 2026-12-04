export type ID = string;

export interface Player {
  id: ID;
  name: string;
  color: string;
  /** Im Mehrgeräte-Modus: ist dieser Spieler mit eigenem Gerät verbunden? */
  remote?: boolean;
  online?: boolean;
  isHost?: boolean;
  /** Verknüpftes dauerhaftes Spielerprofil */
  profileId?: ID;
  /** Emoji oder kleines Profilbild (data:image/…) */
  avatar?: string;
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
  /** Aktuell geöffnetes Spiel – Punkte werden diesem Spiel zugeordnet */
  activeGameId?: string;
  /** Punkte je Spiel (für Gewinner pro Spiel) */
  gameScores?: Record<string, Record<ID, number>>;
  /** Tatsächlich gespielte Spiele in Reihenfolge */
  played?: string[];
  /** Gruppe (für Erinnerungen und Rückblicke) */
  groupId?: ID;
  /** Chronik des Abends */
  timeline?: TimelineEvent[];
  /** Bereits genutzte Überraschungen/Foto-Challenges (keine Wiederholung) */
  usedEvents?: string[];
}

// ---------- Profile, Spieleabende, Erinnerungen ----------

export interface ProfileSettings {
  /** Nie für Personen-Foto-Challenges auswählen */
  photoOptOut: boolean;
  /** Für mich keine Trink-Hinweise anzeigen */
  noDrinkHints: boolean;
  /** Sensible Fragen ausblenden, wenn ich mitspiele */
  hideSensitive: boolean;
  /** Lieblingskategorie (für Vorschläge) */
  favoriteCategory?: string;
}

export interface Profile {
  id: ID;
  name: string;
  color: string;
  avatar?: string;
  createdAt: number;
  updatedAt: number;
  settings: ProfileSettings;
  /** Profil gehört zur Person, die dieses Gerät benutzt */
  isMe?: boolean;
  /**
   * Geheimer Identitätsschlüssel – nur auf dem Gerät der Person selbst.
   * Wird für Mehrgeräte-Anmeldung und Wiederherstellung genutzt.
   */
  secret?: string;
  /** Bei fremden Profilen: SHA-256-Hash des Schlüssels (Profil kann nicht per Name übernommen werden) */
  secretHash?: string;
  /** Profil wurde von einem anderen Gerät übernommen (Mehrgeräte-Modus) */
  fromRemote?: boolean;
}

export interface Group {
  id: ID;
  name: string;
  createdAt: number;
  /** Optionale PIN (SHA-256) – schützt Erinnerungen dieser Gruppe auf geteilten Geräten */
  pinHash?: string;
}

export type TimelineType = 'start' | 'game' | 'win' | 'photo' | 'challenge' | 'surprise' | 'mood' | 'music' | 'pause' | 'join' | 'end' | 'note';

export interface TimelineEvent {
  id: ID;
  at: number;
  type: TimelineType;
  text: string;
  gameId?: string;
  photoId?: ID;
}

export interface EveningParticipant {
  playerId: ID;
  profileId?: ID;
  name: string;
  color: string;
  avatar?: string;
  score: number;
  place: number;
}

export interface EveningGame {
  gameId: string;
  name: string;
  emoji: string;
  scores: Record<ID, number>;
  winners: ID[];
}

export interface Evening {
  id: ID;
  groupId?: ID;
  groupName: string;
  mode: SessionMode;
  startedAt: number;
  endedAt: number;
  scoringEnabled: boolean;
  participants: EveningParticipant[];
  games: EveningGame[];
  history: HistoryEntry[];
  timeline: TimelineEvent[];
  /** Auf diesem Gerät als Gast mitgespielt (Daten vom Gastgeber) */
  asGuest?: boolean;
  /** Mein Spieler-ID an diesem Abend (für Gast-Ansicht) */
  myPlayerId?: ID;
}

export type PhotoChallengeKind = 'gruppe' | 'personen' | 'kreativ' | 'frei';

export interface PhotoChallenge {
  id: ID;
  kind: PhotoChallengeKind;
  title: string;
  text: string;
  /** Beteiligte Spieler (leer = ganze Gruppe) */
  playerIds: ID[];
  names: string[];
}

export interface PhotoMeta {
  id: ID;
  takenAt: number;
  /** Spieleabend (Session-ID) – leer = ohne Abend */
  eveningId?: ID;
  eveningName?: string;
  groupId?: ID;
  challenge?: { title: string; text: string; kind: PhotoChallengeKind };
  profileIds: ID[];
  names: string[];
  /** Wer hat das Foto aufgenommen/geteilt */
  by?: string;
  /** Alle abgebildeten Personen haben zugestimmt */
  consent: boolean;
  width: number;
  height: number;
  bytes: number;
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
