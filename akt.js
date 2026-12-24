// ============================================================ Geschichte: Akt 1 in Morgenrot, die begehbare Schlafhalle, Jona, Nele und das Notizbuch
// G.akt = {n:Akt, schritt:Aufgabe im Akt, wahl:Entscheidung in Akt 3}. mira = Mira hat vom Weg erzählt, zu = Hinweis für diesen Schritt ausgeblendet
ITEMS.notizbuch = {n:'Dr. Brandts Notizbuch', d:'Das Buch einer Ärztin aus dem Jahr 2050. Öffne es, um darin zu lesen.', c:'#7a4a3a', p:0, use:'buch', fest:true};
const AKT1 = ['Erste Schritte', 'Die Schlafhalle', 'Was in ihnen steckt', 'Der erste Atemzug', 'Windherz', 'Das Notizbuch'];
const AKT1_LOHN = [null, {xp:40}, {xp:60, gold:80}, {xp:120}, {xp:150, gold:60}, {xp:250, gold:120}];
const aktNpc = (stadt, i = 0) => interact.find(n => n.type === 'npc' && n.id === `${stadt}_${i}`);
const HALLE = interact.find(n => n.type === 'enter' && n.kind === 'schlaf');
const akt1 = s => G.akt && G.akt.n === 1 && G.akt.schritt === s;
const LIND = MEDS.find(m => m.id === 'linderung');
const QUELLE = {wach:['sonnensau', 'Glimmkerne von <b>Glimmsäcken</b>'], klar:['schaf', 'Wolkenflaum von <b>Wolkenstelzern</b>'], stark:['kuh', 'rohes Fleisch von <b>Orgelrücken</b>']};
// Was für die Linderung im Rucksack noch fehlt
function aktFehlt(){ const o = {}; for (const [k, n] of Object.entries(G.items)){ const p = n > 0 && sampleProps(k); if (p) for (const w in p) o[w] = (o[w] || 0) + p[w]*n; } return Object.keys(LIND.need).filter(w => (o[w] || 0) < LIND.need[w]); }
const aktProben = () => Math.min(3, Object.keys(lab().known).length);

// ---------- Nele steht in Windherz am Dorfplatz, nicht weit von Müller Gerd
{ const t = townById('birkenfeld'), gerd = aktNpc('birkenfeld'), frei = t.npcSpots.filter(p => Math.hypot(p[0] - gerd.x, p[1] - gerd.z) > 2).sort((a, b) => Math.hypot(a[0] - gerd.x, a[1] - gerd.z) - Math.hypot(b[0] - gerd.x, b[1] - gerd.z))[0], [x, z] = frei;
  const g = person(x, z, 0xc8a45a, null, 'nele'); g.rotation.y = Math.atan2(t.x - x, t.z - z) + Math.PI; interact.push({type:'npc', id:'birkenfeld_nele', name:'Nele', x, z, t, story:true, mark:questMark(x, z)}); }

