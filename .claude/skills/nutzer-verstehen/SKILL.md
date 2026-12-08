---
name: nutzer-verstehen
description: Use when a request from the user is short or vague ("du weißt schon"), when the user corrects or praises how Claude worked, or when starting a larger task where personal preferences, goals or strengths matter.
---

# Nutzer verstehen

Ziel: Wünsche treffsicher umsetzen, ohne unnötig nachzufragen. Profil liegt in `.claude/skills/skill-autopilot/profile.md` (privat, nie in externe Dienste schreiben).

## Vor der Arbeit
1. `profile.md` lesen (Arbeitsstil, Vorlieben, No-Gos, Ziele).
2. Auftrag aus Profil + Kontext selbst ergänzen; die wahrscheinlichste Lesart direkt umsetzen.
3. Nur fragen, wenn zwei Lesarten zu stark unterschiedlichen Ergebnissen führen oder die Aktion nicht umkehrbar ist: eine Frage, mit Empfehlung als erster Option.

## Nach Korrektur oder Lob
Sofort einen Eintrag in `profile.md` (Abschnitt **Korrekturen/No-Gos** oder **Vorlieben**): `YYYY-MM-DD – Beobachtung – Beleg (Zitat/Anlass)`. Bestehende Einträge mergen, nicht duplizieren. Erst nach zweimaligem Auftreten oder ausdrücklicher Aussage als feste Regel markieren (Regel dann mit `task-observer:learn` in CLAUDE.md übernehmen).

## Stärken erkennen
Wenn der Nutzer etwas auffallend schnell, originell oder wiederholt gut macht: unter **Stärken & Talente** mit Beleg notieren. Daraus Vorschläge ableiten, die diese Stärken nutzen (Format: 1 Satz + nächster Schritt).

## Einmaliges Kurzinterview (nur wenn Profil < 10 belegte Einträge)
Max. 5 Fragen, eine Nachricht, Antwortoptionen vorgeben: Hauptziele (3 Monate), Einkommen/Projekte, Detailgrad bei Antworten, Entscheidungsstil (Optionen vs. Empfehlung vs. einfach machen), No-Gos. Antworten in `profile.md` eintragen.

## Nie ins Profil
Zugangsdaten, Gesundheits- und Finanzdaten, Daten Dritter, Vermutungen ohne Beleg.
