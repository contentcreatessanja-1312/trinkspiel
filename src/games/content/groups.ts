// ---------- Wer würde eher? ----------
export const WWE_CATEGORIES = ['Alltag', 'Party', 'Peinlich', 'Frech', 'Zukunft'] as const;
export type WweCat = (typeof WWE_CATEGORIES)[number];

const wwe = (c: WweCat, list: string[]) => list.map((t) => ({ t, c }));
export const WWE: Array<{ t: string; c: WweCat }> = [
  ...wwe('Alltag', [
    'Wer würde eher den eigenen Geburtstag vergessen?',
    'Wer würde eher eine Woche ohne Handy überleben?',
    'Wer würde eher im Supermarkt mit einer Kassiererin Freundschaft schließen?',
    'Wer würde eher 20 Minuten zu spät zum eigenen Date kommen?',
    'Wer würde eher eine Pflanze innerhalb von einer Woche umbringen?',
    'Wer würde eher beim Kochen die Küche in Brand setzen?',
    'Wer würde eher eine Stunde lang über das Wetter reden?',
    'Wer würde eher aus Versehen eine Sprachnachricht an den Chef schicken?',
    'Wer würde eher den Schlüssel im Kühlschrank liegen lassen?',
    'Wer würde eher einen Wecker zehnmal snoozen?',
    'Wer würde eher auf eine Fake-Gewinnspiel-SMS reinfallen?',
  ]),
  ...wwe('Party', [
    'Wer würde eher als Letztes die Party verlassen?',
    'Wer würde eher auf dem Tisch tanzen?',
    'Wer würde eher die Musik übernehmen, ohne zu fragen?',
    'Wer würde eher bei der Party einschlafen?',
    'Wer würde eher mit dem DJ befreundet nach Hause gehen?',
    'Wer würde eher Karaoke für den ganzen Abend blockieren?',
    'Wer würde eher eine Polonaise starten?',
    'Wer würde eher aus Versehen auf der falschen Party landen?',
    'Wer würde eher morgens um 4 Pizza bestellen?',
    'Wer würde eher allen ein „Ich hab euch so lieb“ sagen?',
  ]),
  ...wwe('Peinlich', [
    'Wer würde eher beim Vorstellungsgespräch stolpern?',
    'Wer würde eher einem Fremden zurückwinken, der jemand anderen gemeint hat?',
    'Wer würde eher „Du auch!“ sagen, wenn der Kellner „Guten Appetit“ sagt?',
    'Wer würde eher im Kino laut einschlafen und schnarchen?',
    'Wer würde eher mit offenem Hosenstall eine Präsentation halten?',
    'Wer würde eher die Ex aus Versehen auf Instagram mit „Gefällt mir“ markieren?',
    'Wer würde eher ein Lied komplett falsch mitsingen – und zwar laut?',
    'Wer würde eher in eine Glastür laufen?',
  ]),
  ...wwe('Frech', [
    'Wer würde eher beim Monopoly schummeln?',
    'Wer würde eher heimlich die Pommes der anderen essen?',
    'Wer würde eher eine Ausrede erfinden, um nicht beim Umzug zu helfen?',
    'Wer würde eher den Chat der Gruppe stummschalten?',
    'Wer würde eher mit dem Kellner flirten, um Rabatt zu bekommen?',
    'Wer würde eher ein Geschenk weiterverschenken?',
    'Wer würde eher bei einem Streit nur aus Prinzip nicht nachgeben?',
    'Wer würde eher in einer Reality-Show mitmachen?',
    'Wer würde eher ein Date mit zwei Personen am selben Abend haben?',
  ]),
  ...wwe('Zukunft', [
    'Wer würde eher Millionär werden?',
    'Wer würde eher auswandern?',
    'Wer würde eher als Erstes heiraten?',
    'Wer würde eher ein Buch schreiben?',
    'Wer würde eher berühmt werden – egal wofür?',
    'Wer würde eher mit 70 noch in den Club gehen?',
    'Wer würde eher eine eigene Firma gründen?',
    'Wer würde eher auf einem Bauernhof landen?',
    'Wer würde eher zum Mond fliegen, wenn es ginge?',
  ]),
];

