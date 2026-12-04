# 🍻 PartyTime 🥳

Deutschsprachige Party- & Gemeinschaftsspiele-App für den Browser (iPhone, Android, PC).
Dunkles Neon-Design, 50 Spiele mit echter Spiellogik, Musikwünsche, anonyme
Gruppenstimmung – ohne Pflicht zum Trinken.

## Schnellstart

Voraussetzung: Node.js ≥ 20.

```bash
npm install
npm run dev        # Entwicklungsserver, auch im WLAN erreichbar (http://<deine-IP>:5173)
npm test           # Unit-Tests (Vitest)
npm run build      # Produktions-Build nach dist/
npm run preview    # Build lokal ansehen (http://localhost:4173)
```

Auf dem iPhone: `npm run dev` starten und im selben WLAN die angezeigte
„Network“-Adresse in Safari öffnen. „Zum Home-Bildschirm“ fügt die App als Icon hinzu.

## Deployment (kostenlos)

`dist/` ist eine rein statische Seite (Hash-Routing, relative Pfade) und läuft überall:

- **Netlify / Cloudflare Pages / Vercel:** Build-Befehl `npm run build`, Ausgabeordner `dist`.
- **GitHub Pages:** Inhalt von `dist/` auf den Pages-Branch legen – Unterordner funktionieren dank `base: './'`.
- Für echten Mehrgeräte-Modus die Umgebungsvariablen `VITE_SUPABASE_URL` und
  `VITE_SUPABASE_ANON_KEY` beim Hoster hinterlegen (siehe [`supabase/README.md`](supabase/README.md)).

## Funktionen

