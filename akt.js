// ============================================================ Geschichte: Akt 1 in Morgenrot, die begehbare Schlafhalle, Jona, Nele und das Notizbuch
// G.akt = {n:Akt, schritt:Aufgabe im Akt, wahl:Entscheidung in Akt 3}. mira = Mira hat vom Weg erzählt, zu = Hinweis für diesen Schritt ausgeblendet
ITEMS.notizbuch = {n:'Dr. Brandts Notizbuch', d:'Das Buch einer Ärztin aus dem Jahr 2050. Öffne es, um darin zu lesen.', c:'#7a4a3a', p:0, use:'buch', fest:true};
const AKT1 = ['Erste Schritte', 'Die Schlafhalle', 'Was in ihnen steckt', 'Der erste Atemzug', 'Windherz', 'Das Notizbuch'];
const AKT1_LOHN = [null, {xp:40}, {xp:60, gold:80}, {xp:120}, {xp:150, gold:60}, {xp:250, gold:120}];
const AKT2 = ['Am gelben Schild', 'Ein Lager in den Ruinen', 'Der Bunker von Kronfall', 'Das Weckmittel', 'Das erste Erwachen'];
const AKT2_LOHN = [{xp:200}, {xp:200}, {xp:900, gold:150}, {xp:400}, {xp:900, gold:200}];
const AKT3 = ['Der Funker', 'Teile für das Funkgerät', 'Astravia', 'Der Funkspruch', 'Das Schutzmittel'];
const AKT3_LOHN = [{xp:400}, {xp:900, gold:200}, {xp:1600, gold:300}, {xp:1200, gold:600}, {xp:2200, gold:400}];
const AKT4 = ['Port Vesper', 'Brandts Kabine', 'Die erste Blüte', 'Das Heilmittel', 'Der Morgen'];
const AKT4_LOHN = [{xp:800, gold:300}, {xp:1500, gold:500}, {xp:4000, gold:500}, {xp:2500}, {xp:6000, gold:2000}];
const AKT_N = {1:AKT1, 2:AKT2, 3:AKT3, 4:AKT4}, AKT_LOHN = {1:AKT1_LOHN, 2:AKT2_LOHN, 3:AKT3_LOHN, 4:AKT4_LOHN}, AKT_TITEL = {1:'Akt 1: Morgenrot', 2:'Akt 2: Die Schlafzone', 3:'Akt 3: Die Stimme', 4:'Akt 4: Das Heilmittel'};
ITEMS.bluete = {n:'Die erste Blüte', d:'Helle Blätter, ein violettes Herz. Sie wuchs im Bauch des Forschungsschiffs in Port Vesper. Dr. Brandt hat sie nie gesehen.', c:'#e8dff0', p:0, fest:true};
const akt4 = s => !!G && !!G.akt && G.akt.n === 4 && G.akt.schritt === s;
const akt3 = s => !!G && G.akt && G.akt.n === 3 && G.akt.schritt === s;
const akt2 = s => G.akt && G.akt.n === 2 && G.akt.schritt === s, LUNA = OLDC.find(c => c.name === 'Lunavelle'), LUNA_LAGER = LAGER.find(l => l.n === 'Lunavelle');
// Die Dosis für die Geschichte darf nicht nebenbei im Labor verbraucht werden
const aktBrauchtWeck = () => (akt2(3) || akt2(4)) && have('weckmittel') < 2;
const aktNpc = (stadt, i = 0) => interact.find(n => n.type === 'npc' && n.id === `${stadt}_${i}`);
const HALLE = interact.find(n => n.type === 'enter' && n.kind === 'schlaf');
const akt1 = s => G.akt && G.akt.n === 1 && G.akt.schritt === s;
const LIND = MEDS.find(m => m.id === 'linderung');
const QUELLE = {wach:['sonnensau', 'Glimmkerne von <b>Glimmsäcken</b>'], klar:['schaf', 'Wolkenflaum von <b>Wolkenstelzern</b>'], stark:['kuh', 'rohes Fleisch von <b>Orgelrücken</b>']};
// Was für die Linderung im Rucksack noch fehlt
function aktFehlt(med = LIND){ const o = {}; for (const [k, n] of Object.entries(G.items)){ const p = n > 0 && sampleProps(k); if (p) for (const w in p) o[w] = (o[w] || 0) + p[w]*n; } return Object.keys(med.need).filter(w => QUELLE[w] && (o[w] || 0) < med.need[w]); }
const aktProben = () => Math.min(3, Object.keys(lab().known).length);

// ---------- Nele steht in Windherz am Dorfplatz, nicht weit von Müller Gerd
{ const t = townById('birkenfeld'), gerd = aktNpc('birkenfeld'), frei = t.npcSpots.filter(p => Math.hypot(p[0] - gerd.x, p[1] - gerd.z) > 2).sort((a, b) => Math.hypot(a[0] - gerd.x, a[1] - gerd.z) - Math.hypot(b[0] - gerd.x, b[1] - gerd.z))[0], [x, z] = frei;
  const g = person(x, z, 0xc8a45a, null, 'nele'); g.rotation.y = Math.atan2(t.x - x, t.z - z) + Math.PI; interact.push({type:'npc', id:'birkenfeld_nele', name:'Nele', x, z, t, story:true, mark:questMark(x, z), g}); }
const NELE_NPC = aktNpc('birkenfeld', 'nele');
// Funker Emil, Neles Urgroßvater, 89 Jahre alt. Er war 2050 der Junge am Funkgerät
{ const t = townById('seewinkel'), j = aktNpc('seewinkel'), [x, z] = t.npcSpots.filter(p => Math.hypot(p[0] - j.x, p[1] - j.z) > 2).sort((a, b) => Math.hypot(a[0] - j.x, a[1] - j.z) - Math.hypot(b[0] - j.x, b[1] - j.z))[0];
  const g = person(x, z, 0x8a7f66, null, 'emil'); g.rotation.y = Math.atan2(t.x - x, t.z - z) + Math.PI; interact.push({type:'npc', id:'seewinkel_emil', name:'Funker Emil', x, z, t, story:true, mark:questMark(x, z), g}); }
// Jona steht nach dem Finale am Dorfplatz von Morgenrot
{ const t = townById('gruenau'), m = aktNpc('gruenau'), belegt = interact.filter(n => n.type === 'npc' && n.t === t), [x, z] = t.npcSpots.filter(p => belegt.every(n => Math.hypot(p[0] - n.x, p[1] - n.z) > 2)).sort((a, b) => Math.hypot(a[0] - m.x, a[1] - m.z) - Math.hypot(b[0] - m.x, b[1] - m.z))[0] || [m.x + 2.4, m.z + 0.6];
  const g = person(x, z, 0xd8d0b9, null, 'jona'); g.rotation.y = Math.atan2(t.x - x, t.z - z) + Math.PI; g.visible = false; interact.push({type:'npc', id:'gruenau_jona', name:'Jona', x, z, t, off:true, story:true, mark:questMark(x, z), g}); }
const JONA_NPC = aktNpc('gruenau', 'jona');
// Die ersten Siedler in Lunavelle: Sie kommen, wenn Dörfer das Heilmittel haben
const SIEDLER = LUNA_LAGER ? [['Siedlerin Wenke', 2, 1.9, 1.7, 'cook'], ['Siedler Tammo', 4, -2.1, 1.5, 'bowyer'], ['Siedlerin Runa', 6, 0.4, 3.0, 'tailor']].map(([name, ab, dx, dz, spec], i) => { const x = LUNA_LAGER.x + dx, z = LUNA_LAGER.z + dz, g = person(x, z, 0x87977b, null, spec), t = {id:'lunavelle', name:'Lunavelle', x:LUNA.x, z:LUNA.z}; g.rotation.y = Math.atan2(-dx, -dz) + Math.PI; g.visible = false; const n = {type:'npc', id:'lunavelle_' + i, name, x, z, t, off:true, story:true, mark:questMark(x, z), g, ab}; interact.push(n); return n; }) : [];
// Nele wacht im letzten Akt an Jonas Bett
const neleWacht = () => akt4(3) || akt4(4);
// Nele ist nicht in Windherz, solange sie in der Schlafhalle liegt oder sich dort erholt
const neleWeg = () => !!G.akt && G.akt.n === 2 && !!G.akt.nele;

