// ---------- Imposter / Das geheime Wort ----------
export const IMPOSTER_WORDS: Record<string, string[]> = {
  Essen: ['Pizza', 'Sushi', 'Döner', 'Pfannkuchen', 'Spaghetti', 'Currywurst', 'Lasagne', 'Brezel', 'Taco', 'Käsefondue', 'Popcorn', 'Erdbeere'],
  Orte: ['Flughafen', 'Krankenhaus', 'Schwimmbad', 'Bibliothek', 'Zoo', 'Kino', 'Friseur', 'Bäckerei', 'Fitnessstudio', 'Kirche', 'Freizeitpark', 'Campingplatz'],
  Tiere: ['Pinguin', 'Giraffe', 'Hamster', 'Krokodil', 'Delfin', 'Faultier', 'Eichhörnchen', 'Elefant', 'Papagei', 'Oktopus', 'Kuh', 'Igel'],
  Berufe: ['Feuerwehrmann', 'Zahnärztin', 'Pilot', 'Lehrerin', 'Koch', 'Polizistin', 'Bauer', 'Friseurin', 'Astronaut', 'Tierärztin', 'DJ', 'Hebamme'],
  Gegenstände: ['Regenschirm', 'Zahnbürste', 'Kühlschrank', 'Fahrrad', 'Gitarre', 'Kopfhörer', 'Staubsauger', 'Brille', 'Kerze', 'Schlüssel', 'Rucksack', 'Hängematte'],
  Freizeit: ['Karaoke', 'Bowling', 'Camping', 'Yoga', 'Angeln', 'Skifahren', 'Minigolf', 'Grillen', 'Wandern', 'Escape Room', 'Tanzen', 'Surfen'],
  Party: ['Konfetti', 'Luftballon', 'Tanzfläche', 'Geburtstagstorte', 'Discokugel', 'Polonaise', 'Kater', 'Gästeliste', 'Afterparty', 'Bowle', 'Partyhut', 'Nebelmaschine'],
};

/** Ähnliche Wortpaare für „Das geheime Wort“ (Undercover-Variante) */
export const WORD_PAIRS: Array<[string, string]> = [
  ['Kaffee', 'Tee'], ['Hund', 'Wolf'], ['Pizza', 'Flammkuchen'], ['Strand', 'Wüste'], ['Gitarre', 'Geige'], ['Bus', 'Straßenbahn'],
  ['Kino', 'Theater'], ['Bier', 'Wein'], ['Apfel', 'Birne'], ['Hochzeit', 'Taufe'], ['Ski', 'Snowboard'], ['Burg', 'Schloss'],
  ['Löwe', 'Tiger'], ['Zahnarzt', 'Friseur'], ['Sofa', 'Bett'], ['Fußball', 'Handball'], ['Zug', 'Flugzeug'], ['Regen', 'Schnee'],
  ['Kuchen', 'Torte'], ['Instagram', 'TikTok'], ['Weihnachten', 'Ostern'], ['Mond', 'Sonne'], ['Brille', 'Kontaktlinse'], ['Rose', 'Tulpe'],
];