// Generator-Bausteine für den Wer-würde-eher-Generator
export const WWE_GEN = {
  actions: [
    'nackt', 'singend', 'heimlich', 'völlig übermüdet', 'im Schlafanzug', 'mit Sonnenbrille', 'rückwärts', 'mit vollem Mund', 'barfuß', 'flüsternd',
  ],
  verbs: [
    'durch die Innenstadt laufen', 'einen Heiratsantrag machen', 'eine Rede halten', 'beim Bäcker bestellen', 'ein Tinder-Date haben',
    'eine Prüfung schreiben', 'einen Marathon laufen', 'auf einer Hochzeit tanzen', 'einen TikTok-Trend nachmachen', 'einen Elternabend besuchen',
    'die Steuererklärung machen', 'Karaoke singen', 'einen Kuchen backen',
  ],
};

// ---------- Ich hab noch nie ----------
export const NHIE_TOPICS = ['Alltag', 'Reisen', 'Party', 'Liebe', 'Peinlich', 'Arbeit'] as const;
export type NhieTopic = (typeof NHIE_TOPICS)[number];
const nh = (c: NhieTopic, list: string[], s = false) => list.map((t) => ({ t, c, s }));
export const NHIE: Array<{ t: string; c: NhieTopic; s: boolean }> = [
  ...nh('Alltag', [
    'Ich hab noch nie einen ganzen Tag im Bett verbracht.',
    'Ich hab noch nie eine Pflanze vertrocknen lassen.',
    'Ich hab noch nie Essen vom Boden gegessen (5-Sekunden-Regel).',
    'Ich hab noch nie eine Serie an einem Wochenende durchgeschaut.',
    'Ich hab noch nie mit mir selbst geredet.',
    'Ich hab noch nie den Schlüssel von innen stecken lassen.',
    'Ich hab noch nie ein Paket für die Nachbarn „vergessen“.',
    'Ich hab noch nie so getan, als wäre ich nicht zu Hause.',
  ]),
  ...nh('Reisen', [
    'Ich hab noch nie einen Flug verpasst.',
    'Ich hab noch nie am Strand übernachtet.',
    'Ich hab noch nie alleine eine Reise gemacht.',
    'Ich hab noch nie im Ausland ein Gericht bestellt, ohne zu wissen, was es ist.',
    'Ich hab noch nie meinen Pass vergessen.',
    'Ich hab noch nie getrampt.',
  ]),
  ...nh('Party', [
    'Ich hab noch nie auf einer Party geweint.',
    'Ich hab noch nie eine Party vorzeitig ohne Tschüss verlassen.',
    'Ich hab noch nie auf einem Tisch getanzt.',
    'Ich hab noch nie den Abend mit Döner um 5 Uhr morgens beendet.',
    'Ich hab noch nie auf einer Party eingeschlafen.',
    'Ich hab noch nie beim Karaoke gesungen.',
    'Ich hab noch nie auf einer Hochzeit die Tanzfläche eröffnet.',
  ]),
  ...nh('Liebe', [
    'Ich hab noch nie jemandem einen Korb gegeben.',
    'Ich hab noch nie ein Blind Date gehabt.',
    'Ich hab noch nie einen Liebesbrief geschrieben.',
    'Ich hab noch nie das Handy meines Partners heimlich angeschaut.',
    'Ich hab noch nie mit jemandem aus dieser Runde geflirtet.',
    'Ich hab noch nie per Nachricht Schluss gemacht.',
    'Ich hab noch nie jemanden geghostet.',
  ], true),
  ...nh('Peinlich', [
    'Ich hab noch nie einer Person gewunken, die gar nicht mich meinte.',
    'Ich hab noch nie eine Nachricht an die falsche Person geschickt.',
    'Ich hab noch nie in der Öffentlichkeit laut gepupst.',
    'Ich hab noch nie den Namen von jemandem vergessen, während ich mit ihm geredet habe.',
    'Ich hab noch nie vor Publikum einen Blackout gehabt.',
    'Ich hab noch nie im Unterricht oder Meeting laut gelacht, als es still war.',
  ]),
  ...nh('Arbeit', [
    'Ich hab noch nie blau gemacht.',
    'Ich hab noch nie im Meeting so getan, als würde ich zuhören.',
    'Ich hab noch nie über meinen Chef gelästert und er stand daneben.',
    'Ich hab noch nie bei der Arbeit ein Nickerchen gemacht.',
    'Ich hab noch nie im Lebenslauf geflunkert.',
  ]),
];