// ---------- Gespräche: Seiten nacheinander, erst am Ende geht die Geschichte weiter
function aktRede(wer, ort, seiten, ende, schluss = 'Gut'){
  let i = 0; const zeig = () => { const last = i === seiten.length - 1, q = seiten[i], [name, text] = Array.isArray(q) ? q : [wer, q];
    openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc;
    talkEl.innerHTML = `<div class="who">${esc(name)} <span class="dim">· ${esc(ort)}</span></div><p>${text}</p><div class="menu row"><button class="btn" data-akt>${last ? schluss : 'Weiter'}</button></div>`;
    talkEl.querySelector('[data-akt]').onclick = e => { e.stopPropagation(); if (!last){ i++; zeig(); return; } closeOverlay(); if (ende) ende(); }; };
  sfx('talk'); zeig();
}
function aktWeiter(){
  const A = G.akt, l = A.n === 1 && AKT1_LOHN[A.schritt], alt = AKT1[A.schritt]; A.schritt++; delete A.zu;
  if (l){ if (l.gold) G.gold += l.gold; sys(`Geschichte: »${alt}« geschafft${l.gold ? ` (+${l.gold} Gold)` : ''}`); sfx('quest'); }
  if (A.n === 1 && A.schritt >= AKT1.length){ A.n = 2; A.schritt = 0; }
  if (l) addXp(l.xp); aktStart(); updateMarks(); tutT = 0; saveGame(false);
}
// Beim Beginn eines Schritts: wer die Linderung schon erforscht hat, braucht dafür nicht noch einmal ins Labor
function aktStart(){
  if (akt1(3) && lab().done.linderung && have('linderung') < 2){ addItem('linderung', 2 - have('linderung'), true); sys('Du hast die Linderung schon erforscht. Mira gibt dir zwei Dosen davon.'); }
}
function aktRedet(npc){
  const A = G.akt; if (!A) return false;
  if (npc.id === 'gruenau_0' && akt1(1) && !A.mira){
    aktRede(npc.name, npc.t.name, ['Du hast gute Arbeit geleistet. Setz dich einen Moment. Es geht um Jona.', 'Drei Wochen schläft dein Geschwister jetzt. Wir haben Jona in die <b>Schlafhalle</b> gebracht, zu den anderen. Dort ist es warm, und es ist immer jemand da.', 'Die Halle war früher eine Scheune. Du erkennst sie am Schild mit dem Bett. Geh ruhig vor, ich komme nach.'], () => { A.mira = 1; updateMarks(); tutT = 0; saveGame(false); }, 'Ich gehe zu Jona'); return true; }
  if (npc.id === 'birkenfeld_0' && akt1(4)){
    if (!have('linderung')){ aktRede(npc.name, npc.t.name, ['Mira hat geschrieben, dass ihr ein Mittel habt. Meine Frau Hedda schläft oben in der Kammer, und ihr Atem wird jeden Tag flacher.', 'Du hast keine Linderung dabei? Dann bitte ich dich: Stell noch eine Dosis her und komm wieder.'], null, 'Ich komme wieder'); return true; }
    aktRede(npc.name, npc.t.name, ['Mira hat geschrieben, dass ihr ein Mittel habt. Meine Frau Hedda schläft oben in der Kammer, seit dem Winter.', ['Du', 'Du gibst Gerd die Linderung. Er verschwindet im Haus. Nach einer Weile knarrt die Treppe.'], 'Sie atmet ruhig. Zum ersten Mal habe ich sie nicht zählen müssen, die Atemzüge. Danke.', 'Rede noch mit <b>Nele</b>, drüben am Brunnen. Sie hat keinen roten Schimmer in den Augen. Und trotzdem lacht hier keiner so viel wie sie.'], () => { if (!have('linderung')) return; takeItems({linderung:1}); A.gerd = 1; aktGerd(); }, 'Ich suche Nele'); return true; }
  if (npc.id === 'birkenfeld_nele'){
    if (akt1(4) && !A.gerd){ aktRede('Nele', npc.t.name, ['Du kommst aus Morgenrot, das sieht man an den Stiefeln. Gerd wartet auf dich. Er tut so, als würde er Mehl sieben.'], null, 'Bis gleich'); return true; }
    if (akt1(4)){ aktRede('Nele', npc.t.name, ['Du schaust mir in die Augen. Das machen alle. Nein, da ist kein Rot. Ich kann morgen einschlafen oder in vierzig Jahren.', 'Früher hatte ich Angst davor. Dann habe ich gemerkt, dass ich die Tage zähle statt sie zu haben. Seitdem backe ich lieber.', 'Du suchst ein Mittel, stimmt’s? Dann geh nach <b>Glimmermoor</b> zur Försterin Ilka. Ihre Großmutter war Ärztin, als alles anfing. Ilka hat noch ein Buch von ihr.', 'Und wenn ihr es findet, weckt mich als Erste. Ich will nichts verpassen.'], aktWeiter, 'Versprochen'); return true; }
    aktRede('Nele', npc.t.name, [G.akt.n > 1 || G.akt.schritt > 4 ? 'Na, hast du schon die Welt gerettet? Nein? Dann iss wenigstens ein Stück Brot.' : 'Hallo! Dich kenne ich noch nicht. Ich bin Nele. Wenn du Hunger hast, folge einfach dem Geruch.'], null, 'Bis bald'); return true; }
  if (npc.id === 'moorhain_0' && akt1(5)){
    aktRede(npc.name, npc.t.name, ['Nele schickt dich? Dann geht es um das Buch.', 'Meine Großmutter hieß wie ich, <b>Dr. Ilka Brandt</b>. Sie trug das Gen. Als in ihrem Krankenhaus alle Kollegen schliefen, hat sie allein weitergemacht, viele Jahre lang.', 'Ich kann Spuren lesen und Bäume zählen. Aber ihre Formeln verstehe ich nicht. Ich habe das Buch nur trocken gehalten.', 'Nimm es mit. Und lies die letzte Seite. Dort steht ein Ort, an den ich mich nie getraut habe.'], () => { if (!have('notizbuch')) addItem('notizbuch', 1, true); notizbuchLesen(aktWeiter); }, 'Das Buch öffnen'); return true; }
  return false;
}
function aktGerd(){ updateMarks(); tutT = 0; saveGame(false); }
// Gelbes Ausrufezeichen über den Figuren der Geschichte
function aktMarke(n){ const A = G.akt; if (!A || A.n !== 1) return false; return n.id === 'gruenau_0' ? A.schritt === 1 && !A.mira : n.id === 'birkenfeld_0' ? A.schritt === 4 && !A.gerd : n.id === 'birkenfeld_nele' ? A.schritt === 4 && !!A.gerd : n.id === 'moorhain_0' ? A.schritt === 5 : false; }

