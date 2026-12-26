# Somnis – Storyline (Entwurf 5, passend zu Version 95)

Ersetzt „Forgebound v80 – Storyline und neues Opening“. Abgestimmt am 24.12.2026. **[NEU]** markiert Einzelheiten, die Claude ergänzt hat und die sich noch leicht ändern lassen.

## 1. Was am alten Dokument veraltet war

| Altes Dokument | Heute im Spiel | Gilt ab jetzt |
|---|---|---|
| Forgebound, auch als Filmtitel | Somnis | **Somnis** |
| Startdorf Grünau | Morgenrot (intern weiter `gruenau`) | **Morgenrot** |
| Rote Zone, roter Staub | Schlafzone, violetter Blütenstaub | **Schlafzone, violett** |
| Halvern (Hauptstadt) | Astravia | **Astravia** |
| Kronstadt | Kronfall | **Kronfall** |
| Port Ellis | Port Vesper | **Port Vesper** |
| Sankt Ammer, Neuweiler, Ostbrück, Lunaris, Varrow | Sankt Lethe, Hohenstille, Dämmerbrück, Lunavelle, Grauwerder | **neue Namen** |
| Grundlage Version 70, Ziel v80 | Version 80 ist schon erschienen | **Ziel: Version 81** |
| Film endet, Tutorial beginnt in der Hütte | Aufwachen in der Hütte, Waldweg und Mira sind schon da | **bleibt, Film davor** |
| Filmarchiv neu bauen | „Szenen-Galerie“ im Menü, zeigt noch Götter-Szenen | **umbauen statt neu** |
| `G.story.seen` als `{}` | `G.story.seen` gibt es schon als Liste der alten Erinnerungen | **neues Feld `G.film`** |

**Passt im Spiel noch nicht zur Geschichte und muss mit weg:**
- Das Weltwissen erzählt von „Aldmoor“, Zwergen und vergessener Magie.
- Götter-Szenen, „Ein Turm erhebt sich“ und die „Götterträne“.
- „Das System wurde aktiviert“ beim Aufwachen.
- Höhlennamen wie „Drachenhort“ und Bosse wie „Minotaurenfürst Askar“. (In Version 83 erledigt.)
- In den alten Städten liegen noch Schläfer. Nach 80 Jahren ohne Pflege kann dort niemand mehr leben.
- „Försterin Ilka“ in Glimmermoor heißt wie Dr. Ilka Brandt. Das wird unten genutzt.

## 2. Die Geschichte in drei Sätzen

Vor 80 Jahren ließ die Schlafkrankheit Somnis mehr als neun von zehn Menschen einschlafen, und wer nicht gepflegt wurde, starb. Nur wer ein seltenes Gen trug, blieb wach, und die Nachkommen leben heute in kleinen Dörfern zwischen leeren Städten. Als deine jüngere Schwester Jona einschläft und immer schwächer wird, suchst du das Heilmittel, das auch die Menschheit retten kann.

## 3. Die Welt und ihre Regeln

