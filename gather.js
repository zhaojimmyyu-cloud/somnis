// ============================================================ Sammeln: Bäume fällen, Felsen & Erzadern abbauen
const DEPL = new Map();   // Schlüssel -> Zeitpunkt, ab dem der Rohstoff nachwächst
const nodeKey = (x,z) => Math.round(x*10) + ',' + Math.round(z*10);
function isDepl(x, z){ const t = DEPL.get(nodeKey(x,z)); if (!t) return false; if (t < Date.now()){ DEPL.delete(nodeKey(x,z)); return false; } return true; }
const NODE_HP = {tree:3, rock:3, ore:5, dcrys:4};
const chips = [];
const chipGeo = new THREE.BoxGeometry(0.12,0.12,0.12);
function chipBurst(x, y, z, color, n=7){
  for (let k=0;k<n;k++){
    const m = new THREE.Mesh(chipGeo, new THREE.MeshLambertMaterial({color})); m.position.set(x, y, z); scene.add(m);
    chips.push({m, vx:rand(-3,3), vy:rand(2,5), vz:rand(-3,3), t:0.7, y0:y - 1.2});
  }
}
const falling = [];
function updateGather(dt){
  for (let i=chips.length-1;i>=0;i--){ const c = chips[i]; c.t -= dt; c.vy -= 14*dt; c.m.position.x += c.vx*dt; c.m.position.y = Math.max(c.y0, c.m.position.y + c.vy*dt); c.m.position.z += c.vz*dt; c.m.rotation.x += dt*8; if (c.t <= 0){ scene.remove(c.m); c.m.material.dispose(); chips.splice(i,1); } }
  for (let i=falling.length-1;i>=0;i--){ const f = falling[i]; f.t += dt; const k = Math.min(1, f.t/0.9); f.g.rotation.z = f.dir * k*k * 1.5; if (f.t > 0.9) f.g.position.y -= dt*2.5; if (f.t > 1.6){ world.remove(f.g); falling.splice(i,1); } }
  for (const n of dunNodes) if (n.shake > 0){ n.shake -= dt; n.m.position.x = n.x + Math.sin(n.shake*60)*0.05*n.shake*4; }
}
function hideInst(im, i){ if (!im) return; const m = new THREE.Matrix4().makeScale(0,0,0); im.setMatrixAt(i, m); im.instanceMatrix.needsUpdate = true; }
function nodesNear(x, z, rr){
  const out = [];
  if (mode === 'over'){
    const ci = Math.floor(x/GRID), cj = Math.floor(z/GRID);
    for (let i=ci-1;i<=ci+1;i++) for (let j=cj-1;j<=cj+1;j++){ const l = tgrid.get(gkey(i,j)); if (l) for (const o of l) if (o.t && Math.hypot(o.x-x, o.z-z) < rr + o.r) out.push(o); }
  } else if (mode === 'dun') for (const n of dunNodes) if (!n.dead && Math.hypot(n.x-x, n.z-z) < rr + 0.6) out.push(n);
  return out;
}
let gatherHintShown = false;
function harvestHit(reach, deg){
  if (mode === 'int') return;
  let best = null, bd = 1e9;
  for (const o of nodesNear(player.pos.x, player.pos.z, reach + 0.4)){
    const dx = o.x-player.pos.x, dz = o.z-player.pos.z, d = Math.hypot(dx,dz);
    if (deg < 360 && d > 0.3){ const a = Math.acos(Math.max(-1, Math.min(1, (dx*player.face.x + dz*player.face.z)/d)))*180/Math.PI; if (a > deg/2 + 20) continue; }
    if (d < bd){ bd = d; best = o; }
  }
  if (!best) return;
  const gw = gearById(G.equip.weapon), w = gw ? GEAR[gw.t].wt : 'schwert';
  let power = 1;
  if (best.t === 'tree' && w === 'axt') power = 2;
  if ((best.t === 'rock' || best.t === 'ore' || best.t === 'dcrys') && (w === 'axt' || w === 'lang')) power = 1.5;
  best.hp = (best.hp ?? NODE_HP[best.t]) - power;
  const y = (best.y || 0) + (best.t === 'tree' ? 1 : 0.6);
  const col = best.t === 'tree' ? 0x8a5a2a : best.t === 'ore' ? 0xd07a3a : best.t === 'dcrys' ? 0xb070ff : 0x8c8c94;
  chipBurst(best.x, y, best.z, col, 5);
  sfx(best.t === 'tree' ? 'chop' : 'pick');
  if (best.t === 'dcrys') best.shake = 0.25;
  if (best.hp > 0) return;
  // Abgebaut
  const loot = {}, add = (k, n) => { if (n > 0) loot[k] = (loot[k] || 0) + n; }, ch = p => Math.random() < p, LUK = 1 + stv('LUK')*0.01;
  if (best.t === 'tree'){
    add('holz', 1 + (ch(0.5) ? 1 : 0) + (best.s > 1.3 ? 1 : 0)); add('harz', ch((best.f === 2 ? 0.6 : 0.3)*LUK) ? 1 : 0); extraGather('tree', 0, add, ch, LUK, best.f === 2);
    const g = new THREE.Group(), s = best.s || 1;
    { const mm = new THREE.Matrix4(), cc = new THREE.Color(), p0 = new THREE.Vector3(), q0 = new THREE.Quaternion(), s0 = new THREE.Vector3(); for (const [im, k] of best.c.treeRef[best.i]){ im.getMatrixAt(k, mm); mm.decompose(p0, q0, s0); const m = new THREE.InstancedMesh(im.userData.lod[0], im.material, 1); m.setMatrixAt(0, mm.compose(new THREE.Vector3(0, 0, 0), q0, s0)); im.getColorAt(k, cc); m.setColorAt(0, cc); m.castShadow = true; m.frustumCulled = false; g.add(m); } }
    g.position.set(best.x, best.y || 0, best.z); g.rotation.y = Math.atan2(best.x-player.pos.x, best.z-player.pos.z) + Math.PI/2; world.add(g);
    falling.push({g, t:0, dir:-1}); sfx('treefall');
    for (const [im, k] of best.c.treeRef[best.i]) hideInst(im, k);
  } else if (best.t === 'dcrys'){
    add('mondkristall', 1 + (ch(0.3*LUK) ? 1 : 0)); add('eisenerz', ch(0.5) ? 1 : 0); add('silbererz', ch(0.25*LUK) ? 1 : 0); extraGather('dcrys', 0, add, ch, LUK);
    best.dead = true; dunGroup.remove(best.m); chipBurst(best.x, 0.6, best.z, 0xb070ff, 10);
  } else {
    const h = best.h || 0, ore = best.t === 'ore';
    if (ore){ add('eisenerz', 2 + (ch(0.5) ? 1 : 0)); if (h > 25) add('silbererz', ch(0.45*LUK) ? 1 + (ch(0.3) ? 1 : 0) : 0); if (h > 40) add('mondkristall', ch(0.35*LUK) ? 1 : 0); extraGather('ore', h, add, ch, LUK); }
    else { add('stein', 1 + (ch(0.5) ? 1 : 0)); add('eisenerz', ch(h > 6 ? 0.45 : 0.25) ? 1 : 0); extraGather('rock', h, add, ch, LUK); }
    for (const [im, k] of best.c.rockRef[best.i]) hideInst(im, k);
    if (best.c.specks) best.c.specks.forEach((sp, k) => { if (sp[4] === best.i) hideInst(best.c.im.speck, k); });
    chipBurst(best.x, y, best.z, col, 10); sfx('rockbreak');
  }
  if (best.t !== 'dcrys'){
    DEPL.set(nodeKey(best.x, best.z), Date.now() + (best.t === 'tree' ? 240000 : 360000));
    const l = tgrid.get(gkey(Math.floor(best.x/GRID), Math.floor(best.z/GRID))); if (l){ const k = l.indexOf(best); if (k >= 0) l.splice(k, 1); }
  }
  const txt = Object.entries(loot).map(([k,n]) => { addItem(k, n, true); return `+${n} ${ITEMS[k].n}`; });
  if (txt.length){ popup(new THREE.Vector3(best.x, (best.y||0), best.z), 2.2, txt.join('  '), '#ffe0a0', 18); message(txt.join(', '), '#e8d8b0'); }
  
  if (!gatherHintShown && G.gatherTip !== 1){ gatherHintShown = true; G.gatherTip = 1; setTimeout(() => sys('Tipp: Eine Axt fällt Bäume doppelt so schnell. Erz schmilzt du in der Schmiede zu Barren.'), 800); }
}
// Kristalladern unter der Erde (abbaubar)
const dunNodes = [];
function placeDunNodes(tiles, walls){
  dunNodes.length = 0;
  const m1 = tiefM('ader1', () => new THREE.MeshLambertMaterial({color:0xc4d0d2, emissive:0x26343a, flatShading:true})), m2 = tiefM('ader2', () => new THREE.MeshLambertMaterial({color:0x9a6e50, emissive:0x140c08, flatShading:true})), rockM = mat(0x5a5462);
  const n = 8 + Math.floor(Math.random()*6);
  for (let k=0, tries=0; k<n && tries<300; tries++){
    const [i,j] = tiles[Math.floor(Math.random()*tiles.length)];
    if (!walls.some(([a,b]) => Math.abs(a-i) + Math.abs(b-j) === 1)) continue;
    const x = cellC(i) + rand(-0.8,0.8), z = cellC(j) + rand(-0.8,0.8);
    if (Math.hypot(x - dun.exit.x, z - dun.exit.z) < 4 || Math.hypot(x - dun.stairs.x, z - dun.stairs.z) < 3 || (dun.obs || []).some(o => Math.abs(o.x-x) < o.hw + 1.1 && Math.abs(o.z-z) < o.hd + 1.1) || dunNodes.some(o => Math.hypot(o.x-x, o.z-z) < 6)) continue;
    const g = new THREE.Group(), base = new THREE.Mesh(sph(0.7,5,3), rockM); base.scale.set(1.2,0.7,1); base.position.y = 0.3; g.add(base);
    const cm = Math.random() < 0.6 ? m1 : m2;
    for (let c=0;c<5;c++){ const cr = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.7 + Math.random()*0.6, 5), cm); cr.position.set(Math.cos(c*1.3)*0.4, 0.7, Math.sin(c*1.3)*0.35); cr.rotation.set(Math.sin(c)*0.5, 0, Math.cos(c*2)*0.5); g.add(cr); }
    g.position.set(x, 0, z); dunGroup.add(g);
    dunNodes.push({x, z, t:'dcrys', m:g, y:0}); k++;
  }
}

