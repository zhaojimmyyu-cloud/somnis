// ============================================================ Kutschen: Schnellreise zwischen Orten
const COACH = [];   // je Ort eine Station
let riding = null;
function makeCoach(){
  const g = new THREE.Group(), wood = lm(0x7a4a24), dark = lm(0x3a2412), gold = lm(0xd8b048), wheels = [];
  const cab = new THREE.Group(); g.add(cab); cab.position.z = 1.2;
  const body = new THREE.Mesh(box(1.5,1.15,2.0), lm(0x8a2a2a)); body.position.y = 1.25; body.castShadow = true; cab.add(body);
  const trim = new THREE.Mesh(box(1.56,0.12,2.06), wood); trim.position.y = 0.7; cab.add(trim);
  const roof = new THREE.Mesh(box(1.7,0.14,2.2), dark); roof.position.y = 1.9; cab.add(roof);
  const roof2 = new THREE.Mesh(box(1.4,0.12,1.9), wood); roof2.position.y = 2.02; cab.add(roof2);
  for (const s of [-1,1]){ const w = new THREE.Mesh(box(0.02,0.45,0.6), new THREE.MeshBasicMaterial({color:0x22303a})); w.position.set(s*0.76,1.4,0); cab.add(w); const fr = new THREE.Mesh(box(0.03,0.52,0.06), gold); fr.position.set(s*0.77,1.4,0); cab.add(fr); }
  const lamp = new THREE.Mesh(box(0.14,0.2,0.14), new THREE.MeshBasicMaterial({color:0xffd080})); lamp.position.set(0.82,1.8,-1); cab.add(lamp);
  for (const [x,z,r] of [[-0.85,0.6,0.55],[0.85,0.6,0.55],[-0.85,-0.75,0.42],[0.85,-0.75,0.42]]){
    const wh = new THREE.Group(); wh.position.set(x, r, z); cab.add(wh);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 4, 12), dark); rim.rotation.y = Math.PI/2; wh.add(rim);
    for (let k=0;k<4;k++){ const sp = new THREE.Mesh(box(0.04, r*2, 0.05), wood); sp.rotation.x = k*Math.PI/4; wh.add(sp); }
    wheels.push(wh);
  }
  const bench = new THREE.Mesh(box(1.2,0.12,0.5), wood); bench.position.set(0,1.45,-1.15); cab.add(bench);
  const foot = new THREE.Mesh(box(1.2,0.5,0.08), wood); foot.position.set(0,1.15,-1.4); cab.add(foot);
  for (const s of [-1,1]){ const sh = new THREE.Mesh(box(0.06,0.06,2.0), wood); sh.position.set(s*0.4,0.95,-0.3); g.add(sh); }
  const driver = person(0, 0, 0x3a5a3a, null, 'kutscher');
  world.remove(driver); driver.position.set(0, 1.0, 1.2 - 1.05); driver.scale.setScalar(0.9); g.add(driver);
  const horses = [makeHorse(0x7a5030), makeHorse(0xe8e0d0)];
  horses[0].g.position.set(-0.45, 0, -1.9); horses[1].g.position.set(0.45, 0, -1.9); for (const h of horses) g.add(h.g);
  return {g, wheels, horses, driver};
}
function animCoach(c, speed, dt){
  c.ph = (c.ph || 0) + dt*speed*1.6;
  for (const w of c.wheels) w.rotation.x -= dt*speed*1.9;
  c.horses.forEach((h, hi) => h.gait(c.ph + hi*0.7, speed > 0.2 ? 0.75 : 0, 0, dt));
}
function setupCoaches(){
  for (const t of TOWNS){
    // Ausfahrt nehmen, an der eine Straße beginnt
    const seg = roadSegs.find(s => Math.abs(s[0]-t.x) < 0.1 && Math.abs(s[1]-t.z) < 0.1);
    const ga = seg ? Math.atan2(seg[3]-seg[1], seg[2]-seg[0]) : t.gates[0];
    const ox = Math.cos(ga), oz = Math.sin(ga), px = -oz, pz = ox;
    const rp = d => [t.x + ox*(t.r + d), t.z + oz*(t.r + d)];
    const [bx, bz] = rp(9), sx = bx + px*7, sz = bz + pz*7;
    const c = makeCoach(); c.g.position.set(sx, 0, sz); c.g.rotation.y = Math.atan2(-ox, -oz); world.add(c.g);
    const sign = new THREE.Group(); const post = mesh(cyl(0.06,0.07,2.2,5), 0x5a3a1e); post.position.y = 1.1; sign.add(post);
    const board = mesh(box(1.1,0.5,0.06), 0xc8a060); board.position.y = 1.9; sign.add(board);
    sign.position.set(sx - ox*3.5 + px*2.2, 0, sz - oz*3.5 + pz*2.2); world.add(sign);
    const lab = label('Pferdewagen', '#ffe3a3', sign.position.x, 2.9, sign.position.z, 3); lab.visible = true;
    addOb(sx - ox*1.2, sz - oz*1.2, 1.2);
    const W = (lx, lz) => { const v = new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0,1,0), c.g.rotation.y); return [sx + v.x, sz + v.z]; };
    c.driver.visible = false;
    const [mx2, mz2] = W(1.7, -2.6), man = person(mx2, mz2, 0x3a5a3a, null, 'kutscher');
    man.rotation.y = c.g.rotation.y + Math.PI/2;
    const [dx2, dz2] = W(1.5, 1.2);
    const st = {t, x:sx, z:sz, ox, oz, px, pz, rp, c, sign, man, door:[dx2, dz2]};
    COACH.push(st);
    interact.push({type:'coachman', st, t, x:mx2, z:mz2});
    interact.push({type:'coach', st, t, x:dx2, z:dz2});
  }
}
function coachmanTalk(st){
  openOverlay('talk'); sfx('talk'); talkNpc = null;
  const dests = COACH.filter(o => o !== st && discovered.towns[o.t.id]).sort((a,b) => Math.hypot(a.t.x-st.t.x, a.t.z-st.t.z) - Math.hypot(b.t.x-st.t.x, b.t.z-st.t.z)).slice(0, 6);
  const list = dests.length ? dests.map(o => `${esc(o.t.name)} (${ruf(Math.hypot(o.t.x-st.t.x, o.t.z-st.t.z))} Ruf) – ${coachPrice(st.t, o.t)} Gold`).join('<br>') : 'Noch nirgendwohin – erst musst du die anderen Orte selbst entdecken.';
  talkEl.innerHTML = `<div class="who">Fuhrmann · <span class="dim">${esc(st.t.name)}</span></div><div>Hoho, die Pferde sind ausgeruht! Steig hinten auf den Wagen, dann bringe ich dich, wohin du willst. Bezahlt wird drinnen.<div class="qbox" style="display:block;margin-top:8px">${list}</div></div><div class="btns"><button class="btn" data-board>Einsteigen</button><button class="btn" data-bye>Danke</button></div>`;
  talkEl.querySelector('[data-bye]').onclick = () => closeOverlay();
  talkEl.querySelector('[data-board]').onclick = () => { closeOverlay(); boardCoach(st); };
}
function boardCoach(st){
  player.inCoach = st; yaw.visible = false; player.pos.set(st.x, 0, st.z); player.vx = player.vz = 0; sfx('stairs');
  message('Du sitzt auf dem Pferdewagen.', '#ffe3a3');
  openCoach(st);
}
function leaveCoach(){
  const st = player.inCoach; if (!st) return; player.inCoach = null; yaw.visible = true;
  player.pos.set(st.door[0], 0, st.door[1]); camSnap = true;
}
const coachPrice = (a, b) => 15 + Math.floor(Math.hypot(a.x-b.x, a.z-b.z)/450)*5;
function openCoach(st){
  curCoach = st; openOverlay('craft'); craftEl.dataset.mode = 'coach';
  const dests = COACH.filter(o => o !== st && discovered.towns[o.t.id]).sort((a,b) => Math.hypot(a.t.x-st.t.x, a.t.z-st.t.z) - Math.hypot(b.t.x-st.t.x, b.t.z-st.t.z));
  const list = dests.map(o => { const p = coachPrice(st.t, o.t), km = ruf(Math.hypot(o.t.x-st.t.x, o.t.z-st.t.z)) + ' Ruf';
    return `<div class="rc row2"><span class="rci s">${svgWrap(IC[o.t.city ? 'hall' : 'guild']('#c8a060'))}</span><span><b>${esc(o.t.name)}</b> <span class="dim">${o.t.city ? 'Großstadt' : 'Dorf'} · ${km}</span></span><span>${p} Gold</span><button class="btn" data-ride="${o.t.id}" ${G.gold >= p ? '' : 'disabled'}>Fahren</button></div>`; }).join('');
  craftEl.innerHTML = `<button class="btn x" data-close aria-label="Aussteigen">✕</button><h2>Pferdewagen · ${esc(st.t.name)}</h2>
    <div class="gold">Dein Gold: <b>${G.gold}</b></div>
    <div class="dim" style="margin:6px 0 10px">Der Fuhrmann ruft nach hinten: „Wohin soll's gehen? Ich fahre nur zu Orten, die du schon kennst.“</div>
    <div class="list">${list || '<div class="dim">Du kennst noch keinen anderen Ort. Erkunde die Welt zu Fuß – danach fährt dich der Pferdewagen hin.</div>'}</div>
    <div style="text-align:center;margin-top:10px"><button class="btn" data-exit>Aussteigen</button></div>`;
  craftEl.querySelector('[data-exit]').onclick = () => closeOverlay();
  craftEl.querySelector('[data-close]').onclick = () => closeOverlay();
}
let curCoach = null;
craftEl.addEventListener('click', e => {
  const b = e.target.closest('button[data-ride]'); if (!b || !curCoach) return;
  const to = COACH.find(o => o.t.id === b.dataset.ride), p = coachPrice(curCoach.t, to.t);
  if (G.gold < p) return;
  G.gold -= p; sfx('coin'); player.inCoach = null; closeOverlay(); startRide(curCoach, to); e.stopPropagation();
}, true);
function startRide(from, to){
  const c = makeCoach(); world.add(c.g);
  from.c.g.visible = false;
  riding = {from, to, c, phase:'depart', t:0, path:[[from.x, from.z], from.rp(16), from.rp(80)], seg:0, spd:0};
  riding.c.g.position.set(from.x, terrH(from.x, from.z), from.z);
  yaw.visible = false; attackHeld = false;
  message(`Der Pferdewagen fährt los – nach ${to.t.name}.`, '#ffe3a3');
}
function followPath(r, dt, vmax, decel){
  const [tx, tz] = r.path[r.seg + 1], g = r.c.g, dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz);
  const last = r.seg + 2 >= r.path.length;
  r.spd = decel && last ? Math.min(r.spd + dt*4, Math.max(1.2, d*0.9), vmax) : Math.min(vmax, r.spd + dt*4);
  const want = Math.atan2(-dx, -dz); let da = want - g.rotation.y; while (da > Math.PI) da -= Math.PI*2; while (da < -Math.PI) da += Math.PI*2; g.rotation.y += da*Math.min(1, dt*3);
  const st = Math.min(d, r.spd*dt); g.position.x += dx/d*st; g.position.z += dz/d*st; g.position.y = terrH(g.position.x, g.position.z);
  animCoach(r.c, r.spd, dt);
  if (d < 0.6){ if (last) return true; r.seg++; }
  return false;
}
function updateRide(dt){
  const r = riding; r.t += dt;
  r.hoof = (r.hoof || 0) - dt; if (r.spd > 1 && r.hoof <= 0){ r.hoof = 0.55; sfx('horse'); }
  if (r.phase === 'depart'){
    const done = followPath(r, dt, 11, false);
    if (r.t > 5 || done){ r.phase = 'travel'; r.t = 0; showTravel(r); }
  } else if (r.phase === 'travel'){
    const total = 16, k = Math.min(1, r.t/total); drawTravel(r, k);
    if (r.t >= total) beginArrive(r);
  } else if (r.phase === 'arrive'){
    if (followPath(r, dt, 10, true) || r.t > 9){ r.spd = 0; animCoach(r.c, 0, dt); r.phase = 'out'; r.t = 0; }
  } else if (r.phase === 'out' && r.t > 0.6) endRide(r);
  if (r.phase !== 'travel'){ player.pos.set(r.c.g.position.x, r.c.g.position.y, r.c.g.position.z); player.vx = player.vz = 0; }
}
function beginArrive(r){
  if (r.phase !== 'travel') return;
  const to = r.to; hideTravel();
  r.phase = 'arrive'; r.t = 0; r.seg = 0; r.spd = 8;
  r.path = [to.rp(70), to.rp(16), [to.x, to.z]];
  to.c.g.visible = false;
  r.c.g.position.set(r.path[0][0], terrH(r.path[0][0], r.path[0][1]), r.path[0][1]); r.c.g.rotation.y = Math.atan2(to.ox, to.oz);
  camSnap = true;
}
function endRide(r){
  world.remove(r.c.g); r.from.c.g.visible = true; r.to.c.g.visible = true;
  player.pos.set(r.to.x + r.to.px*2.2, 0, r.to.z + r.to.pz*2.2); player.pos.y = terrH(player.pos.x, player.pos.z);
  yaw.visible = true; riding = null; camSnap = true;
  sys(`Angekommen in ${r.to.t.name}.`); saveGame(false);
}
// Reisebildschirm mit Karte
const travelEl = document.createElement('div'); travelEl.id = 'travel'; travelEl.innerHTML = `<div class="card"><h2 id="trT"></h2><canvas id="trC" width="420" height="300"></canvas><div class="dim" id="trS"></div><button class="btn" id="trSkip">Überspringen</button></div>`; document.body.appendChild(travelEl);
$('trSkip').onclick = () => { if (riding) beginArrive(riding); };
function showTravel(r){ travelEl.style.display = 'grid'; $('trT').textContent = `Unterwegs nach ${r.to.t.name}`; streamChunks(0);
  player.pos.set(r.to.rp(70)[0], 0, r.to.rp(70)[1]); }