// ---------- Gespräche: Seiten nacheinander, erst am Ende geht die Geschichte weiter
function aktRede(wer, ort, seiten, ende, schluss = 'Gut'){
  let i = 0; const zeig = () => { const last = i === seiten.length - 1, q = seiten[i], [name, text] = Array.isArray(q) ? q : [wer, q];
    openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc;
    talkEl.innerHTML = `<div class="who">${esc(name)} <span class="dim">· ${esc(ort)}</span></div><p>${text}</p><div class="menu row"><button class="btn" data-akt>${last ? schluss : 'Weiter'}</button></div>`;
    talkEl.querySelector('[data-akt]').onclick = e => { e.stopPropagation(); if (!last){ i++; zeig(); return; } closeOverlay(); if (ende) ende(); }; };
  sfx('talk'); zeig();
}
// Level, das man nach jedem Schritt mindestens haben soll. Wer darunter liegt, bekommt die fehlende Erfahrung dazu
const AKT_ZIEL = {1:[0,3,4,5,6,8], 2:[9,10,12,13,15], 3:[16,17,19,22,25], 4:[26,26,27,28,29]};
const aktXp = (n, s, xp) => { let f = -G.xp; for (let l = G.level; l < AKT_ZIEL[n][s]; l++) f += Math.floor(40*Math.pow(l, 1.5)); return Math.max(xp, f); };
let aktRaus = null;   // Höhle, in der gerade ein Schritt fertig wurde: ab dann zeigt der Hinweis den Weg weiter
function aktWeiter(){
  if (mode === 'dun') aktRaus = dun.cave;
  let A = G.akt; const l = AKT_LOHN[A.n][A.schritt], alt = AKT_N[A.n][A.schritt]; A.schritt++; delete A.zu;
  const xp = l ? aktXp(A.n, A.schritt - 1, l.xp) : 0;
  if (l){ if (l.gold) G.gold += l.gold; sys(`Geschichte: »${alt}« geschafft (+${xp} Erfahrung${l.gold ? `, +${l.gold} Gold` : ''})`); sfx('quest'); }
  if (A.schritt >= AKT_N[A.n].length){ if (A.merk) A = G.akt = Object.assign(A.merk, {alt:0, buch:1}); else { A.n++; A.schritt = 0; } }   // merk: Akt 1 wurde nachgeholt, danach geht es weiter wie vorher
  if (l) addXp(xp); aktStart(); updateMarks(); tutT = 0; saveGame(false);
}
// Beim Beginn eines Schritts: wer die Linderung schon erforscht hat, braucht dafür nicht noch einmal ins Labor
function aktStart(){
  if (akt1(3) && lab().done.linderung && have('linderung') < 2){ addItem('linderung', 2 - have('linderung'), true); sys('Du hast die Linderung schon erforscht. Mira gibt dir zwei Dosen davon.'); }
  if (akt2(3) && lab().done.weckmittel && !have('weckmittel')){ addItem('weckmittel', 1, true); sys('Du hast das Weckmittel schon erforscht. Mira gibt dir eine Dosis davon.'); }
  if (akt4(3) && lab().done.heilmittel && !have('heilmittel')){ addItem('heilmittel', 1, true); sys('Mit der Blüte ist das Heilmittel fertig. Du hast eine Dosis.'); }
}
function aktRedet(npc){
  const A = G.akt; if (!A) return false;
  if (npc.id === 'gruenau_0' && akt1(1) && !A.mira){
    aktRede(npc.name, npc.t.name, ['Du hast gute Arbeit geleistet. Setz dich einen Moment. Es geht um deine Schwester.', 'Drei Wochen schläft Jona jetzt. Wir haben sie in die <b>Schlafhalle</b> gebracht, zu den anderen. Dort ist es warm, und es ist immer jemand da.', 'Die Halle war früher eine Scheune. Du erkennst sie am Schild mit dem Bett. Geh ruhig vor, ich komme nach.'], () => { A.mira = 1; updateMarks(); tutT = 0; saveGame(false); }, 'Ich gehe zu Jona'); return true; }
  if (npc.id === 'gruenau_0' && akt2(3) && !A.m2){
    aktRede(npc.name, npc.t.name, ['Du warst wirklich unter Kronfall? Zeig her. Diese Schrift … das ist sie.', 'Hier steht, wie man jemanden weckt. Achtzig Jahre lag das in einem Aktenschrank, und wir haben Brühe gelöffelt.', 'Geh ins <b>Labor</b>. Du brauchst Stufe 2 und viele Proben. Nimm das Gold aus der Dorfkasse, dafür ist es da.', 'Und sei bitte nicht zu sicher. Jona schläft jetzt schon lange.'], () => { if (A.m2) return; A.m2 = 1; G.gold += 250; sys('Mira gibt dir 250 Gold für das Labor.'); updateMarks(); tutT = 0; saveGame(false); }, 'Ich fange an'); return true; }
  if (npc.id === 'seewinkel_emil'){ aktEmil(npc); return true; }
  if (npc.id === 'gruenau_jona'){ aktJonaWach(npc); return true; }
  if (SIEDLER.includes(npc)){ aktSiedler(npc); return true; }
  if (heilFuer(npc) === 1){ aktHeil(npc); return true; }
  if ((npc.id === 'gruenau_0' || npc.id === 'birkenfeld_0') && aktSchutz(npc)) return true;
  if (npc.id === 'birkenfeld_0' && neleWeg()){
    aktRede(npc.name, npc.t.name, A.schritt > 3 || A.wach ? ['Ich habe es gehört. Hedda schläft noch, aber seit heute decke ich wieder für zwei.'] : ['Nele wollte gestern Brot backen. Heute Morgen war der Ofen kalt.', 'Sie haben sie auf den Wagen gelegt und nach Morgenrot gebracht. Zu euch, in die Halle. Bitte beeil dich.'], null, 'Ich gehe zu ihr'); return true; }
  if (npc.id === 'birkenfeld_0' && akt1(4)){
    if (!have('linderung')){ aktRede(npc.name, npc.t.name, ['Mira hat geschrieben, dass ihr ein Mittel habt. Meine Frau Hedda schläft oben in der Kammer, und ihr Atem wird jeden Tag flacher.', 'Du hast keine Linderung dabei? Dann bitte ich dich: Stell noch eine Dosis her und komm wieder.'], null, 'Ich komme wieder'); return true; }
    aktRede(npc.name, npc.t.name, ['Mira hat geschrieben, dass ihr ein Mittel habt. Meine Frau Hedda schläft oben in der Kammer, seit dem Winter.', ['Du', 'Du gibst Gerd die Linderung. Er verschwindet im Haus. Nach einer Weile knarrt die Treppe.'], 'Sie atmet ruhig. Zum ersten Mal habe ich sie nicht zählen müssen, die Atemzüge. Danke.', 'Rede noch mit <b>Nele</b>, drüben am Brunnen. Sie hat keinen roten Schimmer in den Augen. Und trotzdem lacht hier keiner so viel wie sie.'], () => { if (!have('linderung')) return; takeItems({linderung:1}); A.gerd = 1; aktGerd(); }, 'Ich suche Nele'); return true; }
  if (npc.id === 'birkenfeld_nele'){
    if (akt3(0)){ aktRede('Nele', npc.t.name, ['Mein Urgroßvater Emil wohnt in <b>Stillwasser</b>. Er ist neunundachtzig und behauptet, er hätte als Kind mit einer Ärztin gefunkt.', 'Wir haben immer genickt und an etwas anderes gedacht. Geh hin. Und sag ihm, es tut mir leid.'], null, 'Ich richte es aus'); return true; }
    if (neleReden(npc.t.name)) return true;
    if (nelePaar()){ aktRede('Nele', npc.t.name, NELE_PAAR[G.day % NELE_PAAR.length], null, 'Bis heute Abend'); return true; }
    if (A.n > 4){ aktRede('Nele', npc.t.name, ['Jona hat drei Brote gegessen. Drei! Und dann gefragt, ob es noch Suppe gibt.', geheiltZahl() > 3 ? 'Im Nachbarhaus ist letzte Nacht ein Kind geboren. Sie haben es schlafen lassen. Einfach so, ohne jemanden, der zählt.' : 'Ich habe mich heute Mittag kurz hingelegt. Einfach, weil ich müde war. Kannst du dir das vorstellen?'], null, 'Schlaf gut'); return true; }
    if (A.n > 2){ aktRede('Nele', npc.t.name, ['Alle fragen, wie es war. Wie ein Feld voller violetter Blüten, sage ich dann. Und ganz still.', 'Mein Urgroßvater hat genickt, als ich das erzählt habe. Als würde er es kennen.'], null, 'Pass auf dich auf'); return true; }
    if (akt1(4) && !A.gerd){ aktRede('Nele', npc.t.name, ['Du kommst aus Morgenrot, das sieht man an den Stiefeln. Gerd wartet auf dich. Er tut so, als würde er Mehl sieben.'], null, 'Bis gleich'); return true; }
    if (akt1(4)){ aktRede('Nele', npc.t.name, ['Du schaust mir in die Augen. Das machen alle. Nein, da ist kein Rot. Ich kann morgen einschlafen oder in vierzig Jahren.', 'Früher hatte ich Angst davor. Dann habe ich gemerkt, dass ich die Tage zähle statt sie zu haben. Seitdem backe ich lieber.', 'Du suchst ein Mittel, stimmt’s? Dann geh nach <b>Glimmermoor</b> zur Försterin Ilka. Ihre Großmutter war Ärztin, als alles anfing. Ilka hat noch ein Buch von ihr.', 'Und wenn ihr es findet, weckt mich als Erste. Ich will nichts verpassen.'], aktWeiter, 'Versprochen'); return true; }
    aktRede('Nele', npc.t.name, [G.akt.n > 1 || G.akt.schritt > 4 ? 'Na, hast du schon die Welt gerettet? Nein? Dann iss wenigstens ein Stück Brot.' : 'Hallo! Dich kenne ich noch nicht. Ich bin Nele. Wenn du Hunger hast, folge einfach dem Geruch.'], null, 'Bis bald'); return true; }
  if (npc.id === 'moorhain_0' && akt1(5)){
    aktRede(npc.name, npc.t.name, ['Nele schickt dich? Dann geht es um das Buch.', 'Meine Großmutter hieß wie ich, <b>Dr. Ilka Brandt</b>. Sie trug das Gen. Als in ihrem Krankenhaus alle Kollegen schliefen, hat sie allein weitergemacht, viele Jahre lang.', 'Ich kann Spuren lesen und Bäume zählen. Aber ihre Formeln verstehe ich nicht. Ich habe das Buch nur trocken gehalten.', 'Nimm es mit. Und lies die letzte Seite. Dort steht ein Ort, an den ich mich nie getraut habe.'], () => { if (!have('notizbuch')) addItem('notizbuch', 1, true); notizbuchLesen(aktWeiter); }, 'Das Buch öffnen'); return true; }
  return false;
}
function aktGerd(){ updateMarks(); tutT = 0; saveGame(false); }
// Gelbes Ausrufezeichen über den Figuren der Geschichte
function aktMarke(n){ const A = G.akt; if (!A) return false; if (n.id === 'birkenfeld_nele' && !n.off && neleMoment()) return true; if (heilFuer(n) === 1) return true; if (n.id === 'seewinkel_emil') return akt3(0) || akt3(1) && fundZahl() >= FUNDE.length; if (n.id === 'gruenau_0' || n.id === 'birkenfeld_0'){ const s = schutzFuer(n); if (s) return s === 1; } if (A.n === 2) return n.id === 'gruenau_0' && A.schritt === 3 && !A.m2; if (A.n !== 1) return false; return n.id === 'gruenau_0' ? A.schritt === 1 && !A.mira : n.id === 'birkenfeld_0' ? A.schritt === 4 && !A.gerd : n.id === 'birkenfeld_nele' ? A.schritt === 4 && !!A.gerd : n.id === 'moorhain_0' ? A.schritt === 5 : false; }