// ---------- Wer ist der Spion? (Orte mit Rollen) ----------
export const SPY_LOCATIONS: Array<{ place: string; roles: string[] }> = [
  { place: 'Flughafen', roles: ['Pilotin', 'Sicherheitskontrolle', 'Gestresster Reisender', 'Duty-Free-Verkäufer', 'Gepäckträger', 'Flugbegleiter'] },
  { place: 'Krankenhaus', roles: ['Chirurgin', 'Patient', 'Krankenpfleger', 'Besucherin', 'Hausmeister', 'Notärztin'] },
  { place: 'Piratenschiff', roles: ['Kapitän', 'Gefangener', 'Koch', 'Ausguck', 'Schatzsucherin', 'Papagei'] },
  { place: 'Schule', roles: ['Lehrerin', 'Schüler', 'Hausmeister', 'Direktorin', 'Elternteil', 'Klassenclown'] },
  { place: 'Hochzeit', roles: ['Braut', 'Bräutigam', 'Trauzeuge', 'Fotografin', 'DJ', 'Betrunkener Onkel'] },
  { place: 'Raumstation', roles: ['Kommandantin', 'Ingenieur', 'Wissenschaftlerin', 'Alien', 'Weltraumtourist', 'Bordarzt'] },
  { place: 'Supermarkt', roles: ['Kassiererin', 'Kunde', 'Filialleiter', 'Regaleinräumer', 'Kind mit Quengelware', 'Ladendetektiv'] },
  { place: 'Zirkus', roles: ['Clown', 'Akrobatin', 'Dompteur', 'Zuschauer', 'Zirkusdirektorin', 'Popcornverkäufer'] },
  { place: 'Fitnessstudio', roles: ['Trainerin', 'Bodybuilder', 'Anfänger', 'Rezeption', 'Yoga-Fan', 'Selfie-Sportler'] },
  { place: 'Polizeiwache', roles: ['Kommissarin', 'Verdächtiger', 'Anwalt', 'Zeugin', 'Praktikant', 'Streifenpolizist'] },
  { place: 'Kreuzfahrtschiff', roles: ['Kapitänin', 'Entertainer', 'Rentner', 'Barkeeper', 'Seekranke Urlauberin', 'Koch'] },
  { place: 'Zoo', roles: ['Tierpflegerin', 'Besucherkind', 'Tierärztin', 'Kassierer', 'Pinguin', 'Fotograf'] },
  { place: 'Kino', roles: ['Popcornverkäufer', 'Filmkritikerin', 'Pärchen', 'Platzanweiser', 'Schnarcher', 'Filmvorführerin'] },
  { place: 'Weihnachtsmarkt', roles: ['Glühweinverkäufer', 'Weihnachtsmann', 'Tourist', 'Kind', 'Bratwurststand', 'Musiker'] },
  { place: 'Casino', roles: ['Croupier', 'Glücksspielerin', 'Türsteher', 'Barkeeper', 'Millionär', 'Pechvogel'] },
  { place: 'Bauernhof', roles: ['Bäuerin', 'Traktorfahrer', 'Kuh', 'Stadtkind', 'Tierarzt', 'Hofladen-Kundin'] },
  { place: 'Festival', roles: ['Headliner', 'Securitymann', 'Camperin', 'Food-Truck-Betreiber', 'Sanitäterin', 'Crowdsurfer'] },
  { place: 'U-Boot', roles: ['Kapitän', 'Funker', 'Koch', 'Sonartechnikerin', 'Taucherin', 'Maschinist'] },
];

// ---------- Pantomime / Erklären / Wer bin ich ----------
export const PANTOMIME = [
  'Zähneputzen', 'Fahrrad fahren', 'Pizza backen', 'Bungee-Jumping', 'Ein Zelt aufbauen', 'Angeln', 'Bowling', 'Im Stau stehen',
  'Ein Baby wickeln', 'Selfie machen', 'Ski fahren', 'Einen Brief schreiben', 'Rasenmähen', 'Eine Tür mit kaputtem Schlüssel öffnen',
  'Kaugummi unter dem Schuh', 'Zwiebeln schneiden', 'Gewichtheben', 'Ein Pferd reiten', 'Schwimmen', 'Ein Geschenk auspacken',
  'Zahnarztbesuch', 'Eine Spinne entdecken', 'Mit dem Hund Gassi gehen', 'Fensterputzen', 'Surfen', 'Klavier spielen', 'Einen Kuchen anschneiden',
  'Im Supermarkt an der Kasse', 'Gitarre spielen', 'Bergsteigen', 'Ein Ei braten', 'Mit Stäbchen essen', 'Bügeln', 'Golf spielen',
  'Eine Mücke jagen', 'Einen Koffer packen', 'Tanzen auf einer Hochzeit', 'Ein Lagerfeuer machen', 'Kartenspielen', 'Ein Auto reparieren',
];

export const CELEBS = [
  'Albert Einstein', 'Angela Merkel', 'Michael Jackson', 'Helene Fischer', 'Arnold Schwarzenegger', 'Heidi Klum', 'Elvis Presley',
  'Marilyn Monroe', 'Charlie Chaplin', 'Dieter Bohlen', 'Beyoncé', 'Freddie Mercury', 'Queen Elizabeth II.', 'Lady Gaga', 'Usain Bolt',
  'Cristiano Ronaldo', 'Mr. Bean', 'Taylor Swift', 'Thomas Gottschalk', 'Elon Musk', 'Steve Jobs', 'Ed Sheeran', 'Oprah Winfrey', 'Mozart',
  'Kim Kardashian', 'Barack Obama', 'Shakira', 'Rihanna', 'Bob Ross', 'Gordon Ramsay',
];

export const FICTIONAL = [
  'Harry Potter', 'Batman', 'Shrek', 'Pippi Langstrumpf', 'Darth Vader', 'Spider-Man', 'Super Mario', 'Homer Simpson', 'Sherlock Holmes',
  'Elsa (Die Eiskönigin)', 'Pikachu', 'SpongeBob', 'Biene Maja', 'Gandalf', 'James Bond', 'Rotkäppchen', 'Der Grinch', 'Yoda',
  'Wonder Woman', 'Captain Jack Sparrow', 'Winnetou', 'Asterix', 'Tarzan', 'Dracula', 'Frankenstein', 'Barbie', 'Pumuckl', 'Sams',
];

