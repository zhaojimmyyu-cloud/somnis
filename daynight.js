// ============================================================ Tag & Nacht, Mondphasen, Blutmond, Gasthaus-Schlaf
const DAYLEN = 1200, NIGHTLEN = 600, CYC = DAYLEN + NIGHTLEN;   // 20 min Tag, 10 min Nacht
const MOON_N = ['Neumond','Zunehmender Mond','Vollmond','Abnehmender Mond'];
const isNight = () => G.clock >= DAYLEN;
const moonPhase = (day = G.day) => day % 4;               // Tag 2, 6, 10 … = Vollmond
const isBloodDay = (day = G.day) => day % 8 === 6;          // jeder zweite Vollmond ist ein Blutmond
const isBlood = () => isNight() && isBloodDay();
function hourOf(c){ return c < DAYLEN ? 6 + c/DAYLEN*14 : (20 + (c - DAYLEN)/NIGHTLEN*10) % 24; }
const sm = v => { v = Math.max(0, Math.min(1, v)); return v*v*(3 - 2*v); };
function dayK(c){
  if (c < DAYLEN) return Math.min(0.15 + 0.85*sm(c/90), 0.22 + 0.78*sm((DAYLEN - c)/110));
  const n = c - DAYLEN; return 0.22*(1 - sm(n/70)) + 0.15*sm((n - (NIGHTLEN - 70))/70);
}
function duskK(c){ return Math.max(0, 1 - Math.abs(c - DAYLEN + 20)/130) + Math.max(0, 1 - Math.min(c, CYC - c)/130)*0.8; }
const C_DAY = new THREE.Color(SKY), C_NIGHT = new THREE.Color(0x1a2850), C_DUSK = new THREE.Color(0xd99a78), C_BLOOD = new THREE.Color(0x5a1418);
const C_SUN = new THREE.Color(0xfff3df), C_MOON = new THREE.Color(0x7a90d8), C_ORANGE = new THREE.Color(0xffb070), C_RED = new THREE.Color(0xff5040);
const C_HDAY = new THREE.Color(0xcfe3ff), C_HNIGHT = new THREE.Color(0x6a7ab8);
const tmpC = new THREE.Color(), tmpC2 = new THREE.Color();
// Sterne
const stars = (() => { const n = 500, pos = new Float32Array(n*3); for (let i=0;i<n;i++){ const a = Math.random()*Math.PI*2, e = 0.15 + Math.random()*1.3; pos[i*3] = Math.cos(a)*Math.cos(e)*400; pos[i*3+1] = Math.sin(e)*400; pos[i*3+2] = Math.sin(a)*Math.cos(e)*400; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({color:0xffffff, size:1.6, sizeAttenuation:false, transparent:true, opacity:0, fog:false, depthWrite:false})); p.frustumCulled = false; scene.add(p); return p; })();
// Laternen leuchten nachts (ein Punkt-Sprite je Laterne)
const lampGlow = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'), gr = c.createRadialGradient(32,32,0,32,32,32);
  gr.addColorStop(0,'rgba(255,230,160,1)'); gr.addColorStop(0.25,'rgba(255,200,110,.6)'); gr.addColorStop(1,'rgba(255,180,80,0)'); c.fillStyle = gr; c.fillRect(0,0,64,64);
  const pos = new Float32Array(LAMPS.length*3); LAMPS.forEach(([x,z],i) => { pos[i*3] = x; pos[i*3+1] = 2.95; pos[i*3+2] = z; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({map:new THREE.CanvasTexture(cv), size:3.2, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending})); p.frustumCulled = false; world.add(p); return p; })();