// ---------- Das Notizbuch
const NOTIZEN = [
  ['11. März 2050', 'Klinik Kronfall, Nachtdienst. Ein Mann, 34, schläft seit gestern Abend. Er lässt sich nicht wecken. Kein Fieber, keine Verletzung. An seinem Ärmel klebt violetter Blütenstaub. Ich habe es nicht gemeldet. Es war ein ruhiger Dienst.'],
  ['29. März 2050', 'Heute hat niemand mehr den Dienst übernommen. Professor Lindt schläft im Pausenraum, die Schwestern auf den Gängen. Ich habe sie zugedeckt. Seit sechzig Stunden bin ich wach und nicht müde. Warum ich?'],
  ['2. Juni 2050', 'In meinen Augen ist ein roter Rand. Bei dem Jungen am Funkgerät auch. Ich glaube, es liegt im Blut. Wer dieses Gen hat, schläft nicht ein. Alle anderen altern ganz normal weiter und schlucken, wenn man ihnen etwas auf die Zunge gibt.'],
  ['19. Juni 2050', 'Zwei Stunden in der Altstadt, der Staub lag dort wie Schnee. Danach konnte ich kaum stehen, obwohl ich das Gen habe. Draußen war es nach ein paar Minuten vorbei. Das Gen ist ein Damm. Normales Wasser hält er. Bei Hochwasser schwappt etwas darüber.'],
  ['Letzte Seite', 'Ich nehme die Proben mit. Meine Aufzeichnungen bleiben im <b>Bunker unter Kronfall</b>, dort ist es trocken. Wer das hier liest, ist wach. Das ist schon die halbe Arbeit.<br><br><i>Dr. Ilka Brandt</i>'],
];
function notizbuchLesen(ende){ aktRede('Dr. Brandts Notizbuch', 'Kronfall, 2050', NOTIZEN.map(([d, t]) => ['Dr. Brandts Notizbuch', `<b>${d}</b><br>${t}`]), () => { if (G.akt && !G.akt.buch){ G.akt.buch = 1; sys('Der 11. März? Der erste bekannte Fall war am 14. März in Soltara, drei Tage später …'); } if (ende) ende(); }, 'Buch schließen'); }

// ---------- Brandts Archiv unter Kronfall
const ARCHIV = [
  ['14. April 2050', 'Unter der Klinik ist die Luft sauber. Ich habe zwölf Schläfer mit dem Lastenaufzug heruntergebracht. Dann fiel der Strom aus. Seitdem trage ich das Wasser.'],
  ['9. August 2050', 'Die Tiere am Stadtrand verändern sich. Der Staub schadet ihnen nicht mehr. In ihrem Blut ist etwas, das wach hält. Wenn ich es verdünne, zucken die Lider.'],
  ['21. September 2050', '<b>Es wirkt.</b> Das Kind vom Funkgerät hat seine Schwester gebracht, zwei Tage nach dem Einschlafen. Heute Morgen hat sie die Augen geöffnet. Sie hat von einem Feld voller violetter Blüten erzählt.'],
  ['Rezeptblatt', 'Wach 8, Klar 5, Stark 4. Langsam erwärmen, fünf Tropfen.<br><br>Bei denen, die schon länger als <i>(hier ist die Tinte verlaufen)</i>'],
];
function aktArchiv(){
  const A = G.akt, neu = A && A.n === 2 && A.schritt <= 2;
  aktRede('Brandts Aufzeichnungen', 'Bunker unter Kronfall', ARCHIV.map(([d, t]) => ['Brandts Aufzeichnungen', `<b>${d}</b><br>${t}`]), () => { if (!neu || G.akt !== A || A.schritt > 2) return; A.schritt = 2; aktWeiter(); }, neu ? 'Rezept mitnehmen' : 'Zurücklegen');
}

// ---------- Ziele: Hinweis oben (tut), Punkt auf der Karte, Pfeil auf der kleinen Karte
function aktSchritt(){   // {n:Name, text, ziel:{x,z}} des laufenden Schritts oder null
  const A = G.akt; if (!A || !AKT_N[A.n]) return null; const s = A.schritt, N = AKT_N[A.n][s], npc = (id, i) => { const n = aktNpc(id, i); return n && {x:n.x, z:n.z, t:n.t}; };
  if (A.n === 2) return aktSchritt2(s, N, npc); if (A.n === 3) return aktSchritt3(s, N, npc); if (A.n === 4) return aktSchritt4(s, N);
  if (s === 0) return {n:N, text:'Hilf <b>Dorfälteste Mira</b> und besiege 3 Schleimlinge.', ziel:npc('gruenau')};
  if (s === 1) return A.mira ? {n:N, text:'Besuche <b>Jona</b> in der Schlafhalle von Morgenrot (Schild mit dem Bett).', ziel:HALLE, bett:true} : {n:N, text:'Sprich mit <b>Dorfälteste Mira</b> am Brunnen. Es geht um deine Schwester Jona.', ziel:npc('gruenau')};
  const lager = w => { let b = null, bd = 1e9; const P = mode === 'int' ? inside.door : player.pos; for (const c of camps) if (c.comp.includes(QUELLE[w][0])){ const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd){ bd = d; b = c; } } return b; };
  if (s === 2){ const f = aktFehlt()[0]; return {n:N, text:`Sammle Proben und untersuche 3 davon im <b>Labor</b> (Knopf „Labor“ oder Taste L): ${aktProben()}/3.${f ? ` Gut sind ${QUELLE[f][1]}.` : ''}`, ziel:f && lager(f), fern:true}; }
  if (s === 3){ if (have('linderung')) return {n:N, text:'Bring die <b>Linderung</b> zu Jona in die Schlafhalle.', ziel:HALLE, bett:true};
    if (lab().slots.some(q => q.kind === 'exp' && q.med === 'linderung')) return {n:N, text:'Die <b>Linderung</b> entsteht im Labor. Das dauert ein paar Minuten.'};
    const f = aktFehlt()[0]; return f ? {n:N, text:`Für die Linderung fehlt noch <b>${WIRK[f][0]}</b>: ${QUELLE[f][1]}.`, ziel:lager(f), fern:true} : {n:N, text:`Du hast genug Proben. Stelle im <b>Labor</b> die Linderung her (${LIND.gold} Gold). Neue Proben musst du erst untersuchen.`}; }
  if (s === 4) return A.gerd ? {n:N, text:'Rede mit <b>Nele</b> am Brunnen von Windherz.', ziel:npc('birkenfeld', 'nele')} : have('linderung') ? {n:N, text:'Bring die zweite Dosis zu <b>Müller Gerd</b> nach Windherz.', ziel:npc('birkenfeld')} : {n:N, text:'Müller Gerd in Windherz braucht <b>Linderung</b>. Stelle im Labor noch eine Dosis her.'};
  return {n:N, text:'Besuche <b>Försterin Ilka</b> in Glimmermoor und frage nach dem Buch.', ziel:npc('moorhain')};
}
const MED2 = MEDS.find(m => m.id === 'weckmittel');
function aktSchritt2(s, N, npc){
  if (s === 0) return {n:N, text:'Folge der alten Straße nach <b>Lunavelle</b>, der kleinsten der alten Städte. Dort beginnt die Schlafzone.', ziel:{x:LUNA.x, z:LUNA.z}};
  if (s === 1){ const F = lagerFehlt(); return {n:N, text:F.length ? `Für ein Lager in <b>Lunavelle</b> fehlt noch ${F.join(' und ')}. Holz geben Bäume, Stein geben Felsen.` : 'Baue in <b>Lunavelle</b> ein Lager auf. Der Platz ist auf der Karte markiert.', ziel:LUNA_LAGER}; }
  if (s === 2) return {n:N, text:`Finde den <b>Bunker unter Kronfall</b> und auf Ebene ${KRON.tief} die Aufzeichnungen von Dr. Brandt (ab Level ${KRON.lvl}).${lagerDa(LAGER.find(l => l.n === 'Kronfall') || {}) ? '' : ' Auch in Kronfall gibt es einen Platz für ein Lager.'}`, ziel:KRON};
  if (s === 3){ const L = lab(); if (!G.akt.m2) return {n:N, text:'Zeig <b>Dorfälteste Mira</b> Brandts Aufzeichnungen.', ziel:npc('gruenau')};
    const q = L.slots.find(q => q.kind === 'exp' && q.med === 'weckmittel'); if (q) return {n:N, text:'Das <b>Weckmittel</b> entsteht im Labor. Das dauert ungefähr eine Viertelstunde.'};
    if (L.lvl < 2) return {n:N, text:L.slots.some(q => q.kind === 'up') ? 'Dein Labor wird auf Stufe 2 ausgebaut.' : 'Baue dein <b>Labor</b> auf Stufe 2 aus (Knopf „Labor“ oder Taste L).'};
    if (!L.done.linderung) return {n:N, text:'Stelle im <b>Labor</b> zuerst die Linderung her. Darauf baut das Weckmittel auf.'};
    return {n:N, text:`Untersuche Proben und stelle im <b>Labor</b> das Weckmittel her: Wach ${MED2.need.wach}, Klar ${MED2.need.klar}, Stark ${MED2.need.stark} und ${MED2.gold} Gold.`}; }
  return have('weckmittel') ? {n:N, text:'Bring das <b>Weckmittel</b> zu Jona in die Schlafhalle von Morgenrot.', ziel:HALLE, bett:true} : {n:N, text:'Du hast kein Weckmittel mehr. Stelle im <b>Labor</b> noch eine Dosis her.'};
}
function aktPunkt(){ const s = aktSchritt(); return s && s.ziel && (G.akt.n > 1 || G.akt.schritt > 0) ? {x:s.ziel.x, z:s.ziel.z, heil:true, q:{title:s.n}} : null; }
// Orange Gebiete auf der Karte: je fehlender Wirkung das nächste Revier der Tiere, die das Material fallen lassen, mit allen Somniden, die dort leben
let gebT = 0, gebL = [];
function aktGebiete(){
  const jetzt = performance.now(); if (jetzt < gebT) return gebL; gebT = jetzt + 1000; gebL = []; const A = G.akt; if (!A) return gebL;
  const med = A.n === 1 && (A.schritt === 2 || A.schritt === 3) && have('linderung') < 1 ? LIND : A.n === 2 && A.schritt === 3 && A.m2 && !have('weckmittel') ? MED2 : null; if (!med || lab().slots.some(q => q.kind === 'exp' && q.med === med.id)) return gebL;
  const P = mode === 'int' ? inside.door : player.pos;
  for (const w of aktFehlt(med)){ const k = QUELLE[w][0], titel = w === 'stark' ? 'Rohes Fleisch' : ITEMS[MON[k].drop].n, mit = gebL.find(g => g.arten.includes(k)); if (mit){ mit.q.title += ' + ' + titel; continue; } let b = null, bd = 1e9; for (const c of camps) if (c.comp.includes(k)){ const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd){ bd = d; b = c; } } if (!b) continue;
    const R = 78, tiere = [k]; for (const c of camps) if (Math.hypot(c.x - b.x, c.z - b.z) < R) for (const m of c.comp) if (!tiere.includes(m)) tiere.push(m);
    gebL.push({x:b.x, z:b.z, r:R, heil:true, w, arten:tiere, tiere:tiere.map(m => MON[m].n), q:{title:titel}}); }
  return gebL;
}
// nurDanach: erst nach dem Tutorial zeigen. Pfeile am Boden nur in der Nähe des Ziels, sonst zeigt die kleine Karte die Richtung
function aktZiel(nurDanach){
  if (mode === 'dun' && dun.cave.tunnel) return nurDanach && G.tut < 99 ? null : tunnelZiel();
  const A = G.akt; if (!A || !AKT_N[A.n] || A.n === 1 && A.schritt === 0 || mode === 'dun' && aktRaus !== dun.cave || nurDanach && (G.tut < 99 || A.zu === A.schritt || tutEndPending || riding)) return null;
  const s = aktSchritt(), z = s.ziel, text = (nurDanach ? `<b>${s.n}:</b> ` : '') + s.text;
  if (mode === 'dun'){ const c = dun.cave, hier = z && Math.hypot(z.x - c.x, z.z - c.z) < 8; if (hier && dun.boss && !dun.bossDead) return {text}; const q = hier ? dun.stairs : dun.exit; return {x:q.x, z:q.z, text:hier ? text : `Hier ist alles erledigt. Geh zurück zum <b>Ausgang</b>${c.hoch ? ' und hinunter' : ' und nach oben'}.`}; }
  if (mode === 'int'){ if (s.bett && inside.kind === 'schlaf') return {x:0, z:-2.5, text:'Setz dich zu <b>Jona</b>, ganz hinten in der Mitte.'}; const ex = z && inside.spots.find(q => / verlassen$/.test(q.label)); return ex ? {x:ex.x, z:ex.z, text} : {text}; }
  if (!z) return {text}; return {x:z.x, z:z.z, text, fern:s.fern || Math.hypot(z.x - player.pos.x, z.z - player.pos.z) > 120};
}
// Karte im Questbuch
function aktKarte(){
  const A = G.akt; if (!A) return ''; const box = (t, h) => `<div class="quest"><span class="qi">${svgWrap(IC.book('#c8a060'))}</span><div><b>${t}</b>${h}</div></div>`;
  const nachholen = A.alt && A.n > 1 ? `<div class="dim" style="margin-top:8px">Akt 1 hast du noch nicht gespielt. Du kannst ihn nachholen und machst danach hier weiter.</div><button class="btn small" data-aktneu>Akt 1 nachholen</button>` : '';
  if (AKT_N[A.n]) return box('Geschichte · ' + AKT_TITEL[A.n], `<div>${aktSchritt().text}</div><div style="margin-top:6px">${AKT_N[A.n].map((n, i) => `<div class="${i < A.schritt ? 'ok' : i === A.schritt ? '' : 'dim'}">${i < A.schritt ? '✓' : i === A.schritt ? '➤' : '·'} ${n}</div>`).join('')}</div>` + nachholen);
  const gh = G.geheilt || {}, ns = SIEDLER.filter(n => geheiltZahl() >= n.ab).length;
  return box('Geschichte · Nach dem Morgen', `<div>Jona ist wach. In den Dörfern und Städten schlafen noch viele. Stelle im <b>Labor</b> weitere Dosen Heilmittel her und bring sie den Dorfältesten (${geheiltZahl()}/${TOWNS.length}).</div><div style="margin-top:6px">${TOWNS.map(t => `<div class="${gh[t.id] ? 'ok' : 'dim'}">${gh[t.id] ? '✓' : '·'} ${t.name}</div>`).join('')}</div>${A.wahl && !(G.schutz || {})[schutzAnder()] ? `<div style="margin-top:6px"><b>${townById(schutzAnder()).name}</b> wartet außerdem noch auf das Schutzmittel.</div>` : ''}<div class="dim" style="margin-top:6px">${ns ? `In Lunavelle ${ns === 1 ? 'ist die erste Siedlerin' : `sind ${ns} Siedler`} eingezogen.` : 'Wenn zwei Orte wach sind, wollen die Ersten nach Lunavelle ziehen.'}</div>` + nachholen);
}
$('inv').addEventListener('click', e => { if (!e.target.closest('[data-aktneu]')) return; e.stopPropagation(); G.akt = {n:1, schritt:1, wahl:null, merk:G.akt}; closeOverlay(); updateMarks(); sys('Akt 1 beginnt: Sprich mit Dorfälteste Mira in Morgenrot.'); saveGame(false); }, true);

