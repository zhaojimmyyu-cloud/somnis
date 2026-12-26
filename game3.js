// ============================================================ Effekte
const hud = $('hud'), pops = [], vtmp = new THREE.Vector3();
function project(x,y,z){ vtmp.set(x,y,z).project(camera); return [(vtmp.x*0.5+0.5)*innerWidth, (-vtmp.y*0.5+0.5)*innerHeight, vtmp.z < 1]; }
function popup(pos, h, text, color, size=22){
  const el = document.createElement('div'); el.className = 'pop out'; el.textContent = text; el.style.color = color; el.style.fontSize = size+'px'; hud.appendChild(el);
  pops.push({el, x:pos.x+rand(-.3,.3), y:pos.y+h, z:pos.z, t:0});
}
function updatePops(dt){
  for (let i=pops.length-1;i>=0;i--){
    const p = pops[i]; p.t += dt; p.y += dt*1.5; const [sx,sy] = project(p.x,p.y,p.z);
    p.el.style.left = sx+'px'; p.el.style.top = sy+'px'; p.el.style.opacity = p.t < 0.3 ? 1 : Math.max(0, 1-(p.t-0.3)/0.5);
    if (p.t > 0.8){ p.el.remove(); pops.splice(i,1); }
  }
}
function message(text, color, isSys){   // isSys: Systemnachricht, größer, mit Kopfzeile und länger sichtbar
  const boxEl = $('msgs'), el = document.createElement('div');
  el.className = 'msg out'; el.textContent = text; el.style.color = color;
  if (isSys){ el.classList.add('sys'); const tag = document.createElement('b'); tag.textContent = 'System'; el.prepend(tag); }
  boxEl.appendChild(el);
  const ct = $('ctl').getBoundingClientRect(), low = Math.min(innerHeight - (settings.touch ? 90 : 230), ct.height ? ct.top - 6 : 1e9);
  while (boxEl.children.length > (settings.touch ? 2 : 4) || boxEl.children.length > 1 && boxEl.getBoundingClientRect().bottom > low) boxEl.firstChild.remove();   // nie über die Leisten unten
  setTimeout(() => { el.style.opacity = 0; setTimeout(() => el.remove(), 700); }, isSys ? 9000 : 6000);
}
function fanGeo(radius, deg){
  const half = deg*Math.PI/360, seg = 16, v = [];
  for (let i=0;i<seg;i++){ const a0 = -half + 2*half*i/seg, a1 = -half + 2*half*(i+1)/seg; v.push(0,0,0, Math.sin(a0)*radius,0,-Math.cos(a0)*radius, Math.sin(a1)*radius,0,-Math.cos(a1)*radius); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v,3)); return g;
}

// ============================================================ Spieler
const START = homeDoor();   // Start vor der eigenen Hütte im Wald
const CD = {heavy:1.2, q:5, e:8, dodge:0.35, pot:1}, COST = {heavy:20, q:25, e:15};
const player = {pos:new THREE.Vector3(START.x,0,START.z), vx:0, vz:0, lx:0, lz:0, face:new THREE.Vector3(0,0,-1), hp:130, st:100, dead:false, aim:0, dodge:0, ddx:0, ddz:0, inv:0, perfect:false, stDelay:0, atk:0, combo:0, comboWin:0, cd:{heavy:0,q:0,e:0,dodge:0,pot:0}, flash:0, swing:0, swingFrom:1.3, spin:0, safe:null, respawn:'gruenau', stepT:0};
const yaw = new THREE.Group(), body = new THREE.Group(); yaw.add(body); scene.add(yaw);
const torsoMat = toonM();
let torsoColor = 0xffffff; const handV = new THREE.Vector3();
const weapon = new THREE.Group(); weapon.position.set(0.45,0.9,0); body.add(weapon); const weaponL = new THREE.Group(); body.add(weaponL);   // linke Hand: zweiter Dolch
const holster = new THREE.Group(); body.add(holster);   // die Waffe, die gerade nicht in der Hand ist
const headGear = new THREE.Group(), backGear = new THREE.Group(); body.add(headGear, backGear);
function buildWeapon(){
  weapon.clear();
  weaponL.clear(); const g = gearById(G.equip.weapon), t = g ? g.t : 'rost', m = weaponModel(t, g ? g.r : 0); const kl = g ? wtVon(GEAR[t]).klinge : 1; m.scale.z = kl; weapon.add(m); if (t === 'dolche'){ const l = weaponModel(t, g.r); l.scale.z = kl; weaponL.add(l); }
  weapon.rotation.y = 0.6;
  holster.clear(); { const a = G.gear && altWeapon(); if (a && !(G.hide || {}).weapon){ const T = GEAR[a.t], bow = !!WT[T.wt].ranged, bk = G.equip.back && !(G.hide || {}).back, m2 = weaponModel(a.t, a.r), kl = m2.scale.z = wtVon(T).klinge, t1 = new THREE.Group(); m2.rotation.x = bow ? 0 : -Math.PI/2; t1.add(m2); t1.rotation.z = bow ? 0.55 : -0.62; t1.position.set(bow ? 0 : 0.2, bow ? 1.24 : 1.42, bk ? 0.34 : 0.21); holster.add(t1); } }
  refreshPreview();
  weapon.visible = weaponL.visible = !(G.hide || {}).weapon && !G.schrank;
}
function buildGearLook(){ buildBody(); }
const slashMat = new THREE.MeshBasicMaterial({color:0xffffff, transparent:true, opacity:0, side:THREE.DoubleSide, forceSinglePass:true, depthWrite:false});
const slash = new THREE.Mesh(fanGeo(2,90), slashMat); slash.position.y = 0.15; yaw.add(slash);