// ---------- Das Notizbuch
const NOTIZEN = [
  ['11. März 2050', 'Klinik Kronfall, Nachtdienst. Ein Mann, 34, schläft seit gestern Abend. Er lässt sich nicht wecken. Kein Fieber, keine Verletzung. An seinem Ärmel klebt violetter Blütenstaub. Ich habe es nicht gemeldet. Es war ein ruhiger Dienst.'],
  ['29. März 2050', 'Heute hat niemand mehr den Dienst übernommen. Professor Lindt schläft im Pausenraum, die Schwestern auf den Gängen. Ich habe sie zugedeckt. Seit sechzig Stunden bin ich wach und nicht müde. Warum ich?'],
  ['2. Juni 2050', 'In meinen Augen ist ein roter Rand. Bei dem Jungen am Funkgerät auch. Ich glaube, es liegt im Blut. Wer dieses Gen hat, schläft nicht ein. Alle anderen altern weiter, langsamer als wir, und trinken, wenn man ihnen etwas auf die Zunge gibt.'],
  ['Letzte Seite', 'Ich nehme die Proben mit. Meine Aufzeichnungen bleiben im <b>Bunker unter Kronfall</b>, dort ist es trocken. Wer das hier liest, ist wach. Das ist schon die halbe Arbeit.<br><br><i>Dr. Ilka Brandt</i>'],
];
function notizbuchLesen(ende){ aktRede('Dr. Brandts Notizbuch', 'Kronfall, 2050', NOTIZEN.map(([d, t]) => ['Dr. Brandts Notizbuch', `<b>${d}</b><br>${t}`]), () => { if (G.akt && !G.akt.buch){ G.akt.buch = 1; sys('Der 11. März? Der erste bekannte Fall war am 14. März in Soltara, drei Tage später …'); } if (ende) ende(); }, 'Buch schließen'); }