// ---------- Prüft zweimal je Sekunde, ob ein Schritt von selbst fertig ist
let aktT = 0;
function aktTick(dt){
  aktT -= dt; if (aktT > 0) return; aktT = 0.5; if (!started || CUT.on || overlay || player.dead || !G.akt) return;
  { const j = G.akt.n < 5; if (JONA_NPC.off !== j){ JONA_NPC.off = j; JONA_NPC.g.visible = !j; updateMarks(); } for (const n of SIEDLER){ const o = j || geheiltZahl() < n.ab; if (n.off !== o){ n.off = o; n.g.visible = !o; } } }
  neleTick(0.5);
  { const w = neleWeg() || neleWacht(); if (!!NELE_NPC.off !== w){ NELE_NPC.off = w; NELE_NPC.g.visible = !w; updateMarks(); } } for (const f of FUNDE) f.int.off = !fundOffen(f); if (!AKT_N[G.akt.n]) return;
  if (akt1(0) && G.done.gruenau_0_0) aktWeiter();
  else if (G.akt.n === 2) aktTick2(); else if (G.akt.n === 3) aktTick3(); else if (G.akt.n === 4) aktTick4();
  else if (akt1(2) && aktProben() >= 3){ aktWeiter(); setTimeout(() => sys('Mira gibt dir 80 Gold aus der Dorfkasse. Stelle damit im Labor die Linderung her.'), 900); }
}
function aktTick2(){
  const A = G.akt, P = player.pos;
  if (akt2(0) && mode === 'over' && filmSeen('schlafzone') && Math.hypot(P.x - LUNA.x, P.z - LUNA.z) < LUNA.r*0.85){ aktRede('Du', 'Lunavelle', ['Koffer auf dem Gehweg. Ein Kinderschuh. Achtzig Jahre lang hat das niemand aufgehoben.', 'Nach Hause ist es weit. Hier brauchst du einen Platz, an dem du rasten kannst.'], () => { if (akt2(0)) aktWeiter(); }, 'Einen Platz suchen'); }
  else if (akt2(1) && LAGER.some(lagerDa)) aktWeiter();
  else if (akt2(4) && A.wach) aktWeiter();   // Gespräch nach dem Film mit Esc geschlossen
  else if (akt2(3)){
    if (!A.nele && (have('weckmittel') || lab().slots.some(q => q.kind === 'exp' && q.med === 'weckmittel'))){ A.nele = 1; sys('Nachricht aus Windherz: Nele ist gestern eingeschlafen. Man hat sie in die Schlafhalle von Morgenrot gebracht.'); saveGame(false); }
    else if (have('weckmittel')){ A.m2 = 1; aktWeiter(); } }
}
// ---------- Akt 3
function aktEmil(npc){
  const A = G.akt, ort = npc.t.name;
  if (akt3(0)) return aktRede('Funker Emil', ort, ['Nele schickt dich? Sie ist wach? … Entschuldige. Der Wind treibt mir das Wasser in die Augen.', 'Du fragst nach der Ärztin. Setz dich. Das erzähle ich nicht oft, denn es glaubt mir keiner.'], () => playFilm('funker', () => aktRede('Funker Emil', ort, ['Ihr Name war Brandt. Meine Schwester war eingeschlafen, und sie hat sie geweckt. Danach kam ihre Stimme jeden Abend um acht aus dem Kasten, viele Jahre lang.', 'Ich glaube, der Sender läuft noch. Wenn es nachts ganz still ist, rauscht es an einer Stelle anders. Aber mein Gerät ist zu alt, um mehr zu hören.', 'Bring mir einen <b>Lautsprecher</b>, <b>Kupferdraht</b> und einen <b>Drehkondensator</b>. So etwas liegt in Sankt Lethe und Kronfall herum. Ich habe dir die Stellen auf der Karte markiert.'], () => { if (akt3(0)) aktWeiter(); }, 'Ich suche die Teile')), 'Erzähl es mir');
  if (akt3(1) && fundZahl() >= FUNDE.length) return aktRede('Funker Emil', ort, ['Alles da. Sogar der Kondensator dreht sich. Gib mir einen Moment, meine Hände sind langsam, aber sie wissen es noch.', ['Du', 'Emil lötet über einer Kerze und kurbelt an einem kleinen Dynamo. Aus dem Lautsprecher kommt Rauschen, dann ein Knacken. Immer im gleichen Abstand.'], 'Hörst du das? Ein Band, das sich dreht. Es kommt vom <b>Fernsehturm in Astravia</b>. Aber ohne Antenne, deshalb ist es so leise.', 'Oben muss das Kabel ab sein. Nimm das kleine Gerät mit, dann höre ich dich. Und pass auf dich auf. Astravia ist die größte Schlafzone, die es gibt.'], () => { if (akt3(1)) aktWeiter(); }, 'Ich gehe nach Astravia');
  if (akt3(1)) return aktRede('Funker Emil', ort, [`Es fehlt noch: ${FUNDE.filter(fundOffen).map(f => `<b>${f.n}</b> (${f.stadt})`).join(', ')}. Lass dir Zeit. Ich warte schon ein paar Jahrzehnte.`], null, 'Bis bald');
  if (akt3(2) || akt3(3)) return aktRede('Funker Emil', ort, ['Der Turm steht mitten in Astravia, man sieht ihn von weit her. Ganz oben ist der Senderaum. Ich sitze hier und höre zu.'], null, 'Ich melde mich');
  if (A.n > 4) return aktRede('Funker Emil', ort, ['Ich habe ihr geantwortet. Viele Jahre zu spät, aber ich habe es gesagt: Es hat funktioniert, Frau Doktor.', geheiltZahl() > 3 ? 'Gestern kam eine Stimme aus Lunavelle über das Gerät. Eine lebende. Ich musste mich erst einmal setzen.' : 'Danach war es still. Aber es war eine gute Stille.'], null, 'Bis morgen um acht');
  if (akt4(1) || akt4(2)) return aktRede('Funker Emil', ort, ['Du warst auf dem Schiff? Dann stimmt es also. Sie hat immer gesagt, sie wohnt auf einem Schiff ohne Wasser. Ich hielt das für einen Witz.'], null, 'Bis bald');
  if (neleWacht()) return aktRede('Funker Emil', ort, ['Nele ist in Morgenrot, bei deiner Schwester. Sie hat gesagt, sie geht da nicht weg. So stur war meine auch.'], null, 'Ich beeile mich');
  if (A.n > 3 || akt3(4)) return aktRede('Funker Emil', ort, ['Jeden Abend um acht schalte ich jetzt wieder ein. Es ist dieselbe Aufnahme, ich kenne jedes Wort. Trotzdem.', 'Sie hat gesagt, wir sollen kommen. Fahr hin, für mich mit.'], null, 'Das mache ich');
  aktRede('Funker Emil', ort, ['Funker nennen sie mich. Dabei ist mein Gerät seit Jahren stumm. Aber wegwerfen? Niemals.'], null, 'Bis bald');
}
function aktSender(){
  if (!akt3(3)) return aktRede('Der Sender', 'Fernsehturm Astravia', [G.akt.n > 3 || akt3(4) ? 'Die Spulen drehen sich. Dr. Brandts Stimme geht hinaus über die leere Stadt, und in Stillwasser hört jemand zu.' : 'Ein Bandgerät dreht sich, gespeist von einer Solaranlage auf dem Dach. Das Kabel zur Antenne hängt lose herunter. Du weißt noch nicht, wofür das gut ist.'], null, 'Weggehen');
  playFilm('funkspruch', () => { if (akt3(3)) aktWeiter(); aktRede('Funker Emil', 'über das Funkgerät', ['Hallo? Hörst du mich? Ich habe sie gehört. Es ist ihre Stimme. Ich habe alles mitgeschrieben, jede Zahl.', 'Das <b>Schutzmittel</b>: Schutz 10, Klar 6, Wach 5. Wer es nimmt, schläft nicht mehr ein. Auch die ohne das rote Gen. Auch Nele.', 'Ich habe herumgefunkt: Drei Dörfer legen Gold zusammen, der Bote bringt es dir. Stell das Mittel her. Und danach reden wir über <b>Port Vesper</b>.'], null, 'Ich fange an'); });
}
// Schutzmittel für ein Dorf. 1 = jetzt abgeben, 2 = wartet noch. Das zweite Dorf kann man jederzeit nachholen
const SCHUTZ_ORT = {gruenau_0:'gruenau', birkenfeld_0:'birkenfeld'}, schutzAnder = () => G.akt.wahl === 'gruenau' ? 'birkenfeld' : 'gruenau';
function schutzFuer(n){ const t = SCHUTZ_ORT[n.id], A = G.akt; if (!t || !A || (G.schutz || {})[t]) return 0; if (akt3(4)) return A.wahl === t && have('schutzmittel') ? 1 : 2; return A.n > 3 && A.wahl && have('schutzmittel') ? 1 : 0; }
function schutzGeben(t){ if (!have('schutzmittel') || (G.schutz || {})[t]) return; takeItems({schutzmittel:1}); G.schutz = G.schutz || {}; G.schutz[t] = 1; sys(`${townById(t).name} ist geschützt. Hier schläft niemand mehr ein.`); sfx('level');
  if (akt3(4)){ G.akt.wahl = t; aktWeiter(); } else { G.gold += 600; addXp(1500); sys('Danke aus ' + townById(t).name + ': +600 Gold'); updateMarks(); saveGame(false); } }
