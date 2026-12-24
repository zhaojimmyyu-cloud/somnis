const LOOT_NAMES_DE = {
  schleimgel:'Schleimgel', glibberblase:'Glibberblase', fund:'Verschluckter Fund', rankenfaser:'Rankenfaser', fleisch:'Rohes Fleisch', lichtknospe:'Lichtknospe', wurzel:'Lebendwurzel', moosbueschel:'Moosbüschel', wichtsamen:'Wichtsamen', sporen:'Leuchtsporen', pilzkappe:'Pilzkappe', pilzbaby:'Pilzbaby', glimmkern:'Glimmkern', glimmgelee:'Glimmgelee', lichtblase:'Lichtblase',
  brecherknochen:'Brecherknochen', panzerbrocken:'Panzerbrocken', dreiaugenstein:'Dreiaugenstein', wolkenflaum:'Wolkenflaum', stelzenrohr:'Stelzenrohr', gewitterflaum:'Gewitterflaum', plattenleder:'Plattenleder', klangroehre:'Klangröhre', radstachel:'Radstachel', sehnenstrang:'Sehnenstrang', radauge:'Radauge', stielauge:'Stielauge', seherauge:'Seherauge',
  baumscheibe:'Baumscheibe', harz:'Baumharz', glutknoten:'Glutknoten', moospelz:'Moospelz', hakenklaue:'Hakenklaue', heilmoos:'Heilmoos', sporenschirm:'Sporenschirm', leuchtlamelle:'Leuchtlamelle', weidenranke:'Weidenranke', rindenmaske:'Rindenmaske', blattohr:'Blattohr', knollenmark:'Knollenmark', goldknolle:'Goldknolle', porzellanhaut:'Porzellanhaut', leuchtfaden:'Leuchtfaden',
  blubbsack:'Blubbsack', schwimmhaut:'Schwimmhaut', sumpfperle:'Sumpfperle', kannenblatt:'Kannenblatt', saeureflaeschchen:'Säurefläschchen', nachwachsknospe:'Nachwachsknospe', segelhaut:'Segelhaut', giftstachel:'Giftstachel', tiefenlicht:'Tiefenlicht', laternenflamme:'Laternenflamme', glasglocke:'Glasglocke', mondkristall:'Mondkristall',
  fluegelsplitter:'Flügelsplitter', aalhaut:'Aalhaut', sturmsplitter:'Sturmsplitter', geodenschale:'Geodenschale', rohkristall:'Rohkristall', geodenherz:'Geodenherz', turmstein:'Turmstein', moospolster:'Moospolster', gipfelkristall:'Gipfelkristall', basaltplatte:'Basaltplatte', lavabrocken:'Lavabrocken', schlotherz:'Schlotherz', hangflechte:'Hangflechte', riesenknoechel:'Riesenknöchel', gipfelsetzling:'Gipfelsetzling', sturmsegel:'Sturmsegel', maskensplitter:'Maskensplitter', sturmmaske:'Sturmmaske', saeulenstueck:'Säulenstück', magmaader:'Magmaader',
  fingersehne:'Fingersehne', fingernagel:'Fingernagel', handauge:'Handauge', ruestungsteil:'Rüstungsteil', mottenglas:'Motte im Glas', ritterschwert:'Altes Ritterschwert', tintenklecks:'Tintenklecks', rauchband:'Rauchband', tintenauge:'Tintenauge', glutkohle:'Glutkohle', ringzahn:'Ringzahn', glutkern:'Glutkern', glockenkern:'Glockenkern', runenstein:'Zeichenstein', waechterglocke:'Wächterglocke', kolosshorn:'Kolosshorn', eisenkette:'Eisenkette', schulterauge:'Schulterauge',
  grabeserde:'Grabeserde', grabrune:'Grabplattensplitter', sternenstaub:'Sternenstaub', porzellansplitter:'Porzellansplitter', sternmaske:'Sternmaske', bluetenlinse:'Blütenlinse', bluetenblatt:'Augenblütenblatt', starrsamen:'Starrsamen', brustauge:'Brustauge', riesenhaut:'Riesenhaut', riesentinte:'Blaue Riesentinte', inselherz:'Inselherz', uraltholz:'Uraltholz', ruinenfragment:'Ruinenfragment',
};
// ============================================================ Wirtschaft: Materialgruppen, Stufen, Beute, Rezepte
const GRP = {metall:'Metall', holz:'Holz', kristall:'Kristall', leder:'Leder', panzer:'Panzerteil', faser:'Faser', knochen:'Knochen/Horn', brenn:'Brennstoff', alch:'Alchemie-Zutat', gefaess:'Gefäß', licht:'Licht', essen:'Essen', tinte:'Tinte/Kern'};
const GRP_BASE = {metall:12, holz:6, kristall:14, leder:8, panzer:10, faser:5, knochen:6, brenn:4, alch:4, gefaess:3, licht:8, essen:4, tinte:12, schrott:6, wert:30, ausr:15, kat:20};
const TIER_F = [0, 1, 2.5, 6, 15, 40], STARS = t => '★' + t;
// Umbenennungen (Kennung bleibt, Spielstand bleibt gültig)
const RENAME = {wolfsfell:'Rankenfaser', brecherhorn:'Brecherknochen', wolle:'Wolkenflaum', kuhleder:'Plattenleder', stachel:'Radstachel', sonnenkern:'Glimmkern', hauer:'Baumscheibe', baerenfell:'Moospelz', pilzgeweih:'Sporenschirm', hasenfell:'Blattohr', rehfell:'Porzellanhaut', kroetenhaut:'Blubbsack', hydraschuppe:'Kannenblatt', fischschuppe:'Segelhaut', feder:'Flügelsplitter', kaeferpanzer:'Geodenschale', steinschale:'Turmstein', glutschuppe:'Basaltplatte', trollhaar:'Hangflechte', spinnenseide:'Fingersehne', knochen:'Rüstungsteil', schattenfluegel:'Tintenklecks', golemkern:'Glockenkern', stierhorn:'Kolosshorn', augenlinse:'Blütenlinse', zyklopenauge:'Brustauge', titankern:'Inselherz'};
const ICON_OF = {wolfsfell:'rankenfaser', brecherhorn:'brecherknochen', wolle:'wolkenflaum', kuhleder:'plattenleder', stachel:'radstachel', sonnenkern:'glimmkern', hauer:'baumscheibe', baerenfell:'moospelz', pilzgeweih:'sporenschirm', hasenfell:'blattohr', rehfell:'porzellanhaut', kroetenhaut:'blubbsack', hydraschuppe:'kannenblatt', fischschuppe:'segelhaut', feder:'fluegelsplitter', kaeferpanzer:'geodenschale', steinschale:'turmstein', glutschuppe:'basaltplatte', trollhaar:'hangflechte', spinnenseide:'fingersehne', knochen:'ruestungsteil', schattenfluegel:'tintenklecks', golemkern:'glockenkern', stierhorn:'kolosshorn', augenlinse:'bluetenlinse', zyklopenauge:'brustauge', titankern:'inselherz'};
// [Kennung, Gruppe, Stufe, Seltenheit (1 häufig, 2 gelegentlich, 3 selten), Beschreibung, Extra]
const LOOT_DEF = [
 ['schleimgel','alch',1,1,'Klebrig. Für Ausdauertränke und als Kleber.'], ['glibberblase','gefaess',1,2,'Leere, zähe Blase – taugt als Trankflasche.'], ['fund','wert',1,3,'Was der Schleimling verschluckt hat. Beim Sammler viel wert.'],
 ['wolfsfell','faser',1,1,'Zähe Ranken-Fasern. Für Griffe, Sehnen und leichte Kleidung.'], ['fleisch','essen',1,2,'Essbar, heilt 15 %. Gebraten viel besser.',{use:'food'}], ['lichtknospe','licht',1,3,'Glüht leise. Katalysator für Weiten Schwung, oder Licht für Laternen.'],
 ['wurzel','alch',2,1,'Lebt noch ein bisschen. Für Heil- und Krafttränke.'], ['moosbueschel','alch',1,2,'Weiches Moos. Alchemie, Verbände.'], ['wichtsamen','alch',2,3,'Ein Samen mit grünem Glimmen. Wertvoll für Alchemisten.'],
 ['sporen','alch',1,1,'Leuchtende Sporen. Gift- und Schlaftränke.'], ['pilzkappe','essen',1,2,'Essbar, heilt 15 %.',{use:'food'}], ['pilzbaby','alch',2,3,'Schläft tief. Begehrt für Schlaftränke.'],
 ['sonnenkern','licht',1,1,'Gespeichertes Licht. Für Laternen und Lichtzauber.'], ['glimmgelee','essen',2,2,'Leuchtendes Gelee. Heilt 40 %.',{use:'food'}], ['lichtblase','ausr',2,3,'Gefüllt mit Licht. Wertvoll – später als Wurfgegenstand nutzbar.'],
 ['brecherhorn','knochen',1,1,'Schwerer Knochen. Für Keulen, Äxte und Krafttränke.'], ['panzerbrocken','panzer',1,2,'Bemooster Fels vom Rücken eines Brechers. Für Schilde und schwere Rüstung.'], ['dreiaugenstein','kat',2,3,'Ein glühendes Auge im Stein. Katalysator für Schärfe.'],
 ['wolle','faser',1,1,'Leicht wie eine Wolke. Für Kleidung und Umhänge.'], ['stelzenrohr','holz',1,2,'Hohles, leichtes Rohr. Für Schäfte und Pfeile.'], ['gewitterflaum','kat',2,3,'Knistert. Katalysator für Kettenblitz.'],
 ['kuhleder','leder',1,1,'Robustes Plattenleder. Für Rüstung und Taschen.'], ['klangroehre','kat',2,3,'Summt bei jeder Berührung. Katalysator für Rückstoß.'],
 ['stachel','knochen',1,1,'Gebänderter Stachel. Pfeilspitzen, Dolche, Fallen.'], ['sehnenstrang','faser',2,2,'Elastische Sehne. Bogensehnen.'], ['radauge','kat',2,3,'Ein rotes Schlitzauge. Katalysator für Schärfe.'],
 ['stielauge','alch',2,1,'Ein Auge auf einem Stiel. Für Weitsicht-Tränke.'], ['seherauge','kat',3,3,'Sieht Unsichtbares. Katalysator für Zielsuche.'],
 ['hauer','holz',2,1,'Eine Baumscheibe mit Jahresringen. Für Holzschilde und Griffe.'], ['harz','alch',1,2,'Tropft aus Bäumen – bindet Griffe und Pfeile.'], ['glutknoten','brenn',2,3,'Ein glühender Holzknoten. Brennstoff ★2 und Katalysator für Feueraspekt.'],
 ['baerenfell','leder',2,1,'Dicker Moospelz. Für warme Umhänge und Rüstung.'], ['hakenklaue','knochen',2,2,'Gebogene Klaue. Dolche und Kletterhaken.'], ['heilmoos','alch',2,3,'Leuchtet grün. Katalysator für Lebensraub.'],
 ['pilzgeweih','ausr',2,1,'Ein Sporenschirm. Wertvoll – später als Gleitschirm nutzbar.'], ['leuchtlamelle','tinte',1,3,'Leuchtende Lamelle. Sammler zahlen gut dafür.'],
 ['weidenranke','faser',2,1,'Biegsame Ranke. Seile und Peitschen.'], ['rindenmaske','ausr',2,3,'Benutzen: als Helm anlegen (Rüstung + Ausdauer).',{use:'gear', gear:'rindenmaske'}],
 ['hasenfell','leder',1,1,'Weiches Blattohr. Für Futter und Mützen.'], ['knollenmark','essen',1,2,'Essbar, heilt 15 %.',{use:'food'}], ['goldknolle','wert',2,3,'Eine goldene Knolle. Beim Sammler viel wert.'],
 ['rehfell','leder',2,1,'Glatte Porzellanhaut. Für leichte Rüstung.'], ['leuchtfaden','faser',2,3,'Leuchtender Faden. Für edle Stoffe.'],
 ['kroetenhaut','leder',3,1,'Ein zäher Kehlsack. Wasserbeutel und Rüstung.'], ['schwimmhaut','leder',2,2,'Feine Schwimmhaut. Leichte Rüstung, Stiefel.'], ['sumpfperle','wert',3,3,'Grünlich schimmernde Perle. Beim Sammler viel wert.'],
 ['hydraschuppe','leder',3,1,'Säurefestes Kannenblatt. Für Rüstung.'], ['saeureflaeschchen','alch',3,2,'Ätzende Säure. Gifttränke.'], ['nachwachsknospe','alch',3,3,'Wächst immer nach. Katalysator für Lebensraub.'],
 ['fischschuppe','leder',2,1,'Leichte Segelhaut. Umhänge und leichte Rüstung.'], ['giftstachel','knochen',2,2,'Spitzer Stachel mit Gift. Pfeilspitzen.'], ['tiefenlicht','licht',3,3,'Leuchtet auch unter Wasser.'],
 ['laternenflamme','licht',3,1,'Eine Flamme, die nie ausgeht.'], ['glasglocke','gefaess',2,2,'Feine Glasglocke. Für Laternen und Tränke.'], ['mondkristall','kristall',3,3,'Magisch aufgeladen. Stäbe, Schmuck, Verzauberung.'],
 ['feder','knochen',3,1,'Scharfer Flügelsplitter. Beste Pfeilspitzen.'], ['aalhaut','leder',3,2,'Glatt und zäh. Leichte Rüstung.'], ['sturmsplitter','kat',3,3,'Knistert vor Sturm. Katalysator für Kettenblitz und Weiten Schwung.'],
 ['kaeferpanzer','panzer',3,1,'Geodenschale mit Kristallen. Schwere Rüstung.'], ['rohkristall','kristall',2,2,'Ungeschliffener Kristall. Schmuck.'], ['geodenherz','tinte',4,3,'Ein schwerer, warmer Kern. Sehr wertvoll.'],
 ['steinschale','panzer',2,1,'Flacher Turmstein. Schilde, schwere Rüstung.'], ['moospolster','faser',2,2,'Dichtes Moospolster. Polster und Futter.'], ['gipfelkristall','kat',3,3,'Eiskalt. Katalysator für Frost.'],
 ['glutschuppe','panzer',3,1,'Feuerfeste Basaltplatte. Schwere Rüstung.'], ['lavabrocken','brenn',3,2,'Glühender Brocken. Brennstoff ★3.'], ['schlotherz','brenn',5,3,'Das Herz eines Schlots. Brennstoff ★5, Katalysator für Feueraspekt.'],
 ['trollhaar','faser',3,1,'Zähe Hangflechte. Seile, schwere Umhänge.'], ['riesenknoechel','knochen',3,2,'Ein riesiger Knöchel. Schwere Waffen.'], ['gipfelsetzling','wert',3,3,'Ein Setzling vom Gipfel. Beim Sammler viel wert.'],
 ['sturmsegel','leder',4,1,'Hautsegel des Sturmmantels. Umhänge.'], ['maskensplitter','wert',3,2,'Ein Splitter einer Maske. Beim Sammler viel wert.'], ['sturmmaske','ausr',4,3,'Benutzen: als Helm anlegen (Rüstung + Tempo).',{use:'gear', gear:'sturmmaske'}],
 ['saeulenstueck','panzer',4,1,'Ein Stück Basaltsäule. Schwerste Rüstung.'], ['magmaader','brenn',4,2,'Flüssige Glut im Stein. Brennstoff ★4.'],
 ['spinnenseide','faser',3,1,'Feine Fingersehne. Nähfaden, Bogensehnen.'], ['fingernagel','knochen',3,2,'Dunkler, spitzer Nagel. Dolchspitzen.'], ['handauge','kat',3,3,'Sieht alles. Katalysator für Zielsuche.'],
 ['knochen','schrott',1,1,'Rostiges Rüstungsteil. In der Schmiede zu Eisen einschmelzen.'], ['mottenglas','licht',2,2,'Eine leuchtende Motte im Glas.'], ['ritterschwert','ausr',3,3,'Benutzen: eine alte, aber gute Waffe auspacken.',{use:'gear', gear:'random'}],
 ['schattenfluegel','tinte',2,1,'Tiefschwarze Tinte. Schreiber kaufen sie.'], ['rauchband','faser',4,2,'Ein Band aus Rauch. Schattenumhänge.'], ['tintenauge','kat',3,3,'Teilt sich gern. Katalysator für Mehrfachschuss.'],
 ['glutkohle','brenn',3,1,'Hart glühende Kohle. Brennstoff ★3.'], ['ringzahn','knochen',3,2,'Gebogener Zahn. Zackenwaffen.'], ['glutkern','brenn',4,3,'Pulsierende Glut. Brennstoff ★4, Katalysator für Feueraspekt.'],
 ['golemkern','tinte',3,1,'Glockenkern eines Wächters. Sehr wertvoll.'], ['runenstein','tinte',2,2,'Stein mit eingeritztem Zeichen. Etwas für Sammler.'], ['waechterglocke','kat',3,3,'Eine schwere Glocke. Katalysator für Abpraller.'],
 ['stierhorn','knochen',4,1,'Riesiges Kolosshorn. Speere und Lanzen.'], ['eisenkette','schrott',2,2,'Schwere Kette. In der Schmiede zu Eisen einschmelzen.'], ['schulterauge','kat',3,3,'Blickt in alle Richtungen. Katalysator für Zielsuche.'],
 ['grabeserde','alch',4,1,'Kalte Erde. Fluch- und Schattentränke.'], ['grabrune','tinte',3,2,'Splitter einer alten Grabplatte. Etwas für Sammler.'],
 ['sternenstaub','kristall',4,1,'Funkelnder Staub. Für Sternenstahl.'], ['porzellansplitter','wert',3,2,'Feines Porzellan. Beim Sammler viel wert.'], ['sternmaske','ausr',4,3,'Benutzen: als Helm anlegen (Rüstung + Krit).',{use:'gear', gear:'sternmaske'}],
 ['augenlinse','tinte',4,1,'Eine klare Blütenlinse. Für Fernrohre.'], ['bluetenblatt','alch',3,2,'Blatt eines Blütenauges. Alchemie.'], ['starrsamen','kat',4,3,'Starrt zurück. Katalysator für Durchschlag.'],
 ['zyklopenauge','tinte',4,1,'Das Brustauge eines Riesen. Begehrt bei Sammlern.'], ['riesenhaut','leder',4,2,'Sehr dicke Haut mit blauer Zeichnung.'], ['riesentinte','tinte',4,3,'Blaue Riesentinte. Schreiber zahlen viel dafür.'],
 ['titankern','tinte',5,1,'Das Herz einer wandelnden Insel.'], ['uraltholz','holz',4,2,'Uraltes Holz mit grünen Ringen. Bögen.'], ['ruinenfragment','ausr',3,3,'Benutzen: zeigt den Weg zu einer Ruinen-Truhe.',{use:'map'}],
];
// neue Grundstoffe
const BASE_DEF = [
 ['quarz','kristall',1,'Klarer Quarz aus Felsen.','crystal','#eef4fa'], ['amethyst','kristall',2,'Violetter Kristall aus Erzadern.','crystal','#9a5ad8'], ['saphir','kristall',3,'Blauer Edelstein aus dem Hochgebirge.','gem','#3a6ae0'],
 ['sternsplitter','kristall',4,'Splitter eines Sterns. Tief unter der Erde.','crystal','#d8e8ff'], ['goettertraene','kristall',5,'Ein erstarrter Tropfen Blütensaft, klar wie Glas. Nur bei Wächtern.','drop','#fff0b0'],
 ['mithrilerz','erz',3,'Silberblaues Erz aus der Tiefe. In der Schmiede zu Mithril.','ore','#b8d0e8'], ['mithril','metall',3,'Leicht und hart. Metall ★3.','ingot','#d4e4f4'],
 ['sternerz','erz',4,'Funkelndes Erz von den Gipfeln, nur nachts. Für Sternenstahl.','ore','#3a4a8a'], ['sternenstahl','metall',4,'Nachtblaues Metall mit Funkeln. Metall ★4.','ingot','#2a3a6a'],
 ['drachenschuppe','metall',5,'Rot-goldene Schuppe. Metall und Panzer ★5. Nur bei Wächtern.','scale','#c83a2a'],
 ['esche','holz',2,'Helles, zähes Eschenholz.','log','#d8c098'], ['eibe','holz',3,'Rötliches Eibenholz aus dunklen Wäldern.','log','#a0583a'], ['mondholz','holz',4,'Schimmert blass. Wächst nur nachts nach.','log','#c0d0ec'],
 ['weltenast','holz',5,'Ein goldener Ast des Weltenbaums. Nur bei Wächtern.','log','#d8a840'], ['goetterhaut','leder',5,'Unzerstörbare Haut. Nur bei Wächtern.','pelt','#f0e0c0'],
 ['sternengarn','faser',5,'Garn aus Sternenlicht. Nur bei Wächtern.','spool','#e0e8ff'], ['drachenzahn','knochen',5,'Ein Drachenzahn. Nur bei Wächtern.','horn','#f0e6d0'],
];
const GEAR_ICON_OF = {};
(() => {
  const rp = (g, t, r) => Math.max(1, Math.round((GRP_BASE[g] || 8)*TIER_F[t]*[1, 1, 1.5, 5][r]));
  for (const [k, g, t, r, d, x] of LOOT_DEF){
    const old = ITEMS[k], n = RENAME[k] || (old && old.n) || (typeof LOOT_NAMES_DE !== 'undefined' && LOOT_NAMES_DE[k]) || k;
    ITEMS[k] = Object.assign({}, old || {}, {c:['', '#e6def0', '#b8d8a8', '#e8c56e'][r], n, d, grp:g, t, rar:r, p:old && ['harz','mondkristall','fleisch'].includes(k) ? old.p : rp(g, t, r)}, x || {});
    if (g === 'wert') ITEMS[k].wert = true; if (g === 'kat') ITEMS[k].kat = true;
  }
  for (const [k, g, t, d, ic, c] of BASE_DEF){ ITEMS[k] = {n:{quarz:'Quarz', amethyst:'Amethyst', saphir:'Saphir', sternsplitter:'Sternsplitter', goettertraene:'Somnisträne', mithrilerz:'Mithrilerz', mithril:'Mithrilbarren', sternerz:'Sternerz', sternenstahl:'Sternenstahl', drachenschuppe:'Drachenschuppe', esche:'Eschenholz', eibe:'Eibenholz', mondholz:'Mondholz', weltenast:'Weltenbaum-Ast', goetterhaut:'Götterhaut', sternengarn:'Sternengarn', drachenzahn:'Drachenzahn'}[k], c, d, grp:g, t, p:Math.round((GRP_BASE[g] || 10)*TIER_F[t])}; ITEM_ICON[k] = ic; }
  ITEMS.drachenschuppe.grp2 = 'panzer';
  // bekannte Grundstoffe einsortieren
  Object.assign(ITEMS.eisen, {grp:'metall', t:1}); Object.assign(ITEMS.stahl, {grp:'metall', t:2});
  Object.assign(ITEMS.holz, {grp:'holz', grp2:'brenn', t:1}); Object.assign(ITEMS.leinen, {grp:'faser', t:1}); Object.assign(ITEMS.faden, {grp:'faser', t:1});
  Object.assign(ITEMS.kraut, {grp:'alch', t:1}); Object.assign(ITEMS.flasche, {grp:'gefaess', t:1});
  ITEMS.goldbarsch.wert = true;
  for (const k of ['forelle','karpfen']) Object.assign(ITEMS[k], {grp:'essen', t:1});
})();
const inGrp = (it, g) => it && (it.grp === g || it.grp2 === g);
// Bedarf: '@leder2' = jedes Leder der Stufe 2 oder höher
const parseNeed = k => { const m = /^@([a-z]+)(\d)$/.exec(k); return m ? {g:m[1], t:+m[2]} : null; };
const grpItems = (g, t) => Object.keys(ITEMS).filter(k => inGrp(ITEMS[k], g) && (ITEMS[k].t || 1) >= t && !ITEMS[k].kat && !ITEMS[k].wert);
const needName = k => { const q = parseNeed(k); return q ? `${GRP[q.g]} ${STARS(q.t)}+` : ITEMS[k].n; };
const needIconId = k => { const q = parseNeed(k); if (!q) return k; const own = grpItems(q.g, q.t).filter(x => (G.items[x] || 0) > 0).sort((a, b) => ITEMS[a].t - ITEMS[b].t); return own[0] || grpItems(q.g, q.t).sort((a, b) => ITEMS[a].t - ITEMS[b].t)[0]; };
const needSource = k => { const q = parseNeed(k); if (!q) return null; return 'z. B. ' + grpItems(q.g, q.t).sort((a, b) => ITEMS[a].t - ITEMS[b].t || ITEMS[a].p - ITEMS[b].p).slice(0, 4).map(x => ITEMS[x].n).join(', '); };
// Beutetabellen je Gegnerart: häufig / gelegentlich / selten
const LOOT_TABLE = {slime:['schleimgel','glibberblase','fund'], wolf:['wolfsfell','fleisch','lichtknospe'], wicht:['wurzel','moosbueschel','wichtsamen'], pilz:['sporen','pilzkappe','pilzbaby'], sonnensau:['sonnenkern','glimmgelee','lichtblase'],
 brute:['brecherhorn','panzerbrocken','dreiaugenstein'], schaf:['wolle','stelzenrohr','gewitterflaum'], kuh:['kuhleder','fleisch','klangroehre'], igel:['stachel','sehnenstrang','radauge'], ziege:['stielauge','fleisch','seherauge'],
 wildschwein:['hauer','harz','glutknoten'], baer:['baerenfell','hakenklaue','heilmoos'], pilzhirsch:['pilzgeweih','fleisch','leuchtlamelle'], waldschrat:['weidenranke','harz','rindenmaske'], hase:['hasenfell','knollenmark','goldknolle'], reh:['rehfell','fleisch','leuchtfaden'],
 kroete:['kroetenhaut','schwimmhaut','sumpfperle'], hydra:['hydraschuppe','saeureflaeschchen','nachwachsknospe'], flatterfisch:['fischschuppe','giftstachel','tiefenlicht'], irrlicht:['laternenflamme','glasglocke','mondkristall'],
 kraehe:['feder','aalhaut','sturmsplitter'], kaefer:['kaeferpanzer','rohkristall','geodenherz'], schnecke:['steinschale','moospolster','gipfelkristall'], salamander:['glutschuppe','lavabrocken','schlotherz'], troll:['trollhaar','riesenknoechel','gipfelsetzling'], greif:['sturmsegel','maskensplitter','sturmmaske'], steinbaer:['saeulenstueck','magmaader','mondkristall'],
 spinne:['spinnenseide','fingernagel','handauge'], skelett:['knochen','mottenglas','ritterschwert'], fledermaus:['schattenfluegel','rauchband','tintenauge'], glutwurm:['glutkohle','ringzahn','glutkern'], golem:['golemkern','runenstein','waechterglocke'], minotaurus:['stierhorn','eisenkette','schulterauge'],
 wiedergaenger:['grabeserde','grabrune','mondkristall'], nachtmahr:['sternenstaub','porzellansplitter','sternmaske'], auge:['augenlinse','bluetenblatt','starrsamen'], zyklop:['zyklopenauge','riesenhaut','riesentinte'], titan:['titankern','uraltholz','ruinenfragment']};
