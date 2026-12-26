// ============================================================ Tutorial für neue Spiele: Pfeile am Boden zum nächsten Ziel
const tutArrows = new THREE.Group(); scene.add(tutArrows);
{
  const shp = new THREE.Shape(); shp.moveTo(0, 0.55); shp.lineTo(0.5, -0.05); shp.lineTo(0.28, -0.05); shp.lineTo(0, 0.25); shp.lineTo(-0.28, -0.05); shp.lineTo(-0.5, -0.05); shp.closePath();
  const geo = new THREE.ShapeGeometry(shp); geo.rotateX(-Math.PI/2);
  for (let i=0;i<7;i++){ const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color:0xffd24a, transparent:true, opacity:0.9, depthWrite:false})); m.renderOrder = 5; tutArrows.add(m); }
}
const tutBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 30, 10, 1, true), new THREE.MeshBasicMaterial({color:0xffd24a, transparent:true, opacity:0.22, depthWrite:false, side:THREE.DoubleSide, forceSinglePass:true}));
scene.add(tutBeam); tutArrows.visible = tutBeam.visible = false;
let tutT = 0, tutLast = '', tutPhase = 0, tutEndPending = false;
function tutMira(){ return interact.find(n => n.type === 'npc' && n.name && n.name.indexOf('Mira') >= 0); }
function tutGuildDoor(){ return interact.find(n => n.type === 'enter' && n.kind === 'guild' && n.t && n.t.id === 'gruenau') || interact.find(n => n.type === 'enter' && n.kind === 'guild'); }
// Im Ort den Straßen folgen: kürzester Weg über die Wegpunkte der Straßen (t.marks)
const routeCache = new Map();
function streetRoute(t, a, b){
  const M = t.marks; if (!M || M.length < 2) return [];
  if (!t._adj){ t._adj = M.map((m, i) => { const l = []; M.forEach((o, j) => { if (j !== i){ const d = Math.hypot(m[0]-o[0], m[1]-o[1]); if (d < Math.max(m[2], o[2]) + 1.5) l.push([j, d]); } }); return l; }); }
  const near = p => { let bi = 0, bd = 1e9; M.forEach((m, i) => { const d = Math.hypot(m[0]-p[0], m[1]-p[1]) - m[2]*0.3; if (d < bd){ bd = d; bi = i; } }); return bi; };
  const s0 = near(a), e0 = near(b), key = t.id + ':' + s0 + ':' + e0;
  if (routeCache.has(key)) return routeCache.get(key);
  const dist = new Float64Array(M.length).fill(1e9), prev = new Int32Array(M.length).fill(-1), done = new Uint8Array(M.length); dist[s0] = 0;
  for (;;){ let u = -1, ud = 1e9; for (let i=0;i<M.length;i++) if (!done[i] && dist[i] < ud){ ud = dist[i]; u = i; } if (u < 0 || u === e0) break; done[u] = 1; for (const [v, w] of t._adj[u]) if (dist[u] + w < dist[v]){ dist[v] = dist[u] + w; prev[v] = u; } }
  const out = []; if (dist[e0] < 1e9){ for (let v = e0; v >= 0; v = prev[v]) out.unshift([M[v][0], M[v][1]]); }
  const thin = []; for (const p of out) if (!thin.length || Math.hypot(p[0]-thin[thin.length-1][0], p[1]-thin[thin.length-1][1]) > 2.5) thin.push(p);
  if (routeCache.size > 200) routeCache.clear(); routeCache.set(key, thin); return thin;
}
// Vom Standort aus einem Weg folgen: nächste Stelle suchen, ein Stück voraus einsteigen, den Rest des Wegs behalten
function followLine(L, px, pz){
  let bi = 0, bf = 0, bd = 1e9;
  for (let i=0;i<L.length-1;i++){ const [ax, az] = L[i], dx = L[i+1][0] - ax, dz = L[i+1][1] - az, f = Math.max(0, Math.min(1, ((px-ax)*dx + (pz-az)*dz)/(dx*dx + dz*dz || 1))), d = Math.hypot(ax + dx*f - px, az + dz*f - pz); if (d < bd){ bd = d; bi = i; bf = f; } }
  let ahead = 2.5 + Math.min(10, bd*0.6);
  for (; bi < L.length - 1; bi++, bf = 0){ const [ax, az] = L[bi], [bx, bz] = L[bi+1], len = Math.hypot(bx-ax, bz-az), rest = len*(1 - bf); if (ahead < rest){ const f = bf + ahead/len; return [[px, pz], [ax + (bx-ax)*f, az + (bz-az)*f], ...L.slice(bi + 1)]; } ahead -= rest; }
  return [[px, pz], L[L.length-1]];
}
const lineDist = (L, x, z) => { let d = 1e9; for (let i=0;i<L.length-1;i++) d = Math.min(d, segDist(x, z, [...L[i], ...L[i+1]])); return d; };
// Weg zum Ziel: auf dem gemalten Weg bis zum Tor und im Ort über die Straßen, nie quer durch Wald, Zaun oder Mauer
// In der Höhle durch die Gänge: Abstände einmal vom Ziel aus berechnen, dann bergab laufen
function dunRoute(px, pz, tx, tz){
  const F = v => Math.floor(v/CS + DW/2), zi = F(tz)*DW + F(tx); let M = dun.weg;
  if (!M || M.zi !== zi){ M = dun.weg = {zi, d:new Int16Array(DW*DW).fill(-1)}; M.d[zi] = 0; const Q = [zi]; for (let h=0;h<Q.length;h++) for (const o of [1,-1,DW,-DW]){ const k = Q[h] + o; if (k >= 0 && k < DW*DW && dun.grid[k] && M.d[k] < 0){ M.d[k] = M.d[Q[h]] + 1; Q.push(k); } } }
  const L = [[px, pz]]; let k = F(pz)*DW + F(px), n = 0; while (M.d[k] > 1 && n++ < 40){ k = [1,-1,DW,-DW].map(o => k + o).find(q => M.d[q] === M.d[k] - 1); if (k === undefined) break; L.push([cellC(k % DW), cellC((k/DW) | 0)]); }
  if (n < 40) L.push([tx, tz]); return L;
}
function tutRoute(px, pz, tx, tz){
  if (mode === 'dun') return dunRoute(px, pz, tx, tz);
  if (mode !== 'over') return [[px, pz], [tx, tz]];
  const tIn = TOWNS.find(t => Math.hypot(t.x-px, t.z-pz) < t.r), tTg = TOWNS.find(t => Math.hypot(t.x-tx, t.z-tz) < t.r), T = [tx, tz];
  if (tIn && tIn === tTg) return Math.hypot(tx-px, tz-pz) < 9 ? [[px, pz], T] : followLine([...streetRoute(tIn, [px, pz], T), T], px, pz);
  if (!tIn && !tTg) return [[px, pz], T];
  const gatePts = (t, g) => [[t.x + Math.cos(g)*(t.r + 5), t.z + Math.sin(g)*(t.r + 5)], [t.x + Math.cos(g)*(t.r - 5), t.z + Math.sin(g)*(t.r - 5)]];   // außen, innen
  const bestGate = (t, a, b) => t.gates.map(g => gatePts(t, g)).reduce((m, q) => { const d = Math.hypot(q[0][0]-a[0], q[0][1]-a[1]) + Math.hypot(q[1][0]-b[0], q[1][1]-b[1]); return !m || d < m.d ? {q, d} : m; }, null).q;
  const camp = TUT_CAMP && TUT_CAMP.path, L = [];
  if (tIn){   // hinaus, zur Übungswiese über den Feldweg
    const toCamp = camp && tIn === TOWNS[0] && Math.hypot(tx - TUT_CAMP.x, tz - TUT_CAMP.z) < 30, q = toCamp ? gatePts(tIn, TUT_CAMP.gate) : bestGate(tIn, T, [px, pz]);
    L.push(...streetRoute(tIn, [px, pz], q[1]), q[1]); if (toCamp) L.push(...TUT_CAMP.path.slice(0, -1)); else L.push(q[0]);
  }
  if (tTg){   // hinein: auf dem Waldweg oder Feldweg, wenn einer in der Nähe ist
    const ways = tTg === TOWNS[0] && !tIn ? [HOME.road, camp && camp.slice().reverse()].filter(Boolean).map(w => [lineDist(w, px, pz), w]).sort((a, b) => a[0] - b[0]) : [], way = ways.length && ways[0][0] < 90 ? ways[0][1] : null;
    const q = way ? gatePts(tTg, Math.atan2(way[way.length-1][1] - tTg.z, way[way.length-1][0] - tTg.x)) : bestGate(tTg, L[L.length-1] || [px, pz], T);
    if (way) L.push(...way); else { if (!L.length) L.push([px, pz]); L.push(q[0]); }
    L.push(q[1], ...streetRoute(tTg, q[1], T));
  }
  L.push(T); return followLine(L, px, pz);
}
// Einer Quest folgen (Knopf „Weg zeigen“ im Questbuch, G.folgt = Kennung): Pfeile am Boden, Richtung und Entfernung
const folgeQ = () => G.folgt && G.quests[G.folgt] || null;
function folgePunkt(){ const q = folgeQ(); return q && questPoint(q, mode === 'int' ? {x:inside.door.x, z:inside.door.z} : player.pos); }
function folgeZiel(){
  const q = folgeQ(); if (!q){ if (G.folgt) delete G.folgt; return null; } if (mode === 'dun' || riding) return null; const p = folgePunkt(); if (!p) return null;
  const von = mode === 'int' ? inside.door : player.pos, d = Math.hypot(p.x - von.x, p.z - von.z), text = `<b>${esc(q.title)}</b>${questDone(q) ? `: zurück zu ${esc(q.giver)}` : ''} · ${d < 12 ? 'du bist da' : `noch ${ruf(d)} Ruf nach ${dirWord(p.x - von.x, p.z - von.z)}`}`;
  if (mode === 'int'){ const ex = inside.spots.find(s => / verlassen$/.test(s.label)); return ex ? {x:ex.x, z:ex.z, text} : {text}; }
  if (p === CAVES[0] && d > 30){ const [ax, az] = PFAD.haupt[2], t = TOWNS[0]; if (Math.hypot(von.x - t.x, von.z - t.z) < t.r + 12 && !amPfad(von.x, von.z, 6)) return {x:ax, z:az, text:text + '<br>Hinter dem Dorf zweigt ein <b>Trampelpfad</b> ab. Er führt dich hin.'}; return {x:p.x, z:p.z, text:text + '<br>Folge dem <b>Trampelpfad</b>.', fern:true}; }
  return {x:p.x, z:p.z, text};
}
// Aktueller Schritt: {x, z, text} oder null
function tutStep(){
  if (G.tut === undefined || G.tut >= 99 || mode === 'dun') return null;
  const mira = tutMira(); if (!mira) return null;
  if (!G.hutOut){   // Start in der Hütte: hinaus und dem Waldweg nach Morgenrot folgen
    const g = TOWNS[0];
    if (mode === 'int'){ if (inside && inside.door && inside.door.hut){ if (G.schrank) return {x:SCHRANK.x, z:SCHRANK.z + 1.35, text:'Du erwachst in deiner <b>Holzhütte</b>. Hol dir zuerst deine Waffen aus dem <b>Schrank</b>. (Taste F oder „Aktion“)'}; const ex = inside.spots.find(s => s.label === 'Hütte verlassen'); if (ex) return {x:ex.x, z:ex.z, text:'Gut gerüstet. Geh zur <b>Tür</b> und nach draußen.'}; } return null; }
    if (Math.hypot(player.pos.x - g.x, player.pos.z - g.z) > g.r - 6) return {x:mira.x, z:mira.z, text:`Folge dem <b>Waldweg nach ${esc(g.name)}</b>. Dorfälteste Mira erwartet dich am Brunnen.`};
    G.hutOut = true;
  }
  const q0 = questsFor(mira)[0];
  if (!G.done[q0.id]){
    const q = G.quests[q0.id];
    if (!q) return {x:mira.x, z:mira.z, text:`Sprich mit <b>Dorfälteste Mira</b> am Brunnen – sie hat eine erste Aufgabe für dich. (Taste F oder „Aktion“)`};
    if (!questDone(q)){
      let best = null, bd = 1e9;
      for (const e of enemies) if (!e.dead && e.kind === q.kind){ const d = Math.hypot(e.pos.x-player.pos.x, e.pos.z-player.pos.z); if (d < bd){ bd = d; best = e; } }
      if (best && bd > 45 && TUT_CAMP && q.kind === 'slime') best = {pos:{x:TUT_CAMP.x, z:TUT_CAMP.z}};
      if (!best) for (const c of camps) if (c.comp && c.comp.includes(q.kind)){ const d = Math.hypot(c.x-player.pos.x, c.z-player.pos.z); if (d < bd){ bd = d; best = {pos:{x:c.x, z:c.z}}; } }
      const txt = `Besiege <b>${q.n} ${q.n > 1 && /ling$/.test(MON[q.kind].n) ? MON[q.kind].n + 'e' : MON[q.kind].n}</b> außerhalb des Dorfes (${questProgText(q)}). Klicken/Tippen = angreifen.`;
      return best ? {x:best.pos.x, z:best.pos.z, text:txt, enemy:true} : {x:mira.x, z:mira.z, text:txt};
    }
    return {x:mira.x, z:mira.z, text:`Geschafft! Geh zurück zu <b>Mira</b> und hol dir deine Belohnung.`};
  }
  if (G.akt && G.akt.n === 1 && G.akt.schritt === 1) return aktZiel();   // zuerst zu Jona, dann in die Gilde
  const door = tutGuildDoor(); if (!door) return null;
  const inGuild = mode === 'int' && inside && inside.kind === 'guild';
  const spot = lbl => inGuild && inside.spots.find(s => s.label.indexOf(lbl) === 0);
  if (G.rank === undefined){
    if (!inGuild) return {x:door.x, z:door.z, text:`Geh in die <b>Abenteurergilde</b> von ${esc(door.t.name)}. Dort kannst du dich als Abenteurer registrieren.`};
    const r = spot('Rezeption') || spot('Treppe nach unten'); if (r) return {x:r.x, z:r.z, text:`Sprich mit der <b>Rezeption</b> und lass dich registrieren.`};
    return null;
  }
  if (!G.tutBoard){
    if (!inGuild) return {x:door.x, z:door.z, text:`Geh zurück in die <b>Gilde</b> und schau dir das Aushängebrett an.`};
    const b = spot('Aushängebrett') || spot('Treppe nach unten'); if (b) return {x:b.x, z:b.z, text:`Am <b>Aushängebrett</b> hängen Bitten aus dem Dorf. Übernimm eine!`};
    return null;
  }
  G.tut = 99; tutEndPending = true; sfx('level'); saveGame(false);
  return null;
}
// In der Gilde zeigen die Pfeile zuerst zur Rezeption (anmelden, Belohnung abholen) und zum Aushängebrett, erst danach zur Tür
function gildeZiel(){
  if (mode !== 'int' || !inside || inside.kind !== 'guild' || inside.ruhe) return null; const spot = l => inside.spots.find(s => s.label.indexOf(l) === 0), zu = (l, text) => { const s = spot(l) || spot('Treppe nach unten'); return s ? {x:s.x, z:s.z, text} : null; };
  if (G.rank === undefined) return zu('Rezeption', 'Sprich mit der <b>Rezeption</b> und lass dich als Abenteurer registrieren.');
  if (Object.values(G.quests).some(q => q.giver === 'Rezeption' && questDone(q))) return zu('Rezeption', 'Auftrag erledigt! Hol dir an der <b>Rezeption</b> deine Belohnung.');
  return G.tutBoard ? null : zu('Aushängebrett', 'Am <b>Aushängebrett</b> hängen Bitten aus dem Dorf. Übernimm eine!');
}
function updateTutorial(dt){
  tutT -= dt; tutPhase += dt;
  const el = $('tut');
  if (!started || player.dead){ el.style.display = 'none'; tutArrows.visible = tutBeam.visible = false; return; }
  if (tutT <= 0){ tutT = 0.25; if (G.schrank && G.hutWoke && mode !== 'int' && !CUT.on) schrankNehmen(0); const s = gildeZiel() || folgeZiel() || tutStep() || aktZiel(true); updateTutorial.s = s;
    if (s){ if (s.text !== tutLast){ $('tutT').innerHTML = s.text; tutLast = s.text; } el.style.display = 'flex'; } else el.style.display = 'none'; }
  if (tutEndPending && !overlay){ tutEndPending = false; tutEndWindow(); }
  const s = updateTutorial.s;
  if (!s || overlay || s.fern || s.x === undefined){ tutArrows.visible = tutBeam.visible = false; return; }
  const pts = tutRoute(player.pos.x, player.pos.z, s.x, s.z);
  let total = 0; const segs = []; for (let i=0;i<pts.length-1;i++){ const L = Math.hypot(pts[i+1][0]-pts[i][0], pts[i+1][1]-pts[i][1]); segs.push(L); total += L; }
  const at = k => { let i = 0; while (i < segs.length - 1 && k > segs[i]){ k -= segs[i]; i++; } const L = segs[i] || 1, f = Math.min(1, k/L), a = pts[i], b = pts[i+1] || a; return [a[0] + (b[0]-a[0])*f, a[1] + (b[1]-a[1])*f, Math.atan2(b[0]-a[0], b[1]-a[1])]; };
  const gy = (x, z) => mode === 'over' ? terrH(x, z) + 0.12 : 0.06;
  tutArrows.visible = total > 2.2;
  const flow = (tutPhase*2.2) % 1.6;
  tutArrows.children.forEach((m, i) => {
    const k = 1.6 + i*1.6 + flow, show = k < total - 1.2;
    m.visible = show; if (!show) return;
    const [x, z, r] = at(k);
    m.position.set(x, gy(x, z), z); m.rotation.y = r + Math.PI;   // Spitze zeigt zum Ziel
    m.material.opacity = 0.9*Math.min(1, (k - 1.4)/1.2)*Math.min(1, (total - 1.2 - k)/1.5 + 0.2);
  });
  const d = Math.hypot(s.x - player.pos.x, s.z - player.pos.z);
  tutBeam.visible = d > 7 && mode === 'over';
  if (tutBeam.visible){ tutBeam.position.set(s.x, terrH(s.x, s.z) + 15, s.z); tutBeam.material.opacity = 0.16 + Math.sin(tutPhase*3)*0.06; }
}
$('tutX').onclick = () => { if (gildeZiel()){ inside.ruhe = true; tutT = 0; return; } if (folgeQ()){ delete G.folgt; tutT = 0; message('Der Weg wird nicht mehr angezeigt. Im Questbuch kannst du ihn wieder einschalten.', '#ffe0a0'); return; } if (G.tut >= 99){ G.akt.zu = G.akt.schritt; tutT = 0; message('Du findest die Geschichte im Questbuch (Status → Quests).', '#ffe0a0'); return; } G.tut = 99; $('tut').style.display = 'none'; tutArrows.visible = tutBeam.visible = false; message('Tutorial ausgeblendet.', '#ffe0a0'); };

