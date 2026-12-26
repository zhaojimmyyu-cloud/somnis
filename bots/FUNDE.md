# Nachtschicht auf Version 109

248 Durchläufe, 79 Stunden Spielzeit, 13 Rollen. Behoben in Version 110:

- **Absturz in der Gilde:** Witz am Tisch, Spieler geht nach oben, danach reagierte die Anzeige nicht mehr. Nachgestellt mit `rolle_witz.js`: vorher 1.495 Fehler in Folge, jetzt keiner.
- **Mehr Leben als erlaubt:** draußen und in Höhlen nach dem Wechsel von einer Waffe mit Lebensbonus.

Kein Fehler: „Eingeschlossen“ bei Fuchsfeuer (14, -1760) ist eine enge Nische zwischen Häusern, man kommt heraus. Im Bunker von Kronfall starb der Bot in 1 von 4 Durchläufen ab „Neues Spiel“ fünfmal am Wächter, in den anderen drei kam er weiter. `G.ep: undefined → 20` beim Laden ist gewollt (alter Spielstand bekommt das neue Feld).

# Funde der Testbots (Version 100)

Die Bots haben das Spiel mit einer beschleunigten Uhr gespielt, zusammen mehrere Stunden Spielzeit. **Stand Version 102:** Alles behoben außer 7. Der Moostitan bleibt absichtlich stark.

- 4: Wer nach einem Schritt der Geschichte unter dem passenden Level liegt, bekommt die fehlende Erfahrung dazu. Der Bot beginnt Akt 2 jetzt mit Level 8 statt 5 und Akt 3 mit 15 statt 12. Vor Akt 4 sind es 25.
- 6: Am Eingang, beim Entdecken und beim Betreten steht, ab welchem Level der Wächter etwa zu schaffen ist. Die Werte für die Ebenen 5 und 10 sind gemessen (`rolle_stufen.js`), ab Ebene 15 größtenteils geschätzt.
- 9: Namen auf der Karte rücken auseinander.

- 1: alle 948 Ziele in den Orten gehen wieder.
- 2: 800 Rollen bei 20 bis 60 Bildern pro Sekunde, keine landete in der Wand (`rolle_wand.js`). Wer doch in den Fels gerät, wird sofort in den nächsten Gang gesetzt.
- 3: Hinweis und Pfeil führen durch die Gänge zum Ausgang.
- 5: Steinwächter mit einem Drittel weniger Leben, Kampf jetzt rund 110 bis 145 Sekunden. Das hilft auch bei 6: Regierungsbunker 4 von 4 Siegen, Depot der Linie 6 3 von 4, Bunker Moosgrund 1 von 4.

## A. Schwere Fehler

**1. Viele Häuser lassen einen in einem schwarzen Raum ohne Ausgang stehen.**
Betroffen: 219 von 897 Türen, fast ein Viertel. Alle Wohnhäuser dieser Art in Sonnentrutz (141), Fuchsfeuer (26), Rabenruf (22), Wachtraum (16) und Glimmermoor (14).
Ursache: Das Spiel wählt das Zimmer über eine Hausnummer. Westlich und nördlich der Kartenmitte ist diese Nummer negativ, und dafür gibt es kein Zimmer.
Behebung: eine Zeile, für Spielstände ungefährlich. Schon einmal ausprobiert, danach gingen alle Türen auf.
Empfehlung: **sofort beheben.**

**2. Beim Rollen gegen eine Wand landet man in der Wand (Höhlen).**
Je weniger Bilder pro Sekunde, desto öfter. Gemessen mit je 160 Rollen gegen eine Wand:

| Bilder pro Sekunde | in der Wand gelandet | nach 3 Sekunden Laufen noch drin |
|---|---|---|
| 60 | 0 | 0 |
| 40 | 1 | 0 |
| 30 | 28 | 7 |
| 25 | 59 | 14 |
| 20 | 68 | 37 |

Ursache: Die Rolle macht bei wenigen Bildern so große Schritte, dass die Wandprüfung sie zu spät bemerkt.
Behebung: große Schritte in mehrere kleine teilen.
Empfehlung: **sofort beheben**, das Tablet ist am stärksten betroffen.

