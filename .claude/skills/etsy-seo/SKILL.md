---
name: etsy-seo
description: Use when optimizing or scoring an Etsy listing, writing Etsy titles, tags or descriptions, or researching Etsy keywords for a product.
---

# Etsy SEO

Bewertet Etsy-Listings (Score 0–100) und liefert Titel-, Tag- und Beschreibungs-Vorschläge samt Maßnahmenplan. Nur Python-Standardbibliothek, kein API-Key.

## Aufruf
`python3 scripts/analyzer.py '{"title":"...","tags":["..."],"description":"...","category":"Jewelry"}'` (auch `--demo`, `--zh`).

## Etsy-Regeln
- Max. 13 Tags, je max. 20 Zeichen, Mehrwort-Phrasen erlaubt (Long-Tail + Synonyme)
- Titel max. 140 Zeichen: `[Hauptkeyword] + [Attribute] + [Material/Stil] + [Anlass]`
- Erste ~160 Zeichen der Beschreibung enthalten die wichtigsten Keywords
- Gewichtung: Titel 30 %, Tags 25 %, Beschreibung 20 %, Attribute 15 %, Bilder 10 %

Ergebnis immer als priorisierte Liste (HIGH/MEDIUM/LOW) ausgeben, Vorschläge auf Deutsch, Listing-Texte in der Sprache des Ziel-Marktplatzes.