- **Somnis:** Die Schlafkrankheit brach vor 80 Jahren im Land **Soltara** aus. Das ganze Spiel spielt in Soltara.
- **Überall:** Der Blütenstaub hat die ganze Welt erreicht. Es gibt keinen sicheren Ort, auch die Dörfer nicht.
- **Schläfer altern ganz normal.** Sie können nicht selbst essen und trinken. Ohne Pflege sterben sie nach wenigen Tagen.
- **Mit Pflege** überleben sie länger, werden aber Woche für Woche schwächer. Dafür gibt es die Schlafhalle in Morgenrot.
- **Damals** schliefen so viele so schnell ein, dass niemand mehr da war, der sie pflegen konnte. Mehr als neun von zehn Menschen starben.
- **Zeitraum:** Ausbruch am 14. März 2050, nach 78 Tagen war die ganze Welt betroffen. Das Spiel beginnt 2130.
- **Zahlen:** 2050 lebten rund 9,66 Milliarden Menschen (UN-Prognose). 91 % starben, rund 869 Millionen überlebten. **[NEU]** In den harten Jahren danach starben viele weitere, deshalb gibt es heute nur kleine Dörfer.
- **Niemand konnte warnen:** Wer etwas bemerkte, schlief ein, bevor er es weitersagen konnte. Sogar die Nachrichten brachen mitten im Satz ab.
- **Die Ärzte und Forscher** schliefen mit ein. Ihr Wissen liegt noch in den Bunkern, Laboren und Krankenhäusern. In den Dörfern gibt es nur Hausmittel und Kräuter.
- **Die Roten:** Sie tragen ein Gen, das ein Leben lang immun macht. Erkennungszeichen ist ein feiner roter Schimmer am Rand der Iris, unabhängig von der gewählten Augenfarbe.
- **Müdigkeit trotz Gen [NEU, Version 104]:** Das Gen ist wie ein Damm. Normalen Staub hält es ab. In den Schlafzonen liegt der Staub so dicht, dass etwas darüber schwappt: Die Roten werden schwer und müde, schlafen aber nie für immer ein. Draußen, unter der Erde oder am Lager vergeht es in Minuten. Dr. Brandts Schutzmittel macht den Damm höher.
- **Nicht jeder erbt das Gen.** Auch zwei Rote können ein Kind ohne Schutz bekommen. Dieses Kind hat keinen roten Schimmer und schläft irgendwann ein. Niemand weiß, wann. Viele Familien trauen sich deshalb keine Kinder mehr zu.
- **Warum nicht sofort? [NEU]** Beim Ausbruch war der Staub so dicht, dass alle ohne das Gen in wenigen Wochen einschliefen. Heute ist er außerhalb der Schlafzonen dünn und sammelt sich über Jahre im Körper.
- **Schlafzonen:** Rund um die alten Städte ist der Staub am dichtesten. Tiere und Pflanzen haben sich dort über 80 Jahre verändert, in ihrem Gewebe stecken Gegenstoffe.
- **Farben:** Violett heißt Schlaf, warmes Rot heißt wach. Deshalb passt auch der Dorfname Morgenrot.
- **Strom:** Gibt es nicht mehr. In den Kraftwerken schliefen alle ein, danach fielen Netz, Telefone, Satellitensteuerung und KI aus (Film 11). Es bleiben nur einzelne alte Solarplatten. Licht bleibt dezent.
- **Ton:** ruhig, geheimnisvoll, hoffnungsvoll. Tod wird nur angedeutet. In den Städten sieht man keine Leichen, sondern zurückgelassene Dinge, zwischen denen violette Blüten wachsen.

**Worum es geht:** nicht darum, die alte Welt zurückzuholen, sondern die Menschheit vor dem Aussterben zu bewahren.

### Die vier Mittel
| Mittel | Wirkung in der Geschichte |
|---|---|
| Linderung | Beruhigt den Schlaf. Schläfer halten länger durch, wachen aber nicht auf |
| Weckmittel | Weckt nur, wer erst wenige Tage schläft |
| Schutzmittel | Schützt Menschen ohne das Gen vor dem Einschlafen |
| Heilmittel | Weckt alle, auch nach langer Zeit |

**Warum gelingt das Heilmittel erst jetzt?** Dr. Brandt fehlte eine Zutat, die es damals noch nicht gab. Sie ist erst in 80 Jahren in den veränderten Pflanzen entstanden.

### Gewöhnliche Krankheiten
Ohne Ärzte sind auch Fieber oder eine entzündete Wunde gefährlich. Das ist keine zweite Seuche, sondern Alltag und Stoff für Nebenaufgaben: Medizin brauen, Kräuter bringen, alte Arztbücher in den Städten finden.

### Die Somniden
Die meisten Tiere schliefen ein und starben aus. Einige hatten ein eigenes Gen, schwächer als das der Roten. Es hielt sie wach, aber die Krankheit veränderte ihren Körper. In ihrem Gewebe steckt, was gegen Somnis hilft, deshalb liefern sie die Proben fürs Labor.
- **Gewandelte:** Tiere, die man noch erkennt (Wolkenstelzer, früher ein Schaf).
- **Umgeformte:** Tiere mit völlig neuer Gestalt (Brecher, vermutlich ein Ochse).
- **Erwachte:** Pflanzen, Pilze und Moose. Als die Menschen einschliefen, wachten sie auf (Waldschrat, Pilzling).