for (const [k, [a, b, c]] of Object.entries(LOOT_TABLE)) if (MON[k]) Object.assign(MON[k], {drop:a, drop2:b, drop3:c});
// Katalysatoren für Verzauberungen
const ENCH_CAT = {schaerfe:['dreiaugenstein','radauge'], feuer:['glutknoten','glutkern','schlotherz'], frost:['gipfelkristall'], blitz:['gewitterflaum','sturmsplitter'], lebensraub:['heilmoos','nachwachsknospe'], abpraller:['waechterglocke'], durchschlag:['starrsamen'], mehrfach:['tintenauge'], zielsuche:['seherauge','handauge','schulterauge'], schwung:['sturmsplitter','lichtknospe'], rueckstoss:['klangroehre']};
// Masken als Ausrüstung
Object.assign(GEAR, {
  rindenmaske:{n:'Rindenmaske', slot:'head', s:{arm:6, st:15}, st:null, lvl:6},
  sturmmaske:{n:'Sturmmaske', slot:'head', s:{arm:10, spd:0.06}, st:null, lvl:14},
  sternmaske:{n:'Sternmaske', slot:'head', s:{arm:9, crit:0.06}, st:null, lvl:16},
});
if (typeof GEAR_ICON !== 'undefined') Object.assign(GEAR_ICON, {rindenmaske:'mask', sturmmaske:'mask', sternmaske:'mask'});
if (typeof GEAR_COL !== 'undefined') Object.assign(GEAR_COL, {rindenmaske:'#6a4a2a', sturmmaske:'#f4ead0', sternmaske:'#f8f4ee'});
// Rezepte: Gruppe + Stufe statt fester Gegenstände
const NEED = {
  silberring:{silbererz:2, '@metall1':1}, rubinring:{silbererz:2, '@kristall3':1}, falkenring:{silbererz:3, '@kristall2':2}, lebensamulett:{silbererz:2, '@alch1':3}, mondamulett:{'@kristall3':2, silbererz:2},
  ritualdolch:{'@metall1':1, '@holz1':1}, kurzschwert:{'@metall1':2}, eisenschwert:{'@metall1':3, '@holz1':1}, langschwert:{'@metall1':5, '@holz1':1, '@faser1':2},
  krumm:{'@metall1':4, '@knochen1':3}, axt:{'@metall1':4, '@holz1':2, '@knochen1':2}, speer:{'@metall1':2, '@holz1':3, '@knochen1':2}, dolche:{'@metall1':3, '@leder1':2},
  stahlklinge:{'@metall2':4, '@faser2':2, '@brenn2':1}, golemhammer:{'@metall2':4, '@panzer3':2, '@brenn2':1},
  jagdbogen:{'@holz1':4, '@faser1':3}, sturmbogen:{'@holz2':5, '@knochen3':4, '@faser2':2},
  lederkappe:{'@leder1':2, '@faser1':2}, eisenhelm:{'@metall1':4}, federhut:{'@faser1':2, '@knochen1':3}, lederwams:{'@leder1':4, '@faser1':3},
  kettenhemd:{'@metall1':8}, kristallpanzer:{'@metall2':4, '@panzer3':4, '@brenn2':1}, leinenhose:{leinen:3, faden:2}, beinschienen:{'@metall1':5},
  lederstiefel:{'@leder1':2, '@faser1':1}, windlaeufer:{'@leder2':3, '@knochen1':2}, reiseumhang:{leinen:3, faden:2}, wolfsumhang:{'@faser1':5, faden:2},
  schattenmantel:{'@faser3':4, '@leder3':2}, wollumhang:{wolle:5, faden:2}, wollhose:{wolle:4, leinen:1}, ledergurt:{'@leder1':2}, hydragurt:{'@leder3':3, faden:2},
};
for (const [k, n] of Object.entries(NEED)) if (GEAR[k]) GEAR[k].need = n;
Object.assign(GEAR.wolfsumhang, {n:'Rankenumhang'}); Object.assign(GEAR.hydragurt, {n:'Kannenblatt-Gurt'}); Object.assign(GEAR.wollumhang, {n:'Flaumumhang'}); Object.assign(GEAR.wollhose, {n:'Flaumhose'}); Object.assign(GEAR.falkenring, {n:'Seherring'});
Object.assign(POTION_RECIPES, {
  heiltrank:{need:{kraut:2, '@gefaess1':1}, g:5, st:'alch'},
  ausdauertrank:{need:{kraut:1, schleimgel:2, '@gefaess1':1}, g:5, st:'alch'},
  krafttrank:{need:{'@alch2':1, '@knochen1':1, '@gefaess1':1}, g:15, st:'alch'},
  pfeil:{need:{'@holz1':1, '@knochen1':1}, g:0, st:'bowyer', amount:15},
  eisen:{need:{eisenerz:2, '@brenn1':1}, g:1, st:'smith'},
  stahl:{need:{eisenerz:3, silbererz:1, '@brenn1':1}, g:5, st:'smith'},
  mithril:{need:{mithrilerz:3, '@brenn2':1}, g:20, st:'smith'},
  sternenstahl:{need:{sternerz:3, sternenstaub:1, '@brenn3':1}, g:60, st:'smith'},
  schmelz1:{out:'eisen', need:{knochen:1}, g:0, st:'smith', amount:2},
  schmelz2:{out:'eisen', need:{eisenkette:1}, g:0, st:'smith', amount:3},
  amethyst:{need:{rohkristall:2}, g:10, st:'jewel'},
  eintopf:{need:{'@essen1':2, kraut:2}, g:6, st:'cook'},
});
// Neue Grundstoffe beim Sammeln (von gather.js aufgerufen)
function extraGather(kind, h, add, ch, LUK, dark){
  if (kind === 'tree'){ if (ch((dark ? 0.35 : 0.2)*LUK)) add(dark ? 'eibe' : 'esche', 1); if (typeof isNight === 'function' && isNight() && ch(0.12*LUK)) add('mondholz', 1); }
  if (kind === 'ore'){ if (h > 15 && ch(0.15*LUK)) add('amethyst', 1); if (h > 25 && ch(0.3*LUK)) add('mithrilerz', 1); if (h > 30 && ch(0.08*LUK)) add('saphir', 1); if (h > 40 && typeof isNight === 'function' && isNight() && ch(0.25*LUK)) add('sternerz', 1); }
  if (kind === 'rock'){ if (ch(0.2*LUK)) add('quarz', 1); }
  if (kind === 'dcrys'){ if (ch(0.35*LUK)) add('mithrilerz', 1); if (ch(0.12*LUK)) add('saphir', 1); if (ch(0.06*LUK)) add('sternsplitter', 1); }
}
const T5_BASE = ['drachenschuppe','goettertraene','weltenast','goetterhaut','sternengarn','drachenzahn'], T4_BASE = ['sternerz','sternsplitter','mondholz','sternenstaub'];
function bossBonusLoot(depth){ const pool = depth >= 10 ? T5_BASE : T4_BASE, k = pool[Math.floor(Math.random()*pool.length)]; addItem(k, 1); }

// Neue Kreaturen: Modellhöhe, Trefferhöhe und Angriffe
Object.assign(MON.slime, {mh:0.95}); Object.assign(MON.wolf, {mh:1.15, h:1.4}); Object.assign(MON.wicht, {mh:1.3}); Object.assign(MON.pilz, {mh:1.2});
Object.assign(MON.sonnensau, {mh:1.75, h:2.1}); Object.assign(MON.brute, {mh:2.7, h:3.0}); Object.assign(MON.schaf, {mh:2.8, h:3.0, r:0.9}); Object.assign(MON.kuh, {mh:2.5, h:2.7});
Object.assign(MON.igel, {mh:1.4, h:1.6}); Object.assign(MON.ziege, {mh:2.7, h:2.9});
