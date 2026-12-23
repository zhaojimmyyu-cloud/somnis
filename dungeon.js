// ============================================================ Dungeon
const CS = 4, DW = 40;
let dun = null;
const dunGroup = new THREE.Group(); dunGroup.visible = false; scene.add(dunGroup);
const torch = new THREE.PointLight(0xffb070, 0, 20, 1.4); scene.add(torch);
const hemi = scene.children.find(o => o.isHemisphereLight);
function dunCell(x, z){ const i = Math.floor(x/CS + DW/2), j = Math.floor(z/CS + DW/2); if (i < 0 || j < 0 || i >= DW || j >= DW) return 0; return dun.grid[j*DW+i]; }
const cellC = (i) => (i - DW/2 + 0.5)*CS;
function dunResolve(p, r){
  const ci = Math.floor(p.x/CS + DW/2), cj = Math.floor(p.z/CS + DW/2);
  for (let j=cj-1;j<=cj+1;j++) for (let i=ci-1;i<=ci+1;i++){
    const solid = i < 0 || j < 0 || i >= DW || j >= DW || !dun.grid[j*DW+i]; if (!solid) continue;
    const x0 = (i - DW/2)*CS, z0 = (j - DW/2)*CS, cx = Math.max(x0, Math.min(x0+CS, p.x)), cz = Math.max(z0, Math.min(z0+CS, p.z));
    const dx = p.x-cx, dz = p.z-cz, d = Math.hypot(dx,dz);
    if (d < r){ if (d > 1e-4){ p.x = cx + dx/d*r; p.z = cz + dz/d*r; } else { p.x = x0 + CS/2 + (p.x > x0+CS/2 ? CS/2+r : -CS/2-r); } }
  }
}
function genDungeon(floor, bossFloor){
  const grid = new Uint8Array(DW*DW), rooms = [];
  const carve = (x0,z0,w,h) => { for (let j=z0;j<z0+h;j++) for (let i=x0;i<x0+w;i++) if (i>0&&j>0&&i<DW-1&&j<DW-1) grid[j*DW+i] = 1; };
  if (bossFloor){
    rooms.push({x:17, z:32, w:6, h:5}); rooms.push({x:12, z:6, w:16, h:15});
  } else {
    for (let tries=0; rooms.length < 9 && tries < 300; tries++){
      const w = 3 + Math.floor(Math.random()*5), h = 3 + Math.floor(Math.random()*5), x = 2 + Math.floor(Math.random()*(DW-w-4)), z = 2 + Math.floor(Math.random()*(DW-h-4));
      if (rooms.some(r => x < r.x+r.w+2 && x+w+2 > r.x && z < r.z+r.h+2 && z+h+2 > r.z)) continue;
      rooms.push({x,z,w,h});
    }
    rooms.sort((a,b) => (a.x+a.z) - (b.x+b.z));
  }
  for (const r of rooms) carve(r.x, r.z, r.w, r.h);
  for (let k=1;k<rooms.length;k++){
    const a = rooms[k-1], b = rooms[k], ax = a.x + (a.w>>1), az = a.z + (a.h>>1), bx = b.x + (b.w>>1), bz = b.z + (b.h>>1);
    if (Math.random() < 0.5){ carve(Math.min(ax,bx), az, Math.abs(bx-ax)+2, 2); carve(bx, Math.min(az,bz), 2, Math.abs(bz-az)+2); }
    else { carve(ax, Math.min(az,bz), 2, Math.abs(bz-az)+2); carve(Math.min(ax,bx), bz, Math.abs(bx-ax)+2, 2); }
  }
  return {grid, rooms};
}
function buildDungeon(){
  dunGroup.clear();
  const {grid, rooms} = dun;
  const floorM = new THREE.MeshLambertMaterial({color:0x2a2630});
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(DW*CS, DW*CS), floorM); fl.rotation.x = -Math.PI/2; fl.receiveShadow = true; dunGroup.add(fl);
  const walls = [], tiles = [];
  for (let j=0;j<DW;j++) for (let i=0;i<DW;i++){
    if (grid[j*DW+i]){ tiles.push([i,j]); continue; }
    let edge = false; for (let dj=-1;dj<=1;dj++) for (let di=-1;di<=1;di++){ const ii = i+di, jj = j+dj; if (ii>=0&&jj>=0&&ii<DW&&jj<DW&&grid[jj*DW+ii]) edge = true; }
    if (edge) walls.push([i,j]);
  }
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), white = new THREE.MeshLambertMaterial({color:0xffffff, flatShading:true});
  const wi = new THREE.InstancedMesh(new THREE.BoxGeometry(CS, 2.6, CS), white, walls.length);
  walls.forEach(([i,j],k) => { mx.compose(new THREE.Vector3(cellC(i), 1.3 + hash(i,j)*0.5, cellC(j)), q, new THREE.Vector3(1,1,1)); wi.setMatrixAt(k,mx); wi.setColorAt(k, col.setHex(0x3a3442).multiplyScalar(0.7 + hash(j,i)*0.5)); });
  wi.castShadow = true; wi.receiveShadow = true; wi.frustumCulled = false; dunGroup.add(wi);
  const ti = new THREE.InstancedMesh(new THREE.BoxGeometry(CS*0.96, 0.1, CS*0.96), white, tiles.length);
  tiles.forEach(([i,j],k) => { mx.compose(new THREE.Vector3(cellC(i), 0.02, cellC(j)), q, new THREE.Vector3(1,1,1)); ti.setMatrixAt(k,mx); ti.setColorAt(k, col.setHex(0x4a4450).multiplyScalar(0.6 + hash(i*3,j*7)*0.4)); });
  ti.receiveShadow = true; ti.frustumCulled = false; dunGroup.add(ti);
  // Felsbrocken und Kristalle als Deko
  const crys = new THREE.MeshLambertMaterial({color:0x8a4aff, emissive:0x3a1a8a, flatShading:true});
  for (let k=0;k<60;k++){
    const [i,j] = tiles[Math.floor(Math.random()*tiles.length)], near = walls.some(([a,b]) => Math.abs(a-i) + Math.abs(b-j) === 1);
    if (!near) continue;
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.6 + Math.random()*0.9, 5), Math.random() < 0.5 ? crys : mat(0x5a5462));
    c.position.set(cellC(i) + rand(-1.4,1.4), 0.4, cellC(j) + rand(-1.4,1.4)); c.rotation.z = rand(-0.4,0.4); dunGroup.add(c);
  }
  // Fackeln an Raumwänden (nur leuchtende Flammen, ein paar echte Lichter)
  let lights = 0;
  for (const r of rooms){
    const fx = cellC(r.x) - CS/2 + 0.3, fz = cellC(r.z + (r.h>>1));
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.2,0.5,5), new THREE.MeshBasicMaterial({color:0xffa040})); flame.position.set(fx, 1.9, fz); dunGroup.add(flame);
    if (lights < 3){ const l = new THREE.PointLight(0xff8a3d, 1.1, 14, 1.6); l.position.set(fx+0.6, 2.4, fz); dunGroup.add(l); lights++; }
  }
  // Ausgang und Treppe
  const s = rooms[0], e = rooms[rooms.length-1];
  dun.exit = {x:cellC(s.x+1), z:cellC(s.z+1)}; dun.stairs = {x:cellC(e.x + (e.w>>1)), z:cellC(e.z + (e.h>>1))};
  const ex = new THREE.Mesh(new THREE.CircleGeometry(1.4, 16), new THREE.MeshBasicMaterial({color:0x8affc8, transparent:true, opacity:0.6})); ex.rotation.x = -Math.PI/2; ex.position.set(dun.exit.x, 0.1, dun.exit.z); dunGroup.add(ex);
  dun.stairMat = new THREE.MeshBasicMaterial({color:dun.boss ? 0x552222 : 0xb070ff, transparent:true, opacity:0.75});
  const st = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.7, 6), dun.stairMat); st.rotation.x = -Math.PI/2; st.position.set(dun.stairs.x, 0.1, dun.stairs.z); dunGroup.add(st);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.6, 6), new THREE.MeshBasicMaterial({color:0x000000})); hole.rotation.x = -Math.PI/2; hole.position.set(dun.stairs.x, 0.11, dun.stairs.z); dunGroup.add(hole);
  dun.glow = new THREE.PointLight(0xb070ff, dun.boss ? 0 : 1.2, 10); dun.glow.position.set(dun.stairs.x, 1.5, dun.stairs.z); dunGroup.add(dun.glow);
  placeDunNodes(tiles, walls); placeDunChests(tiles, walls);
  dun.seen = new Uint8Array(DW*DW);
}
function spawnDungeonFoes(){
  const lvl = dun.cave.lvl + dun.floor - 1;
  const pool = Object.keys(MON).filter(k => MON[k].bio.includes('dun') && lvl >= MON[k].lv[0]);
  const tier = dun.floor <= 3 ? 0 : dun.floor <= 7 ? 1 : dun.floor <= 12 ? 2 : 3;
  const camp = {x:0, z:0, leash:80, list:[], tier};
  dun.camp = camp;
  if (dun.boss){
    const r = dun.rooms[1], B = BOSSES[dun.floor];
    new Enemy(B.k, lvl + 2, cellC(r.x + (r.w>>1)), cellC(r.z + (r.h>>1)), camp, B.n);
    for (let k=0;k<2;k++) new Enemy(pool[Math.floor(Math.random()*pool.length)], lvl, cellC(r.x+2+k*10), cellC(r.z+r.h-3), camp);
  } else {
    dun.rooms.slice(1).forEach(r => {
      const k = pool[Math.floor(Math.random()*pool.length)], [g1,g2] = MON[k].grp, n = Math.min(5, g1 + Math.floor(Math.random()*(g2-g1+1)) + (dun.floor > 3 ? 1 : 0));
      for (let i=0;i<n;i++) new Enemy(k, lvl, cellC(r.x + Math.floor(Math.random()*r.w)), cellC(r.z + Math.floor(Math.random()*r.h)), {x:cellC(r.x + (r.w>>1)), z:cellC(r.z + (r.h>>1)), leash:40, list:camp.list, tier});
    });
  }
  camp.list.push(...enemies);
  for (const e of enemies) e.camp.list = camp.list;
}
function clearEnemies(){ for (const e of [...enemies]) e.remove(); for (const s of shots) scene.remove(s.m); shots.length = 0; hzDrop(null, true); for (const c of camps){ c.spawned = false; } }
function enterDungeon(cave, floor=1){
  if (floor === 1 && G.level < cave.lvl - 2){ message(`${cave.name} ist gefährlich (empfohlen ab Level ${cave.lvl}). Du betrittst sie trotzdem …`, '#ffb08a'); }
  clearEnemies();
  const boss = !!BOSSES[floor];
  dun = Object.assign(genDungeon(floor, boss), {cave, floor, boss, bossDead:false});
  buildDungeon(); spawnDungeonFoes();
  mode = 'dun'; world.visible = false; dunGroup.visible = true;
  scene.background.setHex(0x050407); scene.fog.color.setHex(0x050407); scene.fog.near = 10; scene.fog.far = 42;
  hemi.intensity = 0.16; sun.intensity = 0.12; torch.intensity = 1.5;
  player.pos.set(dun.exit.x + 2, 0, dun.exit.z + 2); player.safe = null; camSnap = true;
  G.depth = G.depth || {}; G.depth[cave.id] = Math.max(G.depth[cave.id] || 0, floor);
  sys(`${cave.name} · Ebene ${floor}${boss ? ' · Ein mächtiger Wächter erwartet dich!' : ''}`);
  playMusic('dun'); sfx('stairs');
}
function leaveDungeon(){
  const cave = dun.cave; clearEnemies(); dunGroup.clear(); dun = null;
  mode = 'over'; world.visible = true; dunGroup.visible = false;
  scene.background.setHex(SKY); scene.fog.color.setHex(SKY); scene.fog.near = 46; scene.fog.far = 96;
  hemi.intensity = 0.58; sun.intensity = 0.78; torch.intensity = 0;
  player.pos.set(cave.x, 0, cave.z + 5); camSnap = true; message(`Du verlässt ${cave.name}.`, '#cfe8ff'); playMusic('over'); saveGame(false);
}
function onBossKilled(e){
  if (mode !== 'dun' || !dun) return;
  dun.bossDead = true; fightT = 0; fightKind = ''; jingle('sieg', 0.2); setTimeout(() => jingle('seele'), 13500); dun.stairMat.color.setHex(0xb070ff); dun.glow.intensity = 1.2;
  sys(`Teleport-Rune freigeschaltet: Am Eingang von ${dun.cave.name} kannst du ab jetzt direkt zu Ebene ${dun.floor + 1} reisen.`);
  G.depth = G.depth || {}; G.depth[dun.cave.id] = Math.max(G.depth[dun.cave.id] || 0, dun.floor + 1);
  G.titles.includes('Wächterbrecher') || unlockTitle('Wächterbrecher', '+5 % Schaden gegen Bosse');
  addItem('stahl', 2);
}
function dunNear(){
  if (!dun) return null;
  for (const c of dunChests) if (!c.open && Math.hypot(player.pos.x-c.x, player.pos.z-c.z) < 1.9) return {label:'Schatztruhe öffnen', fn:() => openChest(c)};
  if (Math.hypot(player.pos.x-dun.exit.x, player.pos.z-dun.exit.z) < 2.2) return {label:'Höhle verlassen', fn:() => leaveDungeon()};
  if (Math.hypot(player.pos.x-dun.stairs.x, player.pos.z-dun.stairs.z) < 2.2){
    if (dun.boss && !dun.bossDead) return {label:'Versiegelt – besiege den Wächter', fn:() => message('Die Treppe ist versiegelt, solange der Wächter lebt.', '#ffb08a')};
    return {label:`Tiefer: Ebene ${dun.floor+1}`, fn:() => enterDungeon(dun.cave, dun.floor+1)};
  }
  return null;
}
function dunInteract(){ const n = dunNear(); if (n) n.fn(); }
function dunReveal(){
  const ci = Math.floor(player.pos.x/CS + DW/2), cj = Math.floor(player.pos.z/CS + DW/2);
  for (let j=cj-4;j<=cj+4;j++) for (let i=ci-4;i<=ci+4;i++) if (i>=0&&j>=0&&i<DW&&j<DW) dun.seen[j*DW+i] = 1;
}
function drawDunMap(c, W, local){
  c.fillStyle = '#08070a'; c.fillRect(0,0,W,W);
  const view = local ? 70 : DW*CS, k = W/view, ox = local ? player.pos.x - view/2 : -DW*CS/2, oz = local ? player.pos.z - view/2 : -DW*CS/2;
  for (let j=0;j<DW;j++) for (let i=0;i<DW;i++){
    if (!dun.seen[j*DW+i]) continue;
    c.fillStyle = dun.grid[j*DW+i] ? '#5a5266' : '#1e1a24';
    c.fillRect(((i - DW/2)*CS - ox)*k, ((j - DW/2)*CS - oz)*k, CS*k+0.5, CS*k+0.5);
  }
  const dot = (x,z,col,r) => { c.fillStyle = col; c.beginPath(); c.arc((x-ox)*k, (z-oz)*k, r, 0, Math.PI*2); c.fill(); };
  if (dun.seen[Math.floor(dun.stairs.z/CS+DW/2)*DW + Math.floor(dun.stairs.x/CS+DW/2)]) dot(dun.stairs.x, dun.stairs.z, '#c38cff', 6);
  dot(dun.exit.x, dun.exit.z, '#8affc8', 5);
  for (const e of enemies) if (!e.dead && dun.seen[Math.floor(e.pos.z/CS+DW/2)*DW + Math.floor(e.pos.x/CS+DW/2)]) dot(e.pos.x, e.pos.z, '#ff4a3a', e.boss ? 8 : 4);
  return [x => (x-ox)*k, z => (z-oz)*k];
}