// Steuerungshinweise beim Spielstart (Tasten, im Touch-Modus die Knöpfe): jede benutzte Taste wird abgehakt; weg, wenn alle benutzt sind oder nach 40 s Spielzeit
const CTL_KEYS = {KeyW:'move', KeyA:'move', KeyS:'move', KeyD:'move', ArrowUp:'move', ArrowDown:'move', ArrowLeft:'move', ArrowRight:'move', KeyF:'act', Space:'roll', KeyX:'swap'};
let ctlT = 0;
const ctlOpen = () => ctlT > 0 && started && !overlay && !CUT.on && !player.dead;
function showControls(){ ctlT = 40; for (const c of $('ctl').querySelectorAll('.ck')) c.classList.remove('ok'); }
function updateControls(dt){ const on = ctlOpen(); if (on) ctlT -= dt; $('ctl').style.display = on ? 'flex' : 'none'; }
function ctlUsed(k){
  if (!k || !ctlOpen()) return;
  $('ctl').querySelector(`[data-c="${k}"]`).classList.add('ok');
  if (!$('ctl').querySelector('.ck:not(.ok)')) ctlT = Math.min(ctlT, 1.5);
}
addEventListener('keydown', e => ctlUsed(CTL_KEYS[e.code]), true);
for (const [id, k] of [['stickzone', 'move'], ['tI', 'act'], ['tD', 'roll'], ['tW', 'swap']]) $(id).addEventListener('pointerdown', () => ctlUsed(k), true);   // Touch: Knöpfe statt Tasten
$('ctlX').onclick = () => { ctlT = 0; };

