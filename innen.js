// ============================================================ Innenräume: geflickte Zimmer der alten Welt (Wände, Böden, Wandschmuck)
// Hütte und Schlafhalle behalten ihre Holzwände. innenArt() liefert null, wenn nichts ersetzt werden soll.
const innenArt = () => { if (!inside || inside.kind === 'schlaf' || inside.door && inside.door.hut) return null; if (inside.kind === 'home') return inside.door.inn ? 'inn' : 'home' + ((inside.door.seed || 0) % 3); return inside.kind; };
const INNEN = {   // obere Wand, Sockel, Muster, Boden
  guild:['#a8a58f','#4f6656','platte','parkett'], inn:['#b3a184','#6b5644','streifen','parkett'], smithy:['#8c8a82','#6a6258','ziegel','beton'], lab:['#b9beb2','#6f8577','kachel','lino'], hall:['#b8b09a','#5c5546','platte','stein'],
  home0:['#aab09a','#6c7a66','streifen','parkett'], home1:['#b5a58c','#7a6550','blumen','lino'], home2:['#9fabac','#5f6e72','platte','parkett']};
const innenCache = {};
function innenWand(){ const a = innenArt(), k = 'w' + a; if (innenCache[k]) return innenCache[k]; const [ob, so, mu] = INNEN[a]; const t = canvasTex(512, 358, (x, W, H) => { noiseFill(x, W, H, ob, 0.05);
    if (mu === 'streifen'){ x.fillStyle = 'rgba(70,56,40,.13)'; for (let i = 0; i < 16; i++) x.fillRect(i*W/16, 0, W/32, H); }
    if (mu === 'blumen'){ x.fillStyle = 'rgba(110,80,58,.26)'; for (let r = 0; r < 9; r++) for (let c = 0; c < 14; c++){ x.beginPath(); x.arc((c + (r % 2)/2)*W/14, r*H/12 + 8, 5, 0, 7); x.fill(); } }
    if (mu === 'platte'){ x.fillStyle = 'rgba(50,46,38,.4)'; for (const c of [0, 0.5]) x.fillRect(c*W, 0, 2, H); x.fillRect(0, H*0.34, W, 2); }
    if (mu === 'ziegel' || mu !== 'kachel') for (let i = 0; i < (mu === 'ziegel' ? 1 : 2); i++){ const zw = mu === 'ziegel' ? W : 60 + Math.random()*70, zh = mu === 'ziegel' ? H : 40 + Math.random()*50, zx = mu === 'ziegel' ? 0 : Math.random()*(W - zw), zy = mu === 'ziegel' ? 0 : 20 + Math.random()*(H*0.5 - zh); for (let r = 0; r*13 < zh; r++) for (let c = -1; c*30 < zw; c++){ if (mu !== 'ziegel' && Math.hypot((c*30 + 15 - zw/2)/zw, (r*13 - zh/2)/zh) > 0.46) continue; x.fillStyle = ['#8a6250','#7d5848','#946c58','#75564a'][Math.floor(Math.random()*4)]; x.fillRect(zx + c*30 + (r % 2)*15, zy + r*13, 28, 11); } }
    if (mu === 'kachel'){ for (let r = 0; r < 14; r++) for (let c = 0; c < 20; c++){ if (Math.random() < 0.03) continue; x.fillStyle = ['#c3c8bb','#bbc1b4','#cacec1'][Math.floor(Math.random()*3)]; x.fillRect(c*W/20 + 1, r*H/14 + 1, W/20 - 2, H/14 - 2); } }
    x.fillStyle = so; x.fillRect(0, H*0.66, W, H*0.34); x.fillStyle = 'rgba(20,18,14,.35)'; x.fillRect(0, H*0.65, W, 4); x.fillRect(0, H*0.94, W, H*0.06); tiefFleck(x, W, H, 9, 0.16); tiefRiss(x, W, H, 2, 'rgba(40,36,30,.4)'); }, true);
  const m = new THREE.MeshLambertMaterial({map:t}), top = new THREE.MeshLambertMaterial({color:0x4a453c}); return innenCache[k] = [m, m, top, top, m, m]; }
