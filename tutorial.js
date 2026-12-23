// ============================================================ Tutorial für neue Spiele: Pfeile am Boden zum nächsten Ziel
const tutArrows = new THREE.Group(); scene.add(tutArrows);
{
  const shp = new THREE.Shape(); shp.moveTo(0, 0.55); shp.lineTo(0.5, -0.05); shp.lineTo(0.28, -0.05); shp.lineTo(0, 0.25); shp.lineTo(-0.28, -0.05); shp.lineTo(-0.5, -0.05); shp.closePath();
  const geo = new THREE.ShapeGeometry(shp); geo.rotateX(-Math.PI/2);
  for (let i=0;i<7;i++){ const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({color:0xffd24a, transparent:true, opacity:0.9, depthWrite:false})); m.renderOrder = 5; tutArrows.add(m); }
}
const tutBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 30, 10, 1, true), new THREE.MeshBasicMaterial({color:0xffd24a, transparent:true, opacity:0.22, depthWrite:false, side:THREE.DoubleSide}));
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
// Weg zum Ziel: durch das Stadttor statt quer durch Zaun oder Mauer (bei der Übungswiese über den Feldweg)
function tutRoute(px, pz, tx, tz){
  if (mode !== 'over') return [[px, pz], [tx, tz]];
  const tIn = TOWNS.find(t => Math.hypot(t.x-px, t.z-pz) < t.r), tTg = TOWNS.find(t => Math.hypot(t.x-tx, t.z-tz) < t.r);
  if (tIn === tTg) return [[px, pz], [tx, tz]];
  const pts = [[px, pz]];
  const viaGate = (t, from, to, out) => { let best = null, bd = 1e9; for (const g of t.gates){ const ix = t.x + Math.cos(g)*(t.r - 5), iz = t.z + Math.sin(g)*(t.r - 5), ox = t.x + Math.cos(g)*(t.r + 5), oz = t.z + Math.sin(g)*(t.r + 5); const d = out ? Math.hypot(ix-from[0], iz-from[1]) + Math.hypot(ox-to[0], oz-to[1]) : Math.hypot(ox-from[0], oz-from[1]) + Math.hypot(ix-to[0], iz-to[1]); if (d < bd){ bd = d; best = out ? [[ix, iz], [ox, oz]] : [[ox, oz], [ix, iz]]; } } return best; };
  if (tIn){ const gw = viaGate(tIn, [px, pz], [tx, tz], true); pts.push(...streetRoute(tIn, [px, pz], gw[0]), ...gw); }
  if (TUT_CAMP && TUT_CAMP.path && Math.hypot(tx - TUT_CAMP.x, tz - TUT_CAMP.z) < 30 && !tTg){ const last = pts[pts.length-1]; let j0 = 0, bd = 1e9; TUT_CAMP.path.forEach((p, j) => { const dd = Math.hypot(p[0]-last[0], p[1]-last[1]); if (dd < bd){ bd = dd; j0 = j; } }); for (let j=j0+1;j<TUT_CAMP.path.length - 1;j++) pts.push(TUT_CAMP.path[j]); }
  if (tTg){ const gw = viaGate(tTg, pts[pts.length-1], [tx, tz], false); pts.push(...gw, ...streetRoute(tTg, gw[1], [tx, tz])); }
  pts.push([tx, tz]); return pts;
}
// Aktueller Schritt: {x, z, text} oder null
function tutStep(){
  if (G.tut === undefined || G.tut >= 99 || mode === 'dun') return null;
  const mira = tutMira(); if (!mira) return null;
  if (!G.hutOut){   // Start in der Hütte: hinaus und dem Waldweg nach Morgenrot folgen
    const g = TOWNS[0];
    if (mode === 'int'){ if (inside && inside.door && inside.door.hut){ const ex = inside.spots.find(s => s.label === 'Hütte verlassen'); if (ex) return {x:ex.x, z:ex.z, text:'Du erwachst in deiner <b>Holzhütte</b> im Wald. Geh zur Tür und nach draußen.'}; } return null; }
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
    const b = spot('Aushängebrett') || spot('Treppe nach unten'); if (b) return {x:b.x, z:b.z, text:`Am <b>Aushängebrett</b> findest du Gildenaufträge. Nimm einen an!`};
    return null;
  }
  G.tut = 99; tutEndPending = true; sfx('level'); saveGame(false);
  return null;
}
function updateTutorial(dt){
  tutT -= dt; tutPhase += dt;
  const el = $('tut');
  if (!started || player.dead){ el.style.display = 'none'; tutArrows.visible = tutBeam.visible = false; return; }
  if (tutT <= 0){ tutT = 0.25; const s = tutStep(); updateTutorial.s = s;
    if (s){ if (s.text !== tutLast){ $('tutT').innerHTML = s.text; tutLast = s.text; } el.style.display = 'flex'; } else el.style.display = 'none'; }
  if (tutEndPending && !overlay){ tutEndPending = false; tutEndWindow(); }
  const s = updateTutorial.s;
  if (!s || overlay){ tutArrows.visible = tutBeam.visible = false; return; }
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
$('tutX').onclick = () => { G.tut = 99; $('tut').style.display = 'none'; tutArrows.visible = tutBeam.visible = false; message('Tutorial ausgeblendet.', '#ffe0a0'); };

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

// Abschlussfenster: wie es weitergeht
function tutEndWindow(){
  openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc;
  talkEl.innerHTML = `<div class="who">Tutorial geschafft! <span class="dim">· Wie geht es weiter?</span></div>
    <p>Super, du bist jetzt registrierter Abenteurer der Gilde! Aufträge bekommst du am Aushängebrett und von Leuten mit einem gelben Ausrufezeichen über dem Kopf.</p>
    <p>Öffne danach die Karte – mit der Taste M oder dem Knopf „Karte“. Der gelbe Punkt zeigt dir, wohin du für deinen Auftrag als Nächstes musst. Auf der kleinen Karte oben rechts zeigt ein gelber Pfeil am Rand die Richtung.</p>
    <div class="menu row"><button class="btn" id="tutMap">Karte öffnen</button><button class="btn" data-bye>Los geht's!</button></div>`;
  $('tutMap').onclick = () => { closeOverlay(); openOverlay('map'); };
}