// ---------- Vorratskisten unter der Erde (versteckt in Ecken, je tiefer desto besser)
const dunChests = [];
function placeDunChests(tiles, walls){
  dunChests.length = 0;
  const wset = new Set(walls.map(([a,b]) => a + ',' + b));
  const corner = ([i,j]) => (wset.has((i-1)+','+j) || wset.has((i+1)+','+j)) && (wset.has(i+','+(j-1)) || wset.has(i+','+(j+1)));
  const cands = tiles.filter(corner).filter(([i,j]) => !(dun.obs || []).some(o => Math.abs(o.x-cellC(i)) < o.hw + 0.8 && Math.abs(o.z-cellC(j)) < o.hd + 0.8)).filter(([i,j]) => Math.hypot(cellC(i) - dun.exit.x, cellC(j) - dun.exit.z) > 14);
  const n = Math.min(cands.length, (Math.random() < 0.75 ? 1 : 0) + (Math.random() < 0.45 ? 1 : 0) + (dun.floor % 5 === 0 ? 1 : 0));
  const woodM = mat(0x5a664e), bandM = mat(0x9a9684), darkM = mat(0x3a2412);
  for (let k=0;k<n;k++){
    const [i,j] = cands.splice(Math.floor(Math.random()*cands.length), 1)[0];
    const x = cellC(i), z = cellC(j), g = new THREE.Group();
    const base = new THREE.Mesh(box(1.1,0.6,0.75), woodM); base.position.y = 0.3; base.castShadow = true; g.add(base);
    const lid = new THREE.Group(); lid.position.set(0, 0.6, 0.37); g.add(lid);
    const lm2 = new THREE.Mesh(box(1.14,0.14,0.79), woodM); lm2.position.set(0, 0.07, -0.37); lid.add(lm2);
    for (const s of [-0.4, 0.4]){ const b = new THREE.Mesh(box(0.1,0.62,0.78), bandM); b.position.set(s,0.3,0); g.add(b); }
    const lock = new THREE.Mesh(box(0.16,0.2,0.06), bandM); lock.position.set(0, 0.55, 0.4); g.add(lock);
    const glint = new THREE.Mesh(sph(0.1,8,6), tiefM('glanz', () => new THREE.MeshBasicMaterial({color:0xffe090}))); glint.position.set(0, 1.0, 0.2); g.add(glint);   // kein Punktlicht: die Zahl der Lichter bleibt auf jeder Ebene gleich
    g.position.set(x, 0, z); g.rotation.y = Math.atan2(dun.exit.x - x, dun.exit.z - z) + (Math.random() - 0.5); dunGroup.add(g);
    dunChests.push({x, z, g, lid, open:false, glint});
  }
}
function chestRarity(deep){ const q = Math.random(), s = Math.min(1, deep/40); return q < 0.02 + 0.03*s ? 4 : q < 0.12 + 0.1*s ? 3 : q < 0.42 + 0.1*s ? 2 : 1; }
function openChest(c){
  if (c.open) return; c.open = true; sfx('level'); c.glint.visible = false;
  let t = 0; const anim = () => { t += 0.05; c.lid.rotation.x = -Math.min(1.9, t*3); if (t < 0.7) requestAnimationFrame(anim); }; anim();
  const deep = dun.cave.lvl + dun.floor, bonus = Math.min(0.06, deep*0.003), got = [];
  // Ausrüstung
  const pool = Object.keys(GEAR).filter(k => k !== 'rost' && (GEAR[k].lvl || 1) <= deep + 6);
  const rolls = 1 + (Math.random() < 0.35 ? 1 : 0);
  for (let i=0;i<rolls && pool.length;i++){ const t2 = pool[Math.floor(Math.random()*pool.length)], r = chestRarity(deep); const gi = makeGear(t2, r); got.push(`${GEAR[t2].n} (${RARITIES[r][0]})`); }
  if (ENCH_ON && Math.random() < 0.07 + Math.min(0.06, deep*0.004)){ const b = randomBook(1 + Math.floor(deep/4)); addItem(b, 1, true); got.push(ITEMS[b].n); }
  if (ENCH_ON && Math.random() < 0.3){ const n = 1 + (deep > 8 && Math.random() < 0.4 ? 1 : 0); addItem('arkan', n, true); got.push(n + '× Arkaner Splitter'); }
  // Materialien und Gold
  const mats = ['eisenerz','silbererz','mondkristall','harz','golemkern','knochen','quarz','amethyst'].concat(deep >= 5 ? ['mithrilerz','saphir','eisenkette'] : []).concat(deep >= 12 ? ['sternerz','sternsplitter','sternenstaub'] : []).filter(k => ITEMS[k]);
  for (let i=0;i<2;i++){ const m = mats[Math.floor(Math.random()*mats.length)], q = 1 + Math.floor(Math.random()*3); addItem(m, q, true); got.push(`${q}× ${ITEMS[m].n}`); }
  const gold = 20 + Math.floor(Math.random()*30*(1 + deep*0.15)); G.gold += gold; got.push(`${gold} Gold`);
  if (Math.random() < 0.5){ addItem('heiltrank', 1, true); got.push('Heiltrank'); }
  sys('Vorratskiste geöffnet: ' + got.join(', ')); popup(new THREE.Vector3(c.x, 0, c.z), 1.6, 'Vorräte!', '#ffd84a', 26);
  refreshInv && refreshInv();
}