function hideTravel(){ travelEl.style.display = 'none'; }
function drawTravel(r, k){
  const cv = $('trC'), c = cv.getContext('2d'), a = r.from.t, b = r.to.t;
  const cx = (a.x+b.x)/2, cz = (a.z+b.z)/2, span = Math.max(500, Math.abs(a.x-b.x)*1.4, Math.abs(a.z-b.z)*1.4*1.4), s = cv.width/span;
  const sx = (cx - span/2 + HALF)*PXM, sz = (cz - span/2*0.714 + HALF)*PXM;
  c.fillStyle = '#e8dcc0'; c.fillRect(0,0,cv.width,cv.height);
  c.drawImage(mapCanvas, sx, sz, span*PXM, span*0.714*PXM, 0, 0, cv.width, cv.height);
  c.fillStyle = 'rgba(120,80,30,.15)'; c.fillRect(0,0,cv.width,cv.height);
  const X = x => (x - (cx - span/2))*s, Z = z => (z - (cz - span*0.357))*s;
  c.setLineDash([8,6]); c.strokeStyle = '#6a3a14'; c.lineWidth = 3; c.beginPath(); c.moveTo(X(a.x), Z(a.z)); c.lineTo(X(b.x), Z(b.z)); c.stroke(); c.setLineDash([]);
  for (const t of [a,b]){ c.fillStyle = '#7a2a1a'; c.beginPath(); c.arc(X(t.x), Z(t.z), 6, 0, 7); c.fill(); c.fillStyle = '#2a1608'; c.font = '700 14px Inter'; c.textAlign = 'center'; c.fillText(t.name, X(t.x), Z(t.z) - 11); }
  const px = X(a.x + (b.x-a.x)*k), pz = Z(a.z + (b.z-a.z)*k), bob = Math.sin(performance.now()*0.02)*1.5;
  c.font = '26px serif'; c.fillText('🐎', px, pz + 9 + bob);
  $('trS').textContent = `Fahrt: ${Math.round(k*100)} %`;
}

setupCoaches();