export const ACCENTS = ['Bayerisch', 'Sächsisch', 'Schwäbisch', 'Kölsch', 'Berlinerisch', 'Französisch', 'Italienisch', 'Russisch', 'Englisch', 'Schweizerdeutsch', 'Wienerisch', 'Plattdeutsch', 'Wie ein Pirat', 'Wie ein Roboter', 'Wie ein Nachrichtensprecher', 'Wie ein Sportkommentator'];
export const ACCENT_SENTENCES = [
  'Ich hätte gerne zwei Brötchen und einen Kaffee.', 'Entschuldigung, wo ist hier der Bahnhof?', 'Das ist der schönste Tag meines Lebens!',
  'Ich habe meinen Schlüssel schon wieder verloren.', 'Wer hat mein Joghurt aus dem Kühlschrank gegessen?', 'Bitte anschnallen, wir starten gleich.',
  'Mein Hamster ist der klügste der Welt.', 'Heute Abend gibt es Spaghetti!', 'Ich liebe dich mehr als Pizza.', 'Das Wetter wird morgen fantastisch.',
];

export const IMPRO_SCENES = [
  'Zwei Astronauten merken, dass sie den Schlüssel für die Rakete vergessen haben.', 'Ein Bewerbungsgespräch für den Job als Weihnachtsmann.',
  'Ein Paar streitet im Möbelhaus über ein Sofa.', 'Ein Koch muss einer Jury erklären, warum die Suppe blau ist.',
  'Zwei Nachbarn treffen sich nachts beim heimlichen Kühlschrank-Plündern.', 'Ein Geist versucht, Bewohner zu erschrecken, die ihn nicht ernst nehmen.',
  'Elternabend: Die Lehrerin erklärt, warum das Kind ein Drache ist.', 'Ein Reiseleiter führt durch eine total langweilige Stadt.',
  'Zwei Superhelden streiten, wer die nützlichere Superkraft hat.', 'Ein Date, bei dem einer nur in Liedtiteln antwortet.',
  'Ein Verkäufer versucht, einem Pinguin einen Kühlschrank zu verkaufen.', 'Zoll am Flughafen: Im Koffer ist ein lebendiges Huhn.',
  'Ein Detektiv verhört eine verdächtige Topfpflanze.', 'Die erste Fahrstunde – der Fahrlehrer hat mehr Angst als der Schüler.',
];

export const SOUNDS = [
  'Ein Staubsauger', 'Eine Kaffeemaschine', 'Ein Dinosaurier', 'Ein Motorrad', 'Ein Hahn am Morgen', 'Ein Modem aus den 90ern',
  'Ein Elefant', 'Eine Sirene', 'Regen auf dem Dach', 'Ein Popcorn-Topf', 'Ein Delfin', 'Eine quietschende Tür', 'Ein Zug',
  'Ein Handyklingeln', 'Eine Kuh', 'Ein Föhn', 'Ein Gewitter', 'Ein Frosch', 'Eine Dusche', 'Ein Flaschenöffner', 'Ein Pferd',
  'Ein Rasenmäher', 'Ein Kreissäge', 'Ein Rennwagen', 'Ein Babylachen', 'Ein Wecker',
];

export const LIP_PHRASES = [
  'Ich habe Hunger', 'Wo ist die Fernbedienung?', 'Mein Hund kann tanzen', 'Pommes mit Mayo', 'Ich liebe Montage', 'Wer hat Geburtstag?',
  'Der Kühlschrank ist leer', 'Banane im Pyjama', 'Lass uns tanzen', 'Ich bin ein Pinguin', 'Wo ist mein Handy?', 'Heute ist Party',
  'Schokolade macht glücklich', 'Ich muss aufs Klo', 'Wir fahren nach Paris', 'Mein Auto ist pink', 'Gute Nacht, Mond',
];

