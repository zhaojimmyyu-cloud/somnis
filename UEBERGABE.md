# Somnis (früher Forgebound) – Übergabe (Version 116)

Deutsches Low-Poly-Browser-RPG, Three.js r149 (per CDN), eine HTML-Datei. Spielstand-Schlüssel: `forgebound_save_v6`.

## Inhalt
- `index.html` – fertig gebautes Spiel (im Browser öffnen)
- `music/` – Soundtrack (14 MP3), muss neben `index.html` liegen; über `file://` lädt der Browser sie nicht, dafür einen kleinen Webserver nutzen
- `VERSION` – Versionsnummer für Startbildschirm und Menü
- `*.js`, `head.html` – Quelldateien, direkt im Hauptordner
- `build.sh` – baut daraus `index.html` und prüft die Syntax (braucht Node.js)
- `tests/alles.sh` – Regression aus 23 Läufen; `tests/probe.cjs <Ordner> <Skript> <BxH>` führt ein einzelnes Prüfskript aus `tests/pr/` aus
- `bots/` – Laufbots, Funde in `bots/FUNDE.md`
- `bot.py`, `world.py`, `migr.py`, `schnitt.py` – ältere Playwright-Tests. Ihre Pfade zeigen noch auf die alte Arbeitsumgebung (`/home/claude/...`), alte Spielstände prüft jetzt `tests/alt82.cjs`.

## Regeln
1. Spielstand nie löschen, Schlüssel nie ändern; alte Spielstände müssen laden (Migration in `game4.js`).
2. Realismus: keine Bäume auf Straßen/in Häusern, keine Seen in Städten, nichts Festes im Wasser; Straßen enden am Fluss mit Sperre oder Brücke.
3. Dezent dekorieren (kein Strom, wenig Licht; z. B. 3 Briefkästen pro Stadt).
4. Kamera nur drehen, kein Zoom, kein Kippen. Maus: rechts ziehen. Handy: tippen = Angriff, doppelt tippen und ziehen = drehen.
5. `build.sh` hängt die Dateien in fester Reihenfolge in einen Block – Konstanten erst ab ihrer Zeile nutzbar.
6. Vor jeder Version `tests/alles.sh` und die passenden Laufbots; nur bei 0 Problemen veröffentlichen.
7. Kommunikation: Deutsch, kurz, mit Bild, direkte Empfehlungen.

## Neu in Version 113
- **Filmarchiv mit zwei Seiten:** Seite 1 ist das Album: gesehene Filme offen, der Rest als gesperrter Platz ohne Namen, dazu „n von 11 gesehen“. Ein Pfeil führt zu Seite 2 mit allen Filmen. **Seite 2 ist nur für die Entwicklung: vor der fertigen Fassung `ARCHIV_ALLE = false` in `film.js` setzen**, dann verschwinden Pfeil und Seite 2. `ARCHIV_OFFEN` gibt es nicht mehr.

## Neu in Version 112
- Emil im Film „Als das Licht ausging“ klingt jünger (rund 276 statt 216 Hz, etwas schneller) und wie durch ein Funkgerät (schmales Band 330–3400 Hz, leichtes Rauschen), passend zum Funkrauschen im schwarzen Bild. `STIMME.ausfall` angepasst.

## Neu in Version 111
- Film „Als das Licht ausging“ ist vertont: `music/31-erzaehler-ausfall.mp3` (Erzähler Robert Ranger, Emil als Kind mit der Stimme „Basti Boom“, beide ElevenLabs v4 vom Nutzer), acht Teile in `STIMME.ausfall`. Damit sind alle Filme vertont.

## Neu in Version 110
- `say(obj, …)` macht nichts, wenn `obj` fehlt. Vorher blieb eine Sprechblase ohne Figur in `bubbles`, und `updateBubbles` warf ab da in jedem Bild einen Fehler. Auslöser: In der Gilde lief ein Witz, der Spieler nahm die Treppe nach oben (dort sitzen keine Gäste). `guildJokes` bricht jetzt ab, sobald die Etage gewechselt wird.
- `updatePlayer` begrenzt das Leben immer auf `maxHp()`, auch draußen und in Höhlen (Waffenwechsel, Ende des Segens).
- Prüfung: `bots/rolle_witz.js`.

## Neu in Version 109
- **Dorfbrett in der Gilde** (`brett.js`, ersetzt `boardQuests`/`openBoard` aus `interior.js`): `brettZettel(t, P)` würfelt je Dorf und Zeitraum (zwei Tage) fest bis zu sechs Bitten, ohne `srand`/`br`. Texte in `BRETT_HOL`, `BRETT_JAGD`, `BRETT_GROSS`, `BRETT_WEG`: Titel, Bitte, Satz fürs Tagebuch, wer bittet. Gegenstände immer mit dem Namen im Spiel nennen (`hauer` heißt „Baumscheibe“).
- Eine leichte Bitte je Aushang ist schon von jemandem aus dem Dorf übernommen (`q.von`), nie eine Jagd. Ab Rang D und B kommen schwerere Jagden dazu.
- Lohn: etwas Gold, Material fürs Labor (`q.lohn`), Rangpunkte, ein Satz im Tagebuch (`G.buch.bitten`, Reiter „Bitten“, höchstens 60). Ab Rang D schenkt die Gilde bei jedem Aufstieg ein Ausrüstungsstück.
- Aufträge bleiben `giver:'Rezeption'`. Erkundungen und Wächter behalten ihre alten Kennungen `_board_0/1/4/5/6`; laufende alte Jagden (`_board_2/3`) werden weiter angezeigt. Prüfung: `bots/rolle_brett.js`.

## Neu in Version 108
- **Auf- und Abfahrten** (`ausfahrt.js`, steht in `build.sh` bewusst nach `ruins.js`, damit sich beim Würfeln der Welt nichts verschiebt): An den vier Kreuzungen von Landstraße und Autobahn biegt der Weg auf Rampen ab. `AUSF` = Kreuzungen mit abfahrbaren Strecken, `AB_LUECKE` = Stellen ohne Leitplanke. Prüfung: `bots/rolle_ausfahrt.js`.
- **Dorfjagden** brauchen 3 statt 5 Tiere. `lagerSoll(c)` füllt ein Lager auf, bis es für den laufenden Auftrag reicht. Laufende Aufträge werden beim Laden angepasst.
- Nele: gleich für Spieler und Spielerin. Eine zweite Figur ist nur eine Idee für später.

## Neu in Version 107
- **Nele und du** (`nele.js`): sechs freiwillige Momente, höchstens einer am Tag, mit je zwei Antworten. Stand in `G.nele` (`h` warme Antworten, `s` gesehen, `zone` Sekunden in der Schlafzone, `paar`, `freund`). Der letzte Moment kommt nach dem Finale abends am Brunnen, ab drei warmen Antworten. Die Hauptgeschichte hängt nirgends davon ab. Nele ist 23, die Spielfigur ist kaum älter.
- **Film „Als das Licht ausging“** (`ausfall.js`, id `ausfall`): läuft direkt nach dem Opening (`nachOpening`). Stadt, Fabrik, Satellit, Telefon, Funkrauschen. Stimmen in `STIMME.ausfall` (`film.js`), acht Teile, einer je Zeile in `AUSFALL_TXT`.
- Laufende Abenteuer sehen den Film nicht von selbst, er liegt im Filmarchiv.