### Das Rätsel bleibt
Woher Somnis kam, wird **nie** aufgelöst. Es gibt nur drei Andeutungen **[NEU]**:
1. Im Notizbuch steht ein Krankheitsfall, der drei Tage **vor** dem ersten offiziellen liegt.
2. Alle Geweckten erzählen vom selben Traum: ein Feld violetter Blüten.
3. Der letzte Funkspruch bricht ab, bevor die Herkunft genannt wird.

## 4. Figuren

| Figur | Rolle |
|---|---|
| **Du** | Trägst das Gen und kannst nie für immer einschlafen. In dichten Schlafzonen wirst du trotzdem müde (siehe „Die Roten“). Die Herkunft aus dem Editor bleibt (Förster, Sanitäter, Schrauber, Bote) |
| **Jona** | Deine jüngere Schwester, 19, ohne das Gen. Ihr wusstet beide, dass es passieren kann, nur nicht wann. Schläft seit drei Wochen in der Schlafhalle und wird schwächer |
| **Dorfälteste Mira** | Leitet Morgenrot, die Schlafhalle und das Labor. Glaubt an das Heilmittel, als alle anderen aufgegeben haben |
| **Nele [NEU]** | 23 Jahre alt, Bäckerin aus Windherz, ohne das Gen. Wer mag, kommt ihr in kleinen Momenten am Brunnen näher, nach Jonas Erwachen kann daraus eine Liebe werden. Schläft in Akt 2 ein und wird als Erste geweckt. Danach hilft sie im Labor |
| **Der Funker** | Neles Urgroßvater, 89, ein Roter und der letzte Zeuge. Beim Ausbruch war er 9 und saß am Funkgerät |
| **Dr. Ilka Brandt** | Ärztin, trug das Gen. Forschte allein weiter, als alle Kollegen schliefen, und starb vor vielen Jahren. Ihre Formel ist fast fertig |
| **Försterin Ilka** | Lebt in Glimmermoor. Enkelin und Namensträgerin von Dr. Brandt, hütet deren Notizbuch, ohne es zu verstehen |

## 5. Ablauf

| Teil | Hauptorte (Luftlinie ab Morgenrot) | Level | Ergebnis | Danach offen |
|---|---|---|---|---|
| Prolog | Hütte, Waldweg | 1–2 | Ankunft in Morgenrot | Karte |
| Akt 1: Morgenrot | Windherz (0,9 km), Glimmermoor (1,7 km) | 1–8 | Linderung | Labor, Nachbardörfer |
| Akt 2: Die Schlafzone | Lunavelle (0,8 km), Kronfall (1,3 km) | 8–16 | Weckmittel | Geweckte als Forscher |
| Akt 3: Die Stimme | Stillwasser (1,9 km), Astravia (3,5 km) | 16–26 | Schutzmittel | Port Vesper |
| Akt 4: Das Heilmittel | Port Vesper (2,4 km) | 26–34 | Heilmittel | Finale, freies Spiel |

Die Welt bleibt offen. Man darf überall früher hin, nur die Geschichte geht der Reihe nach.

**Keine echte Uhr:** Jona wird in den Szenen sichtbar schwächer, stirbt aber nie, weil man sich Zeit lässt. Der Druck kommt aus der Geschichte, nicht aus einem Zähler.

### Prolog
Du erwachst in deiner Hütte. Das zweite Bett ist leer, Jona liegt seit drei Wochen in der Schlafhalle. Ihr roter Schal ist dort bei ihr. Der Waldweg führt nach Morgenrot, wo Mira am Brunnen wartet.