// ---------- Wahrheit oder Pflicht ----------
// Level 1 = harmlos, 2 = frech, 3 = mutig. Keine gefährlichen, erniedrigenden oder erzwungenen Aufgaben.
export type TdItem = { t: string; l: 1 | 2 | 3 };
const td = (l: 1 | 2 | 3, list: string[]): TdItem[] => list.map((t) => ({ t, l }));
export const TRUTHS: TdItem[] = [
  ...td(1, [
    'Was war dein peinlichster Moment in der Schule?',
    'Welche Serie schaust du heimlich, gibst es aber nie zu?',
    'Was ist das Seltsamste, das du je gegessen hast?',
    'Welchen Promi findest du heimlich toll?',
    'Was war dein schlimmster Haarschnitt?',
    'Was ist deine unnötigste Fähigkeit?',
    'Wovor hast du irrationale Angst?',
    'Welches Lied singst du unter der Dusche?',
    'Was war die dümmste Ausrede, die du je benutzt hast?',
    'Wen in dieser Runde würdest du auf eine einsame Insel mitnehmen?',
  ]),
  ...td(2, [
    'Was war dein schlimmstes Date?',
    'Welche Nachricht auf deinem Handy dürfte niemand hier lesen?',
    'Über wen in dieser Runde hast du schon mal gelästert?',
    'Was ist die größte Lüge, die du deinen Eltern erzählt hast?',
    'Was würdest du ändern, wenn du einen Tag jemand aus dieser Runde wärst?',
    'Was ist dein größtes „Guilty Pleasure“?',
    'Wann hast du zuletzt so richtig geweint – und warum?',
    'Welche Eigenschaft nervt dich an dir selbst am meisten?',
    'Hattest du schon mal einen Crush auf eine Person hier?',
  ]),
  ...td(3, [
    'Was ist das Mutigste, das du je für die Liebe getan hast?',
    'Was bereust du am meisten?',
    'Was denkst du wirklich über die Person links von dir?',
    'Welches Geheimnis hast du noch nie jemandem erzählt (und möchtest es jetzt teilen)?',
    'Was war die peinlichste Situation beim Flirten?',
    'Wen hier würdest du um Rat bei Liebeskummer fragen – und warum?',
  ]),
];
export const DARES: TdItem[] = [
  ...td(1, [
    'Mach 10 Sekunden lang dein bestes Tierbrüllen.',
    'Sprich bis zu deiner nächsten Runde nur in Reimen.',
    'Mach ein Kompliment an jede Person in der Runde.',
    'Imitiere eine Person aus der Runde – die anderen raten, wer es ist.',
    'Tanze 20 Sekunden ohne Musik.',
    'Erzähle einen Witz. Wenn niemand lacht, erzähle noch einen.',
    'Sprich die nächste Minute wie ein Nachrichtensprecher.',
    'Balanciere ein Buch oder Kissen 30 Sekunden auf dem Kopf.',
    'Zeige das letzte Foto in deiner Galerie (du darfst eins überspringen).',
    'Singe den Refrain deines Lieblingssongs.',
  ]),
  ...td(2, [
    'Lass die Gruppe deinen nächsten Status formulieren (du darfst ablehnen).',
    'Schicke einer Person aus deinen Kontakten ein ehrliches Kompliment.',
    'Lass dir von der Person rechts eine neue Frisur machen.',
    'Mach einen Werbespot für das Getränk in deiner Hand.',
    'Rede bis zur nächsten Runde mit einem Akzent deiner Wahl.',
    'Spiele 30 Sekunden eine dramatische Abschiedsszene mit einem Gegenstand.',
    'Lass die Gruppe dein Profilbild für 10 Minuten aussuchen (freiwillig umsetzbar).',
    'Mach deinen besten Laufsteg-Walk durch den Raum.',
  ]),
  ...td(3, [
    'Ruf eine Person an und singe ihr „Happy Birthday“ – auch ohne Geburtstag.',
    'Lies die letzte Nachricht vor, die du verschickt hast.',
    'Lass die Gruppe eine harmlose Nachricht an eine beliebige Person aus deinem Chat schreiben (du kannst ablehnen).',
    'Halte eine 30-Sekunden-Liebeserklärung an den Gegenstand neben dir.',
    'Erzähle die Geschichte deines ersten Kusses – in der dritten Person.',
    'Mach 30 Sekunden Stand-up-Comedy über dich selbst.',
  ]),
];