// Spätere Tipps, jeder nur einmal je Spielstand (G.tips; fehlt in alten Spielständen)
let tipT = 0, tipCalm = 0, tipFar = 0;
function updateTips(dt){
  tipT -= dt; if (tipT > 0) return; tipT = 1;
  const T = G.tips || {};
  tipCalm = started && !overlay && !CUT.on && !player.dead && !riding && combatLvl < 0.1 && !tutEndPending ? tipCalm + 1 : 0;
  // Gold: im Ort, einige Sekunden nach der ersten Belohnung. Wer schon weiter ist, braucht es nicht mehr
  if (!T.gold && tipCalm >= 8 && player.safe && Object.keys(G.done).length){ G.tips = {...T, gold:1}; if (G.level < 6) goldTip(); saveGame(false); return; }
  // Pferd: wer nach dem Tutorial zu Fuß die Welt erkundet; noch einmal, sobald das Gold reicht
  if (G.horse || (G.tut !== undefined && G.tut < 99) || mode !== 'over' || !tipCalm) return;
  const p = player.pos, roam = !player.safe && TOWNS.every(t => Math.hypot(t.x - p.x, t.z - p.z) > t.r + 25) && Math.hypot(HOME.x - p.x, HOME.z - p.z) > 40;
  if (roam) tipFar++;
  if (!T.horse && tipFar >= 25){ G.tips = {...T, horse:1}; sys(`Tipp: Du willst die Welt erkunden? Hol dir ein Pferd! Damit reist du fast doppelt so schnell. ${stableHint()}`); saveGame(false); }
  else if (T.horse && !T.horse2 && tipFar >= 60 && G.gold >= 450){ G.tips = {...T, horse2:1}; sys(`Dein Gold reicht jetzt für ein eigenes Pferd. ${stableHint()}`); saveGame(false); }
}
// Nächster Stall in einem Ort, den man schon kennt (sonst irgendein Ort)
function stableHint(){
  const S = interact.filter(n => n.civ === 'stable'), known = S.filter(n => discovered.towns[n.t.id]), n = (known.length ? known : S).sort((a, b) => Math.hypot(a.x - player.pos.x, a.z - player.pos.z) - Math.hypot(b.x - player.pos.x, b.z - player.pos.z))[0];
  return n ? `Der nächste Stall steht in ${n.t.name}, ein Pferd kostet dort ${n.t.city ? 450 : 380} Gold.` : 'Pferde gibt es im Stall, in vielen Dörfern und Städten.';
}
function goldTip(){
  openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc;
  talkEl.innerHTML = `<div class="who">Tipp: Gold und Handel <span class="dim">· Du hast ${G.gold} Gold</span></div>
    <p><b>Wofür?</b> Mit Gold bezahlst du Heiltränke, bessere Waffen und Rüstung, Reisen mit dem Pferdewagen und später ein eigenes Pferd.</p>
    <p><b>Woher?</b> Belohnungen für Aufträge, besiegte Gegner und Vorratskisten. Außerdem lässt sich fast alles verkaufen, was du sammelst: Beute, Holz, Erz.</p>
    <p><b>So handelst du:</b> Geh in einem Ort zum <b>Händler</b> und sprich ihn an (${settings.touch ? 'Knopf „Aktion“' : 'Taste F'}). Oben kaufst du, unten bei „Verkaufen“ machst du deine Sachen zu Gold. Händler zahlen den halben Wert. Sammlerstücke bringen in Städten den vollen Preis, heb sie dafür auf.</p>
    <p class="dim">Verkaufe nicht alles: Schmied und Alchemist brauchen Material, wenn sie dir etwas herstellen sollen.</p>
    <div class="menu row"><button class="btn" id="tipMap">Karte öffnen</button><button class="btn" data-bye>Verstanden</button></div>`;
  $('tipMap').onclick = () => { closeOverlay(); openOverlay('map'); };
}

// Abschlussfenster: wie es weitergeht
function tutEndWindow(){
  openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc;
  talkEl.innerHTML = `<div class="who">Tutorial geschafft! <span class="dim">· Wie geht es weiter?</span></div>
    <p>Super, du bist jetzt registrierter Abenteurer der Gilde! Aufträge bekommst du am Aushängebrett und von Leuten mit einem gelben Ausrufezeichen über dem Kopf.</p>
    <p>Öffne danach die Karte – mit der Taste M oder dem Knopf „Karte“. Der gelbe Punkt zeigt dir, wohin du für deinen Auftrag als Nächstes musst. Auf der kleinen Karte oben rechts zeigt ein gelber Pfeil am Rand die Richtung.</p>
    <div class="menu row"><button class="btn" id="tutMap">Karte öffnen</button><button class="btn" data-bye>Los geht's!</button></div>`;
  $('tutMap').onclick = () => { closeOverlay(); openOverlay('map'); };
}