### Akt 1: Morgenrot
1. **Erste Schritte** (gibt es schon): 3 Schleimlinge besiegen.
2. **Die Schlafhalle:** Mira führt dich zu Jona. Die Pfleger geben den Schläfern löffelweise Brühe, doch das reicht nicht für immer. *Film 3*
3. **Was in ihnen steckt:** Noch in der Schlafhalle erzählt Mira von den Proben, dann erklärt ein Film, was Somniden sind. Danach Proben von Tieren und Pflanzen sammeln und im Labor untersuchen. *Film 10*
4. **Der erste Atemzug:** Linderung herstellen. Du gibst sie Jona am Bett. Pflegerin Adda untersucht Jona. Der Atem wird ruhiger, das bringt Zeit. *Film 4*
5. **Windherz:** Linderung zu Müller Gerd bringen. Dort lernst du Nele kennen, die keinen roten Schimmer hat und trotzdem lacht.
6. **Das Notizbuch:** Försterin Ilka in Glimmermoor gibt dir das Buch ihrer Großmutter. Die letzte Seite nennt einen Bunker in Kronfall.

### Akt 2: Die Schlafzone
1. **Am gelben Schild:** Lunavelle, die nächste und kleinste alte Stadt, zum Üben. *Film 5*
2. **Lager in den Ruinen:** Ein kleines Lager einrichten, damit man in der Nähe rasten kann.
3. **Der Bunker von Kronfall:** Brandts erste Aufzeichnungen finden, am Ende wartet ein Boss.
4. **Das Weckmittel:** Im Labor herstellen. In dieser Zeit wird Nele in die Schlafhalle gebracht, sie ist gestern eingeschlafen.
5. **Das erste Erwachen:** Du gibst es Jona. Nichts geschieht, Jona schläft schon zu lange. Mit dem letzten Rest versuchst du es bei Nele, und sie öffnet die Augen. *Film 6*

### Akt 3: Die Stimme
1. **Der Funker:** Nele schickt dich zu ihrem Urgroßvater nach Stillwasser. Er erzählt vom Ausbruch und von einer Ärztin, die noch jahrelang sendete. *Film 7*
2. **Teile für das Funkgerät:** In alten Städten und Autos suchen.
3. **Astravia:** Durch die größte Schlafzone zum Fernsehturm und hinauf.
4. **Der Funkspruch:** Eine Solaranlage sendet noch immer Brandts Aufnahme: „Falls jemand wach ist … kommt nach Port Vesper.“ *Film 8*
5. **Das Schutzmittel:** Der Funkspruch enthält die Formel. Du entscheidest, ob Morgenrot oder Windherz die erste Dosis bekommt. Das andere Dorf folgt später, niemand wird bestraft. **[NEU]**

### Akt 4: Das Heilmittel
1. **Port Vesper:** Das Institutsschiff liegt auf dem Trockendock. **[NEU]** Ein Meer gibt es im Spiel nicht.
2. **Brandts Kabine:** Du findest ihren leeren Schreibtisch, ein Foto ihrer Familie und die fast fertige Formel. Die letzte Zeile: „Die Pflanzen verändern sich. Vielleicht in hundert Jahren.“
3. **Die erste Blüte:** Die fehlende Zutat wächst heute im Bauch des Schiffs, bewacht vom letzten Boss.
4. **Das Heilmittel:** Im Labor herstellen. Jona ist sehr schwach, Nele wacht am Bett.
5. **Der Morgen:** In der Schlafhalle öffnet Jona die Augen. *Film 9*

### Nach dem Finale
Das Spiel geht frei weiter: Heilmittel und Schutzmittel in alle Dörfer bringen, erste Kinder werden geboren, eine alte Stadt wird Stück für Stück wieder bewohnt.

## 6. Opening „Somnis“ (Film 1, 85 Sekunden, fertig in Version 81, erweitert in Version 84, Einschlafen und 91 % in Version 85)

Startet nach der Charaktererstellung, danach geht es in der Hütte weiter.