// ---------- Ziele: Hinweis oben (tut), Punkt auf der Karte, Pfeil auf der kleinen Karte
function aktSchritt(){   // {n:Name, text, ziel:{x,z}} des laufenden Schritts oder null
  const A = G.akt; if (!A || A.n !== 1) return null; const s = A.schritt, N = AKT1[s], npc = (id, i) => { const n = aktNpc(id, i); return n && {x:n.x, z:n.z, t:n.t}; };
  if (s === 0) return {n:N, text:'Hilf <b>Dorfälteste Mira</b> und besiege 3 Schleimlinge.', ziel:npc('gruenau')};
  if (s === 1) return A.mira ? {n:N, text:'Besuche <b>Jona</b> in der Schlafhalle von Morgenrot (Schild mit dem Bett).', ziel:HALLE, bett:true} : {n:N, text:'Sprich mit <b>Dorfälteste Mira</b> am Brunnen. Es geht um Jona.', ziel:npc('gruenau')};
  const lager = w => { let b = null, bd = 1e9; const P = mode === 'int' ? inside.door : player.pos; for (const c of camps) if (c.comp.includes(QUELLE[w][0])){ const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd){ bd = d; b = c; } } return b; };
  if (s === 2){ const f = aktFehlt()[0]; return {n:N, text:`Sammle Proben und untersuche 3 davon im <b>Labor</b> (Knopf „Labor“ oder Taste L): ${aktProben()}/3.${f ? ` Gut sind ${QUELLE[f][1]}.` : ''}`, ziel:f && lager(f), fern:true}; }
  if (s === 3){ if (have('linderung')) return {n:N, text:'Bring die <b>Linderung</b> zu Jona in die Schlafhalle.', ziel:HALLE, bett:true};
    if (lab().slots.some(q => q.kind === 'exp' && q.med === 'linderung')) return {n:N, text:'Die <b>Linderung</b> entsteht im Labor. Das dauert ein paar Minuten.'};
    const f = aktFehlt()[0]; return f ? {n:N, text:`Für die Linderung fehlt noch <b>${WIRK[f][0]}</b>: ${QUELLE[f][1]}.`, ziel:lager(f), fern:true} : {n:N, text:`Du hast genug Proben. Stelle im <b>Labor</b> die Linderung her (${LIND.gold} Gold). Neue Proben musst du erst untersuchen.`}; }
  if (s === 4) return A.gerd ? {n:N, text:'Rede mit <b>Nele</b> am Brunnen von Windherz.', ziel:npc('birkenfeld', 'nele')} : have('linderung') ? {n:N, text:'Bring die zweite Dosis zu <b>Müller Gerd</b> nach Windherz.', ziel:npc('birkenfeld')} : {n:N, text:'Müller Gerd in Windherz braucht <b>Linderung</b>. Stelle im Labor noch eine Dosis her.'};
  return {n:N, text:'Besuche <b>Försterin Ilka</b> in Glimmermoor und frage nach dem Buch.', ziel:npc('moorhain')};
}
function aktPunkt(from){ const s = aktSchritt(); return s && s.ziel && G.akt.schritt > 0 ? {x:s.ziel.x, z:s.ziel.z, q:{title:s.n}} : null; }
// nurDanach: erst nach dem Tutorial zeigen. Pfeile am Boden nur in der Nähe des Ziels, sonst zeigt die kleine Karte die Richtung
function aktZiel(nurDanach){
  const A = G.akt; if (!A || A.n !== 1 || A.schritt === 0 || mode === 'dun' || nurDanach && (G.tut < 99 || A.zu === A.schritt || tutEndPending || riding)) return null;
  const s = aktSchritt(), z = s.ziel, text = (nurDanach ? `<b>${s.n}:</b> ` : '') + s.text;
  if (mode === 'int'){ if (s.bett && inside.kind === 'schlaf') return {x:0, z:-2.5, text:'Setz dich zu <b>Jona</b>, ganz hinten in der Mitte.'}; const ex = z && inside.spots.find(q => / verlassen$/.test(q.label)); return ex ? {x:ex.x, z:ex.z, text} : {text}; }
  if (!z) return {text}; return {x:z.x, z:z.z, text, fern:s.fern || Math.hypot(z.x - player.pos.x, z.z - player.pos.z) > 120};
}
// Karte im Questbuch
function aktKarte(){
  const A = G.akt; if (!A) return ''; const box = (t, h) => `<div class="quest"><span class="qi">${svgWrap(IC.book('#c8a060'))}</span><div><b>${t}</b>${h}</div></div>`;
  if (A.n === 1) return box('Geschichte · Akt 1: Morgenrot', `<div>${aktSchritt().text}</div><div style="margin-top:6px">${AKT1.map((n, i) => `<div class="${i < A.schritt ? 'ok' : i === A.schritt ? '' : 'dim'}">${i < A.schritt ? '✓' : i === A.schritt ? '➤' : '·'} ${n}</div>`).join('')}</div>`);
  if (A.alt) return box('Geschichte · Akt 1: Morgenrot', `<div>Dein Spielstand ist schon weiter als der erste Akt. Du kannst ihn trotzdem spielen und Jona, Nele und das Notizbuch kennenlernen.</div><button class="btn" data-aktneu style="margin-top:8px">Akt 1 spielen</button>`);
  return box('Geschichte · Akt 2: Die Schlafzone', '<div>Das Notizbuch nennt den Bunker unter Kronfall. Wie es dort weitergeht, erfährst du in einer der nächsten Versionen.</div>');
}
$('inv').addEventListener('click', e => { if (!e.target.closest('[data-aktneu]')) return; e.stopPropagation(); G.akt = {n:1, schritt:1, wahl:null}; closeOverlay(); updateMarks(); sys('Akt 1 beginnt: Sprich mit Dorfälteste Mira in Morgenrot.'); saveGame(false); }, true);

