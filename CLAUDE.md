# Somnis

Deutsches Low-Poly-Browser-RPG (Three.js r149, eine HTML-Datei). Ziel ist ein Tablet. Einzelheiten zu jeder Version stehen in `UEBERGABE.md`: vor Änderungen an einem Teil dort danach suchen (grep), nicht alles lesen.

## Nie
- Spielstände löschen oder ihren Schlüssel `forgebound_save_v6` oder die Kennung `gruenau` ändern. Alte Spielstände müssen laden, neue Felder brauchen Standardwerte (`game4.js`).
- `G.story` umbauen oder die Kennungen der Höhlen (`CAVES`) ändern.
- Die Reihenfolge der Zufallsaufrufe (`srand`, `br`) beim Erzeugen der Welt ändern, sonst verschiebt sich die Welt in alten Spielständen. Neues bekommt einen eigenen Zufall und läuft danach.
- `index.html` oder `pics.js` von Hand ändern.
- Fertige Filme ohne Auftrag ändern.
- Verraten, woher Somnis kommt. Das bleibt offen.

## Gestaltung
- Kamera nur drehen, kein Zoom, kein Kippen. Sie zeigt nur etwa 13 m Höhe.
- Realistisch und dezent, kein Strom. Violett nur für die Krankheit.
- Texte im Spiel deutsch und kurz.

## Bauen und prüfen
- `bash build.sh` baut `index.html`. Alle JS-Dateien landen in EINEM Block: Ein doppelter Name überschreibt still den ersten, also vorher mit grep suchen. Neue Dateien in die Liste in `build.sh` eintragen.
- `bash tests/alles.sh <Ordner>`: Regression, 20 bis 25 Minuten, währenddessen nichts am Spiel ändern.
- `node bots/bot.cjs <Rolle> . <Teil> <Saat>`: Laufbots, höchstens 4 gleichzeitig, `klicker` allein. Braucht `NODE_PATH=$(npm root -g)` und `THREE_JS=<three.min.js>`.
- Vor jeder Veröffentlichung Tests und passende Bots, nur ohne Fehler veröffentlichen. `VERSION` hochzählen und die Änderung in `UEBERGABE.md` eintragen.
- Vor der fertigen Fassung `ARCHIV_ALLE = false` in `film.js` setzen.

## Antworten
Deutsch, kurz, direkte Empfehlungen, bei sichtbaren Änderungen mit Bild.