| Zeit | Bild | Untertitel |
|---|---|---|
| 0–11 s | Straße am Abend. Eine Frau auf der Bank bekommt schwere Lider, lehnt sich zurück, die Augen fallen zu und sie sinkt zur Seite. Neben ihr blüht die erste violette Blume | „März 2050. Ein ganz normaler Abend.“ · „Zuerst dachten alle, sie seien nur müde.“ |
| 11–20 s | Globus mit laufendem Datum. Rot breitet sich von Soltara aus, Flugrouten tragen es weiter | „Es begann in Soltara.“ · „Sie nannten es Somnis. Wer einschlief, wachte nicht mehr auf.“ |
| 20–27 s | Nachrichtenstudio. Der Sprecher schläft mitten in der Eilmeldung ein, die Bildwand fällt aus | „Wer es bemerkte, schlief ein, bevor er andere warnen konnte.“ |
| 27–37 s | Globus, am 30. Mai 2050 ist die ganze Welt rot | „Dann schwiegen auch die Nachrichten.“ · „Und die Ärzte. Niemand blieb, um zu helfen.“ |
| 37–49 s | 9.660.000.000 Menschen fallen in roten Zahlen um 91 % auf 869.400.000 Überlebende | „Wer schlief, konnte nicht essen und nicht trinken. Milliarden starben.“ „Nur jeder Elfte überlebte.“ |
| 49–60 s | Drei Augen in verschiedenen Farben, in allen derselbe rote Rand | „Die Überlebenden trugen ein seltenes Gen. Es hielt sie wach.“ „Man erkennt sie am roten Schimmer in den Augen.“ |
| 60–68 s | Dieselbe Straße überwachsen | „80 Jahre später.“ · „Ihre Nachkommen nennt man die Roten.“ |
| 68–76 s | Flug über Morgenrot | „In kleinen Dörfern fangen sie neu an.“ |
| 76–85 s | Jona im Bett in der Schlafhalle, dann der Titel **SOMNIS** | „Doch nicht jedes ihrer Kinder erbt das Gen.“ |

**Soltara** ist erfunden und liegt auf dem Globus als Insel im Nordatlantik, damit kein echtes Land der Ursprung ist.

**Rot auf dem Globus** ist die Farbe der Warnkarte. In der Spielwelt bleibt Violett die Farbe der Krankheit.

**Regeln:** „Überspringen“, Esc, Leertaste oder Enter beendet den Film. HUD aus. Läuft nur einmal von selbst, danach im Filmarchiv.

## 7. Alle Filme

| Nr | Name | Auslöser | Länge |
|---|---|---|---|
| 1 | Somnis (fertig) | Charaktererstellung fertig | 74 s |
| 2 | Ankunft in Morgenrot | Morgenrot zum ersten Mal betreten | 10 s |
| 3 | Die Schlafhalle | Akt 1, Aufgabe 2 | 20 s |
| 4 | Der erste Atemzug | Akt 1, Aufgabe 4: Jona die Linderung bringen | 27 s |
| 5 | Die Schlafzone (fertig) | erste alte Stadt betreten | 12 s |
| 6 | Das erste Erwachen (fertig) | Weckmittel in der Schlafhalle benutzt | 27 s |
| 7 | Erinnerung des Funkers | Gespräch mit dem Funker | 20 s |
| 8 | Der Funkspruch | Funkgerät auf dem Fernsehturm repariert | 15 s |
| 9 | Der Morgen | Heilmittel in der Schlafhalle benutzt | 60 s |
| 11 | Als das Licht ausging (läuft direkt nach Film 1): Kraftwerke ohne Personal, deshalb kein Strom, kein Netz, keine KI | nach dem Opening | 43 s |
| 10 | Die Somniden (läuft zwischen Film 3 und 4) | Akt 1, Ende von Aufgabe 2: Mira hat von den Proben erzählt | 65 s |

Im Film ist man unverwundbar, Gegner stehen still. Kein Film startet im Kampf (Gegner im Umkreis von 25 m) oder bei offenem Fenster.

## 8. Technik