function innenBoden(){ const a = innenArt(); if (!a) return null; const bo = INNEN[a][3], k = 'b' + bo; if (bo === 'stein') return null; if (innenCache[k]) return innenCache[k];
  return innenCache[k] = canvasTex(256, 256, (x, W, H) => {
    if (bo === 'parkett'){ noiseFill(x, W, H, '#5a4c3c', 0.05); const F = ['#7d6a53','#87735a','#74624d','#8f7b61','#7a6a58']; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) for (let i = 0; i < 4; i++){ x.fillStyle = F[Math.floor(Math.random()*5)]; const s = W/8, q = s/4; (r + c) % 2 ? x.fillRect(c*s, r*s + i*q, s - 1, q - 1) : x.fillRect(c*s + i*q, r*s, q - 1, s - 1); } }
    else if (bo === 'lino'){ for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++){ x.fillStyle = Math.random() < 0.05 ? '#6c6558' : (r + c) % 2 ? '#8b9184' : '#a8a797'; x.fillRect(c*32, r*32, 31, 31); } }
    else { noiseFill(x, W, H, '#77736a', 0.1); x.strokeStyle = 'rgba(40,38,34,.5)'; x.lineWidth = 2; x.strokeRect(0, 0, W, H); tiefRiss(x, W, H, 3); }
    tiefFleck(x, W, H, 5, 0.1); }, true); }
// Farben der Möbel: verwittert statt frisch gebeizt
const altCache = {}, altC = new THREE.Color(), altH = {};
function altMat(c){ if (altCache[c]) return altCache[c]; altC.setHex(c).getHSL(altH); const holz = altH.h > 0.03 && altH.h < 0.14 && altH.s > 0.2; altC.setHSL(altH.h, altH.s*(holz ? 0.58 : 0.66), holz ? Math.min(0.5, altH.l*1.12) : altH.l); const m = new THREE.MeshLambertMaterial({color:altC.getHex(), flatShading:true}); if (holz) m.defines = {HOLZ:1}; return altCache[c] = m; }
// Kasten mit Wandbild: Bild alle 4 m wiederholen, unabhängig von der Wandlänge
function wandUV(geo){ const p = geo.parameters, u = geo.attributes.uv; if (!p || !p.width) return; for (let i = 0; i < u.count; i++){ const f = Math.floor(i/4); if (f !== 2 && f !== 3) u.setXY(i, u.getX(i)*(f < 2 ? p.depth : p.width)/4, u.getY(i)*p.height/2.8); } }
const WAND_TEIL = {   // Ursprung an der Wand, Raum nach +z
  fenster(B, r){ B.fenster(0, 1.6, 0.03, 1.15, 1.15, {k:'holz', rahmen:0x8a8674, glas:0x93a3a0}); if (r() < 0.5) for (const y of [1.35, 1.8]) B.box('holz', 0.05, y, 0.17, 1.5, 0.17, 0.04, 0x7a6a54, 0, 0, r(-0.12, 0.12)); },
  schild(B, r){ const c = [0x9a3f32, 0x35597a, 0xb0964c][Math.floor(r(0, 3))]; B.cyl('blech', 0, 1.75, 0.06, 0.42, 0.04, c, Math.PI/2, 0, 0, c === 0xb0964c ? 4 : 18); B.cyl('blech', 0, 1.75, 0.09, 0.3, 0.03, 0xc9c5b4, Math.PI/2, 0, 0, c === 0xb0964c ? 4 : 18); B.box('blech', 0, 1.75, 0.115, 0.36, 0.09, 0.02, 0x2e3230); },
  karte(B, r){ B.box('putz', 0, 1.65, 0.04, 1.5, 1.0, 0.03, 0xc2b892); for (let i = 0; i < 9; i++) B.box('putz', r(-0.55, 0.55), r(1.3, 2.0), 0.065, r(0.2, 0.6), 0.03, 0.01, [0x8a5a44, 0x5a7480, 0x66785a][i % 3], 0, 0, r(-1, 1)); },
  regal(B, r){ for (const y of [1.25, 1.75]){ B.box('blech', 0, y, 0.2, 1.5, 0.04, 0.34, 0x747a74); for (let i = 0; i < 5; i++) if (r() < 0.8) r() < 0.6 ? B.cyl('blech', -0.58 + i*0.29, y + 0.13, 0.2, 0.08, 0.22, [0x8a5a48, 0x6a7a68, 0xa09064, 0x5e6e7a][Math.floor(r(0, 4))], 0, 0, 0, 8) : B.box('stoff', -0.58 + i*0.29, y + 0.14, 0.2, 0.2, 0.24, 0.2, 0x8a7c62); } },
  reifen(B){ for (const [u, y] of [[-0.42, 1.5], [0.42, 1.5]]){ B.ring('stoff', u, y, 0.14, 0.33, 0x2c2d2c, 0, 0, 0, 0.32); } B.box('blech', 0, 1.98, 0.08, 1.4, 0.06, 0.14, 0x5a605e); },
  werkzeug(B, r){ B.box('holz', 0, 1.6, 0.04, 1.6, 1.0, 0.05, 0x7a6a54); for (let i = 0; i < 6; i++){ const u = -0.62 + i*0.25; B.box('blech', u, 1.55, 0.09, 0.05, r(0.35, 0.65), 0.03, 0x8a8e8c); B.box('blech', u, 1.85, 0.09, 0.16, 0.09, 0.05, 0x5a5f5e); } },
  bild(B, r){ B.box('holz', 0, 1.7, 0.04, 0.9, 0.7, 0.05, 0x5f5140); B.box('putz', 0, 1.7, 0.07, 0.76, 0.56, 0.02, 0xb9b59c); B.box('putz', 0, 1.56, 0.083, 0.76, 0.28, 0.01, 0x6f8064); B.box('putz', r(-0.2, 0.2), 1.72, 0.087, 0.2, 0.22, 0.01, 0x7d6a5a); }};