const lampPool = (() => { const n = LAMPS.length, g = new THREE.CircleGeometry(1, 18); g.rotateX(-Math.PI/2); const C = []; for (let i = 0; i < g.attributes.position.count; i++) C.push(...(i ? [0, 0, 0] : [1, 0.68, 0.34])); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({vertexColors:true, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending, fog:false}), n), mx = new THREE.Matrix4(); LAMPS.forEach(([x, z], i) => { mx.makeScale(5, 1, 5); mx.setPosition(x, 0.05, z); m.setMatrixAt(i, mx); }); m.frustumCulled = false; m.renderOrder = 1; world.add(m); return m; })();   // Lichtkegel der Laternen am Boden
const hemiL = scene.children.find(o => o.isHemisphereLight);
const C_RZ = new THREE.Color(0x857aa0);   // Schlafzone: violetter Dunst
function applySky(){
  const c = CUT.clock ?? G.clock, k = dayK(c), dk = duskK(c), blood = CUT.clock === undefined && isBlood();
  tmpC.copy(blood ? C_BLOOD : C_NIGHT).lerp(C_DAY, k).lerp(C_DUSK, Math.min(1, dk)*0.55);
  { const rz = typeof redZone === 'function' ? redZone(player.pos.x, player.pos.z) : 0; if (rz > 0) tmpC.lerp(C_RZ, Math.min(0.55, rz*0.9));   // rote Zone: Staub in der Luft
    scene.fog.near = 46 - rz*26; scene.fog.far = 96 - rz*38; }
  scene.background.copy(tmpC); scene.fog.color.copy(tmpC);
  tmpC2.copy(blood ? C_RED : C_MOON).lerp(C_SUN, k).lerp(C_ORANGE, Math.min(1, dk)*0.5); sun.color.copy(tmpC2);
  sun.intensity = (blood ? 0.4 : 0.34) + 0.44*k; hemiL.intensity = 0.34 + 0.24*k; hemiL.color.copy(C_HNIGHT).lerp(C_HDAY, k);
  scene.fog.near = 40 + 6*k; scene.fog.far = 84 + 12*k;
  cloudSea.material.color.setRGB(0.93*(0.25 + 0.75*k), 0.95*(0.25 + 0.75*k), 0.98*(0.3 + 0.7*k));
  const nightV = 1 - sm(k*3); stars.material.opacity = nightV*0.85; stars.position.copy(camera.position); stars.visible = mode === 'over';
  stars.material.color.setHex(blood ? 0xff9a9a : 0xffffff);
  lampGlow.material.opacity = nightV; lampPool.material.opacity = nightV*0.5; lampPool.visible = nightV > 0.02; for (const m of FACADES) m.emissiveIntensity = nightV*0.95; BULB_M.emissiveIntensity = 0.3 + nightV*0.9; BAU_M.glas.emissiveIntensity = 0.04 + nightV*0.9; BAU_M.uhr.emissiveIntensity = 0.08 + nightV*0.55; BAU_M.licht.emissiveIntensity = 0.5 + nightV*0.6;
}
// ---------- Uhr & Mond im HUD
const clockEl = document.createElement('div'); clockEl.id = 'clock'; clockEl.innerHTML = '<canvas width="44" height="44"></canvas><span></span>'; $('hud').appendChild(clockEl);
function drawMoon(cv, phase, blood){
  const c = cv.getContext('2d'), r = 17; c.clearRect(0,0,44,44); c.save(); c.translate(22,22);
  c.fillStyle = '#2a2a3a'; c.beginPath(); c.arc(0,0,r,0,7); c.fill();
  const lit = blood ? '#e04040' : '#f4ecc8';
  c.fillStyle = lit;
  if (phase === 2){ c.beginPath(); c.arc(0,0,r,0,7); c.fill(); }
  else if (phase === 1 || phase === 3){ c.beginPath(); c.arc(0,0,r,-Math.PI/2,Math.PI/2, phase === 3); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.5; c.beginPath(); c.arc(0,0,r,0,7); c.stroke(); c.restore();
}
function drawSun(cv, k){ const c = cv.getContext('2d'); c.clearRect(0,0,44,44); c.fillStyle = '#ffd84a'; c.beginPath(); c.arc(22,22,9,0,7); c.fill(); c.strokeStyle = '#ffd84a'; c.lineWidth = 2.5; for (let i=0;i<8;i++){ const a = i*Math.PI/4; c.beginPath(); c.moveTo(22 + Math.cos(a)*12, 22 + Math.sin(a)*12); c.lineTo(22 + Math.cos(a)*17, 22 + Math.sin(a)*17); c.stroke(); } }
let clockT = 0;
function updateClockHud(){
  const h = hourOf(G.clock), hh = Math.floor(h), mm = Math.floor((h - hh)*60/10)*10;
  const night = isNight(), ph = moonPhase(), blood = isBloodDay();
  if (night) drawMoon(clockEl.firstChild, ph, blood); else drawSun(clockEl.firstChild);
  const toFull = (2 - (G.day % 4) + 4) % 4;
  let moonTxt = MON_TXT();
  function MON_TXT(){
    if (blood) return night ? '<b class="blood">Blutmond!</b>' : '<b class="blood">Heute Nacht: Blutmond</b>';
    if (ph === 2) return night ? 'Vollmond' : 'Heute Nacht: Vollmond';
    return `${MOON_N[ph]} · Vollmond in ${toFull} ${toFull === 1 ? 'Tag' : 'Tagen'}`;
  }
  clockEl.lastChild.innerHTML = `<b>Tag ${G.day}</b> · ${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')} Uhr<br><small>${moonTxt}</small>`;
  clockEl.classList.toggle('night', night); clockEl.classList.toggle('bloodm', isBlood());
}
// ---------- Zeit läuft
let nightSpawnT = 8;
function updateDayNight(dt){
  const before = G.clock;
  G.clock += dt;
  if (before < DAYLEN && G.clock >= DAYLEN){
    if (isBloodDay()){ sys('Der Blutmond steigt auf! Die Somniden werden rasend …'); sfx('charge'); }
    else { sys(moonPhase() === 2 ? 'Die Nacht bricht herein – Vollmond. Mehr Somniden sind unterwegs.' : 'Die Nacht bricht herein. Bleib in der Nähe der Laternen …'); }
  }
  if (G.clock >= CYC){ G.clock -= CYC; newDay(); }
  if (mode === 'over') applySky();
  clockT -= dt; if (clockT <= 0){ clockT = 0.5; updateClockHud(); }
  nightSpawns(dt);
}
function newDay(){
  G.day++;
  sys(`Ein neuer Morgen – Tag ${G.day}.` + (isBloodDay() ? ' Heute Nacht steigt der Blutmond auf!' : moonPhase() === 2 ? ' Heute Nacht ist Vollmond.' : ''));
  for (const e of [...enemies]) if (e.night && !e.dead && (e.state !== 'chase' || Math.hypot(e.pos.x-player.pos.x, e.pos.z-player.pos.z) > 14)) e.remove();
}
const NIGHT_KINDS = ['wiedergaenger','wiedergaenger','nachtmahr','skelett','fledermaus','irrlicht'];
function nightSpawns(dt){
  if (mode !== 'over' || !isNight() || player.safe || player.dead || riding || overlay || lagerNah()) return;
  nightSpawnT -= dt; if (nightSpawnT > 0) return;
  const blood = isBlood(), full = moonPhase() === 2;
  nightSpawnT = blood ? 7 : full ? 14 : 22;
  if (enemies.filter(e => e.night && !e.dead).length >= (blood ? 16 : full ? 10 : 7)) return;
  let x, z, ok = false;
  for (let k=0;k<10 && !ok;k++){ const a = Math.random()*Math.PI*2, d = 24 + Math.random()*10; x = player.pos.x + Math.cos(a)*d; z = player.pos.z + Math.sin(a)*d;
    ok = Math.abs(x) < HALF-10 && Math.abs(z) < HALF-10 && !inTown(x, z, 25) && !inLake(x, z, 2) && terrH(x, z) < 25; }
  if (!ok) return;
  const g0 = TOWNS[0], lvl = Math.min(30, 1 + Math.floor(Math.hypot(x-g0.x, z-g0.z)/230) + (blood ? 2 : 0));
  const pool = NIGHT_KINDS.filter(k => MON[k] && MON[k].lv[0] <= lvl + 1);
  const kind = pool[Math.floor(Math.random()*pool.length)], n = (blood ? 2 : 1) + Math.floor(Math.random()*(blood ? 3 : 2));
  const camp = {x, z, list:[], leash:140}; if (blood) camp.tier = Math.random() < 0.5 ? 1 : 0;
  for (let i=0;i<n;i++){ const e = new Enemy(kind, lvl, x + (Math.random()-0.5)*4, z + (Math.random()-0.5)*4, camp); e.night = true; if (blood) e.xp = Math.floor(e.xp*1.5); e.state = 'chase'; }
}
// ---------- Schlafen im Gasthaus
const sleepEl = document.createElement('div'); sleepEl.id = 'sleep'; sleepEl.innerHTML = '<div>Z z z …</div>'; document.body.appendChild(sleepEl);
function innPrice(t){ const r = typeof repRank === 'function' ? repRank(townRep(t)) : 0; const p = t.city ? 15 : 10; return r >= 3 ? 0 : r >= 2 ? Math.ceil(p/2) : p; }
function rentRoom(t, door){
  const p = innPrice(t), h = hourOf(G.clock), canSleep = isNight() || h >= 18;
  openOverlay('talk'); sfx('talk');
  const where = `Gasthaus in ${esc(t.name)}`;
  let text = canSleep ? `Ein Zimmer für die Nacht kostet <b>${p} Gold</b>. Frühstück inklusive! Du wachst morgens ausgeruht auf, und wenn dir draußen etwas zustößt, bringt man dich hierher zurück.`
    : `Ein Zimmer kostet <b>${p} Gold</b> – aber zum Schlafen ist es noch zu früh (ab 18 Uhr). Ich kann dir das Bett aber schon reservieren: Wenn dir draußen etwas zustößt, bringt man dich hierher.`;
  if (G.bed && G.bed.t === t.id && !G.bed.lager && !G.bed.hut) text += `<div class="dim" style="margin-top:6px">Dein Bett steht bereits hier.</div>`;
  talkNpc = null; talkEl.innerHTML = `<div class="who">Wirtin · <span class="dim">${where}</span></div><div>${text}</div><div class="btns">${canSleep ? `<button class="btn" data-sleep ${G.gold >= p ? '' : 'disabled'}>Schlafen (${p} Gold)</button>` : `<button class="btn" data-reserve ${G.gold >= 5 ? '' : 'disabled'}>Bett reservieren (5 Gold)</button>`}<button class="btn" data-bye>Nein danke</button></div>`;
  talkEl.querySelector('[data-bye]').onclick = () => closeOverlay();
  const setBed = () => { G.bed = {t:t.id, x:door.x, z:door.z}; };
  const b1 = talkEl.querySelector('[data-sleep]'); if (b1) b1.onclick = () => { G.gold -= p; setBed(); closeOverlay(); goSleep(t); };
  const b2 = talkEl.querySelector('[data-reserve]'); if (b2) b2.onclick = () => { G.gold -= 5; setBed(); closeOverlay(); sys(`Dein Bett im Gasthaus von ${t.name} ist dein neuer Rückkehrpunkt.`); saveGame(false); };
}
function goSleep(t){
  sleepEl.classList.add('on'); sfx('brew');
  setTimeout(() => {
    G.day++; G.clock = 30; player.hp = maxHp(); player.st = maxSt(); muedeAus();
    for (const e of [...enemies]) if (e.night) e.remove();
    sys(`Du schläfst tief und fest … Guten Morgen, Tag ${G.day}! Dein Rückkehrpunkt ist jetzt ${t.name}.` + (isBloodDay() ? ' Heute Nacht: Blutmond!' : ''));
    updateClockHud(); saveGame(false);
  }, 1500);
  setTimeout(() => sleepEl.classList.remove('on'), 3200);
}