## Neu in Version 106
- **U-Bahnhöfe in den Städten** (`pfad.js` oben, `bahnhofHaus` in `unten.js`): Nach dem Erzeugen der Welt ziehen die vier Eingänge um: Waldrand nach Kronfall (Westrand), Depot der Linie 6 nach Lunavelle, Nebeltal nach Sankt Lethe, Sternplatz nach Astravia. Kennung, Stufe und Reihenfolge in `CAVES` bleiben, `c.stadt` nennt die Stadt. Frühere Plätze stehen in `BAHN_ALT` und bleiben frei. `caveOrt(c)` liefert „in den Ruinen von …“ oder „am Fuß der …“.
- **Trampelpfad** sucht seinen Weg jetzt selbst (Raster von 14 m, meidet Wasser, Berge, Häuser, Dörfer, Autobahn).
- **Sortieren** im Inventar: `G.invSort`, `G.itemT` (wann ein Gegenstand zuletzt dazukam). Ohne diese Felder gilt die Reihenfolge im Beutel.
- **Reiten**: Beine des Reiters federn mit dem Pferd, Fersenstoß über `mountMesh.ruck` (beim Losreiten einmal, beim Anspornen zweimal).
- **Autobahn**: keine Blendschutzgitter mehr, dafür Schilder `kind:'exit'` vor jeder Stadt.
- **Wildschwein**: scharrt sichtbar (`scharrt` in `enemy.js`), bevor es rammt. Zeiten in `attacks.js` (`w1`, `w2`, `spd`).
- **Karte**: Ortsnamen stehen immer da, unbekannte Orte blasser. **Jonas Schal** liegt nur noch bei ihr in der Schlafhalle.

## v105: Wege, Karte, Schilder, Zielen
- **Trampelpfad** (`pfad.js`, `PFAD`, `amPfad`): zweigt am Waldweg hinter Morgenrot ab, führt südlich um den Sonnengrat zum U-Bahnhof Waldrand (`CAVES[0]`), mit drei kleinen Lichtungen und einer Schleife. Bäume halten 2,5 m Abstand. Bei diesem Auftrag gibt es Pfeile nur bis zum Anfang des Pfads, danach Pfad und Punkt auf der Karte. So gewünscht.
- **Karte**: Orange = Geschichte und Material, Gelb = Aufträge (`zielFarbe`). `aktGebiete()` (`akt.js`) liefert je fehlendem Material ein Revier mit den Tieren dort. Teilen sich zwei Materialien ein Revier, stehen beide Namen darin.
- **Tafeln** über den Türen: `label()` (`town.js`) zeichnet sie, das Ende von `game4.js` hängt sie an die nächste Tür, `game5.js` blendet sie ab 21 bis 30 m aus. Ortsnamen schweben nicht mehr, `ortZeigen(t)` blendet sie beim Betreten ein.
- **Zielen** (`game3.js`): `autoZiel()` nimmt nur Monster, friedliche Tiere nur in Blickrichtung. `baumGemeint(n)` entscheidet, ob ein Baum gefällt werden soll. Pfeile der Spielfigur fliegen an Stämmen vorbei (`resolve(..., ohneBaum)`), Felsen und Häuser halten sie auf.
- **Gilde**: `gildeZiel()` (`tutorial.js`) hat drinnen Vorrang: Rezeption, dann Aushängebrett, erst danach die Tür.
- **Film „Die Somniden“** startet jetzt direkt nach Miras Gespräch in der Schlafhalle (Ende von Aufgabe 2), nicht mehr nach drei Proben. Wer ihn verpasst hat, sieht ihn einmal in Morgenrot.

## v104: Müdigkeit, Geräusche der Orte, Tagebuch
- **Müdigkeit** (`klima.js`): `G.muede` 0 bis 100, fehlt in alten Ständen = 0. Steigt nur draußen in den Schlafzonen (`redZone`, mitten in der Stadt 7 Minuten bis voll, mit Schutzmittel 14), fällt überall sonst in 75 s, am eigenen Lager in 25 s, Rasten und Schlafen setzen sie auf 0. Folgen: Bildrand unscharf (`mued` in render.js), schwere Lider (`#lid`, nie bei Gegnern in der Nähe), ab 60 langsamer, höchstens 28 %. Nie Ohnmacht, nie Schaden. Balken `#mub` nur, wenn man müde ist.
- **Warum trotz Gen?** Das Gen ist ein Damm: Er schützt vor dem Schlaf ohne Erwachen, aber wo der Staub sehr dicht liegt, schwappt etwas darüber. Steht im Notizbuch (19. Juni 2050) und in der Storyline. Nicht ändern.
- **Geräusche** (`klima.js`): `umgOrt()` bestimmt den Ort, `UMG_ORT` die Pegel und Klänge. Alles erzeugt, hängt an „Effekte“, in Filmen still. Echo unter der Erde über `UMG.echo`.
- **Tagebuch** (`tagebuch.js`, Knopf, Taste B oder Reiter im Status-Fenster; auf niedrigen Handys nur der Reiter): Somniden (gesehen = Schatten, besiegt oder Probe untersucht = offen, beides = volle Seite), Schläfer, Fundstücke. Gespeichert wird nur `G.buch` (`som`, `voll`, `stadt`, `neu`), der Rest kommt aus dem Spielstand. Volle Seite = Labor 1 % schneller, höchstens 25 % (`buchBonus`). Neue Art in `MON` braucht auch einen Eintrag in `BUCH_SOM`.

## v103: Decke mit Stoff, kürzere Verwandlung, Himmelsrichtungen
- `deckeStoff(m)` (`film.js`): macht aus einer Bettdecke ein feines Netz, das über den Punkten aus `armPunkte` liegt. Hoch sofort, zurück langsam. Genutzt für Jonas Decke im Film „Morgen“.
- Film „Somniden“: Verwandlungen wieder rund 3,8 Sekunden (Schaf 8,8 bis 12,6 in Szene 2). Aussehen und Sätze unverändert, Film 57 statt 64,5 Sekunden. So auf Wunsch lassen.
- Große Karte: N, O, S, W über `kartenRose`. Kleine Karte bleibt rund, weil sie sich mit der Kamera dreht.

## v102: Erfahrung, Wächter-Hinweis, Karte
- `AKT_ZIEL` (`akt.js`): Mindestlevel nach jedem Schritt der Geschichte, `aktXp` füllt fehlende Erfahrung auf. Wer weiter ist, bekommt den normalen Lohn.
- `bossLevel`, `waechterAb` (`data.js`), `naechsterBoss` (`kronfall.js`): empfohlenes Level für Wächter. Nach Änderungen an Kampfwerten mit `bots/rolle_stufen.js` neu messen.
- Karte: Namen in `drawIcons` nie direkt zeichnen, sondern über `schrift(...)` mit Rang (0 = wichtigster). Doppelungen rücken zur Seite, unwichtige fallen weg.
- Nach dem Wegschieben durch Gegner läuft in Höhlen noch einmal `resolve`, sonst drückt ein großer Wächter die Figur in die Wand.

