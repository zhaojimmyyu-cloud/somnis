// ============================================================ Dungeon
const CS = 4, DW = 40;
let dun = null;
const dunGroup = new THREE.Group(); dunGroup.visible = false; scene.add(dunGroup);
const torch = new THREE.PointLight(0xffb070, 0, 20, 1.4); scene.add(torch);
const hemi = scene.children.find(o => o.isHemisphereLight);
function dunCell(x, z){ const i = Math.floor(x/CS + DW/2), j = Math.floor(z/CS + DW/2); if (i < 0 || j < 0 || i >= DW || j >= DW) return 0; return dun.grid[j*DW+i]; }
const cellC = (i) => (i - DW/2 + 0.5)*CS;
// Mitten im Fels (Stoß, alter Fehler): in das nächste freie Feld setzen
function dunFrei(p, r){
  let b = null, bd = 1e9; for (let j=0;j<DW;j++) for (let i=0;i<DW;i++) if (dun.grid[j*DW+i]){
    const x0 = (i - DW/2)*CS + r, z0 = (j - DW/2)*CS + r, x = Math.max(x0, Math.min(x0 + CS - 2*r, p.x)), z = Math.max(z0, Math.min(z0 + CS - 2*r, p.z)), d = (x-p.x)**2 + (z-p.z)**2; if (d < bd){ bd = d; b = [x, z]; } }
  if (b){ p.x = b[0]; p.z = b[1]; }
}
function dunResolve(p, r){
  if (!dunCell(p.x, p.z)) dunFrei(p, r);
  if (dun.obs) for (const o of dun.obs) pushOut(p, o, r);
  const ci = Math.floor(p.x/CS + DW/2), cj = Math.floor(p.z/CS + DW/2);
  for (let j=cj-1;j<=cj+1;j++) for (let i=ci-1;i<=ci+1;i++){
    const solid = i < 0 || j < 0 || i >= DW || j >= DW || !dun.grid[j*DW+i]; if (!solid) continue;
    const x0 = (i - DW/2)*CS, z0 = (j - DW/2)*CS, cx = Math.max(x0, Math.min(x0+CS, p.x)), cz = Math.max(z0, Math.min(z0+CS, p.z));
    const dx = p.x-cx, dz = p.z-cz, d = Math.hypot(dx,dz);
    if (d < r){ if (d > 1e-4){ p.x = cx + dx/d*r; p.z = cz + dz/d*r; } else { p.x = x0 + CS/2 + (p.x > x0+CS/2 ? CS/2+r : -CS/2-r); } }
  }
  if (!dunCell(p.x, p.z)) dunFrei(p, r);   // von einem Möbelstück in die Wand geschoben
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
function spawnDungeonFoes(){
  const lvl = dun.cave.lvl + dun.floor - 1;
  const pool = Object.keys(MON).filter(k => MON[k].bio.includes('dun') && lvl >= MON[k].lv[0]);
  const tier = dun.floor <= 3 ? 0 : dun.floor <= 7 ? 1 : dun.floor <= 12 ? 2 : 3;
  const camp = {x:0, z:0, leash:80, list:[], tier};
  dun.camp = camp;
  if (dun.boss){
    const r = dun.rooms[1], B = tiefBoss(dun.cave, dun.floor);
    const b = new Enemy(B.k, lvl + (dun.cave.tief ? 1 : 2), cellC(r.x + (r.w>>1)), cellC(r.z + (r.h>>1)), camp, B.n);
    if (B === BOSSES[5]) b.hp = b.maxHp = Math.round(b.maxHp*2/3);   // der Steinwächter hielt dreimal so lange durch wie die Wächter der Geschichte
    for (let k=0;k<2;k++) new Enemy(pool[Math.floor(Math.random()*pool.length)], lvl, cellC(r.x+2+k*10), cellC(r.z+r.h-3), camp);
  } else {
    (dun.foes || dun.rooms.slice(1)).forEach(r => {
      const k = pool[Math.floor(Math.random()*pool.length)], [g1,g2] = MON[k].grp, n = Math.min(5, g1 + Math.floor(Math.random()*(g2-g1+1)) + (dun.floor > 3 ? 1 : 0));
      for (let i=0;i<n;i++) new Enemy(k, lvl, cellC(r.x + Math.floor(Math.random()*r.w)), cellC(r.z + Math.floor(Math.random()*r.h)), {x:cellC(r.x + (r.w>>1)), z:cellC(r.z + (r.h>>1)), leash:40, list:camp.list, tier});
    });
  }
  camp.list.push(...enemies);
  for (const e of enemies) e.camp.list = camp.list;
}
function clearEnemies(){ for (const e of [...enemies]) e.remove(); for (const s of shots) scene.remove(s.m); shots.length = 0; hzDrop(null, true); for (const c of camps){ c.spawned = false; } }
function enterDungeon(cave, floor=1){
  if (floor === 1 && G.level < cave.lvl - 2){ message(`${cave.name} ist gefährlich (empfohlen ab Level ${cave.lvl}). Du gehst trotzdem hinein …`, '#ffb08a'); }
  clearEnemies();
  const boss = !!tiefBoss(cave, floor);
  dun = Object.assign(cave.tunnel ? genTunnel(cave.tunnel.L) : genDungeon(floor, boss), {cave, floor, boss, bossDead:false});
  buildDungeon(); spawnDungeonFoes();
  mode = 'dun'; world.visible = false; dunGroup.visible = true;
  scene.background.setHex(0x0a0b0b); scene.fog.color.setHex(0x0a0b0b); scene.fog.near = 16; scene.fog.far = 48;
  hemi.intensity = 0.34; sun.intensity = 0.14; torch.intensity = 1.5;
  player.pos.set(dun.exit.x + 2, 0, dun.exit.z + 2); player.safe = null; camSnap = true;
  if (!cave.tunnel){ G.depth = G.depth || {}; G.depth[cave.id] = Math.max(G.depth[cave.id] || 0, floor); }
  sys(`${cave.name} · ${ebText(cave, floor)}${boss ? ' · Ein mächtiger Wächter erwartet dich!' : ''}`);
  { const b = cave.tunnel ? null : naechsterBoss(cave, floor); if (b && (floor === 1 || G.level < b.lvl && b.f - floor < 2)) message(b.f === floor ? `Der Wächter hier ist etwa ab Level ${b.lvl} zu schaffen. Du hast Level ${G.level}.` : `Nächster Wächter: ${ebText(cave, b.f)}, etwa ab Level ${b.lvl}.`, G.level < b.lvl ? '#ffb08a' : '#d8d0b9'); }
  playMusic('dun'); sfx('stairs');
}
function leaveDungeon(tot, ziel){   // ziel: anderer Bahnhof am Ende eines Tunnels
  const cave = ziel || dun.cave; clearEnemies(); dunGroup.clear(); dun = null;
  mode = 'over'; world.visible = true; dunGroup.visible = false;
  scene.background.setHex(SKY); scene.fog.color.setHex(SKY); scene.fog.near = 46; scene.fog.far = 96;
  hemi.intensity = 0.58; sun.intensity = 0.78; torch.intensity = 0;
  { const [vx, vz] = vorCave(cave, 5); player.pos.set(vx, 0, vz); } camSnap = true; message(ziel ? `Du steigst die Treppe hinauf und stehst in den Ruinen von ${tunnelOrt(ziel)}.` : `Du verlässt ${cave.name}.`, '#cfe8ff'); playMusic('over'); saveGame(false);
}
function onBossKilled(e){
  if (mode !== 'dun' || !dun) return;
  dun.bossDead = true; fightT = 0; fightKind = ''; jingle('sieg', 0.2); { const d0 = dun; setTimeout(() => { if (dun === d0 && mode === 'dun') jingle('seele'); }, 13500); } if (dun.deckel) dun.deckel.visible = false; dun.glow.intensity = 0.9;
  if (dun.cave.schiff) sys('Der Weg ist frei. Mitten im Laderaum steht eine Pflanze mit einer hellen Blüte.'); else if (dun.cave.hoch) sys('Der Weg ist frei. Hinten im Raum brennt eine kleine Lampe. Der Sender läuft noch.'); else if (dun.cave.tief) sys('Der Weg ist frei. Hinten im Raum stehen ein Schreibtisch und alte Aktenschränke.'); else sys(`Abkürzung frei: ${dun.cave.name}. Am Eingang kannst du dich ab jetzt durch den alten Schacht direkt zu Ebene ${dun.floor + 1} abseilen.`);
  G.depth = G.depth || {}; G.depth[dun.cave.id] = Math.max(G.depth[dun.cave.id] || 0, dun.floor + 1);
  G.titles.includes('Wächterbrecher') || unlockTitle('Wächterbrecher', '+5 % Schaden gegen Bosse');
  addItem('stahl', 2);
}
function dunNear(){
  if (!dun) return null;
  for (const c of dunChests) if (!c.open && Math.hypot(player.pos.x-c.x, player.pos.z-c.z) < 1.9) return {label:'Vorratskiste öffnen', fn:() => openChest(c)};
  if (dun.cave.tunnel) return tunnelNah();
  if (Math.hypot(player.pos.x-dun.exit.x, player.pos.z-dun.exit.z) < 2.2) return {label:dun.cave.hoch ? 'Hinunter und hinaus' : 'Nach oben', fn:() => leaveDungeon()};
  if (dun.kabine && Math.hypot(player.pos.x - dun.kabine.x, player.pos.z - dun.kabine.z) < 2.1) return {label:'Brandts Schreibtisch ansehen', fn:aktKabine};
  if (Math.hypot(player.pos.x-dun.stairs.x, player.pos.z-dun.stairs.z) < 2.2){
    if (dun.cave.schiff && dun.cave.tief === dun.floor) return {label:dun.bossDead ? akt4(2) ? 'Die erste Blüte ausgraben' : 'Die Pflanze ansehen' : 'Erst den Wächter besiegen', fn:() => dun.bossDead ? aktBluete() : message('Solange der Wächter lebt, kommst du nicht an die Pflanze.', '#ffb08a')};
    if (dun.cave.hoch && dun.cave.tief === dun.floor) return {label:dun.bossDead ? akt3(3) ? 'Antennenkabel anschließen' : 'Den Sender ansehen' : 'Erst den Wächter besiegen', fn:() => dun.bossDead ? aktSender() : message('Solange der Wächter lebt, kommst du nicht in Ruhe an den Sender.', '#ffb08a')};
    if (dun.cave.tief === dun.floor) return {label:dun.bossDead ? 'Brandts Aufzeichnungen lesen' : 'Erst den Wächter besiegen', fn:() => dun.bossDead ? aktArchiv() : message('Solange der Wächter lebt, kommst du nicht in Ruhe an die Akten.', '#ffb08a')};
    if (dun.boss && !dun.bossDead) return {label:'Versperrt – besiege den Wächter', fn:() => message('Eine Stahlplatte versperrt die Treppe. Erst muss der Wächter besiegt sein.', '#ffb08a')};
    return {label:dun.cave.hoch ? `Hinauf: ${ebText(dun.cave, dun.floor + 1)}` : `Tiefer: ${ebText(dun.cave, dun.floor + 1)}`, fn:() => enterDungeon(dun.cave, dun.floor+1)};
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
    c.fillStyle = dun.grid[j*DW+i] ? '#6a7068' : '#20282b';
    c.fillRect(((i - DW/2)*CS - ox)*k, ((j - DW/2)*CS - oz)*k, CS*k+0.5, CS*k+0.5);
  }
  const dot = (x,z,col,r) => { c.fillStyle = col; c.beginPath(); c.arc((x-ox)*k, (z-oz)*k, r, 0, Math.PI*2); c.fill(); };
  if (dun.seen[Math.floor(dun.stairs.z/CS+DW/2)*DW + Math.floor(dun.stairs.x/CS+DW/2)]) dot(dun.stairs.x, dun.stairs.z, '#d8b060', 6);
  if (dun.kurbeln && !tunnelAuf(dun.cave.id)){ dot(dun.tor.x, dun.tor.z, '#b5653a', 6); for (const q of dun.kurbeln) if (dun.seen[Math.floor(q.z/CS+DW/2)*DW + Math.floor(q.x/CS+DW/2)]) dot(q.x, q.z, '#ffd84a', 6); }
  if (dun.kabine) dot(dun.kabine.x, dun.kabine.z, '#ffd84a', 6); dot(dun.exit.x, dun.exit.z, '#cfe0da', 5);
  for (const e of enemies) if (!e.dead && dun.seen[Math.floor(e.pos.z/CS+DW/2)*DW + Math.floor(e.pos.x/CS+DW/2)]) { if (!(e.boss && symMal(c, 'ort_boss', (e.pos.x-ox)*k, (e.pos.z-oz)*k, local ? 20 : 26))) dot(e.pos.x, e.pos.z, '#ff4a3a', e.boss ? 8 : 4); }
  return [x => (x-ox)*k, z => (z-oz)*k];
}

// ---------- Schacht: nach jedem besiegten Wächter kann man direkt zur Ebene dahinter springen
function caveWarps(cave){ const d = (G.depth || {})[cave.id] || 0; if (cave.schiff) return [[2, 'Brandts Kabine'], [3, 'Laderaum']].filter(q => d >= q[0]).map(([floor, text]) => ({floor, text})); if (cave.tief) return d >= cave.tief ? [{floor:cave.tief, text:cave.hoch ? 'Sender' : 'Archiv'}] : []; return Object.keys(BOSSES).map(Number).filter(f => d > f).map(f => ({floor:f + 1, boss:BOSSES[f].n})); }
function caveGate(cave){
  const W = caveWarps(cave), linien = tunnelKnoepfe(cave);
  if (!W.length && !linien) return enterDungeon(cave);
  openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc;
  talkEl.innerHTML = `<div class="who">${linien ? 'Treppe zum Bahnsteig' : cave.schiff ? 'Niedergang' : cave.hoch ? 'Treppenhaus' : 'Alter Schacht'} <span class="dim">· ${esc(cave.name)}</span></div>
    <p>${linien ? `Hinter der Sperre führen die Gleise in den Tunnel. Dort fährt seit achtzig Jahren nichts mehr, aber man kann laufen.${W.length ? ' Neben der Treppe hängt ein Seil im Schacht.' : ''}` : cave.hoch ? 'Den Weg nach oben kennst du schon. Wie weit willst du hinauf?' : cave.schiff ? 'Eine steile Leiter verbindet die Decks. Wie weit willst du hinab?' : 'Neben der Treppe führt ein Schacht mit Seil in die Tiefe. Wie weit willst du hinab?'}${cave.tief || !W.length ? '' : ' Jeder besiegte Wächter macht den Weg zur Ebene dahinter frei.'}</p>
    <div class="menu row" style="flex-wrap:wrap"><button class="btn" data-warp="1">Eingang · ${ebText(cave, 1)}</button>${W.map(w => `<button class="btn" data-warp="${w.floor}">${ebText(cave, w.floor)} <small style="opacity:.75">(${esc(w.text || 'nach ' + w.boss)})</small></button>`).join('')}${linien}<button class="btn ghost" data-bye>Abbrechen</button></div>`;
  talkEl.querySelectorAll('[data-linie]').forEach(b => b.onclick = e => { e.stopPropagation(); closeOverlay(); enterTunnel(LINIEN.find(l => l.id === b.dataset.linie), cave); });
  talkEl.querySelectorAll('[data-warp]').forEach(b => b.onclick = e => { e.stopPropagation(); const f = +b.dataset.warp; closeOverlay(); if (f > 1){ sfx('stairs'); message(cave.hoch ? `Du steigst bis zum ${f}. Stock hinauf.` : cave.schiff ? `Du kletterst bis Deck ${f} hinunter.` : `Du seilst dich bis Ebene ${f} ab.`, '#d8d0b9'); } enterDungeon(cave, f); });
}
