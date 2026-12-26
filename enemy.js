// ============================================================ Gegner
const enemies = [];
const partGeo = (f, d) => f === 'b' ? box(...d) : f === 's' ? sph(...d) : f === 'c' ? cyl(...d) : f === 'k' ? new THREE.ConeGeometry(...d) : new THREE.IcosahedronGeometry(d[0], 0);
const UP = new THREE.Vector3(0,1,0);
const TIERS = {
  1:{pre:'Panzer-', hp:1.45, dmg:1.15, arm:0.12, xp:1.5, plate:0x9aa3ad, trim:0x5a626c},
  2:{pre:'Elite-', hp:1.9, dmg:1.35, arm:0.2, xp:2.2, plate:0x3a3d48, trim:0xd8b048, spikes:0xd8d8e0, eyes:0xff3020},
  3:{pre:'Schatten-', hp:2.5, dmg:1.6, arm:0.25, xp:3.2, plate:0x2a1a3a, trim:0xb070ff, spikes:0xb070ff, eyes:0xd070ff, tint:0x6a3a9a, aura:0x9a50ff},
};
// Rüstung über die größten Körperteile legen, Stacheln obendrauf, Details (Augen usw.) nach außen schieben
function dressEnemy(en, tier){
  const T = TIERS[tier], kids = en.v.children.filter(m => m.isMesh);
  const vol = m => { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); const s = new THREE.Vector3(); g.boundingBox.getSize(s); return s.x*s.y*s.z*m.scale.x*m.scale.y*m.scale.z; };
  const body = kids.filter(m => m.material === en.mat).sort((a,b) => vol(b) - vol(a));
  if (en.cust && T.tint) en.mat.color.setHex(0xffffff).lerp(new THREE.Color(T.tint), 0.35);   // neue Modelle: Stufe zeigt sich in der Farbe und im Ring am Boden
  if (!body.length && !en.cust) return;
  if (T.tint){ en.color = new THREE.Color(en.color).lerp(new THREE.Color(T.tint), 0.45).getHex(); en.mat.color.setHex(en.color); }
  const plateM = new THREE.MeshLambertMaterial({color:T.plate, flatShading:true}), trimM = new THREE.MeshLambertMaterial({color:T.trim, flatShading:true, emissive: tier === 3 ? 0x3a1060 : 0x000000});
  const covered = body.slice(0, tier >= 2 ? 2 : 1);
  for (const b of covered){
    const sh = new THREE.Mesh(b.geometry, plateM); sh.position.copy(b.position); sh.rotation.copy(b.rotation); sh.scale.copy(b.scale).multiplyScalar(1.1);
    // nur die obere Hälfte gepanzert: Schale etwas nach oben, flacher
    sh.scale.y *= 0.75; sh.position.y += 0.08; sh.castShadow = true; en.v.add(sh);
    const band = new THREE.Mesh(b.geometry, trimM); band.position.copy(b.position); band.rotation.copy(b.rotation); band.scale.copy(b.scale).multiplyScalar(1.14); band.scale.y *= 0.12; en.v.add(band);
    // Details (Augen, Hörner…) in der Nähe nach außen schieben, damit sie sichtbar bleiben
    if (!b.geometry.boundingSphere) b.geometry.computeBoundingSphere();
    const R = b.geometry.boundingSphere.radius*Math.max(b.scale.x, b.scale.y, b.scale.z);
    for (const d of kids) if (d.material !== en.mat && d.position.distanceTo(b.position) < R*1.25){ d.position.sub(b.position).multiplyScalar(1.13).add(b.position); d.scale.multiplyScalar(1.05); }
    if (T.spikes){
      const n = tier === 3 ? 5 : 3, top = b.position.clone(); top.y += R*0.8;
      for (let i=0;i<n;i++){ const sp = new THREE.Mesh(new THREE.ConeGeometry(R*0.12, R*0.55, 4), new THREE.MeshLambertMaterial({color:T.spikes, flatShading:true, emissive: tier === 3 ? 0x5a20a0 : 0x000000}));
        sp.position.set(top.x + (i - (n-1)/2)*R*0.32, top.y - Math.abs(i - (n-1)/2)*R*0.12, top.z + R*0.15); sp.rotation.z = -(i - (n-1)/2)*0.25; en.v.add(sp); }
    }
  }
  const small = d => { if (!d.geometry.boundingSphere) d.geometry.computeBoundingSphere(); return d.geometry.boundingSphere.radius*Math.max(d.scale.x, d.scale.y, d.scale.z) < 0.16; };
  if (T.eyes) for (const d of kids) if (d.material !== en.mat && d.material.color && d.material.color.getHex() <= 0x222222 && small(d)){ d.material = new THREE.MeshBasicMaterial({color:T.eyes}); }
  if (T.aura){ const ring = new THREE.Mesh(new THREE.RingGeometry(en.r*1.1, en.r*1.6, 24), new THREE.MeshBasicMaterial({color:T.aura, transparent:true, opacity:0.45, side:THREE.DoubleSide, forceSinglePass:true, depthWrite:false})); ring.rotation.x = -Math.PI/2; ring.position.y = 0.06 - (en.fly ? 0 : 0); en.g.add(ring); en.aura = ring; }
}
// Eigene Angriffsmuster je Kreatur: t = Wurf (Körperteil/Fels), j = Sprung, r = Regen aus mehreren Einschlägen, w = Wirbel, f = Kegel (Feuer/Gift), n = Helfer rufen
// Herbeigerufene Gegner: nie mehr als 6 gleichzeitig, und sie selbst rufen niemanden
const summonCount = () => { let n = 0; for (const o of enemies) if (o.summoner && !o.dead) n++; return n; };
const EXTRA_ATK = {
  golem:[{t:'t', range:13, rad:2.4, wind:1.2, rec:1.4, part:3, say:'wirft seinen Arm!'}, {t:'t', range:12, rad:2.8, wind:1.5, rec:1.8, part:1, say:'wirft seinen Kopf!'}, {t:'j', range:9, rad:3.4, wind:1.1, rec:1.7, say:'wirft sich mit dem ganzen Körper auf dich!'}],
  troll:[{t:'t', range:12, rad:2.2, wind:1.1, rec:1.4, part:7}], zyklop:[{t:'t', range:14, rad:3, wind:1.3, rec:1.6, rock:0x8a8a84, size:1.1}],
  titan:[{t:'r', range:14, n:5, rad:2.2, wind:1.5, rec:2.0}, {t:'t', range:14, rad:3.4, wind:1.6, rec:2, rock:0x6a6a62, size:1.6}],
  minotaurus:[{t:'w', range:5, rad:2.2, wind:0.8, rec:1.3, dur:2.2}], slime:[{t:'j', range:6, rad:1.6, wind:0.7, rec:1.0}], wolf:[{t:'j', range:7, rad:1.3, wind:0.5, rec:0.9}],
  spinne:[{t:'n', range:9, wind:1.0, rec:3, kind:'spinne', n:2}], kroete:[{t:'j', range:8, rad:2, wind:0.8, rec:1.2}], igel:[{t:'w', range:4, rad:1.5, wind:0.6, rec:1.0, dur:1.5}, {t:'c', range:12, len:12, w:1.4, wind:0.7, rec:1.0}],
  salamander:[{t:'f', range:6, len:6, ang:70, wind:0.9, rec:1.2, col:0xff6a1a}], auge:[{t:'r', range:12, n:3, rad:1.4, wind:1.1, rec:1.6}],
  hydra:[{t:'f', range:7, len:7, ang:80, wind:1.0, rec:1.4, col:0x6aff4a}, {t:'r', range:12, n:4, rad:1.6, wind:1.2, rec:1.8}],
  skelett:[{t:'t', range:11, rad:1.4, wind:0.9, rec:1.4, rock:0xe8e0d0, size:0.35, say:'wirft seinen Schädel!'}], pilz:[{t:'r', range:9, n:3, rad:1.5, wind:1.0, rec:1.6}],
  brute:[{t:'j', range:8, rad:2.6, wind:1.0, rec:1.4}, {t:'r', lines:3, n:5, range:9, rad:1.0, wind:1.4, rec:1.8}], kuh:[{t:'s', range:4, rad:3.2, wind:1.0, rec:1.4}, {t:'f', range:7, len:7, ang:50, wind:1.1, rec:1.6, col:0xf4ead0}], schaf:[{t:'r', range:10, n:3, rad:1.4, wind:1.0, rec:1.8}], kaefer:[{t:'t', range:10, rad:1.8, wind:1.0, rec:1.4, rock:0x8ae8ff, size:0.5}],
  schnecke:[{t:'r', range:10, n:3, rad:1.8, wind:1.4, rec:2}], ziege:[{t:'j', range:8, rad:1.6, wind:0.9, rec:1.0, say:'fixiert dich mit dem dritten Auge!'}], wicht:[{t:'r', range:8, n:2, rad:1.3, wind:1.2, rec:2.2}],
  fledermaus:[{t:'r', range:9, n:2, rad:1.2, wind:0.8, rec:1.2}], glutwurm:[{t:'f', range:6, len:6, ang:60, wind:1.0, rec:1.4, col:0xff6a1a}], kraehe:[{t:'j', range:8, rad:1.2, wind:0.5, rec:1.0}],
  pilzhirsch:[{t:'r', range:10, n:4, rad:1.3, wind:1.0, rec:1.6}], sonnensau:[{t:'c', range:10, len:10, w:1.6, wind:1.0, rec:1.4}], flatterfisch:[{t:'j', range:7, rad:1.3, wind:0.6, rec:1}],
  waldschrat:[{t:'n', range:9, wind:1.2, rec:4, kind:'wicht', n:2}], greif:[{t:'j', range:10, rad:2, wind:0.8, rec:1.4}], baer:[{t:'j', range:7, rad:2, wind:0.7, rec:1.2}],
  steinbaer:[{t:'t', range:12, rad:2.2, wind:1.2, rec:1.5, rock:0x7a766e, size:0.9}], wiedergaenger:[{t:'t', range:9, rad:1.3, wind:1.0, rec:1.6, rock:0x7a8a70, size:0.35, say:'reißt sich einen Arm ab und wirft ihn!'}],
  nachtmahr:[{t:'r', range:10, n:3, rad:1.6, wind:1.0, rec:1.5}],
};
const arcs = [];
function updateArcs(dt){
  for (let i=arcs.length-1;i>=0;i--){
    const A = arcs[i]; A.t += dt; const k = Math.min(1, A.t/A.dur);
    const x = A.fx + (A.tx - A.fx)*k, z = A.fz + (A.tz - A.fz)*k, gy = mode === 'over' ? terrH(x, z) : 0;
    A.m.position.set(x, gy + A.fy*(1-k) + Math.sin(Math.PI*k)*A.h, z); A.m.rotation.x += dt*9; A.m.rotation.z += dt*6;
    if (k >= 1){
      scene.remove(A.m); arcs.splice(i, 1);
      if (!player.dead && Math.hypot(player.pos.x - A.tx, player.pos.z - A.tz) <= A.rad + 0.25) damagePlayer(A.dmg, {x:A.tx, z:A.tz});
      puff(A.tx, A.tz, A.rad); sfx('slam'); bodenRuck(A.tx, A.tz, 0.008);
      if (A.part) setTimeout(() => { A.part.visible = true; }, 900);
    }
  }
}
// Rankenhetzer rufen ihr Rudel
function packCall(en){ let n = 0; for (const o of enemies) if (o !== en && !o.dead && o.kind === 'wolf' && o.state === 'idle' && Math.hypot(o.pos.x - en.pos.x, o.pos.z - en.pos.z) < 20){ o.state = 'chase'; n++; } if (n && Math.hypot(player.pos.x - en.pos.x, player.pos.z - en.pos.z) < 16) message(`${en.name} ruft das Rudel!`, '#ffb08a'); }
// Wurzel- und Felsstacheln, die aus dem Boden brechen
function spikeFx(x, z, col){ const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({color:col, transparent:true}); for (let k=0;k<4;k++){ const c = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.9 + Math.random()*0.5, 5), m); c.position.set((Math.random() - 0.5)*0.7, 0.45, (Math.random() - 0.5)*0.7); c.rotation.set((Math.random() - 0.5)*0.5, 0, (Math.random() - 0.5)*0.5); g.add(c); } g.position.set(x, mode === 'over' ? terrH(x, z) : 0, z); scene.add(g); fxList.push({m:g.children[0], g, t:0.9, max:0.9, spike:true}); }
// Glimmsack: greller Lichtblitz vor dem Ansturm
function lightFlash(en){ if (Math.hypot(player.pos.x - en.pos.x, player.pos.z - en.pos.z) > 14) return; let d = document.getElementById('lflash'); if (!d){ d = document.createElement('div'); d.id = 'lflash'; d.style.cssText = 'position:fixed;inset:0;background:#fff6d0;pointer-events:none;z-index:5;opacity:0;transition:opacity .6s'; document.body.appendChild(d); } d.style.transition = 'none'; d.style.opacity = '0.85'; requestAnimationFrame(() => { d.style.transition = 'opacity .9s'; d.style.opacity = '0'; }); message(`${en.name} blendet dich!`, '#ffe08a'); }
class Enemy {
  // Landtiere bleiben am Ufer stehen. Wer die Beute drüben nicht erreicht, kehrt nach 3 Sekunden um
  ufer(dt){
    if (this.state === 'idle') this.uferT = 0;   // jede Verfolgung beginnt bei 0
    if (!inWater(this.pos.x, this.pos.z)){ this.land = [this.pos.x, this.pos.z]; this.uferT = Math.max(0, (this.uferT || 0) - dt*0.5); return; }
    if (this.state === 'return' && (this.uferT || 0) > 4){ this.uferT += dt; return; }   // Rückweg versperrt: dann waten, statt am Ufer festzuhängen
    if (!this.land || this.state === 'leap') return; const [lx, lz] = this.land, d = Math.hypot(lx - this.pos.x, lz - this.pos.z);
    if (d < 1.2){ if (!inWater(this.pos.x, lz)) this.pos.z = lz; else if (!inWater(lx, this.pos.z)) this.pos.x = lx; else { this.pos.x = lx; this.pos.z = lz; } } else { const k = Math.min(1, 9*dt/d); this.pos.x += (lx - this.pos.x)*k; this.pos.z += (lz - this.pos.z)*k; }
    if (this.state === 'dash'){ this.state = 'recover'; this.t = this.cur.rec; } if (this.state === 'idle') this.wt = 0;
    if (this.state !== 'chase' && this.state !== 'return') return;   // Ausholen und Erholen zählen nicht
    this.uferT = (this.uferT || 0) + dt; if (this.uferT > 3 && this.state === 'chase'){ this.state = 'return'; this.uferT = 0; }
  }
  constructor(kind, lvl, x, z, camp, boss){
    const D = MON[kind];
    this.loot2 = D.drop2; this.loot3 = D.drop3;
    Object.assign(this, {name:D.n, maxHp:D.hp, dmg:D.dmg, speed:D.spd, xp:D.xp, r:D.r, h:D.h, color:D.col, loot:D.drop, mass:D.mass||1, armorPct:D.armor||0, fly:D.fly||0, atks:D.atk.concat(EXTRA_ATK[kind] || [], (PATTERNS[kind] || []).filter(a => boss || lvl >= a.lv))});
    this.kind = kind; this.lvl = lvl; this.camp = camp; this.boss = !!boss; this.neutral = !!D.neutral; this.neutralIdle = this.neutral;
    const sc = boss ? 1.7 : 1;
    if (boss){ this.name = boss; this.maxHp *= 7; this.dmg *= 1.4; this.xp *= 8; this.r *= sc; this.h *= sc; this.mass *= 3; }
    // Balancing (bis Level 100): Leben und Schaden wachsen mit dem Level zusätzlich leicht exponentiell
    this.maxHp *= (1 + (lvl-1)*0.34)*Math.pow(1.015, lvl-1); this.dmg *= (1 + (lvl-1)*0.15)*Math.pow(1.01, lvl-1); this.xp = Math.floor(this.xp*(1+(lvl-1)*0.2));
    this.hp = this.maxHp; this.state = 'idle'; this.t = 0; this.kx = 0; this.kz = 0; this.flash = 0; this.wt = 0; this.wx = x; this.wz = z; this.cur = null; this.dash = 0;
    this.pos = new THREE.Vector3(x,0,z); this.dead = false;
    this.mat = new THREE.MeshLambertMaterial({color:this.color, flatShading:true});
    this.g = new THREE.Group(); this.v = new THREE.Group(); this.g.add(this.v); this.v.scale.setScalar(sc); scene.add(this.g);
    const MM = typeof MOBMODEL !== 'undefined' && MOBMODEL.has(kind) ? MOBMODEL.get(kind) : null;
    if (MM){ // neue Kreaturen: zusammengefasstes Modell, eigenes Material zum Aufblitzen
      this.cust = true; this.mat = new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide}); this.bw = MOBMODEL.T.bewegt(this.mat, MM); this.mbew = MM.bew; this.mSk = MOBMODEL.eins(kind) ? 1 : (D.mh || D.h*0.8)/MM.height; this.bw.w = Math.random()*20;
      const hold = new THREE.Group(); hold.rotation.y = Math.PI; if (!MOBMODEL.eins(kind)) hold.scale.setScalar((D.mh || D.h*0.8)/MM.height); const T = this.teile = {};
      if (MM.main){ const mm = new THREE.Mesh(MM.main, this.mat); mm.castShadow = true; hold.add(mm); }
      for (const k in MM.teile){ const q = MM.teile[k], t = T[k] = new THREE.Group(); t.position.copy(q.pos); if (q.geo){ const m = new THREE.Mesh(q.geo, this.mat); m.castShadow = true; t.add(m); } hold.add(t); }
      for (const q of MM.extra) (T[q.teil] || hold).add(new THREE.Mesh(q.geo, q.mat));
      this.spinNode = T.spin; this.flT = Math.random()*6;
      if (this.fly) hold.position.y += this.fly; this.v.add(hold); this.hold = hold;
    } else for (const [f, d, c, p, rot, s] of D.parts){
      const m = c === 'B' ? new THREE.Mesh(partGeo(f,d), this.mat) : mesh(partGeo(f,d), c);
      m.castShadow = true; m.position.set(...p); if (rot) m.rotation.set(...rot); if (s) m.scale.set(...s);
      if (this.fly) m.position.y += this.fly;
      this.v.add(m);
    }
    // Größe: wie bei echten Tieren mal kleiner, mal größer (80–120 %)
    const szv = boss ? 1 : rand(0.8, 1.2);
    // Stufe: tiefer im Dungeon tragen Monster Rüstung und werden stärker
    let tier = 0;
    if (camp.tier !== undefined){ tier = camp.tier; if (!boss){ const q = Math.random(); if (q < 0.22) tier++; else if (q < 0.4) tier--; } tier = Math.max(0, Math.min(3, tier)); }
    else if (!boss && !this.neutral){ const q = Math.random(); if (lvl >= 20 && q < 0.1) tier = 2; else if (lvl >= 12 && q < 0.15) tier = 1; }
    this.tier = tier;
    if (tier){ const T = TIERS[tier]; if (!boss) this.name = T.pre + this.name; this.maxHp *= T.hp; this.dmg *= T.dmg; this.armorPct = Math.min(0.6, this.armorPct + T.arm); this.xp = Math.floor(this.xp*T.xp); dressEnemy(this, tier); }
    const ts = szv * (1 + tier*0.06);
    this.v.scale.multiplyScalar(ts); this.r *= ts; this.h *= ts; this.mass *= ts;
    this.maxHp *= 0.75 + 0.25*szv; this.dmg *= 0.85 + 0.15*szv; this.speed *= 1.1 - 0.1*szv;
    this.hp = this.maxHp;
    this.ui = document.createElement('div'); this.ui.className = 'ebar out' + (boss ? ' boss' : '') + (tier ? ' t' + tier : '');
    this.ui.innerHTML = `${esc(this.name)} Lv ${lvl}<div><i style="width:100%"></i></div>`; this.ui.style.display = boss ? '' : 'none'; hud.appendChild(this.ui);
    this.g.position.copy(this.pos); enemies.push(this);
  }
  face(dx,dz){ if (dx*dx+dz*dz > 1e-4) this.v.rotation.y = Math.atan2(-dx,-dz); }
  pickAttack(dist){
    const ok = this.atks.filter(a => dist <= a.range + 0.45 && !(a.t === 'n' && (this.summoner || summonCount() >= 6)));
    if (!ok.length) return null;
    const alt = ok.length > 1 ? ok.filter(a => a !== this.lastA) : ok;   // nie zweimal dasselbe hintereinander
    const w = alt.map(a => isPattern(a) ? 1.6 : 1); let v = Math.random()*w.reduce((x, y) => x + y, 0), r = alt[0]; for (let i = 0; i < alt.length; i++){ v -= w[i]; if (v <= 0){ r = alt[i]; break; } }
    return r;
  }
  update(dt){
    if (this.burn || this.slow > 0) enemyStatus(this, dt);
    if (this.dead && this.state !== 'dying') return;
    if (this.aura){ this.aura.material.opacity = 0.3 + Math.sin(performance.now()*0.004)*0.15; this.aura.rotation.z += dt; }
    if (this.flash > 0){ this.flash -= dt; if (this.cust) { if (this.flash > 0) this.mat.emissive.setHex(this.h > 2.8 ? 0x3a3730 : this.grell ? 0x6a665a : 0x4a4740).multiplyScalar(blitzLicht()); else this.mat.emissive.setHex(0); } else this.mat.color.setHex(this.flash > 0 ? 0xffffff : this.color); }
    const kl = Math.hypot(this.kx, this.kz), kn = Math.max(0, kl - 35*dt), kt = kl > 35*dt ? dt : kl/35, km = kl ? (kl + kn)/2*kt/kl : 0, wegX = this.kx*km, wegZ = this.kz*km; if (kl){ this.kx *= kn/kl; this.kz *= kn/kl; } this.t -= dt;   // Rückstoß bremst geradlinig ab, bei jeder Bildrate gleich weit
    let mx = 0, mz = 0;
    const dx = player.pos.x-this.pos.x, dz = player.pos.z-this.pos.z, dist = Math.hypot(dx,dz) || 0.01;
    const homeD = Math.hypot(this.pos.x-this.camp.x, this.pos.z-this.camp.z);
    const canHunt = !devFliegt() && !player.dead && !player.safe && !this.neutralIdle;
    const leash = this.camp.leash || 30;
    const FK = MON[this.kind].flee;
    if (FK && !player.dead){ // Wildtiere: fliehen vor dem Spieler, haken unterwegs Haken
      if (this.state !== 'flee' && this.state !== 'dying' && dist < FK){ this.state = 'flee'; this.scared = 3; this.zig = Math.random()*6; }
    }
    switch (this.state){
      case 'flee': {
        this.scared -= dt; this.zig += dt*2.5;
        const ax = -dx/dist, az = -dz/dist, wob = Math.sin(this.zig)*0.6, fx = ax*Math.cos(wob) - az*Math.sin(wob), fz = ax*Math.sin(wob) + az*Math.cos(wob);
        mx = fx*this.speed; mz = fz*this.speed; this.face(fx, fz);
        this.v.position.y = this.kind === 'hase' ? Math.abs(Math.sin(this.zig*5))*0.3 : Math.abs(Math.sin(this.zig*4))*0.12;
        if (!FK && this.scared <= 0){ this.state = 'chase'; this.v.position.y = 0; }
        else if (this.scared <= 0 && dist > FK){ this.state = 'idle'; this.v.position.y = 0; this.camp.x = this.pos.x; this.camp.z = this.pos.z; }
        else if (this.scared <= 0) this.scared = 1;
        break; }
      case 'idle': {
        if (this.kind === 'sonnensau' && typeof isNight === 'function' && isNight()){ this.v.scale.y = this.v.scale.x*(0.72 + Math.sin(performance.now()*0.002 + this.wx)*0.03); break; }
        this.wt -= dt;
        if (this.wt <= 0){ this.wt = rand(2,5); this.wx = this.camp.x+rand(-5,5); this.wz = this.camp.z+rand(-5,5); }
        const wx = this.wx-this.pos.x, wz = this.wz-this.pos.z, wd = Math.hypot(wx,wz);
        if (wd > 0.5){ this.face(wx,wz); mx = wx/wd*this.speed*0.35; mz = wz/wd*this.speed*0.35; }
        if (canHunt && dist < (mode === 'dun' ? 11 : 13)){ this.state = 'chase'; if (this.kind === 'wolf') packCall(this); }
        break; }
      case 'chase': {
        if (!canHunt || dist > 22 || homeD > leash){ this.state = 'return'; break; }
        this.face(dx,dz);
        const a = this.pickAttack(dist);
        if (a && isPattern(a) && (Math.random() < dt*2.4 || dist > a.range*0.7)){ this.lastA = a; this.clearTel(); this.cur = a; this.state = 'cast'; this.castT = 0; this.t = castPattern(this, a); if (this.boss && this.hp < this.maxHp*0.5 && Math.random() < 0.45){ const more = this.atks.filter(q => q !== a && (q.t === 'chaser' || q.t === 'pool' || q.t === 'orbs' || q.t === 'spiral')); if (more.length){ const st = this.steps; castPattern(this, more[Math.floor(Math.random()*more.length)]); this.steps = st; } } break; }   // Wächter unter 50 %: zwei Muster zugleich
        if (a && isPattern(a)){ if (dist > 2){ mx = dx/dist*this.speed; mz = dz/dist*this.speed; } break; }
        if (a && (a.t !== 'm' && a.t !== 's' ? Math.random() < dt*2.2 || dist > a.range*0.6 : true)) this.windup(a, dx/dist, dz/dist);
        else if (dist > Math.min(...this.atks.map(a => a.range))*0.85){ const sd = this.lvl >= 5 && dist < 9 && dist > 2.5 ? Math.sin(performance.now()*0.0011 + this.wx*7)*0.75 : 0; mx = (dx - dz*sd)/dist*this.speed*0.92; mz = (dz + dx*sd)/dist*this.speed*0.92; }   // umkreisen statt stur geradeaus
        break; }
      case 'return': {
        const hx = this.camp.x-this.pos.x, hz = this.camp.z-this.pos.z, hd = Math.hypot(hx,hz);
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp*0.25*dt); this.setBar();
        if (hd < 3){ this.state = 'idle'; if (this.neutral) this.neutralIdle = true; break; }
        this.face(hx,hz); mx = hx/hd*this.speed*1.1; mz = hz/hd*this.speed*1.1;
        if (canHunt && dist < 6 && homeD < leash*0.75) this.state = 'chase';
        break; }
      case 'windup': {
        const a = this.cur, f = 1 - Math.max(0, Math.min(1, this.t/a.wind));
        if (this.fills) for (const fl of this.fills) fl.scale.set(Math.max(0.01,f), Math.max(0.01,f), 1);
        if (a.t === 't' && a.part !== undefined && this.v.children[a.part]) this.v.children[a.part].rotation.x = -f*1.6;
        if (this.fill){ if (a.t === 'c' || a.t === 'b') this.fill.scale.set(1, Math.max(0.01,f), 1); else this.fill.scale.set(Math.max(0.01,f), Math.max(0.01,f), 1); }
        this.v.position.y = this.kind === 'wicht' && a.t === 'r' ? -f*1.1 : f*0.15;
        if (a.t === 'p' || a.t === 'v'){ this.face(dx,dz); }
        if (this.t <= 0) this.strike();
        break; }
      case 'dash': {
        const a = this.cur; this.dash -= dt;
        mx = this.tdx*18; mz = this.tdz*18;
        if (!this.dashHit && Math.hypot(player.pos.x-this.pos.x, player.pos.z-this.pos.z) < this.r + 0.7){ this.dashHit = true; damagePlayer(this.dmg, this.pos); }
        if (this.dash <= 0){ this.state = 'recover'; this.t = a.rec; }
        break; }
      case 'leap': {
        const L = this.leap; L.t += dt; const k = Math.min(1, L.t/L.dur);
        this.pos.x = L.fx + (L.tx - L.fx)*k; this.pos.z = L.fz + (L.tz - L.fz)*k; this.v.position.y = Math.sin(Math.PI*k)*3;
        this.face(L.tx - L.fx, L.tz - L.fz);
        if (k >= 1){ this.v.position.y = 0; puff(L.tx, L.tz, L.rad); sfx('slam'); bodenRuck(L.tx, L.tz, this.boss ? 0.012 : 0.007); if (!player.dead && Math.hypot(player.pos.x-L.tx, player.pos.z-L.tz) <= L.rad + 0.25) damagePlayer(this.dmg*1.15, {x:L.tx, z:L.tz}); this.state = 'recover'; this.t = this.cur.rec; }
        break; }
      case 'spin': {
        this.spinT -= dt; this.v.rotation.y += dt*16; mx = dx/dist*this.speed*1.4; mz = dz/dist*this.speed*1.4;
        this.spinHit -= dt; if (this.spinHit <= 0 && !player.dead && dist < this.spinRad + this.r){ this.spinHit = 0.45; damagePlayer(this.dmg*0.6, this.pos); }
        if (this.spinT <= 0){ this.state = 'recover'; this.t = this.cur.rec; }
        break; }
      case 'cast': {
        this.castT += dt; if (!this.steps.length) this.face(dx, dz); [mx, mz] = castMove(this, dt);
        if (this.t <= 0){ this.v.position.y = 0; this.state = 'recover'; this.t = this.cur.rec*(this.boss ? 0.8 : 1); }
        break; }
      case 'recover': if (this.t <= 0) this.state = 'chase'; break;
      case 'stunned':
        this.v.rotation.z = Math.sin(performance.now()*0.03)*0.15;
        if (this.t <= 0){ this.v.rotation.z = 0; this.state = 'chase'; }
        break;
      case 'dying':
        if (wegX || wegZ){ this.pos.x += wegX; this.pos.z += wegZ; resolve(this.pos, this.r, true); const y = mode === 'over' ? terrH(this.pos.x, this.pos.z) : 0; this.g.position.set(this.pos.x, this.g.position.y + y - this.pos.y, this.pos.z); this.pos.y = y; } wuchtKoerper(this, dt);   // der letzte Schlag schleudert ihn weg
        this.v.scale.set(this.v.scale.x+dt*1.2, Math.max(0.05,this.v.scale.y-dt*2.7), this.v.scale.z+dt*1.2);
        if (this.t <= 0) this.remove();
        return;
    }
    if (this.slow > 0){ mx *= 0.45; mz *= 0.45; }
    if (this.wank > 0){ this.wank -= dt; mx *= 0.15; mz *= 0.15; }   // taumelt nach dem Treffer kurz
    wuchtKoerper(this, dt);
    this.pos.x += mx*dt + wegX; this.pos.z += mz*dt + wegZ;
    const bx = this.pos.x, bz = this.pos.z;
    resolve(this.pos, this.r, true);
    // Sicherheitsnetz: steckt der Gegner in einer Wand fest, zurück zur letzten freien Stelle
    { const q = {x:this.pos.x, z:this.pos.z}; resolve(q, this.r, true); if (Math.hypot(q.x-this.pos.x, q.z-this.pos.z) > 0.05){ this.stuckT = (this.stuckT || 0) + dt; if (this.stuckT > 0.3 && this.lastFree){ this.pos.x = this.lastFree[0]; this.pos.z = this.lastFree[1]; this.stuckT = 0; } } else { this.stuckT = 0; if (this.state !== 'leap' && !(this.state === 'cast' && this.v.position.y > 0.1)) this.lastFree = [this.pos.x, this.pos.z]; } }
    if (mode === 'over' && !this.fly && this.kind !== 'kroete' && this.kind !== 'hydra') this.ufer(dt);
    this.pos.y = mode === 'over' ? terrH(this.pos.x, this.pos.z) : 0;
    if (this.state === 'dash' && Math.hypot(this.pos.x-bx, this.pos.z-bz) > 0.05){ this.state = 'stunned'; this.t = 1.2; sfx('thud'); }
    for (const o of enemies){ if (o !== this && !o.dead){ const ex = this.pos.x-o.pos.x, ez = this.pos.z-o.pos.z, d = Math.hypot(ex,ez), m = this.r+o.r; if (d < m && d > 1e-4){ const pu = (m-d)/2; this.pos.x += ex/d*pu; this.pos.z += ez/d*pu; } } }
    this.g.position.copy(this.pos);
    const now = performance.now();
    if (this.teile && this.teile.flL){ this.flT += dt*(this.fl || (this.fl = Math.max(4, Math.min(13, 9/Math.sqrt(this.h))))); const w = Math.sin(this.flT)*0.5 + 0.12; this.teile.flL.rotation.z = w; this.teile.flR.rotation.z = -w; }
    if (this.bw) this.regen(dt, Math.hypot(mx, mz));
    if (this.spinNode) this.spinNode.rotation.x -= dt*(this.state === 'dash' || this.state === 'spin' ? 16 : (mx || mz) ? 4 : 0);
    if (this.fly) this.g.position.y = this.pos.y + Math.sin(now*0.004 + this.wx)*0.25;
    if (this.kind === 'slime' && this.state !== 'windup') this.v.scale.y = 1 + Math.sin(now*0.01 + this.wx)*0.08;
    if ((mx || mz) && !this.fly && this.kind !== 'slime') this.v.position.y = Math.abs(Math.sin(now*0.015 + this.wz))*0.06;
  }
  // Schritt, Angriff und Fell: nur vier Zahlen für den Grafikchip
  regen(dt, v){
    const B = this.bw, weit = this.mbew.schritt*this.mSk*this.v.scale.x, st = this.state, holt = st === 'windup' || st === 'cast'; B.w += dt;
    B.y += ((v > 0.05 ? 1 : 0) - B.y)*Math.min(1, dt*7); B.x += dt*Math.min(15, v/weit);
    const ziel = holt ? 1 : st === 'recover' && this.schwung > 0 ? -0.4 : st === 'dash' || st === 'leap' ? 0.8 : 0; if (holt) this.schwung = 0.28; else this.schwung = Math.max(0, (this.schwung || 0) - dt);
    B.z += (ziel - B.z)*Math.min(1, dt*(ziel > 0.5 ? 5 : 16));
    const sch = holt && this.kind === 'wildschwein'; this.scharrt = Math.max(0, Math.min(1, (this.scharrt || 0) + (sch ? dt*5 : -dt*6)));   // Vorwarnung: Kopf runter, mit den Hufen scharren, Staub
    if (sch && !(this.steps && this.state === 'cast' && v > 1)){ this.scharrT = (this.scharrT || 0) - dt; if (this.scharrT <= 0){ this.scharrT = 0.13; const a = this.v.rotation.y, fx = -Math.sin(a), fz = -Math.cos(a), s = Math.random() < 0.5 ? -0.25 : 0.25; for (let k = 0; k < 2; k++) DUST.puff(this.pos.x - fx*0.5 + fz*s, this.pos.y + 0.12, this.pos.z - fz*0.5 - fx*s, -fx*2.4 + rand(-0.5, 0.5), -fz*2.4 + rand(-0.5, 0.5), rand(0.26, 0.46), 0xa58f68); } }
    if (!this.fly){ this.hold.rotation.x = B.z*0.1 + this.scharrt*(0.2 + Math.sin(B.w*17)*0.05); this.hold.rotation.z = Math.sin(B.x)*0.035*B.y; this.hold.scale.y = this.hold.scale.x*(1 + Math.sin(B.w*1.9)*0.012); }
  }
  windup(a, nx, nz){
    this.lastA = a; a = Object.assign({}, a, {wind:a.wind*(1 - Math.min(0.22, this.lvl*0.006))}); this.state = 'windup'; this.cur = a; this.t = a.wind; this.tdx = nx; this.tdz = nz;
    const red = o => new THREE.MeshBasicMaterial({color:0xff2a1a, transparent:true, opacity:o, depthWrite:false, depthTest:false});
    this.tel = new THREE.Group(); this.fill = null;
    if (a.t === 'm' || a.t === 's' || a.t === 'l'){
      if (a.t === 'm'){ this.tx = this.pos.x + nx*a.off*(this.boss ? 1.6 : 1); this.tz = this.pos.z + nz*a.off*(this.boss ? 1.6 : 1); }
      else if (a.t === 's'){ this.tx = this.pos.x; this.tz = this.pos.z; }
      else { this.tx = player.pos.x + player.vx*0.3; this.tz = player.pos.z + player.vz*0.3; }
      this.trad = a.rad * (this.boss ? 1.5 : 1);
      this.tel.position.set(this.tx, 0.12 + (mode === 'over' ? terrH(this.tx, this.tz) : 0), this.tz); this.tel.rotation.x = -Math.PI/2;
      const ring = new THREE.Mesh(new THREE.CircleGeometry(this.trad, 28), red(0.22));
      this.fill = new THREE.Mesh(new THREE.CircleGeometry(this.trad, 28), red(0.5)); this.fill.position.z = 0.01; this.fill.scale.set(0.01,0.01,1);
      this.tel.add(ring, this.fill);
    } else if (a.t === 'c' || a.t === 'b'){
      const L = a.len, W = a.w * (this.boss ? 1.4 : 1); this.tlen = L; this.tw = W;
      this.tel.position.set(this.pos.x, 0.12 + this.pos.y, this.pos.z); this.tel.rotation.y = Math.atan2(-nx, -nz);
      const inner = new THREE.Group(); inner.rotation.x = -Math.PI/2; this.tel.add(inner);
      const pg = new THREE.PlaneGeometry(W, L); pg.translate(0, L/2, 0);
      inner.add(new THREE.Mesh(pg, red(0.22)));
      this.fill = new THREE.Mesh(pg.clone(), red(0.5)); this.fill.position.z = 0.01; this.fill.scale.set(1,0.01,1); inner.add(this.fill);
    } else if (a.t === 't' || a.t === 'j'){
      this.tx = player.pos.x + player.vx*0.35; this.tz = player.pos.z + player.vz*0.35; this.trad = a.rad*(this.boss ? 1.4 : 1);
      if (a.t === 'j') this.clampLeap();
      this.tel.position.set(this.tx, 0.12 + (mode === 'over' ? terrH(this.tx, this.tz) : 0), this.tz); this.tel.rotation.x = -Math.PI/2;
      this.tel.add(new THREE.Mesh(new THREE.CircleGeometry(this.trad, 28), red(0.22))); this.fill = new THREE.Mesh(new THREE.CircleGeometry(this.trad, 28), red(0.5)); this.fill.position.z = 0.01; this.fill.scale.set(0.01,0.01,1); this.tel.add(this.fill);
      if (a.say && Math.hypot(player.pos.x-this.pos.x, player.pos.z-this.pos.z) < 18) message(`${this.name} ${a.say}`, '#ffb08a');
    } else if (a.t === 'r'){
      this.rainPts = []; this.fills = [];
      if (a.lines){ const base = Math.atan2(nz, nx); for (let l=0;l<a.lines;l++){ const ang = base + (l - (a.lines - 1)/2)*0.45; for (let k=1;k<=a.n;k++) this.rainPts.push([this.pos.x + Math.cos(ang)*k*1.5, this.pos.z + Math.sin(ang)*k*1.5]); } }
      else for (let k=0;k<a.n;k++){ const ang = Math.random()*Math.PI*2, d = k === 0 ? 0 : 1.5 + Math.random()*3; this.rainPts.push([player.pos.x + Math.cos(ang)*d, player.pos.z + Math.sin(ang)*d]); }
      for (const [rx, rz] of this.rainPts){ const g = new THREE.Group(); g.position.set(rx, 0.12 + (mode === 'over' ? terrH(rx, rz) : 0), rz); g.rotation.x = -Math.PI/2; g.add(new THREE.Mesh(new THREE.CircleGeometry(a.rad, 20), red(0.22))); const f = new THREE.Mesh(new THREE.CircleGeometry(a.rad, 20), red(0.5)); f.position.z = 0.01; f.scale.set(0.01,0.01,1); g.add(f); this.fills.push(f); this.tel.add(g); }
    } else if (a.t === 'w'){
      this.tx = this.pos.x; this.tz = this.pos.z; this.trad = a.rad;
      this.tel.position.set(this.tx, 0.12 + this.pos.y, this.tz); this.tel.rotation.x = -Math.PI/2;
      this.tel.add(new THREE.Mesh(new THREE.RingGeometry(a.rad*0.8, a.rad*1.6, 28), red(0.3))); this.fill = null;
    } else if (a.t === 'f'){
      this.tlen = a.len; this.tang = a.ang*Math.PI/180;
      this.tel.position.set(this.pos.x, 0.12 + this.pos.y, this.pos.z); this.tel.rotation.y = Math.atan2(-nx, -nz);
      const inner = new THREE.Group(); inner.rotation.x = -Math.PI/2; this.tel.add(inner);
      const sg = new THREE.CircleGeometry(a.len, 24, Math.PI/2 - this.tang/2, this.tang);
      inner.add(new THREE.Mesh(sg, red(0.22))); this.fill = new THREE.Mesh(sg.clone(), red(0.5)); this.fill.position.z = 0.01; this.fill.scale.set(0.01,0.01,1); inner.add(this.fill);
    } else { // Geschosse und Rufen: leuchtende Vorwarnung
      const glow = new THREE.Mesh(sph(0.35,6,4), new THREE.MeshBasicMaterial({color:this.kind === 'hydra' ? 0x60ff90 : this.kind === 'kraehe' ? 0x90a0ff : 0xff8030}));
      glow.position.set(this.pos.x + nx*this.r, this.pos.y + 1.2 + this.fly, this.pos.z + nz*this.r); this.tel.add(glow); this.fill = null;
    }
    this.tel.traverse(o => { o.renderOrder = 8; }); scene.add(this.tel);
  }
  clearTel(){ if (this.state === 'cast' || this.dead) hzDrop(this, false); if (this.tel){ scene.remove(this.tel); this.tel.traverse(o => { if (o.geometry){ o.geometry.dispose(); o.material.dispose(); } }); this.tel = null; this.fill = null; } this.v.position.y = 0; }
  strike(){
    const a = this.cur; this.clearTel();
    if (a.t === 'm' || a.t === 's' || a.t === 'l'){
      if (!this.s0) this.s0 = this.v.scale.clone(); this.v.scale.copy(this.s0).multiplyScalar(1.1); setTimeout(() => { if (!this.dead) this.v.scale.copy(this.s0); }, 120);
      if (!player.dead && Math.hypot(player.pos.x-this.tx, player.pos.z-this.tz) <= this.trad + 0.22) damagePlayer(this.dmg, a.t === 'l' ? {x:this.tx, z:this.tz} : this.pos);
      if (a.t === 's' || this.boss) sfx('slam'); else sfx('ehit');
      if (a.t === 'l') puff(this.tx, this.tz, this.trad);
      this.state = 'recover'; this.t = a.rec;
    } else if (a.t === 'b'){
      const px = player.pos.x-this.pos.x, pz = player.pos.z-this.pos.z, along = px*this.tdx + pz*this.tdz, side = Math.abs(px*this.tdz - pz*this.tdx);
      if (!player.dead && along > -0.3 && along < this.tlen && side < this.tw/2 + 0.3) damagePlayer(this.dmg, this.pos);
      beam(this.pos, this.tdx, this.tdz, this.tlen, this.kind === 'kroete' ? 0xd05a7a : 0xff60ff); sfx('beam');
      this.state = 'recover'; this.t = a.rec;
    } else if (a.t === 'c'){
      this.state = 'dash'; this.dash = a.len/18; this.dashHit = false; sfx('charge');
      if (this.kind === 'sonnensau') lightFlash(this);
    } else if (a.t === 't'){
      let m, part = null;
      if (a.part !== undefined && this.v.children[a.part]){ part = this.v.children[a.part]; m = part.clone(); m.scale.multiply(this.v.scale); part.visible = false; part.rotation.x = 0; }
      else { m = new THREE.Mesh(new THREE.IcosahedronGeometry((a.size || 0.6), 0), mat(a.rock || 0x8a8a84)); m.castShadow = true; }
      scene.add(m); arcs.push({m, part, fx:this.pos.x, fz:this.pos.z, fy:this.h*0.8, tx:this.tx, tz:this.tz, t:0, dur:0.75, h:4, rad:this.trad, dmg:this.dmg*1.1});
      sfx('swing'); this.state = 'recover'; this.t = a.rec;
    } else if (a.t === 'j'){
      this.clampLeap();
      this.state = 'leap'; this.leap = {fx:this.pos.x, fz:this.pos.z, tx:this.tx, tz:this.tz, t:0, dur:0.6, rad:this.trad}; sfx('charge');
    } else if (a.t === 'r'){
      let hit = false; for (const [rx, rz] of this.rainPts){ puff(rx, rz, a.rad); if (!hit && !player.dead && Math.hypot(player.pos.x-rx, player.pos.z-rz) <= a.rad + 0.2){ hit = true; damagePlayer(this.dmg*0.8, {x:rx, z:rz}); } }
      if (this.kind === 'wicht' || this.kind === 'brute') for (const [rx, rz] of this.rainPts) spikeFx(rx, rz, this.kind === 'wicht' ? 0x6a4a2a : 0x7a6a58);
      this.fills = null; sfx('slam'); this.state = 'recover'; this.t = a.rec;
    } else if (a.t === 'w'){
      this.state = 'spin'; this.spinT = a.dur; this.spinHit = 0; this.spinRad = a.rad; sfx('swing');
    } else if (a.t === 'f'){
      const px = player.pos.x-this.pos.x, pz = player.pos.z-this.pos.z, d = Math.hypot(px, pz) || 1, ang = Math.acos(Math.max(-1, Math.min(1, (px*this.tdx + pz*this.tdz)/d)));
      if (!player.dead && d < this.tlen + 0.3 && ang < this.tang/2 + 0.1) damagePlayer(this.dmg, this.pos);
      beam(this.pos, this.tdx, this.tdz, this.tlen, a.col || 0xff6a1a); sfx('beam'); this.state = 'recover'; this.t = a.rec;
    } else if (a.t === 'n'){
      const mine = enemies.filter(o => o.summoner === this && !o.dead).length, room = 6 - summonCount();
      for (let k=0; k<a.n && mine + k < 3 && k < room; k++){ const ang = Math.random()*Math.PI*2, o = new Enemy(a.kind, Math.max(1, this.lvl - 2), this.pos.x + Math.cos(ang)*2, this.pos.z + Math.sin(ang)*2, this.camp); o.summoner = this; o.xp = Math.floor(o.xp*0.3); o.state = 'chase'; if (this.night) o.night = true; }
      puff(this.pos.x, this.pos.z, 2); sfx('eshot'); this.state = 'recover'; this.t = a.rec;
    } else {
      const dirs = a.t === 'v' ? [-0.25, 0, 0.25] : [0];
      const ddx = player.pos.x-this.pos.x, ddz = player.pos.z-this.pos.z, dd = Math.hypot(ddx,ddz) || 1;
      for (const off of dirs){ const d = new THREE.Vector3(ddx/dd, 0, ddz/dd).applyAxisAngle(UP, off); shoot(this.pos, d, {color:this.kind === 'hydra' ? 0x60ff90 : this.kind === 'kraehe' ? 0x90a0ff : 0xff8030, size:0.28, spd:a.spd, range:a.range+4, dmg:this.dmg, enemy:true, rad:0.45, y:1.1 + this.fly}); }
      sfx('eshot'); this.state = 'recover'; this.t = a.rec;
    }
  }
  setBar(){ this.ui.querySelector('i').style.width = Math.max(0, this.hp/this.maxHp*100)+'%'; }
  // Sprungziel nur bis zur letzten freien Stelle – nie in eine Wand hinein
  clampLeap(){
    let fx = this.pos.x, fz = this.pos.z;
    for (let k=1;k<=24;k++){ const f = k/24, q = {x:this.pos.x + (this.tx - this.pos.x)*f, z:this.pos.z + (this.tz - this.pos.z)*f}, q0 = {x:q.x, z:q.z}; resolve(q, this.r, true); if (Math.hypot(q.x-q0.x, q.z-q0.z) > 0.08) break; fx = q0.x; fz = q0.z; }
    this.tx = fx; this.tz = fz;
  }
  hit(amount, crit, kv, stun, art){   // art: womit getroffen wurde (nur bei echten Schlägen und Schüssen, nicht bei Feuerschaden)
    if (this.kind === 'wolf' && !this.fled && !this.boss && this.hp - amount < this.maxHp*0.25 && this.hp - amount > 0){ this.fled = true; this.clearTel(); this.state = 'flee'; this.scared = 2.2; this.zig = 0; }
    if (this.dead) return;
    amount *= 1 - this.armorPct; if (this.boss && G.title === 'Wächterbrecher') amount *= 1.05;
    const kraft = Math.hypot(kv.x, kv.z), stark = !!art && (crit || kraft >= 7), fest = this.state === 'windup' || this.state === 'cast' ? 0.4 : 1;
    this.hp -= amount; this.flash = stark ? 0.13 : 0.09; this.grell = stark; this.ui.style.display = ''; this.setBar();
    if (this.state !== 'dash' && kraft > 0.01){ const v = stossTempo(kraft)/kraft/this.mass*(this.hp <= 0 ? 1.15 : fest); this.kx = kv.x*v; this.kz = kv.z*v; if (art && !this.boss && this.mass <= 2.5 && fest === 1) this.wank = stark ? 0.26 : 0.12; }
    if (art) wuchtTreffer(this, art, kv, stark, this.hp <= 0);
    if (MON[this.kind].flee){ this.state = 'flee'; this.scared = 4; this.zig = this.zig || 0; }
    else if (this.neutralIdle){ this.neutralIdle = false; this.state = 'chase'; message(`${this.name} ist wütend geworden!`, '#ffb08a'); }
    popup(this.pos, this.h+0.2, Math.round(amount)+(crit?'!':''), crit ? '#ffcc33' : '#ffffff', crit ? 30 : 22);
    if (this.hp <= 0) return this.die();
    if (stun > 0 && !this.boss){ this.clearTel(); this.state = 'stunned'; this.t = stun; }
    else if (!this.boss && this.mass <= 1.2 && this.state === 'windup' && kraft > 6){ this.clearTel(); this.state = 'recover'; this.t = 0.4; }
    else if (this.state === 'idle' || this.state === 'return') this.state = 'chase';
  }
  die(){
    this.dead = true; this.clearTel(); this.ui.remove(); this.state = 'dying'; this.t = 0.35; sfx('kill');
    const lowLevel = G.level - this.lvl >= 6; const xp = lowLevel ? Math.max(1, Math.floor(this.xp*0.2)) : this.xp;
    registerKill(this.kind, xp); popup(this.pos, 1, `+${xp} XP`, '#99e6ff', 20);
    const gold = Math.max(1, Math.round(this.lvl*rand(1.5,3) * (this.boss ? 10 : 1))); G.gold += gold; popup(this.pos, 1.6, `+${gold} Gold`, '#ffd84a', 16);
    if (this.kind === 'slime' && !this.small && !this.boss && !this.summoner) for (const sx of [-1, 1]){ const o = new Enemy('slime', this.lvl, this.pos.x + sx*0.8, this.pos.z, this.camp); o.small = true; o.v.scale.multiplyScalar(0.6); o.r *= 0.6; o.maxHp *= 0.35; o.hp = o.maxHp; o.dmg *= 0.6; o.xp = Math.floor(o.xp*0.3); o.state = 'chase'; }
    if (this.small) return;
    if (Math.random() < (this.boss ? 1 : 0.7)) addItem(this.loot, this.boss ? 3 : (Math.random() < 0.15 ? 2 : 1));
    if (this.loot2 && Math.random() < (this.boss ? 1 : 0.3)) addItem(this.loot2, 1);
    if (this.loot3 && Math.random() < (this.boss ? 0.5 : 0.05)) addItem(this.loot3, 1);
    if (this.boss && !this.summoner && typeof lab === 'function'){ lab().sparks++; sys('Du hast einen Funken gefunden (Labor beschleunigen).'); }
    if (this.boss){ addItem('heiltrank', 2); bossBonusLoot(this.lvl >= 20 ? 10 : 0); sys(`${this.name} wurde besiegt!`); onBossKilled(this); }
  }
  remove(){ hzDrop(this, true); scene.remove(this.g); this.ui.remove(); this.clearTel(); const i = enemies.indexOf(this); if (i >= 0) enemies.splice(i,1); const j = this.camp.list.indexOf(this); if (j >= 0) this.camp.list.splice(j,1); }
  updateUi(){
    if (this.dead || this.ui.style.display === 'none') return;
    const [sx,sy,ok] = project(this.pos.x, this.pos.y + this.h+0.35+this.fly, this.pos.z);
    this.ui.style.visibility = ok ? 'visible' : 'hidden'; this.ui.style.left = sx+'px'; this.ui.style.top = sy+'px';
  }
}
const fxList = [];
function puff(x, z, r){
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({color:0xffa060, transparent:true, opacity:0.6, depthWrite:false, depthTest:false})); m.renderOrder = 8;
  m.rotation.x = -Math.PI/2; m.position.set(x, 0.15 + (mode === 'over' ? terrH(x, z) : 0), z); scene.add(m); fxList.push({m, t:0.35, max:0.35});
}
function beam(p, dx, dz, len, color){
  const g = new THREE.BoxGeometry(0.4, 0.4, len); g.translate(0, 0, -len/2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({color, transparent:true, opacity:0.85}));
  m.position.set(p.x, (p.y || 0) + 1.2, p.z); m.rotation.y = Math.atan2(-dx, -dz); scene.add(m); fxList.push({m, t:0.25, max:0.25});
}
function updateFx(dt){ for (let i=fxList.length-1;i>=0;i--){ const f = fxList[i]; f.t -= dt; f.m.material.opacity = Math.max(0, f.t/f.max)*(f.spike ? 1 : 0.8); if (f.g) f.g.scale.y = Math.min(1, (f.max - f.t)*7); if (f.t <= 0){ if (f.g){ scene.remove(f.g); f.g.children.forEach(c => c.geometry.dispose()); } else { scene.remove(f.m); f.m.geometry.dispose(); } f.m.material.dispose(); fxList.splice(i,1); } } }