## v101: Reparaturen aus der Bot-Fundliste
- Hausnummer (`seed`) an Türen ist nie negativ (`town.js`), sonst findet `innenArt()` kein Zimmer. Zeile 38 (Fassade) bleibt wie sie war, damit Häuser gleich aussehen.
- `player` bewegt sich in Teilschritten von höchstens 0,3 m (`game3.js`). `dunResolve` setzt alles, was im Fels steckt, über `dunFrei` ins nächste freie Feld.
- Hinweis in Höhlen: `aktRaus` (`akt.js`) merkt sich die Höhle, in der ein Schritt fertig wurde. Pfeile laufen über `dunRoute` (`tutorial.js`).
- Steinwächter (`BOSSES[5]`): zwei Drittel Leben, gesetzt in `spawnDungeonFoes`.

## v100: Waffentechnik, Ziellinie, neue Symbole, Testbots
- Reichweite, Tempo und Klingenlänge je Waffe: `WT_LANG` und Feld `w` in `GEAR` (`data.js`), gelesen über `wtVon(T)`. Nie direkt `WT[...]` für die Hand nehmen.
- Ziellinie des Bogens: `updateZiel()` in `game3.js`. Endet an Wand, erstem Gegner oder nach 22 m. Aus in Orten, beim Reiten, Schwimmen, im Film und ohne Pfeile.
- Symbole: `symbole.js` + `icons/symbole.webp` (27 Stück, 8 je Reihe, 128 px). Reihenfolge = Liste `SYM`. Ohne Bild erscheint der alte Text (Klasse `symok` am `body`).
- Filmarchiv ist wieder gesperrt: `ARCHIV_OFFEN = false` in `film.js`. Über „Entwickler“ sind alle Filme weiter da. Filme auf Wunsch so lassen.
- Testbots in `bots/`: `kern.js` (schnelle Uhr), `spiel.js` (Wegsuche, Kampf, Fenster), `rolle_*.js` (Aufgaben), `bot.cjs` (Start). Funde stehen in `bots/FUNDE.md`. Dort erst nachsehen, was der Spieler zur Reparatur freigegeben hat.

## Neu in Version 99: Monster bewegen sich, Filmtiere mit Fell
- Beine, Arme, Unterkiefer und Fell bewegt der Grafikchip (`MOBMODEL.T.bewegt` in mobdetail.js). Jeder Punkt trägt `bw` = [Art, Takt, Gewicht, Wehen], je Gegner gibt es nur einen Regler `this.bw` (Schrittphase, Schrittstärke, Angriff, Zeit), gesetzt in `Enemy.regen`. Kein zusätzlicher Zeichenaufruf.
- `gelenke` erkennt Beine selbst (reichen zum Boden, sitzen neben der Mitte). Ausnahmen stehen in `OHNE`, Arme in `ARM`, Sonderfälle in `BEIN`. Die Schrittlänge `schritt` passt zum Tempo, damit die Füße nicht rutschen.
- Filmtiere (`filmTier` in somniden.js): Fell, Schnauze, geschlossene Lider, Geweih mit Enden, Flecken beim Rind. `MOBMODEL.T.pelz` fasst jede Gruppe zu einem Netz zusammen. Das Schaf, das sich verwandelt, trägt seine Wolle von Anfang an.

## Neu in Version 98: Steuerungsleiste nur im neuen Spiel
- Die Leiste mit WASD, F, Leertaste und X (`showControls`) erscheint nur noch nach „Neues Abenteuer“, nicht mehr beim Weiterspielen. Nachlesen geht weiter über Optionen → Steuerung.

## Neu in Version 97: Somniden mit viel mehr Details
- `mobdetail.js` (direkt nach mobmodels2.js) legt über jede Grundform ein „Kleid“: Zotteln, Federn, Schuppen oder Platten in mehreren Helligkeiten (`streu`), dazu klare Facetten statt weicher Verläufe (`facette`), Mäuler mit Zahnreihen (`rachen`), Brauen und geringelte Hörner. Je Art ein Eintrag in `KLEID`: `bau` = zusätzliche Teile, `fac` = [Streuung, flach], `kleid` = Schichten auf dem Körper, `fl` = Schichten auf den Flügeln.
- Eine Schicht: `n` Anzahl, `ab` Mindestabstand, `len`/`br`/`dick` Maße, `hub` Abstehen, `lage` Wuchsrichtung, `wo(p, n, c, k)` Bereich (Ort, Normale, Farbe, Ort im Kopf), `ton` Helligkeiten, `akz` Akzentfarben. Gesichter und Hörner in `wo` immer aussparen.
- Alles landet in derselben Geometrie, also gleich viele Zeichenaufrufe wie vorher. Schleim und Irrlicht bleiben glatt, sie sind durchsichtig.
- Film „Somniden“: Die Verwandlung nutzt die glatte Grundform (`MOBMODEL.roh`), Fell, Platten, Rinde und Laub sprießen am Ende aus ihrem Wurzelpunkt (`userData.fuss`).

## Neu in Version 96: Filme nach deinen Rückmeldungen
- **Hals** (`figure.js` bei `biegHals`, `halsBiegen` in `film.js`): glattes Netz, reicht jetzt in den Schädel hinein und biegt sich über die ganze Länge. Vorher stand seine obere Kante als Buckel am Hinterkopf heraus. Drehpunkt des Kopfes liegt tiefer (1,355).
- **Sitzen am Bett:** `filmHock(p, x, z, rot, w)` stellt die Füße auf den Boden und neigt den Oberkörper. `mundVon(p)` liefert Jonas Mund, `S.fuettern(k)` und `S.du(k)` führen Löffel und Flasche dorthin (`S.trinkt` = wer sie bekommt, `S.setzen(x, z, rot, w)` = Platz am Bett).
- **Kissen:** `kissenGeo(w, h, d, mulde)`, auch in Gasthäusern, Wohnhäusern und Hütten.
- **Der Morgen:** Die letzte Szene zeigt das echte Morgenrot. Läuft der Film in der Schlafhalle, schaltet `filmDorfMorgen` kurz auf `mode = 'over'` und stellt in `S.ende` alles zurück. So lange `CUT.scene.draussen` gesetzt ist, speichert `saveGame` nicht.
- **Schaf:** Der Kopf zieht sich erst ins Fell zurück und wächst danach unten heraus (`halt = 3` im Shader `wesenLauf`).