- **Spielstand:** Schlüssel `forgebound_save_v6` und die interne Kennung `gruenau` nie ändern. `G.story` nicht umbauen, dort liegen alte Daten.
- **Neue Felder:** `G.film = {}` (gesehene Filme, seit Version 81) und ab Version 82 `G.akt = {n, schritt, wahl}`. Fehlen sie, beim Laden anlegen.
- **Alte Spielstände:** Level 1–7 → Akt 1, 8–15 → Akt 2, ab 16 → Akt 2 „Der Bunker von Kronfall“. Schon erforschte Mittel aus `G.lab.done` zählen als geschafft und überspringen ihre Aufgabe. Das Opening gilt als gesehen und liegt im Filmarchiv, eine Meldung weist darauf hin.
- **Wächter:** `filmTick` in `film.js` prüft alle 0,5 s die Auslöser. Neue Filme kommen in die Liste `FILME`, mit `when` starten sie von selbst.
- **Filmarchiv:** `openFilmarchiv` in `film.js`, zeigt nur gesehene Filme.
- **Schlafhalle:** Bisher nur ein Gebäude von außen. Für die Filme 3, 4, 6 und 9 braucht sie einen Innenraum mit Betten. Jonas Aussehen ändert sich je Akt leicht (blasser, schmaler).
- **Labor-Wartezeiten (umgesetzt in Version 82):** Vorher dauerte das Weckmittel 1 Stunde, das Schutzmittel 4 und das Heilmittel 12, dazu konnte ein Versuch scheitern. Das bremste die Geschichte. **[NEU]** Der erste Versuch je Mittel gelingt immer und dauert höchstens 5, 15, 30 und 60 Minuten. Danach gelten die normalen Zeiten. Auch die Ausbaustufen des Labors müssen dazu passen.
- **Städte:** Statt Schläfern liegen dort Koffer, Schuhe und Blüten (erledigt).
- **Weckmittel im Labor:** Nach Nele bringen Dörfer ab und zu frisch Eingeschlafene, die man wecken kann. Der Zähler der 3 Schläfer (`L.sleepers`) bleibt in alten Spielständen gültig.

## 9. Neues Weltwissen (in der Bibliothek, ersetzt „Aldmoor“)

- **Somnis:** „Es tut nicht weh, sagen die Alten. Man wird müde, legt sich hin und wacht nicht mehr auf.“
- **Die Schläfer:** „Sie essen nicht, sie trinken nicht. Sie leben nur, solange jemand an ihrem Bett sitzt.“
- **Die Ärzte:** „Sie schliefen als Erste ein, sagt man. Sie waren ja bei den Kranken.“
- **Die Roten:** „Achte auf den Rand der Augen. Der rote Schimmer heißt: Dieser Mensch schläft nie ein. Fehlt er, weiß niemand, wie viel Zeit bleibt.“
- **Die Schlafzonen:** „Wo der Staub violett in der Luft hängt, bleib nicht zu lange.“
- **Die alten Städte:** „Astravia hatte eine Million Lichter. Heute zählt man dort die Sterne.“

## 10. Reihenfolge beim Bauen

1. **Version 81:** Opening, Filmarchiv, Story-Wächter, neues Weltwissen, Götter raus, Städte ohne liegende Schläfer
2. **Version 82 (fertig):** Schlafhalle innen, Jona und Akt 1 komplett. Alte Spielstände ab Level 8 stehen bei Akt 2 und können Akt 1 im Quest-Reiter nachholen.
3. **Version 83 (fertig):** Höhlen zu U-Bahn, Bunker und Labor, neue Innenräume, Gegner am Ufer, Schwimmen kostet Ausdauer
4. **Version 84 (fertig):** Opening erklärt, wer überlebt hat und warum
5. **Version 85 (fertig):** Einschlafen im Opening, 91 %, Karte dreht sich mit
6. **Version 86 (fertig):** Akt 2 mit Bunker unter Kronfall, Lagern in allen alten Städten und Film 6
7. **Version 87 (fertig):** Erzählstimme im Opening
8. **Version 88 (fertig):** Entwickler-Optionen zum Testen
9. **Version 89 (fertig):** Akt 3 mit Fernsehturm
10. **Version 90 (fertig):** Dörfer mit richtigem Ortsplan
11. **Version 91 (fertig):** Akt 4, Finale und freies Spiel

### Version 81 ist fertig, wenn …
- [x] Neues Spiel → Charaktererstellung → Opening → Hütte → Tutorial ohne Bruch läuft
- [x] „Überspringen“ auf Tablet und PC sofort wirkt
- [x] das Filmarchiv nur gesehene Filme zeigt
- [x] ein alter Spielstand (Level 23) ohne Opening und mit allem Fortschritt lädt
- [x] nirgends mehr „Forgebound“, „Aldmoor“ oder Götter zu lesen sind
- [x] in den alten Städten niemand mehr liegt
- [x] keine Fehler auftreten
- [ ] der Film auf dem echten Tablet flüssig läuft