const WAND_PLAN = {guild:['fenster','schild','karte','reifen'], inn:['fenster','bild','regal'], smithy:['werkzeug','reifen','schild','fenster'], lab:['fenster','karte','regal'], hall:['fenster','karte','fenster','bild'], home0:['fenster','bild','regal'], home1:['fenster','regal','schild'], home2:['fenster','karte','bild']};
function innenDeko(){
  const a = innenArt(); if (!a || a === 'inn' && inside.floor === 2) return; const [x0, x1, z0, z1] = inside.bounds, B = bauer(Math.round(Math.abs(inside.door.x || 0)) + 7), r = B.r, P = WAND_PLAN[a], bel = [], p = new THREE.Box3();
  intGroup.updateMatrixWorld(true); for (const o of intGroup.children) if (o.isMesh && o.geometry){ p.setFromObject(o); if (p.max.y > 0.95 && p.max.x - p.min.x < (x1 - x0) - 0.2 && p.max.z - p.min.z < (z1 - z0) - 0.6) bel.push([p.min.x, p.max.x, p.min.z, p.max.z]); }
  const frei = (x, z, dx, dz) => !bel.some(b => b[0] < x + dx && b[1] > x - dx && b[2] < z + dz && b[3] > z - dz); let n = 0;
  const setz = (x, z, ry, laengs) => { if (!frei(x, z, laengs ? 0.95 : 0.6, laengs ? 0.6 : 0.95)) return; B.frame(x, 0, z, ry); WAND_TEIL[P[n++ % P.length]](B, r); B.end(); };
  for (let x = x0 + 1.4; x < x1 - 1; x += 2.5) setz(x, z0, 0, true);
  for (let z = z0 + 1.6; z < z1 - 1.2; z += 2.5){ setz(x0, z, Math.PI/2, false); setz(x1, z, -Math.PI/2, false); }
  // Rohr unter der Decke, Kisten und Kanister in den vorderen Ecken
  B.cyl('blech', (x0 + x1)/2, 2.62, z0 + 0.12, 0.06, x1 - x0, 0x7a6a5a, 0, 0, Math.PI/2, 8); for (let x = x0 + 1; x < x1; x += 3) B.box('blech', x, 2.62, z0 + 0.08, 0.08, 0.2, 0.16, 0x55524a);
  for (const s of [-1, 1]){ const x = s < 0 ? x0 + 0.75 : x1 - 0.75, z = z1 - 1.1; if (!frei(x, z, 0.8, 0.8) || inside.obs.some(o => Math.abs(o.x - x) < (o.hw || o.r) + 0.9 && Math.abs(o.z - z) < (o.hd || o.r) + 0.9) || inside.spots.some(o => Math.hypot(o.x - x, o.z - z) < 1.8)) continue; if (s < 0){ B.kiste(x, 0, z, 0.7, 0x6d6a50, 0.2); B.kiste(x - 0.1, 0.68, z - 0.05, 0.45, 0x77664e, -0.3); } else { B.fass(x, 0, z, 0.32, 0.88, 0x5a6a62); B.box('blech', x - 0.55, 0.24, z + 0.1, 0.2, 0.46, 0.34, 0x8a4a3a); } inside.obs.push({x, z, r:0.55}); }
  B.done(0, 0, 0, 0, intGroup);
}