## Neu in Version 95: Film 10 überarbeitet
- `buildFilmSomniden` (`somniden.js`) ist neu: Waldrand, Schafweide, Rinderweide, Wald, danach vier kurze Schnitte in Lebensräume. Niemand schaut in die Kamera, es gibt keine violetten Blitze mehr. Länge 64,5 s.
- `filmWesen(st, art, {anf, hip, rad, gr})` zeigt ein fertiges Modell und lässt es stufenlos aus einer Anfangsform wachsen. `anf(q, c, o, nq)` setzt je Punkt Anfangsort, Anfangsfarbe und Zeitpunkt. `U.uK` 0..1 ist der Fortschritt, `U.uH` Höhe und Neigung des Körpers, `geh(phase, weite)` bewegt die Beine. Benutzt für Schaf, Rind und Baum. `schub` und `ruck` lassen das Wachstum stocken.
- Die Sätze sind kürzer. Die Datei `25-erzaehler-somniden.mp3` ist aus derselben Aufnahme neu geschnitten.
- **Alle Filme:** `biegHals:1` im Aussehen baut den Hals als eigenes Teil (`parts.hals`), `halsBiegen` lässt ihn mit dem Kopf gehen. Vorher blieb er gerade stehen und ragte als Stumpf heraus. Dazu runde Ellbogen. `handRuhe(p)` legt freie Hände auf die Oberschenkel.
- `schlafBett(…, leer)`: leere Betten haben eine flache Decke. Belegte Decken sind am Fußende geschlossen. Gilt auch für die Schlafhalle im Spiel.
- Filmarchiv: `ARCHIV_OFFEN = true` zeigt vorübergehend alle zehn Filme. **Vor der fertigen Fassung auf `false` stellen.** Aus dem Archiv gestartete Filme gelten nicht als gesehen. „Die Schlafzone“ sucht sich von dort eine Straße in der nächsten alten Stadt.
- Kürzere Sätze auch in den Filmen Ankunft, Schlafhalle, Atemzug, Funker und Funkspruch (Dateien 26 bis 30, aus denselben Aufnahmen geschnitten).
- `naht` in `mobmodels.js` glättet die Nahtstelle an Kugeln und Körpern. Vorher riss dort die Haut auf.

## Neu in Version 94: Jona ist deine jüngere Schwester
- Vorher war das offen. Jetzt „sie/ihre“ in allen Texten, Aussehen in `jonaLook` (film.js) und `LOOKS.jona` (leben.js) weiblich. Der Name bleibt Jona.
- Alle Filme sind vertont. `STIMME[filmId] = {f, teile}` in film.js, je Untertitel ein Ausschnitt [Anfang, Länge] in Sekunden. `csText` startet die Stimme. Ist ein Satz länger als sein Untertitel, läuft der Film so lange langsamer (`q.tempo`). Wer Untertitel teilt, muss `teile` mit anpassen.

## Neu in Version 93: alle Somniden im selben Stil
- `src/mobmodels2.js` (direkt nach mobmodels.js): 28 neue Modelle, jedes nach seiner Herkunft in `SOM_ART`. Werkzeuge kommen aus `MOBMODEL.T`, Bausteine sind `vier` (Vierbeiner), `riese` (Aufrechte), `haut` (Farbe mit Moos), `rohr`, `kugel`, `brocken`. Maße in Spielmetern, Blick nach +z. Die alten `parts` in data.js sind nur noch Reserve.
- Neue Art: `add('kennung', () => { ...; return g; })`. Teile mit Namen `flL`/`flR` schlagen als Flügel, `spin` rollt.
- `bake` fasst leuchtende Teile je Material zusammen, das spart Zeichenaufrufe. `mobVor` baut die Modelle auf dem Startbildschirm und in Menüs vor.
- Stufen (Rüstung) zeigen sich bei allen Modellen als Farbton und Ring am Boden (`dressEnemy`).

## Neu in Version 92: Somniden, Schrank, Karte, Labor
- **Somniden** heißt alles, was früher „Monster“ hieß. `src/somniden.js` (nach akt.js): Gruppen `SOM_GRP` (Gewandelte, Umgeformte, Erwachte), Herkunft je Art `SOM_ART`, `somQuelle` (wer lässt was fallen), `mobBild` (Bild einer Art aus dem Spielmodell), Lexikon in der Bibliothek. Kennungen in `MON` bleiben gleich, nur Anzeigenamen wurden geändert.
- **Film `somniden`** läuft in Akt 1 nach der dritten untersuchten Probe, bei alten Spielständen einmal von selbst. Film 4 `atemzug` hat eine Untersuchung durch Pflegerin Adda (`griffZu` sucht die Armstellung).
- **Schrank in der Hütte** (`home.js`: `SCHRANK`, `schrankAuf`, `schrankNehmen`): Startwaffen liegen dort (`G.schrank = 1` in neuen Spielen). Alte Spielstände sind nicht betroffen.
- **Weg finden:** `G.folgt` = verfolgter Auftrag, `folgeZiel` (tutorial.js) liefert Pfeile und Entfernung, `mapZeig(p)` öffnet die Karte so, dass du und das Ziel sichtbar sind. Ziele außerhalb stehen mit Pfeil am Kartenrand.
- **Haltestellen und Telefonzellen** in den alten Städten kann man lesen (`haltLesen`, `zelleSehen`, `G.halt`).
- **Labor:** eigene Geräusche `lab…` in audio.js, Hinweis je Probe (`labFuell`), Erklärungen über `data-info` (`labErklaer`).
- **Entwickler:** Fliegen und Tempo (`devFlug`, `DEV.tempo`) im Reiter „Karte“.

## Neu in Version 91: Akt 4, Finale und freies Spiel
- `src/schiff.js` (nach turm.js, vor akt.js): Forschungsschiff Morgenstern in Port Vesper, Aussehen `schiff` unter Deck, Brandts Kabine (`dunMoebel`, Deck 2), erste Blüte (`schiffBluete`, Deck 3), Film 9 `morgen`. `SCHIFF` steht in kronfall.js neben `TURM` (`schiff:1` = Decks). Der Platz wird vor den Lagern gesucht, die Fundorte aus Akt 3 bleiben gleich.
- `src/akt.js`: `AKT4`, `aktTick4`, `aktSchritt4`, `aktKabine`, `aktBluete`. Die Blüte (`ITEMS.bluete`) ist nur für das erste Heilmittel nötig, danach nicht mehr.
- Nach dem Finale ist `G.akt.n` gleich 5. Jona steht am Dorfplatz (`JONA_NPC`). Eine Dosis Heilmittel je Ort geht an den ersten Ansprechpartner (`heilFuer`, Feld `G.geheilt`). Bei 2, 4 und 6 wachen Orten ziehen Siedler nach Lunavelle (`SIEDLER`).
- Labor: Ausbau auf Stufe 4 dauert 15 Minuten, Stufe 5 dauert 20 Minuten, das erste Heilmittel höchstens 30 Minuten.

## Neu in Version 90: Dörfer mit Ortsplan
- `villageLayout` (town.js) baut jedes Dorf in einem gedrehten Raster (`W(u, v)`): Hauptstraße von Tor zu Tor, rechteckiger Marktplatz mit Brunnen, Querstraße, zwei Nebengassen und zwei Verbindungswege. Häuser stehen in Reihen mit der Tür zum Weg.
- Reihenfolge der Plätze: Rathaus, Schlafhalle (nur Morgenrot), Gilde und Gasthaus am Markt, dann Werkstätten an der Hauptstraße, dann Wohnhäuser, zuletzt Gehege, Beete und Bäume.
- Die Palisade ist ein abgerundetes Rechteck (`dorfRand`), nie größer als `t.r`.
- `ORT_SEED`: fester Zufallsstand vor und nach jedem Ort. Dadurch bleibt die übrige Welt gleich, auch wenn ein Dorf umgebaut wird. Diese Zahlen nie ändern.
- `dorfUmzug` (game4.js, Feld `dorf:90` im Spielstand): Karteneinträge, eigenes Haus, Zimmer und Bett ziehen einmalig an die neue Stelle.