function aktSchutz(npc){
  if (schutzFuer(npc) !== 1) return false; const t = SCHUTZ_ORT[npc.id], erst = akt3(4);
  aktRede(npc.name, npc.t.name, t === 'gruenau' ? [erst ? 'Du bringst es zuerst zu uns? Dann beginnen wir bei den Kindern. Siebzehn sind es. Bei jedem von ihnen habe ich abends auf den Atem gehört.' : 'Da ist es. Ich habe den Kindern gesagt, dass du kommst. Du hältst, was du versprichst.', ['Du', 'Ein Tropfen auf jede Zunge. Der Jüngste verzieht das Gesicht, dann lachen alle.'], erst ? 'Heute Nacht schläft Morgenrot. Einfach so. Bring Windherz auch eine Dosis, wenn du kannst. Sie warten gern ein paar Tage, hat Gerd geschrieben.' : 'Jetzt fehlt nur noch, dass Jona aufwacht.']
    : [erst ? 'Für uns? Vor Morgenrot? Dann hole ich alle an den Brunnen. Nele zuerst, sonst gibt sie keine Ruhe.' : 'Ich habe es Nele gesagt: Wenn einer sein Wort hält, dann du.', ['Nele', 'Bitter. Als hätte jemand Rinde gekocht. Also nichts mehr mit violetten Feldern?'], erst ? 'Heute Nacht bleibt in Windherz keiner aus Angst wach. Mira lässt dir sagen, dass Morgenrot warten kann. Vergiss sie aber nicht.' : 'Zwei Dörfer. Vor einem Jahr hätte ich das keinem geglaubt.'], () => schutzGeben(t), 'Passt auf euch auf'); return true;
}
function aktWahl(){
  if (!akt3(4)) return; openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc; sfx('talk');
  talkEl.innerHTML = '<div class="who">Eine Dosis <span class="dim">· Das Schutzmittel</span></div><p>Das Schutzmittel reicht für ein ganzes Dorf. Zwei brauchen es dringend. In <b>Morgenrot</b> schlafen viele Kinder ohne das rote Gen ein. In <b>Windherz</b> lebt Nele, und dort hat fast niemand das Gen.</p><div class="dim">Das andere Dorf bekommt später auch eine Dosis. Niemand ist dir böse.</div><div class="menu row" style="flex-wrap:wrap"><button class="btn" data-wahl="gruenau">Zuerst Morgenrot</button><button class="btn" data-wahl="birkenfeld">Zuerst Windherz</button></div>';
  talkEl.querySelectorAll('[data-wahl]').forEach(b => b.onclick = e => { e.stopPropagation(); if (akt3(4)) G.akt.wahl = b.dataset.wahl; closeOverlay(); updateMarks(); tutT = 0; saveGame(false); });
}
function aktTick3(){
  const A = G.akt; if (akt3(2) && mode === 'dun' && dun.cave === TURM && dun.floor === TURM.tief && dun.bossDead || akt3(2) && ((G.depth || {}).turm || 0) > TURM.tief) aktWeiter();
  else if (akt3(4) && !A.wahl && mode !== 'dun' && have('schutzmittel')) aktWahl();
}
const MED3 = MEDS.find(m => m.id === 'schutzmittel');
function aktSchritt3(s, N, npc){
  if (s === 0) return {n:N, text:'Besuche <b>Funker Emil</b> in Stillwasser. Er ist Neles Urgroßvater.', ziel:npc('seewinkel', 'emil')};
  if (s === 1){ const F = FUNDE.filter(fundOffen); if (!F.length) return {n:N, text:'Bring die Teile zu <b>Funker Emil</b> nach Stillwasser.', ziel:npc('seewinkel', 'emil')}; const P = player.pos, f = F.sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; return {n:N, text:`Suche Teile für das Funkgerät (${fundZahl()}/${FUNDE.length}). Am nächsten: <b>${f.n}</b> in ${f.stadt}.`, ziel:{x:f.x, z:f.z + 1.6}}; }
  if (s === 2) return {n:N, text:`Geh nach <b>Astravia</b> und steige auf den <b>Fernsehturm</b> (ab Level ${TURM.lvl}). Oben wartet ein Wächter.${lagerDa(LAGER.find(l => l.n === 'Astravia') || {}) ? '' : ' In der Stadt gibt es einen Platz für ein Lager.'}`, ziel:{x:TURM.x, z:TURM.z + 3.4}};
  if (s === 3) return {n:N, text:'Schließe ganz oben im <b>Fernsehturm</b> das Antennenkabel wieder an den Sender an.', ziel:{x:TURM.x, z:TURM.z + 3.4}};
  if (have('schutzmittel')) return G.akt.wahl ? {n:N, text:`Bring das <b>Schutzmittel</b> zu ${G.akt.wahl === 'gruenau' ? '<b>Dorfälteste Mira</b> nach Morgenrot' : '<b>Müller Gerd</b> nach Windherz'}.`, ziel:npc(G.akt.wahl)} : {n:N, text:'Entscheide, welches Dorf das <b>Schutzmittel</b> zuerst bekommt.'};
  const L = lab(); if (L.slots.some(q => q.kind === 'exp' && q.med === 'schutzmittel')) return {n:N, text:'Das <b>Schutzmittel</b> entsteht im Labor. Das dauert ungefähr eine halbe Stunde.'};
  if (L.lvl < MED3.lvl) return {n:N, text:L.slots.some(q => q.kind === 'up') ? `Dein Labor wird auf Stufe ${L.lvl + 1} ausgebaut.` : `Baue dein <b>Labor</b> auf Stufe ${MED3.lvl} aus (Knopf „Labor“ oder Taste L).`};
  const vor = ['linderung', 'weckmittel'].find(k => !L.done[k]); if (vor) return {n:N, text:`Stelle im <b>Labor</b> zuerst ${vor === 'linderung' ? 'die Linderung' : 'das Weckmittel'} her. Darauf baut das Schutzmittel auf.`};
  return {n:N, text:`Untersuche Proben und stelle im <b>Labor</b> das Schutzmittel her: Schutz ${MED3.need.schutz}, Klar ${MED3.need.klar}, Wach ${MED3.need.wach} und ${MED3.gold} Gold. Schutz steckt in Panzern, Leder und Fell.`};
}
// ---------- Akt 4
const MED4 = MEDS.find(m => m.id === 'heilmittel');
function aktTick4(){
  const A = G.akt, P = player.pos;
  if (akt4(0) && (mode === 'dun' && dun.cave === SCHIFF || mode === 'over' && Math.hypot(P.x - SCHIFF.x, P.z - SCHIFF.z) < 26)){ if (mode === 'dun') return aktWeiter(); aktRede('Du', 'Port Vesper', ['Ein Schiff, und weit und breit kein Meer. Es steht auf Holzblöcken in einem Trockendock, als wollte es jeden Moment losfahren.', 'Am Bug steht <b>MORGENSTERN</b>. Unten am Rumpf ist eine Luke offen.'], () => { if (akt4(0)) aktWeiter(); }, 'Hineingehen'); }
  else if (akt4(3) && have('heilmittel')) aktWeiter();
}
function aktSchritt4(s, N){
  const Z = {x:SCHIFF.x, z:SCHIFF.z + 3.2};
  if (s === 0) return {n:N, text:`Folge Dr. Brandts Stimme nach <b>Port Vesper</b> und finde ihr Schiff (ab Level ${SCHIFF.lvl}).${lagerDa(LAGER.find(l => l.n === 'Port Vesper') || {}) ? '' : ' In der Stadt gibt es einen Platz für ein Lager.'}`, ziel:Z};
  if (s === 1) return {n:N, text:'Finde im <b>Forschungsschiff</b> Dr. Brandts Kabine. Sie liegt auf Deck 2.', ziel:Z};
  if (s === 2) return {n:N, text:`Im Laderaum (Deck ${SCHIFF.tief}) wächst etwas. Besiege den Wächter und hol die <b>erste Blüte</b>.`, ziel:Z};
  if (s === 4) return have('heilmittel') ? {n:N, text:'Bring das <b>Heilmittel</b> zu Jona in die Schlafhalle von Morgenrot.', ziel:HALLE, bett:true} : {n:N, text:'Du hast kein Heilmittel mehr. Stelle im <b>Labor</b> noch eine Dosis her.'};
  const L = lab(); if (L.slots.some(q => q.kind === 'exp' && q.med === 'heilmittel')) return {n:N, text:'Das <b>Heilmittel</b> entsteht im Labor. Das dauert ungefähr eine halbe Stunde. Nele wacht so lange bei Jona.'};
  if (L.lvl < MED4.lvl) return {n:N, text:L.slots.some(q => q.kind === 'up') ? `Dein Labor wird auf Stufe ${L.lvl + 1} ausgebaut.` : `Baue dein <b>Labor</b> auf Stufe ${MED4.lvl} aus, jetzt Stufe ${L.lvl} (Knopf „Labor“ oder Taste L).`};
  const vor = ['linderung', 'weckmittel', 'schutzmittel'].find(k => !L.done[k]); if (vor) return {n:N, text:`Stelle im <b>Labor</b> zuerst ${vor === 'linderung' ? 'die Linderung' : vor === 'weckmittel' ? 'das Weckmittel' : 'das Schutzmittel'} her. Darauf baut das Heilmittel auf.`};
  return {n:N, text:`Stelle im <b>Labor</b> das Heilmittel her: Wach ${MED4.need.wach}, Klar ${MED4.need.klar}, Stark ${MED4.need.stark}, Schutz ${MED4.need.schutz} und ${MED4.gold} Gold. Die Blüte hast du schon.`};
}
const KABINE = [
  ['Ein Foto', 'Eine Frau im Kittel, ein Mann, ein kleines Mädchen mit Zahnlücke. Auf der Rückseite steht: <i>„Für Mama. Damit du weißt, wie wir aussehen, wenn wir wach sind.“</i>'],
  ['3. Mai 2071', 'Meine Tochter ist wach und hat selbst Kinder. Sie lebt im Wald und schimpft, weil ich nicht nachkomme. Aber jemand muss hier die Pflanzen messen.'],
  ['Das letzte Rezept', 'Wach 14, Klar 12, Stark 10, Schutz 12. Damit wacht jeder auf, egal wie lange er schläft. Auf dem Papier.<br><br>Eine Zutat fehlt. Kein Tier hat sie und keine Pflanze. <b>Noch nicht.</b>'],
  ['Das Funkbuch', '„20 Uhr. Station Nord meldet sich zum ersten Mal seit Jahren. Sie sagen, sie wissen jetzt, woher es kommt. Sie sagen, es war nie …“<br><br>Danach steht nur noch: <i>Rauschen.</i>'],
  ['Die letzte Zeile', '„Die Pflanzen verändern sich. Sie lernen, mit uns zu leben. Vielleicht in hundert Jahren.“<br><br>Der Stuhl ist ordentlich an den Tisch geschoben. Dr. Brandts Mantel fehlt am Haken.'],
];
function aktKabine(){
  const A = G.akt, neu = A.n === 4 && A.schritt < 2; aktRede('Brandts Schreibtisch', 'Forschungsschiff Morgenstern', KABINE.map(([d, t]) => ['Brandts Schreibtisch', `<b>${d}</b><br>${t}`]).concat(neu ? [['Du', 'Das ist lange her. Durch die Ritzen im Boden kommt ein schwacher Geruch nach Blüten. Von unten, aus dem Laderaum.']] : []), () => { if (!neu || G.akt !== A || A.schritt > 1) return; A.schritt = 1; A.foto = 1; aktWeiter(); }, neu ? 'Nach unten gehen' : 'Zurücklegen');
}
function aktBluete(){
  const A = G.akt; if (!akt4(2)) return aktRede('Die Pflanze', 'Laderaum', [A.n > 4 || akt4(3) || akt4(4) ? 'Wo die Blüte war, sitzen schon drei neue Knospen. Die Pflanze lebt weiter.' : 'Eine Pflanze mit einer einzigen hellen Blüte wächst durch den Schiffsboden. So eine hast du noch nie gesehen. In Brandts Kabine weiter oben steht vielleicht mehr darüber.'], null, 'Weggehen');
  aktRede('Die erste Blüte', 'Laderaum', ['Alle Blüten da draußen sind violett. Diese hier ist hell, nur ihr Herz hat noch die alte Farbe. Du wartest darauf, müde zu werden. Nichts passiert.', 'Achtzig Jahre hat sie gebraucht. Dr. Brandt hatte recht, sie war nur zu früh dran.', ['Funker Emil', 'Hörst du mich? Nele ist nach Morgenrot gefahren. Mira hat geschrieben, dass Jona sehr schwach geworden ist. Beeil dich bitte.'], ['Funker Emil', 'Alle Dörfer und Städte haben Gold zusammengelegt, für dein Labor. Der Bote ist schon unterwegs.']], () => { if (!akt4(2)) return; if (!have('bluete')) addItem('bluete', 1, true); if (dun && dun.bluete) dun.bluete.visible = false; G.gold += 6000; sys('Dörfer und Städte geben dir 6000 Gold für das Labor.'); aktWeiter(); }, 'Die Blüte mitnehmen');
}
// Nach dem Finale: eine Dosis Heilmittel je Dorf, beim ersten Ansprechpartner. 1 = kann jetzt abgegeben werden
const geheiltZahl = () => Object.keys(G.geheilt || {}).length;
function heilFuer(n){ return G.akt && G.akt.n > 4 && n.t && n.id === n.t.id + '_0' && TOWNS.includes(n.t) && !(G.geheilt || {})[n.t.id] ? have('heilmittel') ? 1 : 2 : 0; }
const HEIL_DANK = {gruenau:'Wir sind von Bett zu Bett gegangen, Adda, Korbin und ich. Beim letzten musste ich mich hinsetzen. Die Halle ist leer.', birkenfeld:'Hedda hat gefragt, warum ich so alt geworden bin. Dann hat sie gelacht. Dieses Lachen!'};
const HEIL_ALLG = ['Meine Mutter hat die Augen geöffnet und gefragt, wer den Tisch so hässlich gestrichen hat. Das war ich. Ich habe geweint.', 'Elf Leute. Elf Stühle, die wieder gebraucht werden. Wir müssen anbauen!', 'Sie sitzen alle am Brunnen in der Sonne und wollen gar nicht mehr hinein.', 'Der alte Schreiner ist wach und sucht seit einer Stunde sein Werkzeug. Keiner traut sich, es ihm zu sagen.'];
function aktHeil(npc){
  const t = npc.t; aktRede(npc.name, t.name, ['Ist es das? Wirklich das Heilmittel?', ['Du', 'Ein Tropfen für jeden Schläfer. Ihr wartet zusammen, bis es hell wird.'], HEIL_DANK[t.id] || HEIL_ALLG[TOWNS.indexOf(t) % HEIL_ALLG.length]], () => {
    if (heilFuer(npc) !== 1) return; takeItems({heilmittel:1}); G.geheilt = G.geheilt || {}; G.geheilt[t.id] = 1; const z = geheiltZahl(); if (t.id === 'gruenau') halleLeeren(); G.gold += 3500; addXp(3000); sfx('level'); sys(`${t.name} ist wach! (+3500 Gold)`);
    const s = SIEDLER.find(q => q.ab === z); if (s) sys(z === 2 ? 'In Lunavelle brennt wieder Licht. Die erste Siedlerin ist eingezogen.' : `${s.name} ist nach Lunavelle gezogen.`); if (z === 4) sys('In Windherz ist ein Kind geboren. Es schläft, und niemand hat Angst.'); if (z === TOWNS.length) setTimeout(() => sys('Alle Dörfer und Städte sind wach. Zum ersten Mal seit achtzig Jahren.'), 1500);
    updateMarks(); saveGame(false); }, 'Guten Morgen'); }