- **Startseite:** Spiele entdecken, Spielrunde starten, Weiter spielen, Musik wünschen, Gruppenstimmung, Kategorien, Einstellungen.
- **Runde einrichten:** Gruppenname, 2–20 Personen, Modus, Kategorie-Filter, Spielauswahl oder Zufall, Schwierigkeit, optionales Zeitlimit, Punkte an/aus.
- **Modus A – ein Gerät:** Geheime Infos per „Gib das Gerät an …“ → anzeigen → verbergen.
- **Modus B – mehrere Handys:** Raumcode + QR-Code, der Gastgeber verwaltet die Runde, Gäste bekommen geheime Rollen/Abstimmungen nur auf ihrem Handy (Ende-zu-Ende verschlüsselt). Personen ohne Handy können am Host-Gerät mitspielen.
- **Automatik:** Reihenfolge, Zufall, Herunterzählen/Stoppuhr, Runden, Punkte, Abstimmungen, Verlauf, Spiel wechseln, Pause, neu starten, abbrechen, Siegerpodest.
- **Musikwunsch** (schwebender Knopf; in Spielen als Symbol in der Kopfleiste, damit nichts verdeckt wird): Lied, Interpret, Nachricht, Link; „Gefällt mir“, 🔥 Beliebt, Sortierung, Status (Neu / Vorgeschlagen / Wird gespielt / Bereits gespielt / Übersprungen), Duplikatschutz. Keine Spotify-Anbindung.
- **Gruppenstimmung:** 3 Skalen (1–10 mit Smileys), anonym, nur Gruppenauswertung. Automatische Reaktionen: Pause vorschlagen, ruhigere Spiele, Achtsamkeits-Modus (keine Trinkhinweise mehr), freiwillige Gruppenabstimmung, neutraler Hinweis an den Gastgeber. Intervall einstellbar oder aus.
- **Einstellungen:** Design (dunkel/extra dunkel/hell), Sprache, Töne, Animationen, Herunterzählen, Spielzeit, Standard-Spielerzahl, Punkte, Stimmungschecks, Musik-Benachrichtigungen, Trink-Hinweise (aus / alkoholfrei / optional), sensible Inhalte, eigene Fragen/Aufgaben/Kategorien.
- **Erster Start:** Die App fragt nach deinem Namen (optional Bild & Farbe) und legt dein Spielerprofil an – oder du stellst ein bestehendes per Code wieder her bzw. gehst „Als Gast weiter“.
- **📱 Am Handy oder 🗣️ laut/Papier:** Alle Spiele mit Antworten lassen sich ohne Papier und Stift spielen – wählbar pro Spiel, Standard in den Einstellungen („Antworten“). Stadt-Land-Fluss: eigenes Antwortblatt mit Buchstabe, allen Kategorien und Uhr (gibt bei Zeitablauf automatisch ab; mit eigenen Handys gleichzeitig, auf einem Gerät nacheinander), auf Wunsch weiter auf Papier. Ebenso: Quiz-Spiele und Schätzfragen, Abstimmungen (geheim am Handy oder zeigen), Zwei Wahrheiten, Entweder oder (geheim wählen, Auszählung), Gedankenlesen (Wörter eintippen, die App vergleicht), Ich hab noch nie (anonym – nur die Anzahl wird gezeigt).
- **Spielerprofile:** eindeutige ID, Name, Farbe, Emoji oder Foto, persönliche Einstellungen (keine Trink-Hinweise, sensible Fragen aus, nicht für Personen-Fotos auswählen). Gleiche Namen sind erlaubt und werden mit Kennzeichen (#A1B2) unterschieden. Gastmodus ohne Speicherung.
- **Sichere Identität:** Jedes Profil hat einen geheimen 128-Bit-Schlüssel. Ein Profil kann **nicht** durch Eingabe des Namens übernommen werden: Beim Beitreten per Handy wird der Schlüssel verschlüsselt übertragen, der Gastgeber speichert nur einen Prüfwert (SHA-256). Umzug auf ein neues Handy per Wiederherstellungscode/QR-Code.
- **Spieleabende:** werden mit Teilnehmenden, Gruppe, Spielen, Punkten, Gewinnern (auch Gleichstand), Ablauf und Fotos gespeichert; unterbrechen und später fortsetzen (auch im Mehr-Handy-Modus mit neuem Raum), beenden mit Chronik-Seite.
- **Erinnerungsfotos & Foto-Aufgaben:** Gruppen-, Personen- und Kreativ-Aufgaben, annehmen/überspringen/später, Kamera oder Galerie, Vorschau, Zustimmung **jeder abgebildeten Person** (lokal per Ja/Nein oder auf ihrem eigenen Handy) – ein „Nein“ verwirft das Foto. Galerie „Unsere Erinnerungen“ nach Abend, Filter nach Gruppe/Person, einzelne Fotos und ganze Abend-Galerien löschen. Häufigkeit einstellbar oder aus. Gäste speichern Fotos auf ihrem Handy und teilen nur freiwillig ins Gastgeber-Album.
- **Überraschungsmodus (optional):** Mini-Spiele, Gruppenaufgaben, Quizfragen, Kreativaufgaben, Duelle, Aktionen – ohne Wiederholung pro Abend, Häufigkeit vom Gastgeber, annehmen oder überspringen. Wenn die Stimmung zeigt, dass es jemandem nicht gut geht: keine Foto-Aufforderungen, nur ruhige Überraschungen, keine Trink-Hinweise.
- **Statistiken & Erfolge:** nur positive Auszeichnungen (Quiz-König, Bluff-Meister, Kreativster Spieler, Häufigster Gewinner, Schnellster Denker, Meister der Foto-Aufgaben u. a., in Bronze/Silber/Gold), Ehrenhalle, Lieblingsspiele; Personenliste alphabetisch statt Rangliste.
- **Datenverwaltung:** Sicherung herunterladen (optional mit Fotos) und einspielen (führt zusammen, überschreibt und löscht nichts, keine Duplikate), Gruppen-PIN gegen Einblick anderer Gruppen auf demselben Gerät, „Alle Daten löschen“ nur nach Eintippen von LÖSCHEN, dauerhafte Speicherung beim Browser angefragt.
- **Offline:** Nach dem ersten Laden funktioniert der Ein-Gerät-Modus ohne Internet (Service Worker). Im Mehr-Handy-Modus werden Eingaben bei Verbindungsabbruch zwischengespeichert und nach dem Wiederverbinden genau einmal übertragen.
- **Schnellnavigation:** Startseite, Spiele, Spieleabende, Musikwünsche, Gruppenstimmung, Erinnerungen, Spielerprofile, Statistiken, Einstellungen.
- **Dörfchen-Spiele:** Baukasten für eigene lokale Spiele (Ablauf, Regeln, Aufgaben) – es werden bewusst keine „traditionellen Originalregeln“ erfunden.

### Die 50 Spiele

| Kategorie | Spiele |
|---|---|
| A – Klassiker | Stadt, Land, Fluss – Extrem · ABC-Challenge · Wörterkette · 20 Fragen · Quiz-Battle · Wahr oder falsch · Schätzduell · Kategorien-Duell · 5-Sekunden-Regel · Der perfekte Bluff |
| B – Lustig | Wer würde eher? · Ich hab noch nie · Wahrheit oder Pflicht · Zwei Wahrheiten, eine Lüge · Entweder oder · Was wäre wenn? · Nicht lachen · Blickduell · Verkauf mir das · Der schlechteste Ratschlag |
| C – Kreativ | Pantomime · Wer bin ich? · Geräusche-Raten · Songtext-Challenge · Filmzitate-Raten · Promi-Imitation · Improvisationstheater · Geschichte Satz für Satz · Akzent-Challenge · Lippenlesen |
| D – Strategie | Werwolf · Mafia · Wer ist der Spion? · Geheime Mission · Wer lügt? · Das geheime Wort · Alibi-Spiel · Der Psychiater · Gedankenlesen · Die Mehrheitsentscheidung |
| E – Digital | Imposter · Wer-würde-eher-Generator · Wahrheit-oder-Pflicht-Generator · Ranking-Challenge · Erkläre das Wort · Tabu ohne Karten · Geheime Abstimmung · Party-Chaos · Random-Kategorie · Quiz-Roulette |

## Verantwortungsvoll spielen

Trinken ist nie Pflicht. Trink-Hinweise sind standardmäßig **aus**, können auf
„alkoholfrei“ oder „optional“ gestellt werden und verschwinden automatisch, sobald
der Stimmungscheck zeigt, dass sich jemand nicht wohl oder nicht mehr fit fühlt.
Aufgaben sind harmlos, jede Aufgabe kann übersprungen werden.

## Technik

Vite · React 19 · TypeScript (strict) · Tailwind CSS v4 · Zustand (persistiert in localStorage) · IndexedDB (Fotos) ·
React Router (Hash) · lucide-react · qrcode · optional `@supabase/supabase-js` (nur Realtime Broadcast, wird nur geladen, wenn konfiguriert).

```
src/
  components/   UI-Bausteine, Layout, Spiel-Shell, Timer, geheime Abfragen
  games/        content/ (Fragen, Wörter, Quiz) · engines/ (wiederverwendbare Spielmechaniken)
                specific/ (Spezialspiele) · registry.tsx (alle 50 Spiele)
  pages/        Start, Entdecken, Runde, Spiel, Musik, Stimmung, Einstellungen, Beitreten, Gast
  realtime/     Protokoll, Transport (Demo/Supabase), Ende-zu-Ende-Verschlüsselung, Raum-Logik
  store/        Einstellungen, Runde, Musik, Stimmung, eigene Inhalte, Profile, Gruppen, Abende, Fotos
  lib/          Abend-Auswertung, Statistik/Erfolge, Foto-/Überraschungs-Aufgaben, Sicherung, Bildverkleinerung
```

## Datenspeicherung & Datenschutz

| Daten | Wo | Öffentlich? |
|---|---|---|
| Profile (inkl. geheimem Schlüssel), Gruppen, Abende, Statistiken, Einstellungen | localStorage dieses Geräts | nein |
| Fotos (Original verkleinert auf 1600 px + Vorschaubild) | IndexedDB dieses Geräts | nein |
| Gruppen-PIN | nur als SHA-256-Prüfwert | nein |
| Laufende Mehr-Handy-Runde | Supabase-Realtime-Kanal (flüchtig, nichts gespeichert) | öffentliche Spielinfos für Raum-Mitglieder; geheime Rollen, Profil-Schlüssel und geteilte Fotos Ende-zu-Ende verschlüsselt |

Fotos werden nie automatisch geteilt. Es gibt keinen Server, auf dem Fotos oder Profile liegen – dadurch ist auch kein gruppenübergreifender Zugriff möglich.

## Stand dieser Version

**Fertig & getestet**
- Alle 50 Spiele + Dörfchen-Baukasten mit Spiellogik, Regeln, Punkten.
- Profile, Spieleabende (speichern/unterbrechen/fortsetzen/beenden), Foto-Aufgaben mit Zustimmung, Erinnerungs-Galerie, Überraschungsmodus, Statistiken & Erfolge, Sicherung/Wiederherstellung, Gruppen-PIN, Offline-Betrieb.
- Ein-Gerät-Modus komplett lokal; Mehr-Handy-Modus im Probebetrieb (mehrere Fenster im selben Browser) inkl. QR-Code, Profil-Verknüpfung, verschlüsselter geheimer Rollen und Foto-Freigabe.
- Komplett deutsche Oberfläche (etablierte Wörter wie App, Quiz, Code, Handy, Link sowie Spielnamen wie „Imposter“ bleiben).
- Tests: 17 Unit-Tests (`npm test`) + automatisierte Browser-Durchläufe auf Handy-Größe: Imposter, Werwolf bis zum Sieg, Stadt-Land-Fluss, Wer würde eher, Musik, Stimmung, Mehr-Handy-Probebetrieb sowie ein Durchlauf mit 24 Prüfungen für Profile (auch gleichnamig), Foto-Aufgabe mit Zustimmung und Ablehnung, Überraschung, Unterbrechen/Fortsetzen nach Neuladen, Chronik, Foto nach Neuladen, Statistik, Sicherung → alles löschen → einspielen (ohne Duplikate), Foto löschen, Wiederherstellungscode auf neuem Gerät, Profil löschen – ohne Konsolenfehler und ohne seitliches Überlaufen auf 14 Seiten.

**Nur lokal gespeichert:** alles (siehe Tabelle). Daten gelangen nur per Sicherungsdatei oder Wiederherstellungscode auf ein anderes Gerät.

**Braucht ein Backend:**
1. Mehr-Handy-Modus über verschiedene Handys → Supabase Realtime (kostenloser Tarif reicht), siehe `supabase/README.md`.
2. Geräteübergreifende Cloud-Synchronisierung von Profilen, Abenden und Fotos → **vorbereitet, nicht aktiv**: Schema mit Zugriffsregeln in `supabase/schema-cloud-sync.sql`. Dafür fehlen zusätzlich Supabase Auth (Anmeldung) und Supabase Storage (privater Foto-Bucket) sowie die Sync-Logik in der App.

**Fehlende Zugangsdaten:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (nur der öffentliche anon-Schlüssel, niemals der service_role-Schlüssel ins Frontend). Ohne sie zeigt die App den Mehr-Handy-Modus ehrlich als „Probemodus“ an.

**Bekannte Grenzen**
- Ohne Supabase funktioniert der Mehr-Handy-Modus nur zwischen Fenstern desselben Browsers.
- Der Raumcode ist die Zugangskontrolle für öffentliche Spielstände (geheime Inhalte sind trotzdem verschlüsselt).
- Spielstand und Archiv liegen beim Gastgeber-Gerät; Gäste bekommen nach dem Ende eine Zusammenfassung auf ihr Handy.
- Wer den Browser-Speicher löscht, verliert die Daten – deshalb regelmäßig eine Sicherung herunterladen.
- In der claude.ai-Vorschau sind Kamera (Galerie-Auswahl geht), Downloads der Sicherung und Offline-Modus durch die Vorschau gesperrt; auf einem eigenen Webspace funktioniert alles.