// ---------- Prüft zweimal je Sekunde, ob ein Schritt von selbst fertig ist
let aktT = 0;
function aktTick(dt){
  aktT -= dt; if (aktT > 0) return; aktT = 0.5; if (!started || CUT.on || overlay || player.dead || !G.akt || G.akt.n !== 1) return;
  if (akt1(0) && G.done.gruenau_0_0) aktWeiter();
  else if (akt1(2) && aktProben() >= 3){ aktWeiter(); setTimeout(() => sys('Mira gibt dir 80 Gold aus der Dorfkasse. Stelle damit im Labor die Linderung her.'), 900); }
}
// Laden: neue Felder anlegen. Alte Spielstände steigen passend zu ihrem Level ein
function aktLaden(saved){
  if (!saved){ const l = G.level || 1; G.akt = l < 8 ? {n:1, schritt:G.done.gruenau_0_0 || l >= 3 ? 1 : 0, wahl:null} : {n:2, schritt:0, wahl:null, alt:1}; setTimeout(() => sys(l < 8 ? 'Neu: Die Geschichte beginnt. Sprich mit Dorfälteste Mira in Morgenrot.' : 'Neu: Akt 1 der Geschichte. Du kannst ihn im Questbuch starten (Status → Quests).'), 5200); }
  if (discovered.towns.gruenau) G.film.ankunft = 1;
  const L = G.lab; if (!L) return; for (const s of L.staff || []) if (s.name === 'Nele' && !L.staff.some(q => q.name === 'Nora')) s.name = 'Nora';   // Nele gehört jetzt zur Geschichte
  for (const s of L.slots || []){ if (s.kind === 'up' && LAB_UP[s.to]) s.end = Math.min(s.end, s.start + LAB_UP[s.to].dur); if (s.kind === 'exp' && !(L.done || {})[s.med]){ s.ok = true; s.ch = 100; s.end = Math.min(s.end, s.start + MED_ERST[s.med]); } }
}