// ---------- Entweder oder ----------
export const EITHER_OR = [
  'Strand oder Berge?', 'Pizza oder Burger?', 'Früh aufstehen oder lange aufbleiben?', 'Nie wieder Musik oder nie wieder Filme?',
  'Fliegen können oder unsichtbar sein?', 'Immer 10 Minuten zu spät oder immer 20 Minuten zu früh?', 'Katze oder Hund?',
  'Für immer Sommer oder für immer Winter?', 'Gedanken lesen oder Zukunft sehen?', 'Ein Jahr kein Handy oder ein Jahr keine Süßigkeiten?',
  'Großstadt oder Dorf?', 'Reich und unbekannt oder berühmt und pleite?', 'Nur noch flüstern oder nur noch schreien?',
  'Zeitreise in die Vergangenheit oder in die Zukunft?', 'Nie wieder Kaffee oder nie wieder Schokolade?', 'Festival oder Wellness?',
  'Mit Dinosauriern leben oder mit Robotern?', 'Immer die Wahrheit sagen müssen oder nie wieder lügen dürfen, aber schweigen?',
  'Weltreise allein oder Urlaub zuhause mit Freunden?', 'Netflix oder Kino?', 'Schlechter Wein oder gutes Wasser?',
  'Jeden Tag dasselbe Essen oder jeden Tag dasselbe Outfit?', 'Superkraft: Teleportation oder Zeit anhalten?',
  'Lieber Karaoke vor 1000 Leuten oder ein Date mit Kamerateam?', 'Ein Jahr kein Internet oder ein Jahr kein Sofa?',
];

// ---------- Was wäre wenn? ----------
export const WHAT_IF = [
  'Was wäre, wenn du morgen 10 Millionen Euro gewinnst?', 'Was wäre, wenn Tiere sprechen könnten – welches wäre am nervigsten?',
  'Was wäre, wenn du einen Tag lang unsichtbar wärst?', 'Was wäre, wenn diese Gruppe eine Band gründen würde – wer spielt was?',
  'Was wäre, wenn du nur noch eine Mahlzeit für den Rest deines Lebens essen dürftest?',
  'Was wäre, wenn du in einer Zombie-Apokalypse aufwachst – wer aus der Runde überlebt am längsten?',
  'Was wäre, wenn du Bundeskanzler/in für einen Tag wärst?', 'Was wäre, wenn es keine Handys gäbe – wie würden wir uns verabreden?',
  'Was wäre, wenn du in einer Zeitschleife feststeckst – welchen Tag würdest du wählen?',
  'Was wäre, wenn du dein jüngeres Ich treffen könntest – welcher Rat?',
  'Was wäre, wenn diese Runde eine Sitcom wäre – wer spielt welche Rolle?',
  'Was wäre, wenn du jede Sprache der Welt sprechen könntest?', 'Was wäre, wenn du einen Monat in einem Film leben könntest?',
  'Was wäre, wenn Schlaf nicht mehr nötig wäre?', 'Was wäre, wenn du einen Promi als Mitbewohner hättest?',
  'Was wäre, wenn du ein Restaurant eröffnest – wie heißt es und was gibt es?',
  'Was wäre, wenn du eine Sache auf der Welt verbieten dürftest?', 'Was wäre, wenn Gedanken laut ausgesprochen würden – 10 Sekunden lang?',
];