## Neu in Version 89: Akt 3
- `src/turm.js` (nach film.js, vor akt.js): Fernsehturm in Astravia, drei Fundorte (`FUNDE`), Film 7 `funker` und Film 8 `funkspruch`. `TURM` selbst steht in kronfall.js (gleiche Mechanik wie der Bunker, `hoch:1` = Stockwerke statt Ebenen, `ebText`).
- akt.js: `AKT3`, `aktEmil`, `aktSender`, `aktWahl`, `aktSchutz`, `aktSchritt3`, `aktTick3`. `G.akt.teile` = gefundene Teile, `G.akt.wahl` = erstes Dorf (`gruenau` oder `birkenfeld`), `G.schutz` = geschützte Dörfer. Das zweite Dorf kann nach dem Akt jederzeit versorgt werden.
- Filme mit `innen` laufen jetzt auch unter der Erde und im Turm.

## Neu in Version 88: Entwickler-Optionen
- `src/dev.js` (nach game4.js). Einschalten: Startbildschirm → Optionen → Entwickler-Optionen (`settings.dev`), danach im Spielmenü „Entwickler“.
- Vor der ersten Änderung sichert `devSichern` den echten Stand unter `somnis_vor_test_<gid>` und setzt `G.dev = 1`. `devZurueck` holt ihn zurück.
- `devLevel` (Statuspunkte ziehen mit), `devHin` (Sprung auf freien, trockenen Platz), Tippen auf die große Karte, `devAkt(n, s)` (Anfang einer Aufgabe samt Voraussetzungen), `DEV_FILM` (bringt zum Auslöser eines Films).
- Neue Filme: in `FILME` das Feld `wann` (Auslöser in Worten) angeben und in `DEV_FILM` eintragen. Neue Akte: `devAkt` um die Voraussetzungen ergänzen.
- `Somnis-Sprechertexte.md`: Texte der Sprecher, Film 2 bis 10 (alle aufgenommen).

## Neu in Version 87: Erzähler im Opening
- Aufnahme `music/15-erzaehler-opening.mp3` (vom Nutzer mit ElevenLabs v4 erzeugt, Stimme „Robert Ranger“), geschnitten und im Pegel angeglichen. `STIMME.teile` in film.js enthält je Zeile von `OPEN_TXT` Anfang und Länge. Wer Texte oder Zeiten ändert, muss beides anpassen.
- Lautstärke: Optionen → Erzähler. Die Musik wird leiser, solange gesprochen wird.
- Lädt die Datei langsam, wartet der Film bis zu 6 Sekunden. Danach wird ein verspäteter Satz nur gesprochen, wenn er noch vor den nächsten passt.

## Neu in Version 86: Akt 2
- **`src/kronfall.js`** (nach unten.js): `altPlatz` sucht freie Plätze in den alten Städten. `KRON` ist der Bunker unter Kronfall (Ebene 1 bis 3, `tief:3`, eigener Boss `KRON.boss`, Archiv statt Treppe). Er steht **nicht** in `CAVES`, damit Dorfaufträge und Spielstände gleich bleiben; Karte und Entdeckung nutzen `TIEFEN`. `tiefBoss(cave, floor)` ersetzt den direkten Zugriff auf `BOSSES`.
- **Lager:** je alte Stadt ein Platz (`LAGER`), gespeichert in `G.lager = {Stadtname:1}`. Kostet 3 Hartholz und 2 Bruchstein. Rasten heilt, `G.bed.lager` ist der Rückkehrpunkt (`G.bed.t` bleibt ein echtes Dorf). In der Nähe erscheinen nachts keine Gegner.
- **`akt.js`:** `AKT2`, `aktSchritt2`, `aktTick2`, `aktArchiv`. Felder in `G.akt`: `m2` (Mira hat das Gold gegeben), `nele` (liegt in der Halle), `wach` (geweckt), `merk` (Stand von Akt 2, während Akt 1 nachgeholt wird). Alte Spielstände ab Level 16 beginnen beim Bunker.
- **Film 6** `erwachen` in film.js. Nach Akt 2 steht `G.akt = {n:3, schritt:0}`.
- Das Weckmittel für die Geschichte kann im Labor nicht aus Versehen verbraucht werden (`aktBrauchtWeck`).

## Neu in Version 85
- **Erzähler im Opening (Aufnahme seit Version 87):** Die erste Aufnahme (Flash v2.5) klang eintönig und wurde verworfen. Für eine neue `STIMME[id].f` (Datei in `music/`) und `STIMME.teile` (je Zeile von `OPEN_TXT` Anfang und Länge) in `film.js` eintragen, dann erscheint auch der Regler in den Optionen. Modell v4 mit Regieanweisungen verwenden.
- **91 %:** `FILM_TOT`, es bleiben 869.400.000 Menschen, „Nur jeder Elfte überlebte“.
- **Einschlafen:** `buildStrasse`, vier Köpfe mit immer schwereren Lidern (`lid`, `zu`), Oberkörper dreht an der Hüfte (`ober`).
- **Schilder im Film aus:** Namen, Türschilder und Ausrufezeichen liegen auf Bildebene `SCHILD` (2). Ebene 1 gehört Boden und Wasser und wird von `render.js` immer eingeschaltet.
- **Kleine Karte** dreht sich mit `camView.yaw`. In `drawIcons` bekommen `toX` und `toY` deshalb immer beide Koordinaten.

## Neu in v84: Opening erklärt, wer überlebt hat
- Neue Szene `buildAuge` in `film.js`: drei Augen mit verschiedenen Farben, in allen der rote Rand. Sie liegt bei `FILM_AUGE` und dauert `FILM_AUGL` Sekunden. Alles danach läuft mit `t = z - FILM_AUGL`. Texte in `OPEN_TXT` und Schnitte in `cuts` stehen in echter Filmzeit.
- Neue Sätze: warum die Schläfer starben, wer überlebte (das Gen), woran man die Roten erkennt.

## Neu in v83: U-Bahn, Bunker, Labor und alte Innenräume
- `unten.js` (nach `dungeon.js`): Aussehen unter der Erde. `cave.art` = `ubahn`, `bunker` oder `labor` (Liste `NAMES` in game1.js). Die Kennungen `cave0` bis `cave10` und die Level bleiben gleich, sie stehen in Spielständen. Möbel in `TIEF_MOEBEL` (Rückgabe = Hindernis), Wagen `tiefWagen`, Portale in der Welt ganz unten in der Datei.
- `dun.obs` = Hindernisse unter der Erde, von `dunResolve` beachtet. Möbel stehen nur an Raumwänden, nie an Durchgängen, am Ausgang oder an der Treppe.
- Jede Ebene hat immer gleich viele Punktlichter (fehlende werden mit Stärke 0 aufgefüllt, Vorratskisten haben keins). Sonst baut jede Ebene die Shader neu und es ruckelt.
- `innen.js` (nach `interior.js`): Wände, Böden und Wandschmuck je Gebäude (`INNEN`, `WAND_PLAN`). `ib` tauscht die Außenfassaden aus und verwittert die Farben (`altMat`). Hütte und Schlafhalle behalten ihre Holzwände (`innenArt()` = null).
- Gegner bleiben am Ufer (`ufer` in enemy.js) und kehren nach 3 Sekunden um. Ausgenommen: fliegende sowie `kroete` und `hydra`. Wer auf dem Rückweg festhängt, darf nach 4 Sekunden waten.
- Schwimmen kostet Ausdauer (5 je Sekunde, im Stehen 2). Bei 0 sinkt das Leben langsam, aber nie unter 10 %.
- Wörter: Pferdewagen, Fuhrmann, Wagenstation, Vorratskiste. Interne Schlüssel (`met`, `coach`, `runenstein`, `kutscher`) bleiben wegen der Spielstände.

