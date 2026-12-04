import type { PhotoChallengeKind } from '@/types';

/**
 * Platzhalter: {A}, {B}, {C} = zufällig ausgewählte Personen.
 * people = Anzahl benötigter Personen (0 = ganze Gruppe oder Gruppe entscheidet selbst).
 */
export interface PhotoTemplate {
  id: string;
  kind: PhotoChallengeKind;
  people: 0 | 1 | 2 | 3;
  title: string;
  text: string;
}

export const PHOTO_TEMPLATES: PhotoTemplate[] = [
  // Gruppenfotos
  { id: 'ph-verrueckt', kind: 'gruppe', people: 0, title: 'Gruppenfoto – maximal verrückt', text: 'Zeit für ein Gruppenfoto! Alle schauen so verrückt wie möglich.' },
  { id: 'ph-emotionen', kind: 'gruppe', people: 0, title: 'Gefühlschaos', text: 'Macht ein Gruppenfoto, auf dem jede Person eine andere Emotion darstellt – keine doppelt!' },
  { id: 'ph-1980', kind: 'gruppe', people: 0, title: 'Familienfoto 1980', text: 'Alle tun so, als wären sie auf einem steifen Familienfoto aus dem Jahr 1980. Ernste Blicke, Hände auf die Schultern!' },
  { id: 'ph-nicht-normal', kind: 'gruppe', people: 0, title: 'Bloß nicht normal', text: 'Gruppenfoto, auf dem niemand normal stehen oder sitzen darf. Kreativ, aber sicher bleiben!' },
  { id: 'ph-absurd', kind: 'gruppe', people: 0, title: 'Absurde Pose', text: 'Alle machen gleichzeitig die absurdeste Pose, die ihnen einfällt.' },
  { id: 'ph-dramatisch', kind: 'gruppe', people: 0, title: 'Dramatischer Blick', text: 'Alle schauen gleichzeitig möglichst dramatisch in dieselbe Richtung – als würde dort gleich etwas Unglaubliches passieren.' },
  { id: 'ph-klassenfoto', kind: 'gruppe', people: 0, title: 'Klassenfoto', text: 'Stellt euch wie beim Klassenfoto auf: Große hinten, Kleine vorne – und eine Person schaut garantiert falsch.' },
  { id: 'ph-zeitlupe', kind: 'gruppe', people: 0, title: 'Eingefrorener Moment', text: 'Friert mitten in einer Bewegung ein, als hätte jemand die Pause-Taste gedrückt (Jubeln, Springen, Erschrecken …).' },
  { id: 'ph-band', kind: 'gruppe', people: 0, title: 'Band-Pressefoto', text: 'Ihr seid eine Band kurz vor dem Welterfolg. Macht das offizielle Pressefoto – mit Luftinstrumenten.' },
  // Personen
  { id: 'ph-duo', kind: 'personen', people: 2, title: 'Duo-Foto', text: '{A} und {B} machen jetzt zusammen ein Foto – Pose frei wählbar, Hauptsache mit Stil.' },
  { id: 'ph-filmszene', kind: 'personen', people: 2, title: 'Filmszene zu zweit', text: '{A} und {B} stellen eine Filmszene nach. Die anderen dürfen danach raten, welcher Film es ist.' },
  { id: 'ph-laengste', kind: 'personen', people: 0, title: 'Die längste Freundschaft', text: 'Die zwei Personen, die sich am längsten kennen, machen ein gemeinsames Foto. Die Gruppe entscheidet, wer das ist.' },
  { id: 'ph-trio-pose', kind: 'personen', people: 3, title: 'Trio Absurdo', text: '{A}, {B} und {C} stellen eine möglichst absurde Pose dar.' },
  { id: 'ph-trio-album', kind: 'personen', people: 3, title: 'Albumcover', text: '{A}, {B} und {C} stellen ein Albumcover nach – berühmt oder frei erfunden. Denkt euch einen Albumtitel aus!' },
  { id: 'ph-situation', kind: 'personen', people: 2, title: 'Lustige Situation', text: '{A} und {B} stellen dar: „Wenn das WLAN plötzlich weg ist.“' },
  { id: 'ph-promi-bodyguards', kind: 'personen', people: 1, title: 'Star mit Bodyguards', text: '{A} spielt einen Weltstar auf dem roten Teppich, alle anderen sind die Bodyguards.' },
  { id: 'ph-spiegel', kind: 'personen', people: 2, title: 'Spiegelbild', text: '{A} und {B} stellen sich gegenüber und machen ein Foto, als wären sie Spiegelbilder.' },
  { id: 'ph-superheld', kind: 'personen', people: 1, title: 'Superheld:in', text: '{A} posiert als Superheld:in, die anderen sind die begeisterte Menge im Hintergrund.' },
  // Kreativ
  { id: 'ph-film', kind: 'kreativ', people: 0, title: 'Berühmte Filmszene', text: 'Alle stellen gemeinsam eine berühmte Filmszene nach. Danach wird geraten!' },
  { id: 'ph-werbung', kind: 'kreativ', people: 0, title: 'Werbekampagne', text: 'Macht ein Foto, als wärt ihr eine völlig übertriebene Werbekampagne – für einen beliebigen Gegenstand im Raum.' },
  { id: 'ph-promi-foto', kind: 'kreativ', people: 0, title: 'Promi-Foto', text: 'Stellt ein berühmtes Promi- oder Pressefoto nach, das alle kennen.' },
  { id: 'ph-gemaelde', kind: 'kreativ', people: 0, title: 'Lebendes Gemälde', text: 'Stellt ein berühmtes Gemälde nach (z. B. Das letzte Abendmahl, Mona Lisa, Der Schrei).' },
  { id: 'ph-katalog', kind: 'kreativ', people: 0, title: 'Möbelkatalog', text: 'Ihr seid die überglücklichen Models in einem Möbelkatalog. Strahlen!' },
  { id: 'ph-krimi', kind: 'kreativ', people: 0, title: 'Krimi-Cover', text: 'Ihr seid das Cover eines Krimis: Eine Person ist „verdächtig“, alle anderen ermitteln.' },
  { id: 'ph-zeitreise', kind: 'kreativ', people: 0, title: 'Zeitreise', text: 'Macht ein Foto, als wärt ihr gerade aus dem Mittelalter in diesen Raum gefallen.' },
  { id: 'ph-titelseite', kind: 'kreativ', people: 0, title: 'Titelseite', text: 'Ihr seid die Titelseite einer Zeitung mit der Schlagzeile „Sensation auf dieser Party!“' },
];