// ---------- Der schlechteste Ratschlag ----------
export const BAD_ADVICE = [
  'Ich habe morgen ein Vorstellungsgespräch.', 'Mein Date kommt in 10 Minuten und meine Wohnung ist chaotisch.',
  'Ich habe den Geburtstag meiner Mutter vergessen.', 'Mein Chef hat meine Lästernachricht gelesen.',
  'Ich habe mich im Wald verlaufen.', 'Ich will fitter werden, aber hasse Sport.', 'Mein Mitbewohner isst immer mein Essen.',
  'Ich habe aus Versehen „Ich liebe dich“ beim ersten Date gesagt.', 'Mein Flug geht in einer Stunde und ich bin noch zu Hause.',
  'Ich muss eine Rede auf einer Hochzeit halten.', 'Meine Pflanze stirbt.', 'Ich kann nicht einschlafen.',
  'Ich will meine Nachbarn kennenlernen.', 'Ich habe das Auto meines Vaters zerkratzt.', 'Ich soll für 20 Leute kochen und kann nichts.',
  'Ich habe eine Wette verloren.', 'Ich will Influencer werden.', 'Mein Handy ist ins Klo gefallen.',
];

// ---------- Verkauf mir das ----------
export const SELL_ITEMS = [
  'einen gebrauchten Kaugummi', 'eine Gabel ohne Zinken', 'einen Regenschirm mit Loch', 'ein Abo für Langeweile', 'eine leere Flasche',
  'einen Stein mit Persönlichkeit', 'eine Socke (nur eine)', 'Luft aus den Alpen', 'einen Kühlschrank für Pinguine', 'ein Handy ohne Display',
  'eine unsichtbare Jacke', 'einen Wecker, der nie klingelt', 'eine Zahnbürste für Hunde', 'einen Toaster mit WLAN', 'ein Buch ohne Seiten',
  'einen Kalender vom letzten Jahr', 'eine Eintrittskarte für den Supermarkt', 'eine Badewanne aus Pappe', 'eine Fernbedienung für das Wetter',
  'einen Stuhl mit drei Beinen', 'einen Kaktus zum Kuscheln', 'eine Gitarre ohne Saiten', 'einen Kompass, der nach Pizza zeigt',
];

// ---------- Nicht lachen ----------
export const NO_LAUGH = [
  'Erzähle den flachsten Witz, den du kennst – mit todernster Miene.',
  'Mach 15 Sekunden lang Grimassen in Richtung der Gruppe.',
  'Sprich wie ein Roboter, der sich verliebt hat.',
  'Erkläre in Zeitlupe, wie man ein Butterbrot schmiert.',
  'Imitiere ein Huhn, das ein Vorstellungsgespräch hat.',
  'Halte eine Nachrichtenansage über das Getränk auf dem Tisch.',
  'Singe „Alle meine Entchen“ wie ein Opernstar.',
  'Erkläre, warum Socken Gefühle haben.',
  'Spiele einen Pinguin, der Ski fährt.',
  'Mache 10 Sekunden lang dein bestes Lachen – ohne selbst zu lachen.',
  'Stelle dich als Superheld mit der nutzlosesten Superkraft vor.',
  'Sag mit ernster Stimme fünfmal hintereinander „Blaukraut bleibt Blaukraut“.',
  'Lies einen Einkaufszettel vor, als wäre es ein Liebesgedicht.',
  'Spiele eine Katze, die gerade ein Gurkenfoto sieht.',
];

export const STARE_VARIANTS = [
  'Klassisch: Wer zuerst blinzelt, verliert.', 'Wer zuerst lacht, verliert.', 'Ihr dürft nicht blinzeln – die anderen dürfen Grimassen schneiden.',
  'Blickduell mit Summen: Wer zuerst aufhört zu summen oder lacht, verliert.', 'Blickduell, während beide ein Kompliment flüstern.',
  'Ihr starrt euch an – die anderen erzählen Witze.', 'Blickduell auf einem Bein.', 'Wer zuerst wegschaut, verliert.',
];

