// ============================================================ Natur-Details: wenige Schmetterlinge, Bienen, Glühwürmchen (nachts), Vögel, Hasen, Rehe
const ambient = [];
{
  const wingGeo = new THREE.PlaneGeometry(0.22, 0.16); wingGeo.translate(0.11, 0, 0);
  const bCols = [0xffd84a, 0xff8ac0, 0x8ac8ff, 0xffffff];
  for (let i=0;i<4;i++){
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({color:bCols[i % bCols.length], side:THREE.DoubleSide});
    const l = new THREE.Mesh(wingGeo, m), r = new THREE.Mesh(wingGeo, m); r.scale.x = -1; g.add(l, r);
    g.add(new THREE.Mesh(box(0.03,0.03,0.14), mat(0x2a1a10)));
    g.visible = false; world.add(g); ambient.push({kind:'fly', g, l, r, ph:Math.random()*6, live:false});
  }
  for (let i=0;i<2;i++){
    const g = new THREE.Group(), bd = new THREE.Mesh(sph(0.07,6,4), mat(0xf0c020)); bd.scale.set(1,1,1.4); g.add(bd);
    g.add(new THREE.Mesh(box(0.145,0.03,0.04), mat(0x1a1208)));
    const w = new THREE.Mesh(new THREE.PlaneGeometry(0.16,0.07), new THREE.MeshBasicMaterial({color:0xe8f4ff, transparent:true, opacity:0.6, side:THREE.DoubleSide, forceSinglePass:true})); w.rotation.x = -Math.PI/2; w.position.y = 0.06; g.add(w);
    g.visible = false; world.add(g); ambient.push({kind:'bee', g, w, ph:Math.random()*6, live:false});
  }
  for (let i=0;i<8;i++){
    const g = new THREE.Mesh(sph(0.06,5,3), new THREE.MeshBasicMaterial({color:0xd8ff8a, transparent:true, opacity:0.9}));
    g.visible = false; world.add(g); ambient.push({kind:'glow', g, ph:Math.random()*6, live:false});
  }
  // Vogelschwärme ziehen hoch über die Landschaft
  for (let i=0;i<2;i++){
    const g = new THREE.Group(), wings = [];
    for (let k=0;k<5;k++){ const b = new THREE.Group(); const bd = new THREE.Mesh(box(0.12,0.1,0.35), new THREE.MeshBasicMaterial({color:0x2a2a30})); b.add(bd);
      for (const s of [-1,1]){ const w = new THREE.Mesh(new THREE.PlaneGeometry(0.5,0.18), new THREE.MeshBasicMaterial({color:0x3a3a44, side:THREE.DoubleSide})); w.geometry.translate(0.25,0,0); w.scale.x = s; w.rotation.x = -Math.PI/2; b.add(w); wings.push(w); }
      b.position.set((k%2 ? 1 : -1)*Math.ceil(k/2)*0.9, 0, Math.ceil(k/2)*0.9); g.add(b); }
    g.visible = false; world.add(g); ambient.push({kind:'birds', g, wings, ph:Math.random()*6, live:false, vx:0, vz:0});
  }
}
const nightNow = () => typeof isNight === 'function' && isNight();
function ambientSpot(kind){
  for (let k=0;k<6;k++){
    const a = Math.random()*Math.PI*2, d = (kind === 'hare' || kind === 'deer' ? 14 : 8) + Math.random()*20, x = player.pos.x + Math.cos(a)*d, z = player.pos.z + Math.sin(a)*d;
    const [f] = forest(x, z), h = terrH(x, z);
    if (inLake(x, z, 1) || inTown(x, z, 5)) continue;
    if (kind === 'glow' ? f === 0 : kind === 'deer' ? (f === 2 || h > 4) : (f !== 0 || h > 3)) continue;
    return [x, z];
  }
  return null;
}
function updateAmbient(dt){
  if (mode !== 'over'){ for (const a of ambient) a.g.visible = false; return; }
  const night = nightNow();
  for (const a of ambient){
    const wantNight = a.kind === 'glow', allowed = a.kind === 'birds' || a.kind === 'deer' || a.kind === 'hare' ? true : (wantNight ? night : !night);
    const far = a.kind === 'birds' ? 90 : 40;
    if (!a.live || !allowed || Math.hypot(a.x - player.pos.x, a.z - player.pos.z) > far){
      a.live = false; a.g.visible = false;
      if (!allowed) continue;
      if (a.kind === 'birds'){ if (Math.random() < 0.0015){ const ang = Math.random()*Math.PI*2; a.x = player.pos.x - Math.cos(ang)*70; a.z = player.pos.z - Math.sin(ang)*70; a.vx = Math.cos(ang)*9; a.vz = Math.sin(ang)*9; a.live = true; a.g.visible = true; a.g.rotation.y = Math.atan2(-a.vx, -a.vz); } continue; }
      if (Math.random() < (a.kind === 'glow' ? 0.02 : 0.004)){ const p = ambientSpot(a.kind); if (p){ a.x = a.ax = p[0]; a.z = a.az = p[1]; a.live = true; a.g.visible = true; a.flee = 0; } }
      continue;
    }
    a.ph += dt;
    if (a.kind === 'fly'){
      a.x = a.ax + Math.sin(a.ph*0.7)*2.2 + Math.sin(a.ph*1.9)*0.6; a.z = a.az + Math.cos(a.ph*0.5)*2.0;
      a.g.position.set(a.x, terrH(a.x, a.z) + 0.8 + Math.sin(a.ph*2.3)*0.35, a.z); a.g.rotation.y = a.ph*0.6;
      const f = Math.sin(a.ph*22)*1.1; a.l.rotation.y = f; a.r.rotation.y = -f;
    } else if (a.kind === 'bee'){
      a.x = a.ax + Math.sin(a.ph*2.6)*0.9 + Math.sin(a.ph*7)*0.15; a.z = a.az + Math.sin(a.ph*1.7)*0.9;
      a.g.position.set(a.x, terrH(a.x, a.z) + 0.45 + Math.sin(a.ph*9)*0.08, a.z); a.g.rotation.y = Math.atan2(Math.cos(a.ph*2.6), Math.cos(a.ph*1.7));
      a.w.scale.x = 0.6 + Math.abs(Math.sin(a.ph*60))*0.6;
    } else if (a.kind === 'glow'){
      a.x = a.ax + Math.sin(a.ph*0.4)*1.6; a.z = a.az + Math.cos(a.ph*0.33)*1.6;
      a.g.position.set(a.x, terrH(a.x, a.z) + 1.0 + Math.sin(a.ph*1.3)*0.5, a.z);
      a.g.material.opacity = 0.35 + Math.abs(Math.sin(a.ph*2.2))*0.6;
    } else if (a.kind === 'birds'){
      a.x += a.vx*dt; a.z += a.vz*dt; a.g.position.set(a.x, 16 + Math.sin(a.ph*0.5)*1.5, a.z);
      a.wings.forEach((w,i) => { w.rotation.y = Math.sin(a.ph*9 + i*0.3)*0.7*w.scale.x; });
    } else { // Hase / Reh
      const dx = a.x - player.pos.x, dz = a.z - player.pos.z, d = Math.hypot(dx, dz);
      if (!a.flee && d < (a.kind === 'deer' ? 11 : 7)){ a.flee = 4; a.dir = Math.atan2(dz, dx) + (Math.random()-0.5)*0.8; }
      let sp = 0;
      if (a.flee > 0){ a.flee -= dt; sp = a.kind === 'deer' ? 9 : 7; if (a.flee <= 0 && d > 30) a.live = false; }
      else if (Math.sin(a.ph*0.6) > 0.7){ sp = a.kind === 'deer' ? 1.2 : 1.6; a.dir += dt*0.4; }
      a.x += Math.cos(a.dir)*sp*dt; a.z += Math.sin(a.dir)*sp*dt;
      const hop = a.kind === 'hare' && sp > 0 ? Math.abs(Math.sin(a.ph*(sp > 3 ? 14 : 8)))*0.25 : 0;
      a.g.position.set(a.x, terrH(a.x, a.z) + hop, a.z);
      a.g.rotation.y = Math.atan2(-Math.cos(a.dir), -Math.sin(a.dir));
      if (a.kind === 'deer') a.legs.forEach((l,i) => l.rotation.x = sp > 0 ? Math.sin(a.ph*(sp > 3 ? 14 : 6) + i*1.6)*0.6 : 0);
      else if (sp === 0) a.g.children[1].position.y = 0.4 + Math.max(0, Math.sin(a.ph*3))*0.03;
    }
  }
}

// Hasen und Rehe sind echte (scheue) Tiere: man kann sie jagen
let wildT = 2;
function updateWildlife(dt){
  if (mode !== 'over') return;
  for (const e of [...enemies]) if (e.wild && !e.dead && Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) > 75) e.remove();
  wildT -= dt; if (wildT > 0) return; wildT = 3;
  const alive = enemies.filter(e => e.wild && !e.dead), hares = alive.filter(e => e.kind === 'hase').length, deer = alive.length - hares;
  const kind = hares < 2 ? 'hase' : deer < 1 ? 'reh' : null; if (!kind || Math.random() < 0.5) return;
  const p = ambientSpot(kind === 'hase' ? 'hare' : 'deer'); if (!p) return;
  const e = new Enemy(kind, 1, p[0], p[1], {x:p[0], z:p[1], list:[], leash:300}); e.wild = true;
}
