// ============================================================ Das Dorfbrett in der Gilde: Bitten der Leute statt namenloser Aufträge
// Alle zwei Tage hängen neue Zettel. Einen Teil übernehmen andere Dorfbewohner. Lohn: etwas Gold, Material fürs Labor, ein Satz im Tagebuch, Rangpunkte
// Zettel: q.v = Vorlage, q.wer = wer bittet, q.lohn = {Gegenstand:Anzahl}. giver bleibt 'Rezeption', damit Pfeile und alte Aufträge weiter gelten
// Jedes Dorf hat eigene Leute: Beruf aus der Vorlage, Name aus Dorf und Beruf
const BRETT_W = ['Weberin', 'Imkerin', 'Hebamme', 'Müllerin', 'Witwe'], BRETT_M = ['Fischer', 'Schreiner', 'Töpfer', 'Hirte', 'Fuhrmann', 'Köhler', 'Lehrer'];
const BRETT_NW = ['Alma', 'Juna', 'Rike', 'Tilda', 'Marga', 'Grete', 'Lotte', 'Wilma', 'Edda', 'Frieda', 'Irma', 'Käthe', 'Selma'], BRETT_NM = ['Henk', 'Ole', 'Karl', 'Bero', 'Jost', 'Veit', 'Anselm', 'Kuno', 'Till', 'Lorenz', 'Matthis', 'Ruben', 'Hannes', 'Piet', 'Alwin', 'Falk', 'Gregor'];
const brettName = (t, b) => { const i = BRETT_W.indexOf(b), T = TOWNS.indexOf(t); return `${b} ${i >= 0 ? BRETT_NW[(T*5 + i) % BRETT_NW.length] : BRETT_NM[(T*7 + BRETT_M.indexOf(b)) % BRETT_NM.length]}`; };
const BRETT_HOL = {   // Gegenstand: [Titel, Bitte, Satz fürs Tagebuch]
  wolle:['Eine Decke mehr', 'In der Schlafhalle ist es nachts kalt. Frieren können sie, nur sagen können sie es nicht. Mit Wolkenflaum füttere ich ihnen eine Decke.', 'Aus dem Flaum ist eine Decke geworden. Sie liegt jetzt auf dem Bett am Fenster.', ['Weberin']],
  feder:['Splitter für den Funker', 'Emil in Stillwasser kratzt die Kontakte an seinem Funkgerät mit Flügelsplittern sauber. Er würde nie jemanden darum bitten. Ich schon.', 'Emils Funkgerät rauscht wieder leiser. Er behauptet, das habe er allein geschafft.', null],
  kuhleder:['Eine Unterlage für meinen Vater', 'Mein Vater schläft in der Kammer nach Norden. Der Boden ist eiskalt. Plattenleder unter die Matratze, mehr will ich gar nicht.', 'Das Leder liegt unter der Matratze. Seine Hände sind jetzt warm, sagt sie.', BRETT_W],
  wolfsfell:['Ein Seil für den Brunnen', 'Das Brunnenseil ist gerissen. Seit drei Tagen gehen wir für jeden Eimer bis zum Bach. Rankenfaser hält ewig.', 'Der Brunnen läuft wieder. Die Kinder streiten sich, wer kurbeln darf.', null],
  stachel:['Nadeln aus Stacheln', 'Mir ist die letzte gute Nadel abgebrochen. Radstacheln gehen auch, man muss sie nur anbohren.', 'Mit einem Radstachel hat sie elf Säcke genäht. Der zwölfte ist ein Kissen geworden.', ['Müllerin']],
  sporen:['Licht am Bett', 'Meine Tochter schläft seit dem Herbst. Kerzen darf ich nachts nicht brennen lassen. Leuchtsporen in einem Glas wären schön.', 'Neben dem Bett seiner Tochter steht jetzt ein Glas, das leuchtet. Er hat mich nicht angesehen, als er sich bedankt hat.', BRETT_M],
  schleimgel:['Salbe für die Schläfer', 'Vom langen Liegen werden die Schläfer wund. Schleimgel kühlt. Es riecht furchtbar, aber es hilft.', 'Aus dem Gel wurde Salbe. Ich habe beim Rühren geholfen und rieche noch danach.', ['Hebamme']],
  kroetenhaut:['Trinken im Schlaf', 'Die Schläfer trinken nur in winzigen Schlucken. Mit einem Blubbsack geht es tropfenweise, dann verschluckt sich keiner.', 'Der Wasserbeutel tropft genau richtig. Sie hat eine Stunde danebengesessen und mitgezählt.', ['Hebamme']],
  wurzel:['Ein Zaun, der hält', 'Lebendwurzeln wachsen in der Erde weiter. Ich will damit den Zaun am Hühnerstall flicken.', 'Der Zaun am Hühnerstall treibt schon Blätter.', null],
  sonnenkern:['Laternen für den Weg', 'Der Weg zur Schlafhalle ist nachts stockdunkel. Mit Glimmkernen im Glas findet man hin, ohne Öl zu verbrennen.', 'Am Weg zur Schlafhalle leuchten jetzt drei Gläser. Man sieht sie von Weitem.', null],
  hauer:['Ein Tisch für alle', 'Unser Tisch ist zu klein geworden, seit die Nachbarn mitessen. Baumscheiben geben eine gute Platte.', 'Am neuen Tisch sitzen jetzt elf Leute. Zwei Plätze lassen sie frei, für die, die noch schlafen.', ['Schreiner']],
  fischschuppe:['Ein Fenster aus Haut', 'Fensterglas gibt es keins mehr. Segelhaut lässt Licht durch, wenn man sie straff spannt.', 'Durch das kleine Fenster fällt jetzt Licht. Das ganze Dorf war schauen.', null],
  pilzgeweih:['Das Dach vom Hühnerstall', 'Es regnet in den Hühnerstall. Ein Sporenschirm obendrauf, und die Damen legen wieder.', 'Auf dem Hühnerstall sitzt jetzt ein Hut. Die Hühner legen wieder.', ['Witwe']],
  steinschale:['Der Mahlstein', 'Mein Mahlstein ist gesprungen. Turmstein ist härter als alles, was hier im Bach liegt.', 'Das Mehl ist wieder fein. Zum Dank gab es Brot ohne Sand darin.', ['Müllerin']],
  augenlinse:['Eine Lesehilfe', 'Meine Augen werden schlechter, und das Schulbuch wird nicht größer. Durch so eine Blütenlinse könnte es gehen.', 'Er hat das ganze Schulbuch noch einmal gelesen. Laut. Allen.', ['Lehrer']],
  brecherhorn:['Pfosten für das Tor', 'Das Dorftor hängt schief, und die Pfosten sind morsch. Brecherknochen fault nicht.', 'Das Tor schließt wieder. Die Kinder behaupten, die Pfosten knurren nachts.', null],
  '*':['Dringend gesucht', 'Ich brauche {n}× {was}. Fragt nicht wofür, es wird eine Überraschung.', 'Die Überraschung war ein Windspiel am Dorftor. Es klappert die ganze Nacht.', null],
};
const BRETT_JAGD = [   // [Titel, Bitte, Satz fürs Tagebuch]
  ['Schritte in der Nacht', 'Nachts schleicht etwas um die Schlafhalle. Es kratzt an der Wand, genau dort, wo mein Junge liegt. Den Spuren nach: {was}.', 'Es kratzt nicht mehr an der Wand. Sie hat zum ersten Mal durchgeschlafen, neben ihrem Jungen auf dem Stuhl.', BRETT_W],
  ['Der Zaun, zum dritten Mal', 'Dreimal habe ich den Zaun geflickt, dreimal lag er am Morgen wieder da. Ich habe die Spuren gesehen: {was}.', 'Der Zaun steht. Er hat ihn trotzdem noch einmal nachgemessen.', ['Hirte', 'Schreiner']],
  ['Der Weg zum Wasser', 'Meine Tochter holt morgens Wasser. Seit einer Woche steht etwas am Weg und geht nicht weg. {was}, sagt sie.', 'Das Mädchen holt wieder Wasser. Sie pfeift dabei, damit alle es hören.', null],
  ['Die Karre steht still', 'Mit der Ladung traue ich mich nicht mehr durch. Zweimal ist mir das Pferd durchgegangen. Der Grund steht am Weg: {was}.', 'Die Karre ist angekommen. Auf dem Bock saß er mit geradem Rücken wie ein König.', ['Fuhrmann']],
];
const BRETT_GROSS = [
  ['Etwas Großes', 'Wir haben es nur einmal gesehen, und seitdem geht keiner mehr hinaus. {was}, da sind sich alle einig. Bitte geht nicht unvorbereitet.', 'Es war noch größer, als sie gesagt haben. Danach haben wir lange auf der Mauer gesessen und nichts geredet.'],
  ['Was vor uns niemand geschafft hat', 'Zwei sind losgezogen und humpelnd zurückgekommen. {was}, mehr haben sie nicht erzählt. Wer es schafft, bekommt mehr als nur Dank.', 'Die zwei, die vor mir dort waren, haben mir die Hand gegeben. Einer hat gelacht, einer nicht.'],
];
const BRETT_WEG = [['Ein Brief', 'Meine Schwester wohnt in {was}. Ich schreibe ihr jeden Monat, aber der Bote kommt nicht mehr. Nimmst du den Brief mit?', 'Der Brief ist angekommen. Sie hat ihn gleich an der Tür gelesen, zweimal.'], ['Saatgut für die Nachbarn', 'In {was} ist die halbe Ernte erfroren. Wir haben noch einen Beutel Saatgut. Bring ihn hin, sie sollen nicht erst fragen müssen.', 'Aus unserem Saatgut wächst jetzt auch dort etwas. Im Herbst wollen sie einen Beutel zurückschicken.']];
const brettZeit = () => Math.floor((G.day || 1)/2);
const brettRng = s => { let a = 2166136261; for (const c of s) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; };
const BRETT_LABOR = ['wolle', 'sonnenkern', 'fleisch'];   // klar, wach, stark: daraus entstehen die Mittel
function brettZettel(t, P = brettZeit()){
  const r = brettRng(t.id + P), w = L => L[Math.floor(r()*L.length)], nah = camps.filter(c => !c.tut && Math.hypot(c.x - t.x, c.z - t.z) < 700).sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z)), weit = camps.filter(c => Math.hypot(c.x - t.x, c.z - t.z) < 1100), lvl = nah.length ? nah[0].lvl : 1;
  const arten = [...new Set(nah.flatMap(c => c.comp))].filter(k => MON[k]), wild = arten.filter(k => !MON[k].neutral && MON[k].hp < 160), gross = [...new Set(weit.flatMap(c => c.comp))].filter(k => MON[k] && !MON[k].neutral).sort((a, b) => MON[b].hp - MON[a].hp), leute = [...BRETT_W, ...BRETT_M], out = [];
  const wer = L => { const F = leute.filter(b => (L || leute).includes(b)), b = F.length ? w(F) : w(leute); leute.splice(leute.indexOf(b), 1); return brettName(t, b); };
  const lohn = n => ({[w(BRETT_LABOR)]:n}), neu = (v, V, o) => out.push(Object.assign({v, wer:wer(V[3]), rang:0, rp:1}, o)), fuell = (s, was, n) => s.replace(/\{was\}/g, was).replace(/\{n\}/g, n);
  const dinge = [...new Set(arten.map(k => MON[k].drop).filter(d => d && ITEMS[d]))]; for (let i = 0; i < 2; i++){ const D = dinge.filter(d => { const L = (BRETT_HOL[d] || [])[3]; return !L || L.some(b => leute.includes(b)); }); if (!D.length) break; const item = w(D.slice(0, 4)); dinge.splice(dinge.indexOf(item), 1); const k = BRETT_HOL[item] ? item : '*', V = BRETT_HOL[k], n = 2 + i; neu('h_' + item, V, {type:'fetch', item, n, title:V[0], intro:fuell(V[1], ITEMS[item].n, n), gold:25 + lvl*8, xp:35*lvl + 20, lohn:lohn(2)}); }
  { const nb = TOWNS.filter(o => o !== t).sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z)).slice(0, 2), o = w(nb), i = Math.floor(r()*BRETT_WEG.length), V = BRETT_WEG[i]; neu('w_' + i, V, {type:'visit', place:'town:' + o.id, title:V[0], intro:fuell(V[1], o.name), gold:30 + lvl*8, xp:40*lvl + 20, lohn:lohn(2)}); }
  for (const [rang, rp] of [[0, 1], [2, 2]]) if (wild.length){ const kind = wild.splice(rang ? wild.reduce((m, k, i) => MON[k].hp > MON[wild[m]].hp ? i : m, 0) : Math.floor(r()*Math.min(4, wild.length)), 1)[0], i = (Math.floor(r()*2)*2 + (rang ? 1 : 0)), V = BRETT_JAGD[i]; neu('j_' + i, V, {type:'hunt', kind, n:3, title:V[0], intro:fuell(V[1], MON[kind].n), gold:40 + lvl*12 + rang*20, xp:55*lvl + 20, rang, rp, lohn:lohn(2 + rang/2)}); }
  for (const q of out) if (q.kind && gross.includes(q.kind)) gross.splice(gross.indexOf(q.kind), 1);
  if (gross.length){ const kind = gross[Math.floor(r()*Math.min(2, gross.length))], i = Math.floor(r()*BRETT_GROSS.length), V = BRETT_GROSS[i]; neu('g_' + i, V, {type:'hunt', kind, n:1, title:V[0], intro:fuell(V[1], MON[kind].n), gold:150 + lvl*20, xp:110*lvl, rang:4, rp:3, lohn:lohn(5)}); }
  out.forEach((q, i) => Object.assign(q, {id:`${t.id}_bitte_${P}_${i}`, giver:'Rezeption', town:t.id}));
  // Ein Zettel ist schon vergeben: Andere im Dorf packen auch mit an. Nie die Jagd für Anfänger, damit immer etwas zu tun bleibt
  const frei = out.filter(q => q.rang === 0 && q.type !== 'hunt'); if (frei.length > 1) w(frei).von = leute.length && r() < 0.8 ? brettName(t, w(leute)) : 'Enno vom Mühlhof';
  return out;
}
// Erkundungen und Wächter bleiben als feste Aufträge des Gildenmeisters, mit ihren alten Kennungen
function brettFest(t){
  const c1 = CAVES.slice().sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z))[0], c2 = CAVES[0];
  return [[0, {type:'visit', place:'cave:' + c2.id, title:`Erkundung: ${c2.name}`, gold:60, xp:120, rp:1}], [1, {type:'depth', cave:c2.id, floor:3, title:`Vorstoß: ${c2.name} Ebene 3`, gold:150, xp:300, rp:2}], [4, {type:'depth', cave:c2.id, floor:5, title:'Wächter der Tiefe besiegen', gold:400, xp:800, rp:3}], [5, {type:'visit', place:'cave:' + c1.id, title:`Erkundung: ${c1.name}`, gold:80, xp:150, rp:1}], [6, {type:'depth', cave:c1.id, floor:2, title:`Vorstoß: ${c1.name} Ebene 2`, gold:200, xp:400, rp:2}]]
    .map(([i, q]) => Object.assign(q, {intro:'', id:`${t.id}_board_${i}`, giver:'Rezeption', town:t.id}));
}
const brettLohn = q => [`${q.gold} Gold`, ...Object.entries(q.lohn || {}).map(([k, n]) => `${n}× ${esc(ITEMS[k].n)}`), `${q.rp || 1} Rangpunkt${(q.rp || 1) > 1 ? 'e' : ''}`].join(' · ');
function openBoard(t){
  if (G.rank !== undefined) G.tutBoard = true;
  openOverlay('talk'); sfx('talk'); const P = brettZeit(), rang = G.rank ?? -1; for (const k in G.done){ const m = k.match(/_bitte_(\d+)_/); if (m && +m[1] < P - 2) delete G.done[k]; }
  const Z = brettZettel(t), alt = Object.values(G.quests).filter(q => q.town === t.id && q.giver === 'Rezeption' && /_bitte_|_board_[23]$/.test(q.id) && !Z.some(z => z.id === q.id)), fest = brettFest(t).filter(q => !G.done[q.id]).slice(0, 2);
  const karte = q => { const act = G.quests[q.id], fertig = G.done[q.id], zu = (q.rang || 0) > rang && !act, ok = act && questDone(act);
    const unten = fertig ? '<span class="ok">Erledigt. Danke!</span>' : q.von && !act ? `<span class="dim">Übernommen von ${esc(q.von)}</span>` : act ? `<span class="${ok ? 'ok' : 'dim'}">${ok ? 'Erledigt. Hol dir den Dank an der Rezeption ab.' : 'Angenommen · ' + questProgText(act)}</span>` : rang < 0 ? '<span class="dim">Erst an der Rezeption anmelden</span>' : zu ? `<span class="dim">Ab Rang ${RANKS[q.rang]}</span>` : `<button class="btn" data-take="${q.id}">Ich helfe</button>`;
    return `<div class="qbox still" style="display:block${fertig || q.von && !act || zu ? ';opacity:.62' : ''}"><b>${esc(q.title)}</b>${q.wer ? ` <span class="dim">· ${esc(q.wer)}</span>` : ''}${q.intro ? `<div style="margin:4px 0">„${esc(q.intro)}“</div>` : '<br>'}${questText(q)}<div class="dim">${brettLohn(q)}</div>${unten}</div>`; };
  const frueher = brettZettel(t, P - 1).filter(q => q.von).map(q => `${esc(q.von)} hat ${esc(q.wer)} geholfen („${esc(q.title)}“).`);
  talkEl.innerHTML = `<div class="who">Aushängebrett <span class="dim">· ${esc(t.name)} · ${rankName()}</span></div>${frueher.length ? `<div class="dim still" style="margin:6px 0">${frueher.join(' ')}</div>` : ''}${[...alt, ...Z].map(karte).join('')}${fest.length ? `<div class="dim still" style="margin-top:12px">Vom Gildenmeister</div>${fest.map(karte).join('')}` : ''}<div class="menu row"><button class="btn" data-bye>Schließen</button></div>`;
  talkEl.dataset.npc = '';
  for (const b of talkEl.querySelectorAll('[data-take]')) b.onclick = () => { const q = [...Z, ...fest].find(q => q.id === b.dataset.take); if (!q || G.quests[q.id]) return; q.start = q.type === 'hunt' ? (G.killsBy[q.kind] || 0) : 0; G.quests[q.id] = q; sys(q.wer ? `${q.wer} zählt auf dich: ${q.title}` : `Auftrag angenommen: ${q.title}`); questProgress(); openBoard(t); };
}
// Abgeben an der Rezeption: Lohn, Dank und ein Satz im Tagebuch
const brettSatz = q => { const [a, i] = [q.v[0], q.v.slice(2)], V = a === 'h' ? BRETT_HOL[i] || BRETT_HOL['*'] : a === 'j' ? BRETT_JAGD[i] : a === 'g' ? BRETT_GROSS[i] : BRETT_WEG[i]; return V[2].replace(/\{was\}/g, a === 'h' ? ITEMS[i].n : ''); };
function brettDank(q){
  if (q.lohn) for (const k in q.lohn) addItem(k, q.lohn[k]);
  if (!q.v) return; const B = buch(); (B.bitten = B.bitten || []).push({t:q.title, w:q.wer, o:(townById(q.town) || {}).name || '', d:G.day || 1, s:brettSatz(q)}); if (B.bitten.length > 60) B.bitten.shift(); B.neu++;
}
// Neuer Rang: Geschenk der Gilde
function brettRang(){
  const r = G.rank; if (r < 2) return; const lv = G.level, L = Object.entries(GEAR).filter(([, g]) => (g.lvl || 1) <= lv + 2 && (g.lvl || 1) >= lv - 8 && g.slot !== 'weapon'), W = L.length ? L : Object.entries(GEAR).filter(([, g]) => (g.lvl || 1) <= lv); if (!W.length) return;
  const [k, g] = W[Math.floor(Math.random()*W.length)]; makeGear(k, Math.min(4, r - 1)); sys(`Die Gilde schenkt dir zum neuen Rang: ${g.n}. Am Brett hängen jetzt auch schwerere Bitten.`);
}
