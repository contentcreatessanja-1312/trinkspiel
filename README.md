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
- **Modus B – mehrere Smartphones:** Raumcode + QR-Code, Host verwaltet die Runde, Gäste bekommen geheime Rollen/Abstimmungen nur auf ihrem Handy (Ende-zu-Ende verschlüsselt). Personen ohne Handy können am Host-Gerät mitspielen.
- **Automatik:** Reihenfolge, Zufall, Countdown/Timer, Runden, Punkte, Abstimmungen, Verlauf, Spiel wechseln, Pause, neu starten, abbrechen, Siegerpodest.
- **Musikwunsch** (schwebender Button überall): Song, Interpret, Nachricht, Link; Likes, 🔥 Beliebt, Sortierung, Status (Neu / Vorgeschlagen / Wird gespielt / Bereits gespielt / Übersprungen), Duplikatschutz. Keine Spotify-Anbindung.
- **Gruppenstimmung:** 3 Skalen (1–10 mit Smileys), anonym, nur Gruppenauswertung. Automatische Reaktionen: Pause vorschlagen, ruhigere Spiele, Achtsamkeits-Modus (keine Trinkhinweise mehr), freiwillige Gruppenabstimmung, neutraler Host-Hinweis. Intervall einstellbar oder aus.
- **Einstellungen:** Design (dunkel/extra dunkel/hell), Sprache, Sounds, Animationen, Countdown, Spielzeit, Standard-Spielerzahl, Punkte, Stimmungschecks, Musik-Benachrichtigungen, Trink-Hinweise (aus / alkoholfrei / optional), sensible Inhalte, eigene Fragen/Aufgaben/Kategorien.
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

Vite · React 19 · TypeScript (strict) · Tailwind CSS v4 · Zustand (persistiert in localStorage) ·
React Router (Hash) · lucide-react · qrcode · optional `@supabase/supabase-js` (nur Realtime Broadcast, wird nur geladen, wenn konfiguriert).

```
src/
  components/   UI-Bausteine, Layout, Spiel-Shell, Timer, geheime Abfragen
  games/        content/ (Fragen, Wörter, Quiz) · engines/ (wiederverwendbare Spielmechaniken)
                specific/ (Spezialspiele) · registry.tsx (alle 50 Spiele)
  pages/        Start, Entdecken, Runde, Spiel, Musik, Stimmung, Einstellungen, Beitreten, Gast
  realtime/     Protokoll, Transport (Demo/Supabase), Ende-zu-Ende-Verschlüsselung, Raum-Logik
  store/        Einstellungen, Runde, Musik, Stimmung, eigene Inhalte
```

## Stand dieser Version

**Fertig & getestet**
- Alle 50 Spiele + Dörfchen-Baukasten mit Spiellogik, Regeln, Punkten.
- Ein-Gerät-Modus komplett lokal; Spielstände überleben Neuladen und Navigation.
- Mehrgeräte-Modus im Demo-Betrieb (mehrere Tabs im selben Browser) inkl. QR-Code, Beitritt, verschlüsselter geheimer Rollen.
- Musikwünsche, Gruppenstimmung, Einstellungen, eigene Inhalte.
- Tests: 17 Unit-Tests (`npm test`: Stadt-Land-Fluss-Wertung, Musik-Duplikate/Validierung, Stimmungsauswertung, Zufall ohne Wiederholung, Verschlüsselung, Spielekatalog) + automatisierte Browser-Durchläufe (Imposter, Werwolf bis zum Sieg, Stadt-Land-Fluss, Wer würde eher, Musik, Stimmung, Mehrgeräte-Demo) ohne Konsolenfehler.

**Nur lokal gespeichert:** Runden, Punkte, Verlauf, Musikliste, Stimmungsergebnisse, Einstellungen, eigene Inhalte (localStorage des Geräts).

**Braucht ein Backend:** Mehrgeräte-Modus über verschiedene Handys → Supabase Realtime (kostenlos).

**Fehlende Zugangsdaten:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` – ohne sie zeigt die App den Mehrgeräte-Modus ehrlich als „Demo“ an.

**Bekannte Grenzen**
- Ohne Supabase funktioniert der Mehrgeräte-Modus nur zwischen Tabs desselben Browsers.
- Raumcode ist die einzige Zugangskontrolle für öffentliche Spielstände (geheime Inhalte sind trotzdem verschlüsselt).
- Spielstand liegt beim Host-Gerät; kein Server-Archiv.
- Sprache: aktuell nur Deutsch.
