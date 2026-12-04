import type { ComponentType } from 'react';
import type { Difficulty, Player } from '@/types';

export type CategoryId = 'klassiker' | 'lustig' | 'kreativ' | 'strategie' | 'digital' | 'doerfchen';

export interface CategoryDef {
  id: CategoryId;
  name: string;
  emoji: string;
  short: string;
  gradient: string;
}

export interface GameProps {
  gameId: string;
  /** Präfix für persistenten Spielzustand */
  stateKey: string;
  players: Player[];
}

export interface GameDef {
  id: string;
  name: string;
  emoji: string;
  category: CategoryId;
  short: string;
  description: string;
  howTo: string[];
  rules: string[];
  scoring?: string;
  settings?: string[];
  minPlayers: number;
  maxPlayers: number;
  durationMin: [number, number];
  difficulty: Difficulty;
  /** ruhiges Spiel – wird bei schlechter Stimmung empfohlen */
  calm?: boolean;
  secret?: boolean;
  component: ComponentType<GameProps>;
}

export const CATEGORIES: CategoryDef[] = [
  { id: 'klassiker', name: 'Klassiker & Wissen', emoji: '🏆', short: 'Quiz, Wörter, Schätzen', gradient: 'from-[#1e3a8a] to-[#4c1d95]' },
  { id: 'lustig', name: 'Lustige Gruppenspiele', emoji: '😆', short: 'Fragen, Geständnisse, Lachen', gradient: 'from-[#7c2d12] to-[#86198f]' },
  { id: 'kreativ', name: 'Kreativität & Schauspiel', emoji: '🎭', short: 'Pantomime, Impro, Raten', gradient: 'from-[#14532d] to-[#1e3a8a]' },
  { id: 'strategie', name: 'Strategie & Täuschung', emoji: '🕵️', short: 'Rollen, Bluffs, Verräter', gradient: 'from-[#1e1b4b] to-[#155e75]' },
  { id: 'digital', name: 'Digitale Partyspiele', emoji: '🎲', short: 'Generatoren & Chaos', gradient: 'from-[#312e81] to-[#0e7490]' },
  { id: 'doerfchen', name: 'Dörfchen-Spiele', emoji: '🏡', short: 'Eure eigenen Varianten', gradient: 'from-[#78350f] to-[#7c2d12]' },
];