function useSt(n){ if (player.st < n){ message('Nicht genug Ausdauer!', '#ffd84d'); return false; } player.st -= n; player.stDelay = 0.6; return true; }
// Automatisches Ziel (Touch): immer ein Monster, nie ein Baum. Friedliche Tiere nur, wenn man zu ihnen schaut und kein angriffslustiges Monster in Reichweite ist
const blickWinkel = o => { const dx = o.x - player.pos.x, dz = o.z - player.pos.z, d = Math.hypot(dx, dz) || 1; return Math.acos(Math.max(-1, Math.min(1, (dx*player.face.x + dz*player.face.z)/d))); };
function autoZiel(){ const R = weaponType().ranged ? 20 : 5; let best = null, bd = 1e9; for (const e of enemies){ if (e.dead) continue; const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z); if (d > R || e.neutralIdle && (e.wild || d > R*0.7 || blickWinkel(e.pos) > 0.9)) continue; const s = d + (e.neutralIdle ? 100 : 0); if (s < bd){ bd = s; best = e; } } return best; }
// Baum oder Fels direkt vor der Figur gemeint? Nicht, solange ein Monster angreift, nahe ist oder genauer in Blickrichtung steht
function baumGemeint(n){ if (enemies.some(e => { if (e.dead || e.neutralIdle) return false; const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z); return d < 7 || d < 18 && e.state !== 'idle' && e.state !== 'return'; })) return false; const z = autoZiel(); return !z || blickWinkel(n) < Math.min(1.2, blickWinkel(z.pos)); }
function aimDir(){
  if (settings.touch || !mouseSeen){
    const best = autoZiel(); if (best) return new THREE.Vector3(best.pos.x-player.pos.x, 0, best.pos.z-player.pos.z).normalize();
    return player.face.clone();
  }
  const d = new THREE.Vector3(mouseGround.x-player.pos.x, 0, mouseGround.z-player.pos.z);
  if (d.lengthSq() < 0.01) return player.face.clone();
  d.normalize();
  // Fernkampf: leichte Zielhilfe zum Gegner, der am nächsten an der Zielrichtung steht
  if (weaponType().ranged){ let best = null, bs = 0.32; for (const e of enemies){ if (e.dead || e.neutralIdle) continue; const ex = e.pos.x-player.pos.x, ez = e.pos.z-player.pos.z, dl = Math.hypot(ex, ez); if (dl > 22 || dl < 0.5) continue; const a = Math.acos(Math.max(-1, Math.min(1, (ex*d.x + ez*d.z)/dl))); if (a < bs){ bs = a; best = e; } } if (best) return new THREE.Vector3(best.pos.x-player.pos.x, 0, best.pos.z-player.pos.z).normalize(); }
  return d;
}
function swing(reach, deg, reverse){ slash.geometry.dispose(); slash.geometry = fanGeo(reach, Math.min(deg,359)); slashMat.opacity = 0.45; player.swing = 0.32; player.swingFrom = reverse ? -1.3 : 1.3; sfx('swing'); }
// Der Schlag zählt, wenn die Klinge vorne ist (wuchtPlan). danach(Treffer) läuft im selben Augenblick
function hitEnemies(reach, deg, mult, knock, stun, danach){
  const art = waffenArt(weaponType()); if (player.mounted) setMounted(false);
  wuchtPlan(() => { const n = schlagTrifft(reach, deg, mult, knock, stun, art); if (danach) danach(n); });
}
function schlagTrifft(reach, deg, mult, knock, stun, art){
  let hits = 0;
  for (const e of enemies){
    if (e.dead) continue;
    const dx = e.pos.x-player.pos.x, dz = e.pos.z-player.pos.z, dist = Math.hypot(dx,dz);
    if (dist > reach + e.r) continue;
    const dir = dist > 0.01 ? new THREE.Vector3(dx/dist,0,dz/dist) : player.face.clone();
    if (deg < 360 && player.face.angleTo(dir)*180/Math.PI > deg/2 + 10) continue;
    const E = wEnch(), r = rollDamage(mult); e.hit(r.amount, r.crit, dir.multiplyScalar(knock*(1 + 0.8*(E.rueckstoss || 0))), stun, art); enchHit(e, r.amount); hits++;
  }
  if (!hits && !enemies.some(e => !e.dead && !e.neutralIdle && Math.hypot(e.pos.x-player.pos.x, e.pos.z-player.pos.z) < 5)) harvestHit(reach, deg);   // im Kampf trifft der Schlag Monster, keine Bäume
  return hits;
}
// Geschosse (Spieler und Gegner)
const shots = [];
function shoot(from, dir, opt){
  const m = new THREE.Mesh(opt.geo || sph(opt.size || 0.22, 6, 4), new THREE.MeshBasicMaterial({color:opt.color}));
  m.position.set(from.x, (opt.y ?? 1.0) + (mode === 'over' ? terrH(from.x, from.z) : 0), from.z);
  if (opt.arrow){ m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(-dir.x, -dir.z); }
  scene.add(m);
  shots.push({m, x:from.x, z:from.z, dx:dir.x, dz:dir.z, spd:opt.spd, life:opt.range/opt.spd, dmg:opt.dmg, crit:opt.crit, enemy:opt.enemy, rad:opt.rad || 0.6, knock:opt.knock || 3, pierce:opt.pierce || 0, hitSet:new Set(), src:opt.src, hy:opt.y ?? 1.0, arrow:!!opt.arrow, bounce:opt.bounce || 0, home:opt.home, player:opt.player, base:opt.base || opt.range});
}
function updateShots(dt){
  for (let i=shots.length-1;i>=0;i--){
    const s = shots[i]; s.life -= dt;
    const nx = s.x + s.dx*s.spd*dt, nz = s.z + s.dz*s.spd*dt;
    const probe = {x:nx, z:nz}; resolve(probe, 0.1, false, s.player);
    let wallHit = Math.hypot(probe.x-nx, probe.z-nz) > 0.05;
    if (wallHit && s.bounce > 0){ // Abpraller: an der Wand spiegeln
      let n1 = probe.x - nx, n2 = probe.z - nz; const nl = Math.hypot(n1, n2) || 1; n1 /= nl; n2 /= nl; const dd = s.dx*n1 + s.dz*n2;
      s.dx -= 2*dd*n1; s.dz -= 2*dd*n2; s.bounce--; s.life += s.base*0.1/s.spd; sfx('thud'); if (s.arrow) s.m.rotation.y = Math.atan2(-s.dx, -s.dz); s.hitSet.clear(); continue;   // jeder Abprall: +10 % Flugweite
    }
    if (s.home){ let best = null, bd = 5 + s.home*3; for (const e of enemies){ if (e.dead || e.neutralIdle || s.hitSet.has(e)) continue; const ex = e.pos.x - s.x, ez = e.pos.z - s.z, d = Math.hypot(ex, ez); if (d < bd && (ex*s.dx + ez*s.dz) > 0){ bd = d; best = [ex/d, ez/d]; } } if (best){ const k = Math.min(1, dt*(2 + s.home*2.5)); s.dx += (best[0] - s.dx)*k; s.dz += (best[1] - s.dz)*k; const l = Math.hypot(s.dx, s.dz) || 1; s.dx /= l; s.dz /= l; if (s.arrow) s.m.rotation.y = Math.atan2(-s.dx, -s.dz); } }
    s.x = nx; s.z = nz; s.m.position.x = nx; s.m.position.z = nz;
    if (mode === 'over'){ // Geschosse fliegen in Körperhöhe über dem Gelände – bergauf wie bergab
      const gy = terrH(nx, nz) + s.hy, oy = s.m.position.y; s.m.position.y += (gy - oy)*Math.min(1, dt*14);
      if (s.arrow) s.m.rotation.x = Math.atan2(s.m.position.y - oy, s.spd*dt) ; }
    let done = s.life <= 0 || wallHit;
    if (!done && s.enemy){
      if (!player.dead && Math.hypot(player.pos.x-s.x, player.pos.z-s.z) < s.rad + 0.35){ damagePlayer(s.dmg, {x:s.x - s.dx, z:s.z - s.dz}); done = true; }
    } else if (!done){
      for (const e of enemies){
        if (e.dead || s.hitSet.has(e)) continue;
        if (Math.hypot(e.pos.x-s.x, e.pos.z-s.z) < e.r + s.rad){
          s.hitSet.add(e); const r = rollDamage(s.dmg); e.hit(r.amount, r.crit, new THREE.Vector3(s.dx*s.knock,0,s.dz*s.knock), 0, s.arrow ? 'pfeil' : 'magie'); if (s.player) enchHit(e, r.amount);
          if (s.pierce-- <= 0){ done = true; break; }
        }
      }
    }
    if (done){ scene.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); shots.splice(i,1); }
  }
}
const arrowGeo = box(0.06,0.06,0.8);
const enchSpread = sp => { const base = sp || [0], m = wEnch().mehrfach || 0; if (!m) return base; const out = base.slice(); for (let i=1;i<=m + 1;i++) out.push((i % 2 ? 1 : -1)*Math.ceil(i/2)*0.14 + (base.length > 1 ? 0 : 0)); return out; };
function enchShot(o){ const E = wEnch(); o.pierce = (o.pierce || 0) + (E.durchschlag || 0); o.bounce = E.abpraller ? 999 : 0; o.home = E.zielsuche || 0; o.player = true;
  if (E.feuer) o.color = 0xff7a2a; else if (E.frost) o.color = 0x8ad8ff; else if (E.blitz) o.color = 0xfff27a; if (E.abpraller){ o.range *= 1 + E.abpraller*0.2; o.base = o.range; } return o; }