// ---------- Mehrheitsentscheidung ----------
export const MAJORITY: Array<{ q: string; o: string[] }> = [
  { q: 'Was ist das beste Frühstück?', o: ['Brötchen', 'Müsli', 'Rührei', 'Nichts'] },
  { q: 'Bester Urlaub?', o: ['Strand', 'Städtetrip', 'Berge', 'Balkonien'] },
  { q: 'Bester Party-Snack?', o: ['Chips', 'Pizza', 'Nachos', 'Gemüsesticks'] },
  { q: 'Welche Superkraft?', o: ['Fliegen', 'Unsichtbar', 'Gedanken lesen', 'Teleportieren'] },
  { q: 'Wie verbringst du einen Sonntag?', o: ['Couch', 'Ausflug', 'Sport', 'Brunch'] },
  { q: 'Lieblings-Jahreszeit?', o: ['Frühling', 'Sommer', 'Herbst', 'Winter'] },
  { q: 'Welches Haustier?', o: ['Hund', 'Katze', 'Fisch', 'Keins'] },
  { q: 'Beste Pizza?', o: ['Margherita', 'Salami', 'Hawaii', 'Tonno'] },
  { q: 'Wie ist ein perfektes Date?', o: ['Kochen', 'Kino', 'Spaziergang', 'Konzert'] },
  { q: 'Welches Getränk am liebsten?', o: ['Wasser', 'Limo', 'Kaffee', 'Saft'] },
  { q: 'Was ist schlimmer?', o: ['Kalter Kaffee', 'Warmes Bier', 'Labbrige Pommes', 'Matschige Banane'] },
  { q: 'Wie sortierst du Socken?', o: ['Paarweise', 'Chaos', 'Nach Farbe', 'Gar nicht'] },
  { q: 'Bestes Filmgenre?', o: ['Komödie', 'Horror', 'Action', 'Romanze'] },
  { q: 'Klopapier hängt …', o: ['Vorne', 'Hinten', 'Egal', 'Liegt rum'] },
  { q: 'Was machst du mit 100 € geschenkt?', o: ['Sparen', 'Essen gehen', 'Shoppen', 'Spenden'] },
  { q: 'Wann bist du am produktivsten?', o: ['Morgens', 'Mittags', 'Abends', 'Nachts'] },
];

// ---------- Party-Chaos ----------
export const CHAOS = [
  '🚫 Neue Regel: Ab sofort darf niemand mehr „Ja“ oder „Nein“ sagen – bis zum nächsten Chaos-Ereignis.',
  '🔄 Alle rutschen einen Platz nach links.',
  '👑 {p} ist jetzt König/in und darf eine harmlose Regel für alle festlegen.',
  '🎤 {p} muss alles, was er/sie sagt, singen – zwei Runden lang.',
  '🤝 {p} und {q} sind jetzt Zwillinge: Wenn einer etwas tun muss, macht es der andere mit.',
  '🖐️ Daumen-Meister: {p} darf jederzeit den Daumen auf den Tisch legen – der Letzte, der es nachmacht, bekommt eine Mini-Aufgabe.',
  '😶 Schweigeminute: 30 Sekunden darf niemand reden. Wer redet, macht ein Kompliment an alle.',
  '🎭 Alle sprechen bis zum nächsten Ereignis mit einem Akzent.',
  '💧 Wasserpause! Alle trinken ein Glas Wasser.',
  '🎵 {p} wählt das nächste Lied aus der Musikwunschliste.',
  '🫡 {p} wird ab jetzt nur noch mit „Eure Majestät“ angesprochen.',
  '🙃 Alle müssen bis zum nächsten Ereignis mit der falschen Hand essen/trinken.',
  '📸 Gruppenselfie! Die lustigste Grimasse gewinnt einen Punkt.',
  '🐔 Wer als Letztes wie ein Huhn gackert, erzählt eine peinliche Geschichte.',
  '🎯 {p} stellt {q} eine Wahrheitsfrage.',
  '🔁 Rollentausch: {p} und {q} tauschen für 2 Runden die Plätze und spielen sich gegenseitig.',
  '🗣️ Reimzeit: Alle antworten nur noch in Reimen – wer es vergisst, macht 5 Kniebeugen (oder Pass).',
  '🎁 {p} verteilt einen Punkt an die Person, die heute am meisten zum Lachen gebracht hat.',
  '🧘 Chill-Moment: Alle atmen 3× tief durch. Wer möchte, holt sich einen Snack.',
  '🤫 Geheimwort: {p} denkt sich ein Wort aus. Wer es zuerst zufällig sagt, bekommt eine Mini-Aufgabe.',
  '🕺 Tanz-Break: 20 Sekunden alle tanzen!',
  '🦸 {p} erfindet einen Superheldennamen für jede Person in der Runde.',
];
