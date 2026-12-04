# Supabase (optional) – Echtzeit für den Mehrgeräte-Modus

PartyTime braucht **keine Datenbank-Tabellen**. Supabase wird ausschließlich für
**Realtime Broadcast** genutzt (kostenloser Tarif reicht). Ohne Supabase läuft die
App vollständig; der Mehrgeräte-Modus arbeitet dann als klar markierte **Demo**
(BroadcastChannel – nur zwischen Tabs desselben Browsers).

## Einrichtung

1. Kostenloses Projekt auf https://supabase.com anlegen.
2. *Project Settings → API*: `Project URL` und den **anon / publishable key** kopieren.
3. Im Projektordner `.env.local` anlegen (siehe `.env.example`):
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
4. Neu bauen (`npm run build`) bzw. `npm run dev` neu starten.

> ⚠️ Niemals den `service_role`-Key ins Frontend oder in `.env.local` eintragen.
> Der anon-Key ist dafür gedacht, öffentlich im Browser zu stehen.

## Sicherheitsmodell

- Es werden **keine Daten in Tabellen gespeichert** – nichts ist per REST-API abrufbar.
  Falls du im Projekt eigene Tabellen anlegst, aktiviere dort immer Row Level Security.
- Ein Raum ist ein Broadcast-Kanal `pz-room-<CODE>`. Wer den Code kennt, kann
  öffentliche Spielstände mitlesen (Spielernamen, Punkte, aktueller Bildschirm).
- **Geheime Inhalte** (Rollen, geheime Wörter, Stimmabgaben, Stimmungsantworten)
  werden **Ende-zu-Ende verschlüsselt**: ECDH P-256 Schlüsselaustausch pro Gast,
  AES-GCM pro Nachricht. Supabase und andere Raumteilnehmer sehen nur Chiffretext.
  Nur der Host (Spielleitung) und die jeweilige Person können sie entschlüsseln.
- Der Host ist autoritativ: Gäste können keine Spielstände setzen, nur Antworten,
  Musikwünsche, Likes und Stimmungswerte senden. Der Host kann Gäste entfernen.

## Grenzen

- Kein Login: Ein Raumcode ist die einzige Zugangskontrolle für öffentliche Spielstände.
  Für mehr Schutz könnte man auf *private channels* mit Supabase-Auth
  (z. B. anonyme Anmeldung) und RLS-Policies auf `realtime.messages` umstellen –
  das ist in dieser Version **nicht** umgesetzt.
- Der Spielstand lebt beim Host (localStorage). Schließt der Host den Tab,
  verbinden sich Gäste automatisch neu, sobald er die Runde wieder öffnet.

## Vorbereitet: Cloud-Synchronisierung (nicht aktiv)

`schema-cloud-sync.sql` enthält Tabellen für Gruppen, Mitglieder, Profile, Abende und Fotos mit Row-Level-Security: Lesen nur für Mitglieder der jeweiligen Gruppe, Profile nur für ihre Besitzer, Fotos nur mit Zustimmung und in einem **privaten** Storage-Bucket. Die App verwendet diese Tabellen noch nicht. Dafür fehlen: Supabase Auth (Anmeldung), ein privater Bucket `fotos` und die Synchronisierungs-Logik in der App. Der service_role-Schlüssel gehört niemals ins Frontend.