function rangedAttack(power, spread){
  const w = weaponType(), dir = aimDir(); player.face.copy(dir); player.aim = 0.35;
  if (w.ranged === 'arrow'){
    if (!G.items.pfeil){ message('Keine Pfeile! Kaufe oder baue welche beim Bogner.', '#ffd84d'); return false; }
    if (!(clsIs('bogen') && Math.random() < 0.2)){ G.items.pfeil--; if (!G.items.pfeil) delete G.items.pfeil; }
    for (const a of enchSpread(spread)){ const d = dir.clone().applyAxisAngle(new THREE.Vector3(0,1,0), a); shoot(player.pos, d, enchShot({geo:arrowGeo, color:0xe8d8b0, spd:26, range:22, dmg:power, arrow:true, rad:0.5, knock:2})); }
    sfx('bow');
  } else {
    for (const a of enchSpread(spread)){ const d = dir.clone().applyAxisAngle(new THREE.Vector3(0,1,0), a); shoot(player.pos, d, enchShot({color:0x8ab0ff, size:0.3, spd:16, range:16, dmg:power, rad:0.8, knock:4, pierce:1})); }
    sfx('magic');
  }
  return true;
}
// Ziellinie mit dem Bogen: zeigt am Boden, wohin der Pfeil fliegt. Sie endet an der Wand, am ersten Gegner (roter Ring) oder am Ende der Flugweite. Gleiche Prüfung wie updateShots
const ZIEL_N = 44, ZIEL_S = 0.5, zielM = new THREE.MeshBasicMaterial({vertexColors:true, transparent:true, opacity:0.75, depthWrite:false, side:THREE.DoubleSide});
const zielG = new THREE.BufferGeometry(); zielG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ZIEL_N*18), 3)); zielG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ZIEL_N*18), 3));
const zielLinie = new THREE.Mesh(zielG, zielM), zielRing = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({color:0xff6a4a, transparent:true, opacity:0.9, depthWrite:false, side:THREE.DoubleSide}));
for (const m of [zielLinie, zielRing]){ m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m); }
function updateZiel(){
  const p = player, an = weaponType().ranged === 'arrow' && G.items.pfeil && !p.dead && !p.safe && !p.mounted && !p.swim && !p.inCoach && !riding && !CUT.on && (mode === 'over' || mode === 'dun') && !(G.hide || {}).weapon;
  zielLinie.visible = !!an; if (!an){ zielRing.visible = false; return; }
  const d = aimDir(), P = zielG.attributes.position.array, C = zielG.attributes.color.array, y = (x, z) => (mode === 'over' ? terrH(x, z) : 0) + 0.14; let n = 0, ziel = null, wand = false, len = 0;
  for (let i = 1; i <= ZIEL_N && !ziel && !wand; i++){ len = i*ZIEL_S; const x = p.pos.x + d.x*len, z = p.pos.z + d.z*len, q = {x, z}; resolve(q, 0.1, false, true); if (Math.hypot(q.x - x, q.z - z) > 0.05){ wand = true; break; } let bd = 1e9; for (const e of enemies){ if (e.dead) continue; const dl = Math.hypot(e.pos.x - x, e.pos.z - z); if (dl < e.r + 0.5 && dl < bd){ bd = dl; ziel = e; } } }
  for (let k = 0; k*0.75 + 1 < len; k++){ const a = k*0.75 + 1, b = Math.min(len, a + 0.45), w = ziel ? 0.075 : 0.06, sx = -d.z*w, sz = d.x*w, x0 = p.pos.x + d.x*a, z0 = p.pos.z + d.z*a, x1 = p.pos.x + d.x*b, z1 = p.pos.z + d.z*b, y0 = y(x0, z0), y1 = y(x1, z1), j = n*18;
    P.set([x0 - sx, y0, z0 - sz, x0 + sx, y0, z0 + sz, x1 + sx, y1, z1 + sz, x0 - sx, y0, z0 - sz, x1 + sx, y1, z1 + sz, x1 - sx, y1, z1 - sz], j); for (let v = 0; v < 6; v++) C.set(ziel ? [1, 0.45, 0.3] : [1, 0.92, 0.7], j + v*3); n++; }
  zielG.setDrawRange(0, n*6); zielG.attributes.position.needsUpdate = zielG.attributes.color.needsUpdate = true; zielM.opacity = ziel ? 0.9 : 0.5;
  zielRing.visible = !!ziel || wand; if (ziel){ zielRing.position.set(ziel.pos.x, y(ziel.pos.x, ziel.pos.z), ziel.pos.z); zielRing.scale.setScalar(ziel.r + 0.35); } else if (wand){ zielRing.position.set(p.pos.x + d.x*len, y(p.pos.x + d.x*len, p.pos.z + d.z*len), p.pos.z + d.z*len); zielRing.scale.setScalar(0.22); }
  zielRing.material.color.setHex(ziel ? 0xff6a4a : 0xffe8b0);
}
const lunge = s => { player.lx = player.face.x*s; player.lz = player.face.z*s; };
const act = {
  attack(){
    if (player.atk > 0 || player.dodge > 0 || player.dead) return;
    const w = weaponType();
    if (w.ranged){
      // Mit Bogen oder Stab trotzdem Holz und Stein abbauen: steht ein Baum/Fels direkt vor dir und kein Gegner in der Nähe, wird zugeschlagen
      const nodes = mode === 'over' ? nodesNear(player.pos.x, player.pos.z, 2.6) : [];
      if (nodes.length){
        let n0 = nodes[0], nd = 1e9; for (const o of nodes){ const d = Math.hypot(o.x-player.pos.x, o.z-player.pos.z); if (d < nd){ nd = d; n0 = o; } }
        if (baumGemeint(n0)){ player.face.set(n0.x-player.pos.x, 0, n0.z-player.pos.z).normalize(); player.aim = 0.35; player.atk = 0.5/aspd();
        swing(2.2, 120, false); harvestHit(2.6, 160); return; }
      }
      if (rangedAttack(1)) player.atk = 0.55/aspd(); return;
    }
    player.combo = player.comboWin > 0 ? player.combo%3+1 : 1; player.comboWin = 0.9; player.aim = 0.35; player.face.copy(aimDir()); player.atk = 0.36/aspd();
    if (player.combo < 3){ lunge(3); swing(w.reach, w.arc, player.combo===2); hitEnemies(w.reach, w.arc, 1, 3, 0); }
    else { player.atk *= 1.5; lunge(6); swing(w.reach*1.2, Math.min(360, w.arc*1.45), false); hitEnemies(w.reach*1.2, Math.min(360, w.arc*1.45), 1.7, 9, 0); }
  },
  heavy(){
    if (player.cd.heavy > 0 || player.atk > 0 || player.dodge > 0 || player.dead || !useSt(COST.heavy)) return;
    player.cd.heavy = CD.heavy; const w = weaponType();
    if (w.ranged){ rangedAttack(1.6, [-0.18, 0, 0.18]); player.atk = 0.6; return; }
    player.aim = 0.5; player.face.copy(aimDir()); player.atk = 0.55; lunge(8); swing(w.reach*1.3, Math.max(50, w.arc*0.65), false); hitEnemies(w.reach*1.3, Math.max(50, w.arc*0.65), 2.4, 10, 0);
  },
  q(){
    if (player.cd.q > 0 || player.dodge > 0 || player.dead || !useSt(COST.q)) return;
    player.cd.q = CD.q; player.atk = 0.5; player.spin = 0.45; const w = weaponType();
    if (clsIs('priester')){ const h = Math.round(maxHp()*0.2); player.hp = Math.min(maxHp(), player.hp + h); popup(player.pos, 2.4, 'Segenslicht +' + h, '#fff0a0', 18); sfx('perfect'); if (w.ranged === 'magic'){ rangedAttack(1, [0,1.05,2.1,3.15,4.2,5.25]); } else { swing(3.2,360,false); hitEnemies(3.2,360,1.1,7,0); } return; }
    if (w.ranged === 'magic'){ rangedAttack(1.3, [0,0.7,1.4,2.1,2.8,3.5,4.2,4.9,5.6]); popup(player.pos, 2.4, 'Sternenbruch!', '#99b0ff', 18); return; }
    swing(3.2,360,false); hitEnemies(3.2,360,1.5,7,0); popup(player.pos, 2.4, 'Wirbelschlag!', '#99d9ff', 18);
  },
  e(){
    if (player.cd.e > 0 || player.dodge > 0 || player.dead || !useSt(COST.e)) return;
    player.cd.e = CD.e; player.aim = 0.4; player.face.copy(aimDir()); player.atk = 0.4; lunge(10); swing(2.4,90,false);
    hitEnemies(2.4,90,0.6,12,1.6, n => { if (n) popup(player.pos, 2.4, 'Betäubt!', '#ffe64d', 18); });
  },
  dodge(){
    if (player.cd.dodge > 0 || player.dodge > 0 || player.dead) return;
    if (player.mounted){ // Auf dem Pferd: Sporen geben statt Rolle – das Pferd bäumt sich kurz auf und galoppiert los
      if ((player.spur || 0) > 0.6 || !useSt(18)) return;
      player.spur = 1.6; player.cd.dodge = 1.1; if (mountMesh){ mountMesh.rear = 0.45; mountMesh.ruck = 0.56; } sfx('horse'); setTimeout(() => sfx('horse'), 140); return;
    }
    if (!useSt(G.title === 'Schattentänzer' ? 15 : 25)) return;
    const m = moveVec(); if (m.lengthSq() > 0.01) player.face.copy(m.normalize());
    player.ddx = player.face.x; player.ddz = player.face.z; player.dodge = 0.28; player.inv = 0.34; player.perfect = false; player.cd.dodge = CD.dodge; player.atk = 0; sfx('dodge');
  },
  potion(id){
    id = id || 'heiltrank';
    if (player.dead || player.cd.pot > 0) return;
    if (!G.items[id]){ message(`Kein ${ITEMS[id].n} im Inventar.`, '#ffd84d'); return; }
    G.items[id]--; if (!G.items[id]) delete G.items[id]; player.cd.pot = CD.pot;
    if (id === 'heiltrank'){ player.hp = Math.min(maxHp(), player.hp + maxHp()*0.5); popup(player.pos, 2.2, '+Leben', '#7dff8a', 20); }
    if (id === 'ausdauertrank'){ player.st = maxSt(); stamBoostT = 20; popup(player.pos, 2.2, '+Ausdauer', '#ffe066', 20); }
    if (id === 'krafttrank'){ powerT = 45; popup(player.pos, 2.2, 'Kraft!', '#ffa040', 20); }
    const food = {fleisch:0.15, steak:0.4, eintopf:0.6, brotzeit:0.3, bier:0.1, pilzkappe:0.15, knollenmark:0.15, glimmgelee:0.4, forelle:0.15, karpfen:0.15}[id];
    if (id === 'bier' || id === 'met'){ drunkT = Math.min(90, drunkT + (id === 'met' ? 40 : 25)); popup(player.pos, 2.6, 'Hicks!', '#ffd08a', 18); if (id === 'met') powerT = Math.max(powerT, 60); }
    if (food){ player.hp = Math.min(maxHp(), player.hp + maxHp()*food); popup(player.pos, 2.2, '+Leben', '#7dff8a', 20); if (id === 'eintopf') stamBoostT = 30; }
    sfx('drink'); refreshInv();
  },
};
function damagePlayer(amount, src){ if (DEV.gott) return;
  if (player.dead || player.safe || riding) return;
  if (player.inv > 0){
    if (player.dodge > 0 && !player.perfect){
      player.perfect = true; G.pdodge++; popup(player.pos, 2.3, 'Perfekt!', '#99ffe6', 20); sfx('perfect');
      if (G.pdodge === 10){ sys('Bedingung erfüllt: 10 perfekte Ausweichrollen.'); unlockTitle('Schattentänzer','Ausweichrolle kostet 40 % weniger Ausdauer'); }
    }
    return;
  }
  const a = armor(); amount *= 50/(50 + a);
  player.hp -= amount; player.flash = 0.15; popup(player.pos, 2.1, String(Math.round(amount)), '#ff5a5a', 24); sfx('hurt');
  if (src){ const dx = player.pos.x-src.x, dz = player.pos.z-src.z, d = Math.hypot(dx,dz)||1; player.lx = dx/d*7; player.lz = dz/d*7; }
  if (player.hp <= 0){
    player.hp = 0; player.dead = true; sfx('death'); jingle('ende', 0.3);
    const bed = G.bed && townById(G.bed.t), t = bed || townById(player.respawn);
    sys(mode === 'dun' ? 'Du bist gefallen. Du wirst vor den Eingang getragen …' : bed && G.bed.lager ? `Du bist gefallen. Du erwachst gleich an deinem Lager in ${G.bed.lager} …` : bed && G.bed.hut ? 'Du bist gefallen. Du erwachst gleich in deiner Hütte im Wald …' : bed ? `Du bist gefallen. Du erwachst gleich in deinem Bett im Gasthaus von ${t.name} …` : `Du bist gefallen. Du erwachst gleich in ${t.name} …`);
    setTimeout(() => {
      if (mode === 'dun') leaveDungeon(true); else if (mode === 'int'){ leaveBuilding(); if (bed) player.pos.set(G.bed.x, 0, G.bed.z); else player.pos.set(t.x, 0, t.z+8); } else if (bed) player.pos.set(G.bed.x, 0, G.bed.z); else player.pos.set(t.x, 0, t.z+8);
      player.vx = player.vz = 0; player.hp = maxHp(); player.st = maxSt(); player.inv = 1.5; player.dead = false; body.rotation.z = 0; camSnap = true;
    }, 3000);
  }
}
// Wellenringe beim Schwimmen
let swimRipT = 0; const ripples = [];
function swimRipple(x, z){ const m = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.65, 20), new THREE.MeshBasicMaterial({color:0xdff0ff, transparent:true, opacity:0.7, depthWrite:false})); m.rotation.x = -Math.PI/2; m.position.set(x, terrH(x, z) + 0.12, z); scene.add(m); ripples.push({m, t:0}); }
function updateRipples(dt){ for (let i = ripples.length - 1; i >= 0; i--){ const r = ripples[i]; r.t += dt; r.m.scale.setScalar(1 + r.t*3); r.m.material.opacity = Math.max(0, 0.7 - r.t*0.8); if (r.t > 0.9){ scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); ripples.splice(i, 1); } } }
function updatePlayer(dt){
  const p = player;
  for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k]-dt);
  powerT = Math.max(0, powerT-dt); stamBoostT = Math.max(0, stamBoostT-dt);
  p.atk = Math.max(0,p.atk-dt); p.aim = Math.max(0,p.aim-dt); p.inv = Math.max(0,p.inv-dt); p.comboWin = Math.max(0,p.comboWin-dt);
  p.lx = toward(p.lx,0,30*dt); p.lz = toward(p.lz,0,30*dt);
  p.stDelay = Math.max(0,p.stDelay-dt); if (p.stDelay <= 0) p.st = Math.min(maxSt(), p.st + (stamBoostT > 0 ? 60 : 30)*dt);
  if (p.hp > maxHp()) p.hp = maxHp();   // Waffe mit Leben abgelegt oder Segen vorbei
  if (p.safe && !p.dead) p.hp = Math.min(maxHp(), p.hp + maxHp()*0.12*dt);
  if (p.flash > 0){ p.flash -= dt; torsoMat.color.setHex(p.flash > 0 ? 0xff4d4d : torsoColor); }
  if (p.dead){ body.rotation.z = Math.min(Math.PI/2, body.rotation.z + dt*4); return; }
  if (attackHeld) act.attack();
  const swim = !p.mounted && !devFliegt() && inWater(p.pos.x, p.pos.z); if (swim && !p.swim){ sfx('dodge'); message('Du schwimmst. Das ist langsam und kostet Ausdauer.', '#a8d2f0'); } p.swim = swim;
  const flug = devFliegt(), tempo = devTempo(), m = moveVec(), spd = moveSpd()*muedeTempo()*tempo*(swim ? p.st > 0 ? 0.42 : 0.3 : 1)*(p.webT > 0 ? 0.45 : 1); p.webT = Math.max(0, (p.webT || 0) - dt);
  if (swim){ const st0 = p.st; p.stDelay = 0.6; p.st = Math.max(0, p.st - (m.lengthSq() > 0.01 ? 5 : 2)*dt); if (st0 >= 35 && p.st < 35) message('Deine Kräfte lassen nach. Schwimm ans Ufer!', '#ffb08a');
    if (p.st <= 0){ const min = maxHp()*0.1; if (p.hp > min) p.hp = Math.max(min, p.hp - maxHp()*0.05*dt); if (!p.erschT || worldT - p.erschT > 5){ p.erschT = worldT; message('Du bist erschöpft und schluckst Wasser.', '#ff9a7a'); } } }
  p.spur = Math.max(0, (p.spur || 0) - dt);
  if (p.dodge > 0){ p.dodge -= dt; p.vx = p.ddx*15; p.vz = p.ddz*15; body.rotation.x = -Math.PI*2*(1 - Math.max(0,p.dodge)/0.28); }
  else { body.rotation.x = 0; const slow = p.atk > 0 ? 0.45 : 1; p.vx = toward(p.vx, m.x*spd*slow + p.lx, 40*tempo*dt); p.vz = toward(p.vz, m.z*spd*slow + p.lz, 40*tempo*dt); }
  if (p.aim > 0 && !settings.touch && mouseSeen) p.face.copy(aimDir());
  else if (m.lengthSq() > 0.01 && p.dodge <= 0 && p.aim <= 0) p.face.lerp(m.clone().normalize(), Math.min(1, dt*14)).normalize();
  const ox = p.pos.x, oz = p.pos.z;
  // Große Schritte (Rolle bei wenig Bildern) teilen, sonst landet man in der Wand
  const teile = flug ? 1 : Math.max(1, Math.ceil(Math.hypot(p.vx, p.vz)*dt/0.3)); for (let i = 1; i < teile; i++){ p.pos.x += p.vx*dt/teile; p.pos.z += p.vz*dt/teile; resolve(p.pos, 0.45, false); }
  p.pos.x += p.vx*dt/teile; p.pos.z += p.vz*dt/teile;
  if (flug){ const E = HALF - 12; p.pos.x = Math.max(-E, Math.min(E, p.pos.x)); p.pos.z = Math.max(-E, Math.min(E, p.pos.z)); p.inv = Math.max(p.inv, 1); } else resolve(p.pos, 0.45, false);
  // Pferde gehen nicht ins Wasser: am Ufer bleibt man stehen (absteigen und schwimmen geht)
  if (p.mounted && inWater(p.pos.x, p.pos.z)){ if (inWater(ox, p.pos.z) === false){ p.pos.x = ox; } else if (inWater(p.pos.x, oz) === false){ p.pos.z = oz; } else { p.pos.x = ox; p.pos.z = oz; } p.vx *= 0.3; p.vz *= 0.3;
    if (!p.shoreMsgT || worldT - p.shoreMsgT > 4){ p.shoreMsgT = worldT; message('Dein Pferd scheut das Wasser – steig ab, um zu schwimmen.', '#a8d2f0'); } }
  p.pos.y = mode === 'over' ? terrH(p.pos.x, p.pos.z) - (p.swim ? 1.05 : 0) + (mode === 'over' && !p.swim && oldDeckAt(p.pos.x, p.pos.z) ? 0.12 : 0) : 0;
  if (flug){ DEV.h = (DEV.h || 0) + (DEV.hoch - (DEV.h || 0))*Math.min(1, dt*4); p.pos.y += DEV.h; }
  if (p.dodge <= 0 && !flug) for (const e of enemies){ if (!e.dead) pushOut(p.pos, {x:e.pos.x, z:e.pos.z, r:e.r}, 0.45); if (mode === 'dun') resolve(p.pos, 0.45, false); }   // ein großer Gegner darf niemanden in die Wand schieben
  yaw.position.copy(p.pos); yaw.rotation.y = Math.atan2(-p.face.x, -p.face.z);
  if (p.spin > 0){ p.spin -= dt; body.rotation.y = (1 - Math.max(0,p.spin)/0.45)*Math.PI*4; } else body.rotation.y = 0;
  const moving = m.lengthSq() > 0.01 && p.dodge <= 0;
  const sp = Math.hypot(p.vx, p.vz);
  limbs.phase += dt * sp * 1.9;
  const amp = Math.min(1, sp/5), sw = Math.sin(limbs.phase);
  if (p.mounted && limbs.legs.length){
    // Reitpose: Beine gespreizt und angewinkelt im Sattel, Hände an den Zügeln, leichtes Wippen im Galopp
    const gal = mountMesh ? mountMesh.ph || 0 : 0;
    const T = mountMesh ? mountMesh.ruck || 0 : 0, kick = T > 0 ? Math.abs(Math.sin(T/0.28*Math.PI)) : 0, am = mountMesh ? mountMesh.am || 0 : 0, wi = Math.sin(gal + 0.6)*am, wk = Math.sin(gal + 1.9)*am;   // Fersen in die Flanken; sonst federn Knie und Füße im Takt des Pferds mit
    limbs.legs.forEach((l, i) => { l.rotation.set(1.0 + wi*0.13 - kick*0.22, 0, (i ? 1 : -1)*(0.42 + wi*0.05 + kick*0.2)); limbs.knees[i].rotation.x = -1.15 - wk*0.26 - kick*0.75; }); limbs.elbows.forEach(e => e.rotation.x = 0.7);
    limbs.arms[0].rotation.set(0.45, 0, 0.12); if (p.swing <= 0) limbs.arms[1].rotation.set(0.45, 0, -0.12); else limbs.arms[1].rotation.set(1.0, 0, 0);
    body.position.y = 1.43 - limbs.hipY*bodyParts.scale.y + (mountMesh ? mountMesh.trunk.position.y : 0); body.position.z = 0.06;
    if (mountMesh){ body.rotation.x = mountMesh.g.rotation.x; body.position.y += mountMesh.g.position.y; }
  } else { body.position.z = 0;
    if (limbs.legs.length){ limbs.legs.forEach((l, i) => { l.rotation.z = (i ? 1 : -1)*0.045*(1 - amp*0.7); l.rotation.y = (i ? -1 : 1)*0.12*(1 - amp*0.8); }); for (const a of limbs.arms) a.rotation.z = 0; limbs.legs[0].rotation.x = sw*0.75*amp; limbs.legs[1].rotation.x = -sw*0.75*amp; limbs.arms[0].rotation.x = -sw*0.55*amp; if (p.swing <= 0) limbs.arms[1].rotation.x = sw*0.55*amp; else limbs.arms[1].rotation.x = 1.0; }
    // Knie beugen sich im Schwung nach vorn, Ellbogen sind beim Laufen angewinkelt; im Stand leichtes Atmen
    if (limbs.knees.length){ const cw = Math.cos(limbs.phase); limbs.knees[0].rotation.x = -Math.max(0, -cw*0.9 + 0.25)*amp*1.05; limbs.knees[1].rotation.x = -Math.max(0, cw*0.9 + 0.25)*amp*1.05; limbs.elbows.forEach((e, i) => { e.rotation.x = 0.14 + amp*0.75; }); const br = Math.sin(worldT*1.9)*0.012*(1 - amp); limbs.arms[0].rotation.z = -0.17 - br; limbs.arms[1].rotation.z = 0.17 + br; }
    body.position.y = Math.abs(Math.cos(limbs.phase))*0.055*amp;
    if (p.swim && limbs.arms.length){ const st = Math.sin(worldT*5); limbs.arms[0].rotation.x = 1.6 + st*1.2; limbs.arms[1].rotation.x = 1.6 - st*1.2; body.position.y = Math.sin(worldT*3)*0.05;   // Kraulen
      swimRipT -= dt; if (swimRipT <= 0){ swimRipT = sp > 0.5 ? 0.35 : 0.9; swimRipple(p.pos.x, p.pos.z); } }
  }
  // Stoff: Geschwindigkeit und Drehung in Blickrichtung umrechnen, dann Physikschritt (Beine, Arme und Sattel schieben den Stoff weg)
  if (limbs.tick){ const c = Math.cos(yaw.rotation.y), s = Math.sin(yaw.rotation.y), lx = p.vx*c - p.vz*s, lz = p.vx*s + p.vz*c; let om = yaw.rotation.y - (p.yawOld ?? yaw.rotation.y); om = Math.atan2(Math.sin(om), Math.cos(om)); p.yawOld = yaw.rotation.y; limbs.tick(dt, lx, lz, om/Math.max(dt, 0.008) + (p.spin > 0 ? 14 : 0), p.mounted); }
  // Waffe liegt wirklich in der Hand und macht jede Armbewegung mit
  if (limbs.elbows.length && !p.dead){ const e = limbs.elbows[1]; e.updateWorldMatrix(true, false); handV.set(0, -0.265, -0.01).applyMatrix4(e.matrixWorld); weapon.position.copy(body.worldToLocal(handV)); if (weaponL.children.length){ const f = limbs.elbows[0]; f.updateWorldMatrix(true, false); handV.set(0, -0.265, -0.01).applyMatrix4(f.matrixWorld); weaponL.position.copy(body.worldToLocal(handV)); weaponL.rotation.y = -weapon.rotation.y*0.8; } }
  if (drunkT > 0 && moving){ p.vx += Math.sin(worldT*2.1)*2.2*dt*10*Math.min(1, drunkT/15); }
  if (moving && !p.mounted && !p.swim){ p.stepT -= dt; if (p.stepT <= 0){ p.stepT = 0.32; sfx('step'); } }
  if (p.swing > 0){ p.swing -= dt; const t = 0.32 - p.swing; weapon.rotation.y = t < 0.12 ? p.swingFrom - 2*p.swingFrom*(t/0.12) : -p.swingFrom + (0.6+p.swingFrom)*Math.min(1,(t-0.12)/0.2); }
  slashMat.opacity = Math.max(0, slashMat.opacity - dt*2.5);
}