// Die übrigen Schläfer von Morgenrot wachen auf, einige helfen gleich im Labor
function halleLeeren(){ const L = lab(); while (L.sleepers > 0 && L.staff.length < labCap()){ const used = L.staff.map(s => s.name), name = RS_NAMES.find(n => !used.includes(n)); if (!name) break; L.sleepers--; L.staff.push({name, skill:Object.keys(RS_SKILL)[L.staff.length % 3], st:1, job:'labor', col:L.staff.length}); } L.sleepers = 0; }
function aktJonaWach(npc){ const z = geheiltZahl(); if (nelePaar() && !G.nele.jona){ G.nele.jona = 1; return aktRede('Jona', npc.t.name, ['Nele hat mir alles erzählt. Also, fast alles. Bei der Hälfte ist sie rot geworden und hat vom Ofen geredet.', 'Drei Wochen und noch viel länger habe ich geschlafen, und du findest in der Zeit ein Mittel, eine Blüte und eine Frau. Nächstes Mal bleibe ich wach.'], null, 'Sehr witzig'); } if (G.nele && !G.nele.paar && !G.nele.freund && G.nele.h >= NELE_NAH && !G.nele.wink){ G.nele.wink = 1; return aktRede('Jona', npc.t.name, ['Sag mal. Nele sitzt jeden Abend in Windherz am Brunnen und schaut auf die Straße. Und zwar nicht wegen der Straße.', 'Ich sage ja nichts. Ich sage nur: abends, am Brunnen.'], null, 'Schon verstanden'); } aktRede('Jona', npc.t.name, z >= TOWNS.length ? ['Alle Dörfer und Städte. Weißt du noch, wie du gesagt hast: Ich finde etwas? Ich habe es gehört. Ganz weit weg.', 'Morgen will ich nach Lunavelle und mir ein Haus aussuchen. Eins mit Fenster nach Osten.'] : z > 1 ? ['Ich übe Treppen. Heute drei Stufen, morgen die ganze Mühle.', 'Wenke und die anderen räumen in Lunavelle auf. Sie haben einen Apfelbaum gefunden, mitten auf der Kreuzung.'] : ['Meine Beine sind wie Pudding. Aber ich stehe. Siehst du? Ich stehe.', 'Da war dieses Feld, voller violetter Blüten. Am Ende war eine helle dabei. Danach war ich wach.', 'Die anderen träumen noch davon. Hol sie auch zurück, ja?'], null, 'Bis später'); }
function aktSiedler(n){ const i = SIEDLER.indexOf(n); aktRede(n.name, 'Lunavelle', [['Ich komme aus den Dörfern im Süden. Meine Schwester zieht nach, sobald das Dach dicht ist. Behauptet sie.', 'Im dritten Stock steht noch Geschirr auf dem Tisch. Ich habe es abgewaschen und stehen lassen. Es gehört ja jemandem.'], ['Zwei Dächer sind dicht, das dritte ist in Arbeit. Holz gibt es genug, es wächst ja durch die Häuser.'], ['Ich nähe Vorhänge. Alle lachen darüber. Aber wer Vorhänge hat, der bleibt.', 'Und du? Es ist noch ein Haus frei.']][i], null, 'Viel Glück'); }
// Laden: neue Felder anlegen. Alte Spielstände steigen passend zu ihrem Level ein
function aktLaden(saved){
  if (!saved){ const l = G.level || 1; G.akt = l < 8 ? {n:1, schritt:G.done.gruenau_0_0 || l >= 3 ? 1 : 0, wahl:null} : {n:2, schritt:l < 16 ? 0 : 2, wahl:null, alt:1}; setTimeout(() => sys(l < 8 ? 'Neu: Die Geschichte beginnt. Sprich mit Dorfälteste Mira in Morgenrot.' : 'Neu: Akt 2 der Geschichte. Akt 1 kannst du im Questbuch nachholen (Status → Quests).'), 5200); }
  else if (saved.alt && saved.n === 2 && saved.schritt === 0 && (G.level || 1) >= 16) saved.schritt = 2;   // Version 82 bis 85 kannte nur den Anfang von Akt 2
  if (discovered.towns.gruenau) G.film.ankunft = 1;
  const L = G.lab; if (!L) return; for (const s of L.staff || []) if (s.name === 'Nele' && !L.staff.some(q => q.name === 'Nora')) s.name = 'Nora';   // Nele gehört jetzt zur Geschichte
  for (const s of L.slots || []){ if (s.kind === 'up' && LAB_UP[s.to]) s.end = Math.min(s.end, s.start + LAB_UP[s.to].dur); if (s.kind === 'exp' && !(L.done || {})[s.med]){ s.ok = true; s.ch = 100; s.end = Math.min(s.end, s.start + MED_ERST[s.med]); } }
}