export const TABOO: Array<{ w: string; f: string[] }> = [
  { w: 'Fußball', f: ['Tor', 'Ball', 'Spiel', 'Mannschaft', 'Schiedsrichter'] },
  { w: 'Geburtstag', f: ['Kuchen', 'Feier', 'Geschenk', 'Jahr', 'Kerzen'] },
  { w: 'Strand', f: ['Meer', 'Sand', 'Sonne', 'Urlaub', 'Baden'] },
  { w: 'Kaffee', f: ['Bohne', 'trinken', 'Tasse', 'Morgen', 'Koffein'] },
  { w: 'Handy', f: ['telefonieren', 'Smartphone', 'Apple', 'Akku', 'App'] },
  { w: 'Weihnachten', f: ['Baum', 'Geschenke', 'Dezember', 'Fest', 'Weihnachtsmann'] },
  { w: 'Pizza', f: ['Italien', 'Käse', 'Teig', 'Salami', 'Ofen'] },
  { w: 'Zahnarzt', f: ['Zähne', 'Bohrer', 'Praxis', 'Arzt', 'Loch'] },
  { w: 'Hochzeit', f: ['heiraten', 'Braut', 'Ring', 'Kirche', 'Kleid'] },
  { w: 'Kino', f: ['Film', 'Popcorn', 'Leinwand', 'Ticket', 'Saal'] },
  { w: 'Urlaub', f: ['Reise', 'Ferien', 'Hotel', 'Koffer', 'Flug'] },
  { w: 'Schnee', f: ['weiß', 'kalt', 'Winter', 'Flocke', 'Ski'] },
  { w: 'Feuerwehr', f: ['Feuer', 'löschen', 'Brand', 'Auto', 'Wasser'] },
  { w: 'Bibliothek', f: ['Buch', 'lesen', 'leise', 'ausleihen', 'Regal'] },
  { w: 'Vampir', f: ['Blut', 'Dracula', 'Zähne', 'Nacht', 'Knoblauch'] },
  { w: 'Fahrrad', f: ['Rad', 'fahren', 'Pedal', 'Lenker', 'Helm'] },
  { w: 'Party', f: ['feiern', 'tanzen', 'Musik', 'Gäste', 'Fete'] },
  { w: 'Kater', f: ['Katze', 'Kopfschmerzen', 'Alkohol', 'Morgen', 'müde'] },
  { w: 'Zoo', f: ['Tiere', 'Gehege', 'Löwe', 'Käfig', 'Besuch'] },
  { w: 'Gitarre', f: ['Saiten', 'spielen', 'Musik', 'Instrument', 'Rock'] },
  { w: 'Pinguin', f: ['Vogel', 'Eis', 'Antarktis', 'schwarz', 'watscheln'] },
  { w: 'Schokolade', f: ['süß', 'Kakao', 'braun', 'Tafel', 'naschen'] },
  { w: 'Wecker', f: ['klingeln', 'aufstehen', 'Uhr', 'morgens', 'schlafen'] },
  { w: 'Regenschirm', f: ['Regen', 'nass', 'aufspannen', 'Wetter', 'Schirm'] },
  { w: 'Zahnbürste', f: ['Zähne', 'putzen', 'Zahnpasta', 'Bad', 'Borsten'] },
  { w: 'Flughafen', f: ['Flugzeug', 'fliegen', 'Gate', 'Koffer', 'Check-in'] },
];

export const EXPLAIN_WORDS = [
  'Wolkenkratzer', 'Seifenblase', 'Kühlschrank', 'Muskelkater', 'Schneeballschlacht', 'Lampenfieber', 'Fernweh', 'Gänsehaut',
  'Ohrwurm', 'Kopfkissen', 'Hängematte', 'Taschenlampe', 'Zeitmaschine', 'Achterbahn', 'Gummibärchen', 'Fingerabdruck', 'Brieftaube',
  'Sonnenbrand', 'Feierabend', 'Wackelpudding', 'Leuchtturm', 'Drachenfliegen', 'Schaukelstuhl', 'Pusteblume', 'Zauberstab',
  'Weltreise', 'Bauchgefühl', 'Mitternachtssnack', 'Glückskeks', 'Schnapsidee', 'Sternschnuppe', 'Kuscheltier', 'Bratwurst',
  'Superheld', 'Zahnfee', 'Trampolin', 'Sandburg', 'Popcorn', 'Kaugummi', 'Flaschenpost', 'Regenbogen', 'Vogelscheuche',
];

export const TWENTY_Q_TERMS = ['Eiffelturm', 'Toaster', 'Delfin', 'Weihnachtsmann', 'Kaktus', 'Fahrrad', 'Mond', 'Pizza', 'Gitarre',
  'Zahnbürste', 'Elefant', 'Harry Potter', 'Kühlschrank', 'Schneemann', 'Feuerwehrauto', 'Banane', 'Fußball', 'Brille', 'Pyramide', 'Einhorn',
  'Regenschirm', 'Waschmaschine', 'Pinguin', 'Leuchtturm', 'Albert Einstein', 'Kaffeemaschine', 'Achterbahn', 'Teddybär', 'Vulkan', 'Smartphone'];