// ---------- Teleport-Runen: nach jedem besiegten Wächter kann man direkt zur Ebene dahinter springen
function caveWarps(cave){ const d = (G.depth || {})[cave.id] || 0; return Object.keys(BOSSES).map(Number).filter(f => d > f).map(f => ({floor:f + 1, boss:BOSSES[f].n})); }
function caveGate(cave){
  const W = caveWarps(cave);
  if (!W.length) return enterDungeon(cave);
  openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc;
  talkEl.innerHTML = `<div class="who">Runenstein <span class="dim">· ${esc(cave.name)}</span></div>
    <p>Die Runen leuchten auf. Wohin möchtest du reisen? Jeder besiegte Wächter öffnet einen Weg zur Ebene dahinter.</p>
    <div class="menu row" style="flex-wrap:wrap"><button class="btn" data-warp="1">Eingang · Ebene 1</button>${W.map(w => `<button class="btn" data-warp="${w.floor}">✦ Ebene ${w.floor} <small style="opacity:.75">(nach ${esc(w.boss)})</small></button>`).join('')}<button class="btn ghost" data-bye>Abbrechen</button></div>`;
  talkEl.querySelectorAll('[data-warp]').forEach(b => b.onclick = e => { e.stopPropagation(); const f = +b.dataset.warp; closeOverlay(); if (f > 1){ sfx('magic'); message(`Die Runen tragen dich zu Ebene ${f}.`, '#d0b0ff'); } enterDungeon(cave, f); });
}