## B. Fehlende Hilfe

**3. Nach dem Ziel in einer Höhle verschwindet der Hinweis.**
Bunker unter Kronfall, Fernsehturm und Forschungsschiff: Ist die Aufgabe unten erledigt, steht oben nichts mehr. Man muss selbst wissen, dass man zum Ausgang zurück soll.
Empfehlung: Hinweis „Geh zurück zum Ausgang“ mit Pfeil.

## C. Schwierigkeit (Geschmackssache)

**4. Zwischen den Akten fehlen Level, wenn man nur der Geschichte folgt.**

| Beginn | Bot hatte | empfohlen |
|---|---|---|
| Akt 2 | 5 | 9 |
| Akt 3 | 12 bis 13 | 16 |
| Akt 4 | 20 | 26 |

Der Bot hat das Labor, das Lager und Gildenaufträge ausgelassen. Ein Mensch hat also etwas mehr.
Empfehlung: mehr Erfahrung für die Aufgaben der Geschichte.

**5. Der normale Steinwächter dauert zu lange, länger als die Gegner der Geschichte.**
Steinwächter in den Höhlen: rund 160 bis 190 Sekunden. Wächter der Geschichte (Kronfall, Fernsehturm, Schiff): rund 50 bis 60 Sekunden.
Empfehlung: dem Steinwächter etwa ein Drittel weniger Leben geben.

**6. In den ersten Höhlen ist der Wächter auf dem Eingangslevel kaum zu schaffen.**
U-Bahnhof Waldrand (Level 1): 0 von 4 Siegen. Bunker Moosgrund (Level 4): 0 von 4. Depot der Linie 6 (Level 6): 1 von 4. Regierungsbunker (Level 27): in 3 Minuten nie besiegt. In den übrigen Höhlen gewinnt der Bot meistens. Der Bot weicht schlechter aus als ein Mensch.
Empfehlung: am Eingang dazuschreiben, ab welchem Level der Wächter zu schaffen ist.

**7. Der Moostitan ist deutlich stärker als sein Level.**
Auf Level 12 ohne Rüstung und Tränke 0 von 3 Siegen. Alle anderen Arten schafft man auf ihrem Level mindestens 2 von 3 Mal.
Empfehlung: so lassen, wenn er ein Schreck sein soll.

## D. Kleinigkeiten

**8.** In der Leiste am Computer ist „Langschwert“ abgeschnitten („Langschwer“).
**9.** Auf der Karte liegt der Name der Aufgabe über dem Ortsnamen, zum Beispiel bei Lunavelle.

## Ohne Befund

- **Geschichte:** in Abschnitten von „Neues Spiel“ bis zum Finale durchgespielt. Jeder Schritt lässt sich auslösen. Reine Spielzeit ohne Labor etwa 70 Minuten. Labor- und Sammelschritte hat der Bot übersprungen, dafür gibt es eigene Tests.
- **Wege:** alle 14 geprüften Strecken zwischen den Orten sind zu Fuß zu schaffen, 830 bis 1730 Meter, 2,5 bis 5,5 Minuten.
- **Orte:** alle 948 Personen, Türen und Stationen sind erreichbar und ansprechbar (bis auf die Türen aus Punkt 1).
- **Höhlen:** 196 zufällige Ebenen in allen 14 Höhlen. Treppen, Kisten und Gegner waren immer erreichbar.
- **Knöpfe:** rund 11 500 zufällige Klicks in allen Fenstern. Kein Absturz, kein kaputter Text, kein Knopf außerhalb des Bildschirms.

## Bots selbst starten

`THREE_JS=<Pfad zu three.min.js r149> node bots/bot.cjs <Rolle> . <Teil> <Zufallszahl>`
Rollen: `geschichte` (0 oder Akt.Schritt, z. B. 3.2), `wege` 0–3, `orte` 0–3, `hoehlen` 0–1 (Prüfung) und 2–15 (durchkämpfen), `waechter` 0–2, `kampf` 0–3, `klicker` 0–9, `wand` 0, `stufen` 5, 10, 15.0, 20.0.