## Neu in v82: Schlafhalle, Jona und Akt 1
- `akt.js` (nach `film.js`): die ganze Geschichte. Stand in `G.akt = {n, schritt, wahl}`, `G.story` bleibt unangetastet. Schritte in `AKT1`, Belohnungen in `AKT1_LOHN`, Gespräche `aktRede` (mehrere Seiten), Wegweiser `aktZiel`, Karte im Quest-Reiter `aktKarte`, Wächter `aktTick`.
- Alte Spielstände (`aktLaden`): unter Level 8 beginnen sie bei Akt 1, ab Level 8 bei Akt 2 (`akt.alt`). Akt 1 lässt sich dort im Quest-Reiter nachholen.
- Schlafhalle: die Scheune von Morgenrot (`schlafHalle` in town.js), innen `buildSchlaf` (Gebäudeart `schlaf`). In der Hütte steht Jonas leeres Bett (`jonasBett`).
- Filme 2 bis 4 in `FILME_AKT1`: `ankunft` (echte Welt, sucht sich einen Blickwinkel ohne Dächer), `schlafhalle`, `atemzug`. `innen:1` = darf in Gebäuden starten. Film 4 läuft, wenn man Jona die Linderung am Bett gibt, nicht schon beim Abholen. `S.hoch` = Bildwinkel im Hochformat.
- Labor: der erste Versuch je Mittel gelingt immer und dauert höchstens 5, 15, 30 und 60 Minuten (`MED_ERST`). Danach halbe frühere Zeit und 95 % plus Sterne. Laufende Versuche alter Spielstände werden beim Laden gekürzt. Die erste Linderung ergibt 2 Stück.
- Die Forscherin „Nele“ heißt jetzt „Nora“, weil Nele eine Figur der Geschichte ist. Item `notizbuch` ist fest: nicht verkäuflich, über das Inventar lesbar.
- `build.sh`: `akt.js` steht direkt nach `film.js`.

## Neu in v81: Opening und Filmarchiv
- `film.js` ersetzt `cutscene.js` und `gods.js`. Liste `FILME`; `when` startet einen Film von selbst (Wächter `filmTick`), nie im Kampf, beim Reiten oder in einem Fenster. `playFilm(id, danach)`, Archiv `openFilmarchiv`.
- Jeder Film gibt in `update(t)` eine eigene Bühne `{scene, cam}` zurück (wird direkt gezeichnet, ohne Spielwelt und ohne `render.js`-Bildstufe) oder `null` für die echte Welt mit frei gesetzter Kamera. `CUT.at` lädt die Welt um einen anderen Ort, `CUT.clock` setzt die Uhrzeit nur fürs Bild. `S.warm` baut die nächste Bühne vor.
- Gesehene Filme stehen in `G.film`. Alte Spielstände bekommen das Opening ins Archiv. Wer es beim ersten Start abbricht, sieht es beim nächsten Laden noch einmal.
- `karte.js`: Kontinente für den Globus (Natural Earth, gemeinfrei), nicht von Hand ändern. Ausbreitung in `globusTexturen`, Zahlen bei `FILM_START`, `FILM_TAGE`, `FILM_MENSCH`, `FILM_TOT`.
- `zu:1` im Aussehen einer Figur schließt die Augen. Kopf neigen nur mit `filmNicken`, sonst löst er sich vom Hals.

## Version 80 (Standbild, Ruckler, Tempo)
- Standbild bei Irrlichtern: `look.js` und `game3.js` hatten beide eine Funktion `shoot`. Alle Dateien landen in einem gemeinsamen Block, die spätere gewinnt ohne Warnung. Dadurch brach jeder Schuss (Gegner, Bogen, Stab) mit einem Fehler ab. Die im Editor heißt jetzt `shootPic`. Vor neuen Funktionsnamen auf oberster Ebene immer nachsehen, ob es den Namen schon gibt.
- `updateHazards`: Liste kann sich beim Durchlaufen leeren, daher `if (!h) continue`.
- Boden: `hideCovered` in game2.js schneidet heraus, was unter einer deckenden Fläche liegt (vorher bis zu 15 Schichten in Altstädten). Neue Beläge mit Durchsicht dürfen nicht als deckend gelten (siehe `cover`).
- Ruckler: `warmUp` in render.js übersetzt alle Materialien schon im Startbildschirm; neue Dinge jenseits von 75 m kommen über eine Warteschlange (`loadTex`, `NEARW`) nach und nach dazu.
- Durchsichtige beidseitige Materialien immer mit `forceSinglePass:true`, sonst zeichnet three.js sie doppelt. Blätterdach ist über der Figur durchsichtiger (0.13).
- Feuerschein in Städten ist eine leuchtende Scheibe (`fireGlow`) statt Punktlicht: jedes Punktlicht kostet in jedem Bildpunkt der Welt.
- Offene Fenster und Gespräche: Welt wird nur jedes vierte Mal gezeichnet, damit Knöpfe schneller reagieren.
- Schreibmaschinentext läuft über die Klasse `.da`, auch bei „Bewegung reduzieren“.
- Musik liegt in `music/`, das Sammelbild in `icons/`. Beim Hochladen die Ordner behalten.

## Version 79 (Steuerungshinweise, Nachrichten, Tempo)
- `#ctl` (`showControls`/`updateControls` in tutorial.js): Tastenhinweise bei jedem Spielstart, benutzte Tasten werden abgehakt. Im Touch-Modus stehen dort die Knöpfe (`kbd.t`).
- `message(text, farbe, isSys)`: `sys()` erzeugt große blaue Kästen (`.msg.sys`, 9 s). `#msgs` liegt jetzt unter dem Tutorial-Banner; höchstens 4 Nachrichten, bei Touch 2.
- Wegweiser: `HOME.road` (Waldweg von der Hütte ins Dorf), `tutRoute`/`followLine` in tutorial.js legen die Pfeile auf die Straße.
- Tipps: `updateTips` (Gold/Handel, Pferd), gemerkt in `G.tips`. Fehlt in alten Spielständen, dann `{}`.
- Tempo: `gN` liest eine Zufallstabelle (`RU.uNz`, `noiseTab`) statt vier Hash-Rechnungen; neue Materialien mit `GND_GLSL` müssen `uNz` in `sh.uniforms` bekommen. `nearWorld()` in render.js: beim Zeichnen steht in `world.children` nur, was in Sichtweite ist (Welt hat ~2800 Kinder); danach wird die volle Liste zurückgesetzt. `streamChunks`: 2 statt 3 Stücke je Richtung, ferne im Abstand von 150 ms. `OHNEKORN` = kein Feinkorn auf Laub und Halmen. `hudText` schreibt nur bei Änderung. Automatische Grafikstufe ab 27 ms statt 32 ms.
- Boden: `SOFT` in game2.js listet die Beläge mit unregelmäßigem Rand (`gEdge`, Attribut `aE` = halbe Länge, halbe Breite, Art). Stadtstraßen mit Bordstein bleiben gerade. `gScat` streut einzelne Blätter, Kiesel und Ziegel statt eines Mosaiks. Belag 12 = Ufersand. Farne sind jetzt Wedel (`VEG.fern` in oldworld.js).