export type SurpriseType = 'minispiel' | 'gruppe' | 'quiz' | 'kreativ' | 'duell' | 'aktion' | 'foto';

export interface SurpriseTemplate {
  id: string;
  type: SurpriseType;
  people: 0 | 1 | 2;
  title: string;
  text: string;
  /** Ruhig – auch passend, wenn die Stimmung gedämpft ist */
  calm?: boolean;
  /** Sekunden für einen optionalen Timer */
  seconds?: number;
}

export const SURPRISE_TEMPLATES: SurpriseTemplate[] = [
  // Gruppenaufgaben
  { id: 'sg-gemeinsamkeit', type: 'gruppe', people: 0, title: 'Gemeinsamkeiten', text: 'Findet in 60 Sekunden drei Dinge, die ALLE in der Runde gemeinsam haben (außer „wir sind hier“).', seconds: 60, calm: true },
  { id: 'sg-alphabet', type: 'gruppe', people: 0, title: 'Alphabet-Kette', text: 'Reihum nennt jede Person ein Essen – A, B, C … Wie weit kommt ihr ohne Fehler?', calm: true },
  { id: 'sg-zaehlen', type: 'gruppe', people: 0, title: 'Bis 20 zählen', text: 'Zählt gemeinsam bis 20 – ohne Reihenfolge. Sagen zwei gleichzeitig eine Zahl, beginnt ihr von vorn.', calm: true },
  { id: 'sg-toast', type: 'gruppe', people: 0, title: 'Ein Toast!', text: 'Eine freiwillige Person hält einen 20-Sekunden-Toast auf die Gruppe. Anstoßen mit egal welchem Getränk – Wasser zählt!', calm: true },
  { id: 'sg-kompliment', type: 'gruppe', people: 0, title: 'Kompliment-Runde', text: 'Reihum macht jede Person der Person links ein ehrliches Kompliment.', calm: true },
  // Kreativ
  { id: 'sk-werbespot', type: 'kreativ', people: 1, title: 'Werbespot', text: '{A} hat 30 Sekunden, um einen beliebigen Gegenstand im Raum wie in einer Teleshopping-Sendung zu verkaufen.', seconds: 30 },
  { id: 'sk-gedicht', type: 'kreativ', people: 1, title: 'Spontan-Gedicht', text: '{A} dichtet einen Vierzeiler über diesen Abend.', calm: true },
  { id: 'sk-nachrichten', type: 'kreativ', people: 1, title: 'Breaking News', text: '{A} liest die Abendnachrichten über das, was in den letzten 30 Minuten hier passiert ist.' },
  { id: 'sk-geraeusch', type: 'kreativ', people: 0, title: 'Geräusch-Orchester', text: 'Jede Person wählt ein Geräusch. Gemeinsam spielt ihr 15 Sekunden lang ein „Lied“.', seconds: 15 },
  // Duelle
  { id: 'sd-staring', type: 'duell', people: 2, title: 'Blick-Duell', text: '{A} gegen {B}: Wer zuerst blinzelt oder lacht, verliert. Alle anderen dürfen (harmlos) ablenken.' },
  { id: 'sd-kategorien', type: 'duell', people: 2, title: 'Kategorien-Duell', text: '{A} gegen {B}: Abwechselnd Automarken nennen. Wer zögert (3 Sek.) oder wiederholt, verliert.', calm: true },
  { id: 'sd-schere', type: 'duell', people: 2, title: 'Schnick-Schnack-Schnuck', text: '{A} gegen {B}: Best of 3. Der Rest feuert an.', calm: true },
  { id: 'sd-summen', type: 'duell', people: 2, title: 'Summ-Duell', text: '{A} summt ein Lied an – {B} muss es erraten. Dann umgekehrt. Wer schneller rät, gewinnt.' },
  { id: 'sd-pantomime', type: 'duell', people: 2, title: 'Pantomime-Duell', text: '{A} und {B} stellen gleichzeitig dasselbe Tier dar (die Gruppe flüstert es ihnen zu). Die Gruppe kürt den Sieger.' },
  // Aktionen
  { id: 'sa-platztausch', type: 'aktion', people: 0, title: 'Platztausch', text: 'Alle tauschen die Plätze – niemand darf neben derselben Person sitzen wie vorher.', calm: true },
  { id: 'sa-dj', type: 'aktion', people: 1, title: 'DJ-Pult', text: '{A} darf den nächsten Song auswählen. Ab in die Musikwünsche damit!' },
  { id: 'sa-pause', type: 'aktion', people: 0, title: 'Snack- & Wasserpause', text: '5 Minuten Pause: Snacks holen, Wasser trinken, frische Luft schnappen.', calm: true },
  { id: 'sa-tanz', type: 'aktion', people: 0, title: 'Tanz-Freeze', text: 'Musik an! Alle, die mögen, tanzen. Stoppt die Musik, friert alle ein.', seconds: 60 },
  { id: 'sa-sprache', type: 'aktion', people: 0, title: 'Neue Regel', text: 'Bis zur nächsten Überraschung darf niemand das Wort „ja“ sagen. Wer es tut, muss kurz applaudieren.' },
];

export const SURPRISE_TYPE_LABEL: Record<SurpriseType, string> = {
  minispiel: '🎲 Spontanes Mini-Spiel',
  gruppe: '🤝 Gruppenaufgabe',
  quiz: '🧠 Blitz-Quiz',
  kreativ: '🎨 Kreativaufgabe',
  duell: '⚔️ Duell',
  aktion: '✨ Gruppenaktion',
  foto: '📸 Foto-Challenge',
};