// Lager: wenige Gegner an festen Orten
const camps = []; let TUT_CAMP = null;
// Die Wildnis wächst mit: alle 10 Spielerlevel werden die Monster draußen stärker (an dein Level angelehnt, nie schwächer als ihr Gebiet)
const wildTier = () => Math.floor((G.level || 1)/10);
function wildLvl(c){ const t = wildTier(); if (!t) return c.lvl; return Math.max(c.lvl, Math.min(G.level + 1, c.lvl + t*10)); }
function biomeAt(x,z){
  if (inTitan(x,z)) return 'titan';
  if (inHoch(x,z)) return 'hoch';
  if (inRange(x,z,70)) return 'mount';
  if (LAKES.some(l => Math.hypot(l.x-x,l.z-z) < l.r + 60)) return 'lake';
  if (forest(x,z)[0] === 1) return 'forest';
  return 'meadow';
}
{
  const g0 = TOWNS[0], cg = new Map(), CG = 60, ck = (x,z) => Math.floor(x/CG)*100003 + Math.floor(z/CG);
  for (let tries=0; camps.length < 3600 && tries < 70000; tries++){
    const x = srand(-HALF+45, HALF-45), z = srand(-HALF+45, HALF-45);
    if (forest(x,z)[0] === 2 || (typeof oldSolidAt === 'function' && oldSolidAt(x, z)) || inRiver(x, z, 10) || inTown(x,z,48) || inLake(x,z,6) || inMount(x,z,6) || CAVES.some(c => !c.stadt && Math.hypot(x-c.x, z-c.z) < 25) || BAHN_ALT.some(c => Math.hypot(x-c.x, z-c.z) < 25)) continue;
    let close = false; const gi = Math.floor(x/CG), gj = Math.floor(z/CG);
    for (let i=gi-1;i<=gi+1 && !close;i++) for (let j=gj-1;j<=gj+1 && !close;j++){ const l = cg.get(i*100003+j); if (l) for (const c of l) if (Math.hypot(c.x-x,c.z-z) < 56){ close = true; break; } }
    if (close) continue;
    const d = Math.hypot(x-g0.x, z-g0.z), bio = biomeAt(x,z), lvl = Math.min(34, Math.max(bio === 'titan' ? 9 : 1, 1 + Math.floor(d/230)) + Math.round((typeof redZone === 'function' ? redZone(x, z) : 0)*10));
    const pool = Object.keys(MON).filter(k => MON[k].bio.includes(bio) && lvl >= MON[k].lv[0] && lvl <= MON[k].lv[1] + 8);
    const fallback = Object.keys(MON).filter(k => MON[k].bio.includes('meadow') && lvl >= MON[k].lv[0]);
    const list = pool.length ? pool : fallback.length ? fallback : ['slime'];
    const k = list[Math.floor(srand(0, list.length - 0.001))], [g1, g2] = MON[k].grp;
    const n = Math.round(srand(g1, g2 + 0.49));
    const camp = {x, z, lvl, comp:Array(Math.max(1,n)).fill(k), list:[], cool:0, spawned:false};
    camps.push(camp); const key = gi*100003+gj; let l = cg.get(key); if (!l) cg.set(key, l = []); l.push(camp);
  }
  // Übungswiese für das Tutorial: Schleimlinge vor dem Tor von Morgenrot, mit eigenem Feldweg
  for (const g of g0.gates.slice().sort((a, b) => Math.cos(b) - Math.cos(a))){
    const D = g0.r + 34, x = g0.x + Math.cos(g)*D, z = g0.z + Math.sin(g)*D;
    if (inLake(x, z, 10) || inMount(x, z, 10) || inTown(x, z, 20) || forest(x, z)[0] === 2) continue;
    for (let i = camps.length - 1; i >= 0; i--) if (Math.hypot(camps[i].x - x, camps[i].z - z) < 40) camps.splice(i, 1);
    const tc = {x, z, lvl:1, comp:['slime','slime','slime','slime'], list:[], cool:0, spawned:false, tut:true};
    camps.push(tc); TUT_CAMP = tc;
    const gx = g0.x + Math.cos(g)*(g0.r + 1), gz = g0.z + Math.sin(g)*(g0.r + 1), n = [-Math.sin(g), Math.cos(g)];
    const pts = []; for (let k = 0; k <= 8; k++){ const f = k/8, w = Math.sin(f*Math.PI)*4; pts.push([gx + (x - gx)*f + n[0]*w, gz + (z - gz)*f + n[1]*w]); }
    for (let i=0;i<pts.length-1;i++) opLine(pts[i][0], pts[i][1], pts[i+1][0], pts[i+1][1], 3.2, '#b89a68');
    opCircle(x, z, 9, '#a8c070'); TUT_CAMP.path = pts; TUT_CAMP.gate = g;
    break;
  }
}
let campT = 0;
function updateCamps(dt){
  if (mode !== 'over') return;
  campT -= dt; if (campT > 0) return; dt = 0.25 - campT; campT = 0.25;
  for (const c of camps){
    if (!c.spawned && c.cool <= 0 && (Math.abs(c.x-player.pos.x) > 60 || Math.abs(c.z-player.pos.z) > 60)) continue;
    const d = Math.hypot(c.x-player.pos.x, c.z-player.pos.z);
    c.cool = Math.max(0, c.cool-dt);
    if (!c.spawned && c.cool <= 0 && d < 46 && d > 16){
      c.spawned = true;
      const L = wildLvl(c); [...c.comp, ...lagerSoll(c)].forEach((k,i) => { const a = i*2.4; const w = i < 6 ? 2.5 : 5; new Enemy(k, L, c.x+Math.cos(a)*w, c.z+Math.sin(a)*w, c); });
      c.list = enemies.filter(e => e.camp === c);
    }
    if (c.spawned){
      if (c.list.length === 0){ c.spawned = false; c.cool = c.guard ? 45 : 140; }   // Ruinen-Wächter kehren schnell zurück
      else if (d > 95 && c.list.every(e => e.state === 'idle' || e.state === 'return')){ for (const e of [...c.list]) e.remove(); c.spawned = false; }
    }
  }
}