## Version 78 (Gebäude, Streifen, Waffenwechsel)
- Streifen auf Handys: Tiefentextur wurde mit halber Genauigkeit gelesen. `uniform highp sampler2D tD` in render.js (nie entfernen). Nachstellen: Tiefe auf 1/2048 runden.
- Schwarze Dächer/schwarzer Bildschirm: in render.js wurde `a.b/a.g` bei a.g = 0 geteilt (NaN auf Handy-GPUs, ab Grafikstufe 3 im ganzen Bild). Jetzt `max(a.g, 0.002)` und `fogK`. Dazu Behandlung von `webglcontextlost`.
- `src/bauten.js`: Baukasten `bauer(seed)` (Kästen, Zylinder, Dach, Fenster, Wand mit Bruch, Efeu; je Material ein Mesh). `bauRathaus`, `bauGilde`, `bauHuette`, `bauSchmuck(kind, hs)` für besondere Häuser, `bauWrack`. `done(..., cutY)` sortiert Dreiecke, damit `setCut` das Oberteil ausblenden kann (`hs.deko`).
- `ruins.js`: alle 5 Ruinenarten neu, gebaut erst in der Nähe. Truhe hat feste Plätze.
- Waffen: `G.altW` bleibt beim Anlegen erhalten, `G.noAlt` = bewusst keine Zweitwaffe. Zweitwaffe sichtbar am Rücken (`holster`). Knopf ⇄ zeigt das Bild der anderen Waffe.
- Option „Bildrate anzeigen“ (`settings.fps`), Rathausuhr zeigt die Spielzeit (`TOWN_CLOCKS`).

## Version 77 (Natur, Pferd, Dorfbewohner, Licht)
- `src/fels.js` (vor game2.js): `NRN`, `nn3`, `rockGeo(seed, det)` = Fels mit Noise Displacement.
- `src/natur.js`: Bäume per Space Colonization (`growTree`, `leafGeo`), `plantTrees`/`plantRocks` geben je Baum/Fels `[[Mesh, Index], …]` zurück (`c.treeRef`, `c.rockRef`, benutzt in gather.js). `cullWorld(camera)` zeichnet nur Sichtbares: Landschaftsstücke, Ortsteile (`cellGroup`, 96 m), Bäume in 40-m-Kacheln, zwei Detailstufen (`userData.lod`). `coarse(fn)` schaltet für Schatten und Spiegelbild auf die einfachen Formen.
- `town.js`: `houseGrammar` (Sockel, Pfosten, Fensterrahmen, Läden, Vordächer, Rinne, einzelne Dachbahnen, Solar). Schlüssel in `H`/`houseMeshes` sind jetzt `art@zelle`.
- `src/leben.js`: `makeHorse` (mit `gait(ph, a, gal, dt)`), Leute (`FOLK`, `FOLK_SPEC`, `makeFolk`, `tickFolk`): `person()` meldet nur an, die Figur entsteht erst in der Nähe aus 27 Vorlagen. `AIR` (Blätter, Blüten, Pollen, Staub, Schnee, Sporen), `DUST` (Hufe), `FISCH`, `rushV`.
- `render.js`: Bewegungsunschärfe (`smear`, Option `settings.mblur`), Farbstimmung `GRADE`, stärkeres Sonnenlicht im Wald, Schatten auf dem Handy jedes zweite Bild.
- `gfx.js`: Materialzweige über `material.defines`: STEIN, HOLZ, METALL, GLATT. Wasser mit Brechung und Grund.

## Neu in v76: Körper, getragene Ausrüstung, Stoffphysik, Item-Fenster
- Körper (`makeCharacter`): etwa 7 Köpfe hoch, schmalere Schultern, größere Füße, Beine leicht ausgestellt. Kopfgröße über `hs`.
- `src/wear.js` (nach `figure.js`): `Cloth` (Stoffgitter mit Trägheit, Kollision mit Beinen, Armen, Rumpf, Pferd und inneren Stofflagen), `clothTick` hängt `parts.tick(dt, seitlich, vorwärts, Drehung, reitend)` und `parts.settle()` an jede Figur. `panel(...)` und `cape(...)` erzeugen Stoff; `o` ist der Abstand zum Körper und zugleich die Reihenfolge der Lagen.
- Ausrüstung je Schlüssel: `WEAR_HEAD, WEAR_CHEST, WEAR_LEGS, WEAR_FEET, WEAR_BELT, WEAR_BACK, WEAR_AMU`; Waffen `weaponModel(t, seltenheit)` entlang −z, Griff bei 0. Zwillingsdolche: `weaponL` in der linken Hand. Neue Ausrüstung braucht dort einen Eintrag.
- Inventar: `popHtml()` zeigt das Item-Fenster (`.ipop`), Texte in `GEAR_D`. Schneller Doppelklick legt weiter direkt an.

## Neu in v75: gemalte Item-Bilder
- `icons/items.webp` ist EIN Sammelbild (Kacheln 128 px, 16 je Reihe), Verzeichnis in `src/pics.js` (`PIC_KEYS`). Beides erzeugt `tools/schnitt.py` aus den ChatGPT-Bögen; Schlüssel = Dateinamen aus `Somnis-Item-Liste.md`. `pics.js` nie von Hand ändern.
- `pic(key)` liefert das Bild oder leer; `itemIcon`/`gearIcon` fallen dann auf das alte SVG zurück. `data-pic="ui_…"` füllt sich nach dem Laden selbst.
- Die Datei `icons/items.webp` muss beim Ausliefern mit (neben `music/`).
- Vorhanden 186 von 229. Es fehlen Kristalle (Bogen 15), 8 von 12 Essen/Fisch (Bogen 07), Fähigkeiten, Orte und Wirkstoffe (Bogen 24 bis 26).

## Offene Punkte
- Die Geschichte ist mit Version 91 komplett. Seit Version 94 sind alle zehn Filme vertont

## Neu in Version 74
- Charaktererstellung als Vollbildmenü (`look.js`: `renderLook`, `lookCam`, Kulisse `buildStudio`), Outfits (`OUTFITS`, eigene in `G.outfits`), Beschreibungen in `CLO`
- Jacke ist eine eigene Schicht (`L.jacket`, `L.jackC`, `L.jack2`); `fixLook` teilt alte Spielstände auf
- Figur rund 6,3 Köpfe hoch, eigene Gesichter für Männer und Frauen, Stoffbahnen (`parts.tails`) schwingen mit
- `gfx.js` ändert die Material-Bausteine von three.js (Relief, Rauheit, Haut- und Laubdurchlicht, Lichtkante, weiche Schatten, Wasser); `render.js` ist die Bildstufe (Umgebungsschatten, Nebel, Spiegelung, Leuchten, ACES)
- Grafikstufen unter Optionen; „Automatisch“ nimmt am Handy „Mittel“ und schaltet bei Rucklern stufenweise zurück. Lambert-Materialien bekommen von three.js kein `cameraPosition`!
- Tests laufen über einen eigenen kleinen Webserver; Grafikstufe per Umgebungsvariable `GFX`
- `Somnis-Item-Liste.md`: alle Items für das Design, Dateinamen = Schlüssel im Spiel