// ============================================================ Die Schlafhalle von innen
let halleCache = null;
function halleBetten(){   // Betten und Schläfer einmal bauen und wiederverwenden
  const n = Math.max(0, Math.min(5, lab().sleepers)), da = G.akt.n > 1 && !G.akt.alt || G.akt.schritt > 1, sig = [n, G.akt.n, da].join(); if (halleCache && halleCache.sig === sig) return halleCache;
  if (halleCache){ for (const f of halleCache.figs){ f.parent && f.parent.remove(f); freeFig(f); } halleCache.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  const g = new THREE.Group(), figs = [], L = c => new THREE.MeshLambertMaterial({color:c}), wool = [L(0x526b52), L(0x6d6256), L(0x5a6670)], decken = [];
  const jd = schlafBett(g, 0, -4.2, wool[0]); schlafLieg(g, figs, 0, -4.2, jonaLook(G.akt.n), 0.28); decken.push([jd, G.akt.n > 1 || G.akt.schritt > 3 ? 1.25 : 3.2]);
  HALLE_BETT.forEach(([x, z], i) => { const m = schlafBett(g, x, z, wool[(i + 1) % 3]); if (i < n){ schlafLieg(g, figs, x, z, SCHLAEFER[i], -0.1); decken.push([m, 1.3 + i*0.13]); } });
  if (da)schalLegen(g, 0, -3.5);   // Jonas Schal
  return halleCache = {sig, g, figs, decken};
}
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
  inside.spots.push({x:0, z:-2.5, label:'Zu Jona setzen', fn:aktJona}, {x:-1.7, z:-2.7, label:'Mit Pflegerin Adda reden', fn:() => aktRede('Pflegerin Adda', 'Schlafhalle', [G.akt.n > 1 || G.akt.schritt > 3 ? 'Seit der Linderung ist es hier nachts still. Kein Keuchen mehr. Du weißt nicht, was das für uns bedeutet.' : 'Ein Löffel Brühe, warten, bis geschluckt wird, noch ein Löffel. Alle zwei Stunden, bei jedem. Die Schläfer altern langsamer als wir. Aber sie werden trotzdem dünner.'], null, 'Danke, Adda')},
    {x:4.2, z:-0.6, label:'Mit Pfleger Korbin reden', fn:() => aktRede('Pfleger Korbin', 'Schlafhalle', [lab().sleepers > 0 ? `${lab().sleepers === 1 ? 'Eine Person liegt' : lab().sleepers + ' Leute liegen'} hier außer Jona. Ich drehe sie jeden Morgen um und rede dabei mit ihnen. Mira sagt, das schadet nicht.` : 'Die anderen Betten sind leer. Du hast sie geweckt. Ich habe trotzdem alle frisch bezogen, man weiß ja nie.'], null, 'Bis später')},
    {x:0, z:D/2 - 0.6, label:'Schlafhalle verlassen', fn:() => leaveBuilding()});
  inside.start = [0, D/2 - 1.6];
}
function aktJona(){
  const A = G.akt;
  if (akt1(1)){ A.mira = 1; return playFilm('schlafhalle', () => aktRede('Dorfälteste Mira', 'Schlafhalle', ['Früher dachten wir, man müsste nur warten. Heute weiß ich: Die Brühe reicht nicht für immer. Aber wir sind nicht hilflos.', 'In den Tieren und Pflanzen da draußen steckt etwas, das der Krankheit widersteht. Sammle Proben und untersuche sie im <b>Labor</b>.', 'Drei verschiedene genügen für den Anfang. Nimm vor allem, was wach, klar und stark macht: <b>Glimmsäcke</b>, <b>Wolkenstelzer</b> und <b>Orgelrücken</b>.'], () => { aktWeiter(); halleNeu(); }, 'Ich fange an')); }
  if (akt1(3) && have('linderung')) return playFilm('atemzug', () => { takeItems({linderung:1}); aktWeiter(); halleNeu(); aktRede('Dorfälteste Mira', 'Schlafhalle', ['Hörst du das? Nein? Genau. So ruhig war es hier noch nie.', 'Eine Dosis ist noch übrig. In <b>Windherz</b> schläft die Frau von Müller Gerd. Bringst du sie ihm?'], null, 'Ich mache mich auf den Weg'); });
  if (!filmSeen('schlafhalle')) return playFilm('schlafhalle', () => {});
  const ruhig = A.n > 1 || A.schritt > 3;
  aktRede('Jona', 'Schlafhalle', [ruhig ? 'Jona atmet ruhig und gleichmäßig. Die Hand ist warm. Du erzählst von unterwegs, bis die Kerze ein Stück kürzer ist.' : 'Jonas Atem geht flach und schnell. Du ziehst die Decke höher. „Ich finde etwas“, sagst du. „Versprochen.“'], null, 'Aufstehen');
}
function halleNeu(){ if (!inside || inside.kind !== 'schlaf') return; const p = player.pos.clone(), f = player.face.clone(); buildInteriorFloor(1); player.pos.copy(p); player.face.copy(f); }
function halleTick(){ if (mode === 'int' && inside && inside.decken) for (const [m, v] of inside.decken) m.scale.z = 1 + Math.sin(worldT*v + m.position.x)*(v > 2 ? 0.016 : 0.035); }

// ---------- Die Hütte: Jonas leeres Bett mit dem roten Schal
function jonasBett(){
  const x = -3.6, z = 0.9, leer = G.akt.schritt > 1 || G.akt.n > 1 && !G.akt.alt; ib(new THREE.BoxGeometry(2.0, 0.5, 1.2), 0x6a4426, x, 0.25, z); ib(new THREE.BoxGeometry(1.8, 0.16, 1.1), 0x87977b, x + 0.1, 0.55, z); ib(new THREE.BoxGeometry(0.5, 0.18, 0.9), 0xe8e0cc, x - 0.65, 0.62, z);
  if (!leer){ ib(new THREE.BoxGeometry(0.22, 0.05, 1.0), 0x9a3a2e, x + 0.35, 0.655, z, 0.12); ib(new THREE.BoxGeometry(0.2, 0.045, 0.5), 0x8a3228, x + 0.52, 0.65, z + 0.3, 0.7); }
  inside.obs.push({x, z, r:0, box:true, hw:1.1, hd:0.7, c:1, s:0});
  inside.spots.push({x:x + 1.5, z:z + 0.4, label:'Jonas leeres Bett', fn:() => aktRede('Jonas Bett', 'Deine Hütte', [leer ? 'Das Bett ist gemacht. Der Schal liegt jetzt in der Schlafhalle, bei Jona.' : 'Jonas roter Schal liegt noch auf der Decke. Seit drei Wochen hat ihn niemand angefasst. An dem Abend hatte Jona nur gesagt: „Ich lege mich kurz hin.“'], null, 'Weiter')});
}