// ============================================================ Die Schlafhalle von innen
let halleCache = null;
function halleBetten(){   // Betten und Schläfer einmal bauen und wiederverwenden
  const n = Math.max(0, Math.min(5, lab().sleepers)), da = G.akt.n > 1 ? !G.akt.alt : G.akt.schritt > 1, nl = neleWeg() && !G.akt.wach, jw = G.akt.n > 4, sig = [n, G.akt.n, da, nl].join(); if (halleCache && halleCache.sig === sig) return halleCache;
  if (halleCache){ for (const f of halleCache.figs){ f.parent && f.parent.remove(f); freeFig(f); } halleCache.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  const g = new THREE.Group(), figs = [], L = c => new THREE.MeshLambertMaterial({color:c}), wool = [L(0x526b52), L(0x6d6256), L(0x5a6670)], decken = [];
  const jd = schlafBett(g, 0, -4.2, wool[0], jw); if (!jw) schlafLieg(g, figs, 0, -4.2, jonaLook(G.akt.n), 0.28); if (!jw) decken.push([jd, G.akt.n > 1 || G.akt.schritt > 3 ? 1.25 : 3.2]);
  HALLE_BETT.forEach(([x, z], i) => { const m = schlafBett(g, x, z, wool[(i + 1) % 3], i >= n && !(i === 5 && nl)); if (i === 5) g.userData.neleDecke = m; if (i < n){ schlafLieg(g, figs, x, z, SCHLAEFER[i], -0.1); decken.push([m, 1.3 + i*0.13]); } });
  { const [x, z] = HALLE_BETT[5]; if (nl){ schlafLieg(g, figs, x, z, NELE_LOOK, 0.12); decken.push([g.userData.neleDecke, 1.4]); } }
  if (!jw) schalLegen(g, 0, -3.5);   // Jonas Schal liegt immer hier bei ihr, nie in der Hütte
  return halleCache = {sig, g, figs, decken};
}
const A2wach = () => !!G.akt.wach;
const HALLE_BETT = [[-2.7, -4.2], [2.7, -4.2], [-5.4, -4.2], [5.4, -4.2], [-5.4, 1.0], [5.4, 1.0], [-2.9, 1.0]];
function buildSchlaf(){
  const W = 14, D = 12; room(W, D, plankTex, logWand(), true); const H = halleBetten(); intGroup.add(H.g); inside.decken = H.decken;
  const ob = (x, z, hw, hd) => inside.obs.push({x, z, r:0, box:true, hw, hd, c:1, s:0}); ob(0, -4.2, 0.55, 1.1); for (const [x, z] of HALLE_BETT) ob(x, z, 0.55, 1.1);
  for (const x of [-4.1, 4.1]) ib(new THREE.BoxGeometry(0.16, 2.8, 0.16), 0x4a3626, x, 1.4, -1.6);
  // Läufer, Ofen, Regal mit Tüchern und Krügen, Schalen mit Kräutern
  ib(new THREE.BoxGeometry(1.8, 0.03, 8.6), 0x526b52, 0, 0.02, 1.3); ib(new THREE.BoxGeometry(1.5, 0.035, 8.3), 0x6b8068, 0, 0.022, 1.3);
  ib(cyl(0.5, 0.55, 1.3, 12), 0x3a3d40, 6.2, 0.65, -1.5); ib(cyl(0.12, 0.12, 1.5, 8), 0x3a3d40, 6.2, 2.0, -1.5); const gl = ib(new THREE.BoxGeometry(0.05, 0.28, 0.42), 0, 5.66, 0.5, -1.5, 0, new THREE.MeshBasicMaterial({color:0xff8a2a})); inside.fx.push(gl); ob(6.2, -1.5, 0.55, 0.55); ib(cyl(0.22, 0.18, 0.26, 12), 0x54585c, 6.2, 1.43, -1.5);
  ib(new THREE.BoxGeometry(0.4, 1.9, 2.4), 0x5a3a1e, -6.7, 0.95, -1.6); for (let i = 0; i < 9; i++) ib(i % 3 ? new THREE.BoxGeometry(0.34, 0.14 + (i % 2)*0.08, 0.5) : cyl(0.1, 0.12, 0.26, 8), [0xd8d0b9, 0x87977b, 0xb9ad94][i % 3], -6.52, 0.72 + Math.floor(i/3)*0.56, -2.35 + (i % 3)*0.75); ob(-6.7, -1.6, 0.3, 1.2);
  const kerze = (x, z) => { ib(new THREE.BoxGeometry(0.42, 0.62, 0.42), 0x6a4a30, x, 0.31, z); ib(cyl(0.035, 0.04, 0.16, 10), 0xefe4c4, x, 0.7, z); const f = ib(sph(0.03, 8, 6), 0, x, 0.83, z, 0, new THREE.MeshBasicMaterial({color:0xffd27a})); inside.fx.push(f); ob(x, z, 0.24, 0.24); };
  kerze(0.95, -4.95); kerze(-3.65, -4.95); kerze(4.45, 0.3);
  for (const [x, z, c, i] of [[0, -4.6, 0xffb060, 1.25], [-4.4, 0.6, 0xffc890, 0.55], [4.6, 0.6, 0xffc890, 0.55]]){ const l = new THREE.PointLight(c, i, 11); l.position.set(x, 2.1, z); intGroup.add(l); }
  // Pflegerin am Nachbarbett, Pfleger am Ofen; Mira kommt beim ersten Besuch nach
  ib(new THREE.BoxGeometry(0.42, 0.5, 0.42), 0x7a5638, -1.62, 0.25, -4.4); const ada = intPerson(-1.62, -4.4, 0x87977b, Math.PI/2, true, 'pfleg'), ko = intPerson(4.9, -1.2, 0x526b52, -Math.PI/2 + 0.01, false, 'pfleger'); ob(-1.62, -4.4, 0.3, 0.3); ob(4.9, -1.2, 0.3, 0.3);
  { const b = ib(cyl(0.12, 0.07, 0.09, 12), 0x8a5a33, -1.98, 0.98, -4.42); b.castShadow = false; ib(cyl(0.1, 0.1, 0.012, 12), 0xc89a4a, -1.98, 1.02, -4.42); }
  if (akt1(1)){ intPerson(1.5, -2.6, 0x7a4a6a, Math.atan2(-1.5, -1.4) + Math.PI, false, 'mira'); ob(1.5, -2.6, 0.3, 0.3); }
  if (neleWacht()){ ib(new THREE.BoxGeometry(0.4, 0.46, 0.4), 0x7a5638, 1.25, 0.23, -3.3); intPerson(1.25, -3.3, 0xc8a45a, -Math.PI/2, true, 'nele'); ob(1.25, -3.3, 0.3, 0.3); inside.spots.push({x:1.9, z:-2.4, label:'Mit Nele reden', fn:() => aktRede('Nele', 'Schlafhalle', ['Pscht. Ich zähle mit. Zwischen zwei Atemzügen kann man jetzt bis neun zählen.', have('heilmittel') ? 'Ist es das? Dann komm. Komm schnell.' : 'Du hast mich zurückgeholt, also bleibe ich, bis du fertig bist. So ist das. Geh, mach dein Mittel.'], null, 'Danke, Nele')}); }
  if (neleWeg()){ const [x, z] = HALLE_BETT[5]; if (A2wach()){ intPerson(x - 1.0, z + 0.2, 0xc8a45a, Math.PI/2, false, 'nele'); ob(x - 1.0, z + 0.2, 0.3, 0.3); }
    inside.spots.push({x:x - 1.6, z:z + 0.4, label:A2wach() ? 'Mit Nele reden' : 'Zu Nele setzen', fn:() => A2wach() ? aktRede('Nele', 'Schlafhalle', ['Ich darf noch nicht weg, sagt Adda. Dabei habe ich genug geschlafen.'], null, 'Ruh dich aus') : aktRede('Nele', 'Schlafhalle', ['Mehl klebt noch an ihrem Ärmel. Sie sieht aus, als würde sie gleich etwas Freches sagen.', 'Du denkst an ihre Worte: „Wenn ihr es findet, weckt mich als Erste.“'], null, 'Aufstehen')}); }
  inside.spots.push({x:0, z:-2.5, label:G.akt.n > 4 ? 'Jonas leeres Bett' : 'Zu Jona setzen', fn:aktJona}, {x:-1.7, z:-2.7, label:'Mit Pflegerin Adda reden', fn:() => aktRede('Pflegerin Adda', 'Schlafhalle', [G.akt.n > 4 ? (G.geheilt || {}).gruenau ? 'Leere Betten. Ich weiß gar nicht, wohin mit meinen Händen. Korbin sagt, wir sollten ein Gasthaus aufmachen.' : 'Jona war heute schon zweimal hier und hat mit den Schläfern geredet. Über Suppe. Bring uns noch eine Dosis, ja?' : neleWacht() ? 'Jona schluckt kaum noch. Nele lässt sich nicht ablösen. Ich habe ihr eine Decke gebracht, mehr lässt sie nicht zu.' : G.akt.n > 1 || G.akt.schritt > 3 ? 'Seit der Linderung ist es hier nachts still. Kein Keuchen mehr. Du weißt nicht, was das für uns bedeutet.' : 'Ein Löffel Brühe, warten, bis geschluckt wird, noch ein Löffel. Alle zwei Stunden, bei jedem. Trotzdem werden sie jede Woche ein bisschen dünner.'], null, 'Danke, Adda')},
    {x:4.2, z:-0.6, label:'Mit Pfleger Korbin reden', fn:() => aktRede('Pfleger Korbin', 'Schlafhalle', [lab().sleepers > 0 ? `${lab().sleepers === 1 ? 'Eine Person liegt' : lab().sleepers + ' Leute liegen'} hier${G.akt.n > 4 ? '' : ' außer Jona'}. Ich drehe sie jeden Morgen um und rede dabei mit ihnen. Mira sagt, das schadet nicht.` : 'Die anderen Betten sind leer. Du hast sie geweckt. Ich habe trotzdem alle frisch bezogen, man weiß ja nie.'], null, 'Bis später')},
    {x:0, z:D/2 - 0.6, label:'Schlafhalle verlassen', fn:() => leaveBuilding()});
  inside.start = [0, D/2 - 1.6];
}
function aktJona(){
  const A = G.akt;
  if (A.n > 4) return aktRede('Jonas Bett', 'Schlafhalle', ['Die Decke ist zurückgeschlagen, das Kissen noch eingedrückt. Den roten Schal hat Jona mitgenommen.'], null, 'Aufstehen');
  if (akt4(4) && have('heilmittel')) return playFilm('morgen', () => { if (!akt4(4)) return; takeItems({heilmittel:1}); aktWeiter(); halleNeu(); aktRede('Jona', 'Schlafhalle', ['Du siehst schrecklich aus. Wie lange hast du nicht geschlafen?', ['Nele', 'Das fragst ausgerechnet du? … Hallo. Ich bin Nele. Ich habe dir tagelang von Brot erzählt.'], 'Dann kenne ich dich schon. Du hast eine Brezel verbrannt.', ['Dorfälteste Mira', 'Draußen stehen alle vor der Tür. Siebzehn Kinder und das halbe Dorf. Lass sie noch einen Moment warten.'], ['Dorfälteste Mira', 'In den Dörfern schlafen noch viele. Du kannst jetzt mehr davon herstellen. Aber heute … heute geh nach Hause und schlaf dich aus.']], () => sys('Du hast die Geschichte von Somnis geschafft. Das Spiel geht frei weiter: Bring das Heilmittel in alle Dörfer und Städte.'), 'Guten Morgen, Jona'); });
  if (akt1(1)){ A.mira = 1; return playFilm('schlafhalle', () => aktRede('Dorfälteste Mira', 'Schlafhalle', ['Früher dachten wir, man müsste nur warten. Heute weiß ich: Die Brühe reicht nicht für immer. Aber wir sind nicht hilflos.', 'In den Tieren und Pflanzen da draußen steckt etwas, das der Krankheit widersteht. Sammle Proben und untersuche sie im <b>Labor</b>.', 'Drei verschiedene genügen für den Anfang. Nimm vor allem, was wach, klar und stark macht: <b>Glimmsäcke</b>, <b>Wolkenstelzer</b> und <b>Orgelrücken</b>.'], () => { aktWeiter(); halleNeu(); if (!filmSeen('somniden')) playFilm('somniden'); }, 'Ich fange an')); }
  if (akt1(3) && have('linderung')) return playFilm('atemzug', () => { takeItems({linderung:1}); aktWeiter(); halleNeu(); aktRede('Dorfälteste Mira', 'Schlafhalle', ['Hörst du das? Nein? Genau. So ruhig war es hier noch nie.', 'Eine Dosis ist noch übrig. In <b>Windherz</b> schläft die Frau von Müller Gerd. Bringst du sie ihm?'], null, 'Ich mache mich auf den Weg'); });
  if (!filmSeen('schlafhalle')) return playFilm('schlafhalle', () => { if (akt2(4) && have('weckmittel')) aktJona(); });
  if (akt2(4) && have('weckmittel')) return playFilm('erwachen', () => { takeItems({weckmittel:1}); A.wach = 1; halleNeu(); aktRede('Nele', 'Schlafhalle', ['Eine ganze Nacht und einen Tag? Dann ist das Brot im Ofen wohl hin.', 'Es war nicht dunkel. Da war ein Feld, so weit man sehen kann, voller violetter Blüten. Ich wollte gar nicht weg.', ['Dorfälteste Mira', 'Du hast jemanden zurückgeholt. Das hat seit achtzig Jahren niemand geschafft.'], ['Dorfälteste Mira', 'Aber Jona schläft schon zu lange, dafür reicht das Mittel nicht. Es muss ein stärkeres geben.'], 'Mein Urgroßvater in Stillwasser hat früher von einer Ärztin im Radio erzählt. Ich dachte immer, das wäre ein Märchen.'], () => { if (akt2(4)) aktWeiter(); }, 'Ich gebe nicht auf'); });
  const ruhig = A.n > 1 || A.schritt > 3;
  aktRede('Jona', 'Schlafhalle', [neleWacht() ? 'Jonas Gesicht ist schmal geworden. Ihr Atem kommt langsam, mit langen Pausen. Nele hält ihre andere Hand und sagt nichts.' : ruhig ? 'Jona atmet ruhig und gleichmäßig. Ihre Hand ist warm. Du erzählst von unterwegs, bis die Kerze ein Stück kürzer ist.' : 'Jonas Atem geht flach und schnell. Du ziehst die Decke höher. „Ich finde etwas“, sagst du. „Versprochen.“'], null, 'Aufstehen');
}
function halleNeu(){ if (!inside || inside.kind !== 'schlaf') return; const p = player.pos.clone(), f = player.face.clone(); buildInteriorFloor(1); player.pos.copy(p); player.face.copy(f); }
function halleTick(){ if (mode === 'int' && inside && inside.decken) for (const [m, v] of inside.decken) m.scale.z = 1 + Math.sin(worldT*v + m.position.x)*(v > 2 ? 0.016 : 0.035); }

// ---------- Die Hütte: Jonas leeres Bett
function jonasBett(){
  const x = -3.6, z = 0.9, leer = G.akt.n > 1 ? !G.akt.alt : G.akt.schritt > 1; ib(new THREE.BoxGeometry(2.0, 0.5, 1.2), 0x6a4426, x, 0.25, z); ib(new THREE.BoxGeometry(1.8, 0.16, 1.1), 0x87977b, x + 0.1, 0.55, z); ib(new THREE.BoxGeometry(0.5, 0.18, 0.9), 0xe8e0cc, x - 0.65, 0.62, z);
  inside.obs.push({x, z, r:0, box:true, hw:1.1, hd:0.7, c:1, s:0});
  inside.spots.push({x:x + 1.5, z:z + 0.4, label:G.akt.n > 4 ? 'Jonas Bett' : 'Jonas leeres Bett', fn:() => aktRede('Jonas Bett', 'Deine Hütte', [G.akt.n > 4 ? 'Das Kissen ist zerdrückt, Krümel liegen auf der Decke. Jona wohnt wieder hier.' : leer ? 'Das Bett ist gemacht. Jona liegt in der Schlafhalle, ihren roten Schal hat sie bei sich.' : 'Das Bett ist kalt. An dem Abend hatte Jona nur gesagt: „Ich lege mich kurz hin.“ Das war vor drei Wochen. Seitdem liegt sie in der Schlafhalle.'], null, 'Weiter')});
}