## Neu in Version 73
- Name Somnis; Klassenreste entfernt; Version steht im Startbildschirm und im Menü
- `figure.js`: Figur im Anime-Stil. `FigBag` sammelt Formen je Körpergruppe in ein Mesh, Kontur = aufgeblasene Rückseite, Gesicht = Canvas-Bild (`drawFace`), Haare aus Strähnen (`buildHair`). Positive x-Drehung = nach vorn
- `look.js`: Editor mit Bildkacheln (`tile`/`shoot`) und 10 × 10 Farbpaletten (`palHtml`, `COLS`)
- `audio.js`: Soundtrack statt erzeugter Musik (`TRACKS`, `pickTrack`: Ort, Tageszeit, Gegner), Jingles für Level, Sieg, Seele, Tod
- Straßennetz als Graph (`oldworld.js`), Belag je Straße (`p.sf`, `p.sw`), Bodenflecken (`groundPatches`, Typen 20–32 im Shader `gPatch`), Kleinteile (`groundClutter`)

## Neu in Version 72
- `cars.js`: Auto-Generator (9 Typen + Busse), `attacks.js`: 14 Angriffsmuster (ab Monster-Level freigeschaltet)
- Städte: krummes Straßennetz mit Einfallstraßen, Ring, Haupt-/Nebenstraßen, Gassen (`oldworld.js`, Abschnitt „Städte“)
- Boden als Flächen statt Bild (`groundDecals` in `game2.js`)
- Charakter-Editor: 10 Gesichter, Feinschliff, Kleidung, Herkunft
- Magie, Stäbe und Verzauberungen sind aus (`ENCH_ON = false`); Bücher und Splitter bleiben im Spielstand
- Farben: Hintergrund #20282B, Panels #263D35, Grün #526B52/#87977B, Beige #D8D0B9, Violett #9B8AB8 nur für die Krankheit, Warnung #A65F50
- Rote Zone heißt im Spiel jetzt Schlafzone und ist violett (Story-Dokument noch nicht angepasst)

## v75: Straßen und Schärfe
- Übergang Autobahn/Einfallstraße (`trans` in `oldworld.js`) wird schichtweise mit den anderen Straßen gemalt, nicht mehr zuletzt. Knoten zuerst, gerade Stücke danach.
- Belag kleiner Straßen gilt je Viertel (190-m-Raster), nicht je Straßenstück. Flecken, die quer über eine Einmündung ragen, werden verworfen.
- Automatik in `render.js`: erst Spiegelung, dann AO und Nebel, zuletzt Auflösung (nie unter 80 %). Kantenglättung `smo` im letzten Schritt.

## Version 114: U-Bahn-Netz und neue Plätze der Bahnhöfe
- **`tunnel.js` (neu):** drei Linien (`LINIEN`): 1 Kronfall–Lunavelle, 3 Kronfall–Sankt Lethe, 6 Lunavelle–Astravia. Ein Tunnel ist eine Höhle mit `cave.tunnel`, steht aber nicht in `CAVES`/`TIEFEN` und schreibt nichts in `G.depth`. Stand: `G.tunnel[id] = {da, auf, brief}`; fehlt das Feld, ist nichts entdeckt. Speichern oder Sterben im Tunnel führt zum Bahnhof, an dem man eingestiegen ist.
- Beim ersten Mal versperrt ein Stahltor den Weg. Auf jeder Seite gibt es eine Kurbel, danach bleibt das Tor offen. Grundriss fest (`genTunnel`), Linie 3 gespiegelt.
- **Bahnhöfe (`pfad.js`):** stehen jetzt in der Häuserreihe, zur Straße gedreht. `cave.rot` = Drehung, `cave.tiefe` = Abstand der Straße, `vorCave(c, d)` = Punkt d Meter vor der Treppe (immer benutzen statt `cave.z + d`). `raeumen` nimmt dafür einzelne Ruinen weg, `platz` stellt Möbel auf. Alle Kennungen und die übrige Welt bleiben gleich.
- **Boden am Bergfuß (`game2.js`):** ebene Teile bekommen dort jetzt dieselben scharfen Beläge wie überall (`chunkFlach`).
- Neue Bots: `tunnel` (Teil 0 bis 6), `bahnhof` (Teil 0 bis 4).

## Version 115: Kampfgefühl
- **`wucht.js` (neu, vor `enemy.js`):** alles, was im Augenblick des Treffers passiert. Der Schlag zählt jetzt erst nach `TREFF_T` (0,06 s), wenn die Klinge vorne ist (`wuchtPlan`). `hitEnemies` liefert deshalb nichts mehr zurück, sondern ruft `danach(Anzahl)` auf.
- `Enemy.hit(menge, krit, richtung, betäubt, art)`: `art` (klinge, stich, axt, pfeil, magie) nur bei echten Treffern angeben. Ohne `art` (Feuer, Kettenblitz) gibt es nur das Aufblitzen.
- Stärke 0 normal, 1 wuchtig (kritisch oder Schlagkraft ab 7), 2 tödlich, 3 Endgegner. Tabellen: `FROST` (Stillstand in Sekunden), `RUCK` (Wackeln), `stossTempo` (Rückstoß), `STOFF` (Material je Gegnerart). Neue Gegnerart: in `STOFF` eintragen, sonst gilt Fell.
- Stillstand läuft über `wuchtZeit` in der Hauptschleife, höchstens einer je Schlag, Pfeile fast ohne. In Filmen und Menüs aus.
- Option „Wackeln bei Treffern“ (`settings.wackeln`).
- Teilchen: fester Vorrat, zwei Zeichenaufrufe, Shader werden im Titelbild vorgewärmt.
- Neue Bots: `wucht` (Rückstoß und Stillstand messen), `klang` (Lautstärke der Treffer berechnen).

## Version 116: Stadtumbau
- **`stadtbau.js` (neu, nach `tunnel.js`):** ändert die Häuser erst, wenn die ganze Welt steht, und nur mit eigenem Zufall (`carRng`). Straßen, Lager, Eingänge und Aktionspunkte bleiben dadurch genau gleich. Neue Umbauten immer hier anhängen, nie in der Erzeugung in `oldworld.js`.
- Felder am Haus: `b.plan` (Baukörper statt Kiste), `b.tor` (Durchfahrt), `b.flach`, `b.wt` (Wasserturm), `b.deco` (Kronenturm in Kronfall). `oldChunk` und `buildAusblick` lesen dieselben Felder.
- Die Spielkamera sieht nur bis etwa 13 m Höhe. Was höher liegt, zeigt nur das **Fernrohr** (eins je Stadt, am gelben Schild): `ausblick(q)` läuft über `CUT` mit `still:true` und kommt nicht ins Filmarchiv. Licht je Uhrzeit: `AUSLICHT`.
- Zierteile an Häusern über `HH.box` zeichnen (Material der Wände), sonst verdecken sie die Figur.
- Abend- und Morgenlicht: `OLD_U.uAb`, gesetzt in `oldTick`. Baulampen, Werbeschirme und Laternen leuchten nicht mehr.
- Neuer Bot: `stadt` (Teil 0 Durchfahrten, 1 Höfe und Turm, 2 Fernrohre).
