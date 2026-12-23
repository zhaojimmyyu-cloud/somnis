// ============================================================ Ruinen der alten Welt: Reste aus der Zeit vor Somnis
// Verdreckte Tempelreste, halb versunkene Kuppeln, abgebrochene Türme, Mauerbögen und ganze Felsbrocken mit Gebäuden darauf.
// Manche sind Monsternester, in manchen halten Wächter ständig Wache, in manchen liegt eine kleine Schatztruhe (füllt sich alle 3 Tage neu).
const RUINS = [];
{
  let s = 91573; const r = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
  const KINDS = ['tempel', 'kuppel', 'turm', 'mauer', 'brocken'];
  for (let tries = 0; RUINS.length < 42 && tries < 9000; tries++){
    const x = -HALF + 90 + r()*(HALF*2 - 180), z = -HALF + 90 + r()*(HALF*2 - 180);
    if (inTown(x, z, 120) || (typeof oldCityAt === 'function' && (oldCityAt(x, z, 40) || nearAB(x, z, 30) || inRiver(x, z, 25))) || inLake(x, z, 24) || inRange(x, z, 20) || nearCave(x, z, 70) || forest(x, z)[0] === 2 || Math.hypot(HOME.x - x, HOME.z - z) < HOME.r + 60) continue;
    if (RUINS.some(q => Math.hypot(q.x - x, q.z - z) < 140 + r()*160)) continue;
    const kind = KINDS[Math.floor(r()*KINDS.length)], q = r();
    RUINS.push({id:RUINS.length, x, z, kind, rot:r()*Math.PI*2, seed:Math.floor(r()*1e9), size:0.85 + r()*0.4, nest:q < 0.45, guard:q >= 0.45 && q < 0.7, chest:r() < 0.65});
  }
  // Lager in der Nähe der Ruinen weichen; Nester und Wächter bekommen eigene Lager
  const g0 = TOWNS[0];
  for (const ru of RUINS){
    for (let i = camps.length - 1; i >= 0; i--) if (!camps[i].tut && Math.hypot(camps[i].x - ru.x, camps[i].z - ru.z) < 40) camps.splice(i, 1);
    if (!ru.nest && !ru.guard) continue;
    const d = Math.hypot(ru.x - g0.x, ru.z - g0.z), bio = biomeAt(ru.x, ru.z), lvl = Math.min(32, Math.max(bio === 'titan' ? 9 : 1, 1 + Math.floor(d/230)) + (ru.guard ? 3 : 1));
    const pool = Object.keys(MON).filter(k => MON[k].bio.includes(bio) && lvl >= MON[k].lv[0] && lvl <= MON[k].lv[1] + 8 && !MON[k].neutral);
    const list = pool.length ? pool : ['wolf'], k = list[ru.seed % list.length], [a, b] = MON[k].grp, n = Math.max(2, Math.round((a + b)/2) + (ru.guard ? 2 : 1));
    const cx = ru.x + Math.cos(ru.rot + 1.6)*9, cz = ru.z + Math.sin(ru.rot + 1.6)*9;
    const camp = {x:cx, z:cz, lvl, comp:Array(n).fill(k), list:[], cool:0, spawned:false, ruin:ru.id, guard:ru.guard};
    camps.push(camp); ru.camp = camp;
  }
}
let ruinsBuilt = false;
const ruinMats = {};
function ruinMat(k){ if (ruinMats[k]) return ruinMats[k]; const C = {stone:0x989080, stoneD:0x726a5c, dark:0x2a2c30, moss:0x4e6e32, moss2:0x627e3c, gold:0x7e6a3a, rock:0x5e574e, rune:0x9a60ff, wood:0x6a4222, band:0xb89a48, concrete:0xb0aca2, concreteD:0x86827a, metal:0x8a8e94, rust:0x8a5a3a, red:0xb03a30, white:0xe6e4de, glass:0x34404c};
  return ruinMats[k] = k === 'rune' ? new THREE.MeshLambertMaterial({color:C.rune, emissive:0x6a30d0, emissiveIntensity:0.8}) : new THREE.MeshLambertMaterial({color:C[k], flatShading:true}); }
function buildRuin(ru){
  let s = ru.seed; const r = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
  const S = ru.size, gy = terrH(ru.x, ru.z), obs = [], B = bauer(ru.seed % 99991), g0 = {tempel:0}, sd = ru.seed % 97, con = 0xa8a398, conD = 0x86827a; let chest = null;
  const rubble = (n, R0, x0 = 0, z0 = 0) => { for (let k = 0; k < n; k++){ const a = r()*6.283, d = Math.sqrt(r())*R0, s = 0.16 + r()*r()*0.8, x = x0 + Math.cos(a)*d, z = z0 + Math.sin(a)*d; if (r() < 0.6) B.rock('stein', x, s*0.3, z, s, [con, conD, 0x8a5442, 0x948e82][Math.floor(r()*4)], 0.75); else B.box('stein', x, s*0.25, z, s*1.8, s*0.5, s*1.2, [con, conD, 0x9a6350][Math.floor(r()*3)], (r() - 0.5)*0.7, r()*6, (r() - 0.5)*0.5); if (r() < 0.16) B.cyl('blech', x, s*0.6, z, 0.022, 0.8 + r(), 0x7a4a30, (r() - 0.5)*2, 0, (r() - 0.5)*2, 5); } };
  const grün = (n, R0, x0 = 0, z0 = 0) => { for (let k = 0; k < n; k++){ const a = r()*6.283, d = R0*(0.35 + r()*0.65); B.leaf(x0 + Math.cos(a)*d, 0.2, z0 + Math.sin(a)*d, 0.35 + r()*0.5, [0x4f7038, 0x5f8242, 0x77893f][k % 3]); } };
  const boden = (x, z, w, d) => { const nx = Math.round(w/2), nz = Math.round(d/2); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) if (r() > 0.1) B.box('stein', x - w/2 + (i + 0.5)*w/nx, 0.03 + r()*0.03, z - d/2 + (k + 0.5)*d/nz, w/nx*0.97, 0.1, d/nz*0.97, r() < 0.25 ? 0x7a766c : 0x8c887e, (r() - 0.5)*0.03, 0, (r() - 0.5)*0.03); };
  const schild = (x, y, z, w, h, c, ry = 0, rz = 0) => { B.frame(x, y, z, ry, rz); B.box('blech', 0, 0, 0, w, h, 0.22, c); for (const s of [-1, 1]){ B.box('blech', 0, s*h/2, 0, w + 0.1, 0.08, 0.28, 0x54585c); B.box('blech', s*w/2, 0, 0, 0.08, h, 0.28, 0x54585c); } for (let i = 0; i < Math.floor(w/0.5) - 1; i++) if (r() < 0.75){ const u = -w/2 + 0.5 + i*0.5; B.box('putz', u, 0, 0.13, 0.09, h*0.55, 0.04, 0xeae4d4); if (r() < 0.7) B.box('putz', u + 0.12, (r() < 0.5 ? 0.2 : -0.1)*h, 0.13, 0.22, 0.08, 0.04, 0xeae4d4); } B.end(); };
  if (ru.kind === 'tempel'){   // Tankstelle
    const W = 13*S, D = 8*S, tilt = r() < 0.6 ? 0.1 : 0; boden(0, 0, W + 4, D + 3);
    for (const [px, pz, i] of [[-W/2 + 1, -D/2 + 1, 0], [W/2 - 1, -D/2 + 1, 1], [-W/2 + 1, D/2 - 1, 2], [W/2 - 1, D/2 - 1, 3]]){ B.box('blech', px, 2, pz, 0.36, 4, 0.36, 0xc4beb0, 0, 0, 0, 0.04); B.box('stein', px, 0.3, pz, 0.8, 0.6, 0.8, conD); for (let k = 0; k < 3; k++) B.box('blech', px, 0.75 + k*0.32, pz, 0.39, 0.16, 0.39, k % 2 ? 0xe0d8c4 : 0xb03a30); obs.push([px, pz, 0.5]); }
    B.frame(0, 4.2, 0, 0, -tilt, tilt); const nx = Math.round(W/1.6), nz = Math.round(D/1.6); for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) if (nn3(i*0.45 + sd, k*0.45, 1) < 0.66) B.box('blech', -W/2 + (i + 0.5)*W/nx, 0.12 + r()*0.03, -D/2 + (k + 0.5)*D/nz, W/nx*0.99, 0.06, D/nz*0.99, [0xb8b4a8, 0xa8a090, 0x98785a][Math.floor(r()*3)]); for (let i = 0; i <= nx; i++) B.box('blech', -W/2 + i*W/nx, -0.05, 0, 0.09, 0.26, D, 0x6e6a64); for (let k = 0; k <= 3; k++) B.box('blech', 0, -0.2, -D/2 + k*D/3, W, 0.18, 0.12, 0x6e6a64); for (const s of [-1, 1]){ for (let i = 0; i < nx; i++) if (r() > 0.12){ B.box('blech', -W/2 + (i + 0.5)*W/nx, 0.05, s*D/2, W/nx*0.98, 0.72, 0.1, 0xb83c30, 0, 0, r() < 0.12 ? 0.2 : 0); B.box('blech', -W/2 + (i + 0.5)*W/nx, 0.05, s*(D/2 + 0.03), W/nx*0.98, 0.14, 0.1, 0xeae2d0); } B.box('blech', s*W/2, 0.05, 0, 0.1, 0.72, D, 0xb83c30); } for (let i = 0; i < 9; i++) B.leaf(-W/2 + r()*W*0.45, 0.25, (r() - 0.5)*D, 0.4 + r()*0.4, [0x4f7038, 0x5f8242][i % 2]); for (let i = 0; i < 6; i++) B.leaf(-W/2 + r()*W*0.4, -0.35 - (i % 3)*0.35, D/2 + 0.1, 0.3, 0x5f8242); B.end();
    B.box('stein', 0, 0.12, 0, 7, 0.24, 1.5, 0x9a958a); for (const px of [-2.5, 2.5]){ B.box('blech', px, 1.05, 0, 0.85, 1.7, 0.55, 0xb83c30); B.box('putz', px, 1.05, 0, 0.6, 1.72, 0.58, 0xdcd4c2); B.box('scherbe', px, 1.5, 0.3, 0.5, 0.34, 0.02, 0x5f7a7a); for (const s of [-1, 1]){ B.box('blech', px + s*0.3, 0.95, 0.32, 0.12, 0.34, 0.12, 0x2a2c30); let y = 0.9; for (let k = 0; k < 5; k++) B.cyl('holz', px + s*(0.34 + k*0.05), y -= 0.13, 0.36 + k*0.05, 0.03, 0.2, 0x1c1c1e, 0.4, 0, -s*0.4, 6); } B.box('blech', px, 2.0, 0, 0.95, 0.22, 0.6, 0x54585c); obs.push([px, 0, 0.7]); }
    const Z = -D/2 - 1.45*S, w = 9*S, dd = 6*S; boden(0, Z - dd/2, w, dd); B.wand(-w/2, Z, w/2, Z, 3.6, {bruch:0.25, seed:sd, holes:[[w*0.25, 1.7, w*0.34, 1.7, 1], [w*0.75, 1.7, w*0.3, 1.7, 1], [w*0.5, 1.1, 1.3, 2.4]], c:0xc0b8a4}); B.wand(-w/2, Z, -w/2, Z - dd, 3.6, {bruch:0.5, seed:sd + 3, c:0xc0b8a4}); B.wand(w/2, Z, w/2, Z - dd, 3.6, {bruch:0.3, seed:sd + 5, holes:[[dd*0.5, 1.9, 1.6, 1.2, 1]], c:0xc0b8a4}); B.wand(-w/2, Z - dd, w/2, Z - dd, 3.6, {bruch:0.6, seed:sd + 7}); for (let i = 0; i < 5; i++) if (r() < 0.75) B.box('blech', -w/2 + (i + 0.5)*w/5, 3.7 - r()*0.3, Z - dd*0.35, w/5*0.96, 0.08, dd*0.72, 0x7a7670, r() < 0.4 ? -0.25 : 0, 0, (r() - 0.5)*0.1); schild(0, 3.95, Z + 0.2, w*0.6, 0.8, 0xb83c30, 0, r() < 0.5 ? 0.09 : 0); for (let i = 0; i < 3; i++){ B.box('blech', -w/4 + i*w/4, 0.75, Z - dd*0.6, 1.6, 0.06, 0.5, 0x8a8e90); B.box('blech', -w/4 + i*w/4, 1.3, Z - dd*0.6, 1.6, 0.06, 0.5, 0x8a8e90); for (const s of [-1, 1]) B.box('blech', -w/4 + i*w/4 + s*0.8, 0.9, Z - dd*0.6, 0.06, 1.8, 0.5, 0x6a6e70); } for (let k = -1; k <= 1; k++) obs.push([k*3*S, Z - 3*S, 3.0*S]); B.ivy(-w/2, Z + 0.25, -w/2 + 2, Z + 0.25, 3, 10);
    B.cyl('blech', W/2 + 3, 4, D/2, 0.18, 8, 0x8a8e94, 0, 0, 0.04, 10); schild(W/2 + 2.75, 8.5, D/2, 2.6, 2.4, 0xb83c30, 0.3, 0.12); obs.push([W/2 + 3, D/2, 0.5]); bauWrack(B, -W/2 - 3, 0, D/2 + 1, -0.4, 0x5f7a86); obs.push([-W/2 - 3, D/2 + 1, 2]); for (let k = 0; k < 3; k++) B.cyl('holz', 3.6 + k*0.1, 0.12 + k*0.2, 2.4, 0.36, 0.2, 0x242322, 0, 0, 0, 14);
    rubble(20, W*0.6); grün(12, W*0.62); chest = [0, 2.2];
  } else if (ru.kind === 'kuppel'){   // Supermarkt mit eingestürztem Dach
    const W = 18*S, D = 12*S, H = 4.6; boden(0, 0, W, D); boden(0, D/2 + 2.5, W*0.8, 4);
    B.wand(-W/2, -D/2, W/2, -D/2, H, {bruch:0.35, seed:sd}); B.wand(-W/2, D/2, -W/2, -D/2, H, {bruch:0.45, seed:sd + 2, holes:[[D*0.3, 2.9, 2, 1.1, 1], [D*0.7, 2.9, 2, 1.1, 1]]}); B.wand(W/2, -D/2, W/2, D/2, H, {bruch:0.85, seed:sd + 4}); B.wand(-W/2, D/2, -W*0.15, D/2, H, {bruch:0.2, seed:sd + 6, c:0xb8b0a0, holes:[[W*0.17, 1.8, W*0.22, 2.2, 1]]}); B.wand(W*0.2, D/2, W/2, D/2, H, {bruch:0.6, seed:sd + 8, c:0xb8b0a0, holes:[[W*0.13, 1.7, W*0.14, 2.0, 1]]}); for (const px of [-W*0.15, W*0.2]) B.box('blech', px, H/2, D/2, 0.24, H, 0.4, 0x5a5e60);
    for (let i = 0; i < 9; i++){ const x = -W/2 + (i + 0.5)*W/9; B.box('blech', x, H - 0.05, -D*0.26, 0.13, 0.3, D*0.46, 0x7a4e36); for (let k = 0; k < 4; k++) if (nn3(i*0.5 + sd, k*0.6, 3) < 0.62) B.box('blech', x, H + 0.14, -D/2 + (k + 0.5)*D*0.115, W/9*0.98, 0.06, D*0.113, [0x8a8e90, 0x9a9688, 0x8a6448][Math.floor(r()*3)]); } for (let k = 0; k < 2; k++) B.box('blech', 0, H - 0.28, -D*0.4 + k*D*0.3, W, 0.2, 0.16, 0x7a4e36);
    B.frame(-W*0.17, H*0.46, D*0.12, 0, 0.08, 0.5); for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) if (r() < 0.82) B.box('blech', -W*0.27 + (i + 0.5)*W*0.09, r()*0.08, -D*0.22 + (k + 0.5)*D*0.11, W*0.088, 0.07, D*0.108, [0x8a8e90, 0x9a9688, 0x8a6448][Math.floor(r()*3)]); for (let i = 0; i < 4; i++) B.box('blech', -W*0.25 + i*W*0.165, -0.16, 0, 0.13, 0.26, D*0.48, 0x7a4e36); B.end(); schild(-W*0.25, H + 0.75, D/2 + 0.1, W*0.42, 1.3, 0xb83c30, 0, -0.07);
    for (const [x, z, a] of [[W*0.12, -D*0.25, 0], [W*0.3, -D*0.22, 0.1], [W*0.3, D*0.1, 0.9]]){ B.frame(x, a > 0.5 ? 0.4 : 0, z, a > 0.5 ? 0.4 : a, a > 0.5 ? 1.3 : 0); for (const y of [0.2, 0.75, 1.3, 1.85]) B.box('blech', 0, y, 0, 0.7, 0.05, 3.4, 0x9a9ea0); B.box('blech', 0, 1.0, 0, 0.06, 2.0, 3.4, 0x7a7e80); for (let i = 0; i < 7; i++) B.box('putz', (r() < 0.5 ? -1 : 1)*0.2, 0.25 + Math.floor(r()*3)*0.55 + 0.12, -1.5 + r()*3, 0.18, 0.24, 0.16, [0xb0603a, 0x4a6f8a, 0xc0a04a, 0x6a8a4a][i % 4]); B.end(); }
    for (let k = 0; k < 3; k++){ const x = W*(-0.28 + k*0.2), z = D/2 + 2 + (k % 2)*1.2; B.frame(x, k === 1 ? 0.5 : 0, z, k*1.3, k === 1 ? 1.4 : 0); for (const s of [-1, 1]){ for (const y of [0.45, 0.65, 0.85]) B.box('blech', 0, y, s*0.27, 0.85, 0.025, 0.025, 0x9aa0a4); for (let i = 0; i < 6; i++) B.box('blech', -0.4 + i*0.16, 0.65, s*0.27, 0.02, 0.44, 0.02, 0x9aa0a4); B.cyl('holz', s*0.35, 0.08, 0.22, 0.08, 0.05, 0x242322, Math.PI/2, 0, 0, 8); } B.box('blech', 0, 0.43, 0, 0.85, 0.03, 0.54, 0x8a9094); B.box('blech', -0.5, 0.95, 0, 0.05, 0.05, 0.6, 0xb83c30); B.end(); }
    for (let k = 0; k < 9; k++) obs.push([-W/2 + k*W/8, -D/2, 0.95]); for (let k = 0; k < 7; k++){ obs.push([-W/2, -D/2 + k*D/6, 0.8]); obs.push([W/2, -D/2 + k*D/6, 0.8]); } obs.push([-W*0.42, D/2, W*0.07], [-W*0.32, D/2, W*0.07], [-W*0.21, D/2, W*0.07], [W*0.27, D/2, W*0.07], [W*0.4, D/2, W*0.07], [W*0.12, -D*0.25, 0.8]);
    rubble(26, W*0.45); rubble(8, 3, W*0.42, D*0.42); grün(16, W*0.55); B.ivy(-W/2 - 0.25, -D/2, -W/2 - 0.25, D/2, 4, 26); B.ivy(-W/2, -D/2 - 0.25, W/2, -D/2 - 0.25, 3.6, 24); chest = [W*0.03, D*0.02 + 3];
  } else if (ru.kind === 'turm'){   // Hochhausstumpf mit freiliegenden Eisenstangen
    const W = 8*S, fl = 3 + Math.floor(r()*2), fh = 3.2, H0 = fl*fh, h2 = W/2; boden(0, 0, W + 3, W + 3);
    for (let f = 0; f < fl; f++){ const y = f*fh, top = f === fl - 1, cols = 3, hol = b => b ? [0, 1, 2].map(i => [W*(i + 0.5)/cols, 1.6, W/cols*0.62, 1.7, 1]) : [[W*0.17, 1.6, W*0.2, 1.7, 1], [W*0.5, 1.2, 1.8, 2.5], [W*0.83, 1.6, W*0.2, 1.7, 1]], o = {y0:y, bruch:top ? 0.8 : 0, c:f % 2 ? 0xb0a898 : 0xa39d90}; B.wand(-h2, h2, h2, h2, fh, Object.assign({seed:sd + f, holes:hol(f)}, o)); B.wand(h2, h2, h2, -h2, fh, Object.assign({seed:sd + f + 9, holes:hol(1)}, o)); B.wand(h2, -h2, -h2, -h2, fh, Object.assign({seed:sd + f + 17, holes:hol(1)}, o)); B.wand(-h2, -h2, -h2, h2, fh, Object.assign({seed:sd + f + 25, holes:hol(1)}, o));
      for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) if (!top || nn3(i*0.6 + sd, k*0.6, 4) < 0.6) B.box('stein', -h2 + (i + 0.5)*W/4, y + fh, -h2 + (k + 0.5)*W/4, W/4, 0.28, W/4, conD); for (const s of [-1, 1]){ B.box('stein', 0, y + fh, s*(h2 + 0.05), W + 0.5, 0.3, 0.5, 0x7e7a70); B.box('stein', s*(h2 + 0.05), y + fh, 0, 0.5, 0.3, W + 0.5, 0x7e7a70); }
      if (f && r() < 0.9){ const s = r() < 0.5 ? 1 : -1; B.frame(0, y, 0, s > 0 ? 0 : Math.PI/2); B.box('stein', W*0.2, 0.1, h2 + 0.65, 2.2, 0.18, 1.2, conD); for (let i = 0; i < 6; i++) B.cyl('blech', W*0.2 - 1 + i*0.4, 0.6, h2 + 1.2, 0.025, 0.9, 0x6a4a36, 0, 0, 0, 5); B.box('blech', W*0.2, 1.05, h2 + 1.2, 2.2, 0.06, 0.06, 0x6a4a36, 0, 0, r()*0.1); B.end(); } }
    for (const a of [-1, 1]) for (const b of [-1, 1]){ const h = H0 + 0.6 + r()*2.8; B.box('stein', a*(h2 - 0.15), h/2, b*(h2 - 0.15), 0.62, h, 0.62, 0x8e897d); for (let k = 0; k < 4; k++) B.cyl('blech', a*(h2 - 0.15) + (k % 2 - 0.5)*0.3, h + 0.5, b*(h2 - 0.15) + (k > 1 ? 0.15 : -0.15), 0.03, 1.2 + r(), 0x8a4e30, (r() - 0.5)*0.5, 0, (r() - 0.5)*0.5, 5); }
    B.box('stein', h2 + 1.4, 0.9, h2 + 0.8, 2.6, 0.32, 3.2, conD, 0.35, 0.5, 0.45); B.box('stein', -h2 - 1.2, 0.6, 1, 2.2, 0.3, 2.4, con, 0.2, 0.2, -0.5); obs.push([h2 + 1.4, h2 + 0.8, 1.5], [-h2 - 1.2, 1, 1.2]); schild(0, 3.0, h2 + 0.32, 3.2, 0.7, 0x3f5f7e, 0, 0.1); B.ivy(-h2 - 0.3, -h2, -h2 - 0.3, h2, 8, 40); B.ivy(-h2, h2 + 0.3, -h2 + 2, h2 + 0.3, 6, 16); rubble(26, 9); grün(12, 9); obs.push([0, 0, W*0.68]); chest = [W*0.15, h2 + 2.6];
  } else if (ru.kind === 'mauer'){   // eingestürzte Autobahnbrücke
    const L = 24*S, Y = 6, deck = n => { for (let i = 0; i < n; i++){ const w = L*0.46/n, x = -L*0.23 + (i + 0.5)*w; B.box('stein', x, 0, 0, w*0.995, 0.5, 7, conD, 0, 0, 0, 0.04); B.box('stein', x, 0.3, 0, w*0.995, 0.12, 6.4, 0x4c4d4e, 0, 0, 0, 0.07); if (i % 2) B.box('putz', x, 0.37, 0, w*0.8, 0.02, 0.16, 0xd8d2bc); for (const s of [-1, 1]){ B.box('putz', x, 0.37, s*2.8, w*0.98, 0.02, 0.12, 0xd8d2bc); B.box('stein', x, 0.42, s*3.45, w*0.98, 0.5, 0.26, 0x9a958a); B.box('blech', x - w/2, 0.95, s*3.4, 0.09, 0.8, 0.12, 0x8a8e94); if (r() > 0.14) B.box('blech', x, 1.12, s*3.32, w*1.02, 0.3, 0.07, 0xa4a8ac, 0, 0, (r() - 0.5)*0.05); } } for (const z of [-2.6, 0, 2.6]) B.box('stein', 0, -0.5, z, L*0.46, 0.6, 0.5, 0x7e7a70); for (const e of [-1, 1]) for (let i = 0; i < 12; i++) B.cyl('blech', e*L*0.235, (r() - 0.5)*0.4, -3.2 + i*0.58, 0.03, 0.8 + r()*0.8, 0x8a4e30, 0, 0, Math.PI/2 + (r() - 0.5)*0.9, 5); for (let i = 0; i < 9; i++) B.leaf((r() - 0.5)*L*0.44, 0.45, (r() < 0.5 ? -1 : 1)*(2.6 + r()*0.8), 0.35 + r()*0.3, [0x4f7038, 0x5f8242][i % 2]); for (let i = 0; i < 12; i++) B.leaf((r() - 0.5)*L*0.44, -0.1 - (i % 4)*0.32, 3.65, 0.3, 0x5f8242); };
    for (const px of [-L/2 + 2, L/2 - 2]){ const h = px < 0 ? Y : Y*0.75; B.wand(px - 1.0, -2.4, px + 1.0, -2.4, h - 0.6, {t:0.8, seed:sd, bruch:px > 0 ? 0.5 : 0}); for (const z of [-2.2, 2.2]){ B.box('stein', px, h/2, z, 1.5, h, 1.5, 0x9a958a, 0, 0, 0, 0.03); for (let k = 0; k < 4; k++) B.box('stein', px, 0.8 + k*1.5, z, 1.56, 0.06, 1.56, 0x78746a); obs.push([px, z, 1.0]); } B.box('stein', px, h - 0.45, 0, 2.2, 0.9, 6.6, 0x8e897d); if (px > 0) for (let k = 0; k < 8; k++) B.cyl('blech', px + (r() - 0.5)*1.6, h + 0.4, (r() - 0.5)*5, 0.03, 1.2 + r(), 0x8a4e30, (r() - 0.5)*0.8, 0, (r() - 0.5)*0.8, 5); }
    B.frame(-L*0.27, Y + 0.85, 0); deck(8); bauWrack(B, -1.5, 0.36, 1.4, 0.15, 0x9a4a3a); B.end(); B.frame(L*0.17, Y*0.5 + 0.1, 0, 0, -0.5); deck(8); B.end(); schild(-L*0.42, Y + 3.6, 3.2, 4.2, 1.6, 0x3a5f8a, 0.0, 0.05); for (const u of [-1.6, 1.6]) B.cyl('blech', -L*0.42 + u, Y + 2.3, 3.2, 0.08, 2.8, 0x8a8e94, 0, 0, 0, 7);
    for (let k = 0; k < 7; k++) for (const z of [-2.3, 0, 2.3]) obs.push([L*0.14 + k*L*0.045, z, 1.3]); bauWrack(B, L*0.02, 0.1, 5.2, 2.2, 0x6a7a86, 0.2); obs.push([L*0.02, 5.2, 2]); rubble(30, L*0.3, L*0.2, 0); rubble(8, 3, L/2 - 2, 0); grün(14, L*0.45); B.ivy(-L/2 + 1, 3.05, -L/2 + 3, 3.05, 5, 14); chest = [-L*0.12, 0.5];
  } else {   // Funkmast neben einem Container
    const H = 18 + r()*6, tilt = r() < 0.5 ? 0.16 : 0; boden(0, 0, 5, 5); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('stein', a*1.25, 0.3, b*1.25, 0.8, 0.6, 0.8, conD);
    B.frame(0, 0.3, 0, 0, tilt); const n = Math.round(H/1.9), wAt = y => 1.2*(1 - y/H*0.62); for (let i = 0; i < n; i++){ const y0 = i*H/n, y1 = (i + 1)*H/n, w0 = wAt(y0), w1 = wAt(y1), wm = (w0 + w1)/2, c = i % 2 ? 0xe0dccf : 0xb0402f, hh = y1 - y0; for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('blech', a*wm, (y0 + y1)/2, b*wm, 0.15, hh*1.01, 0.15, c); for (let k = 0; k < 4; k++){ B.frame(0, 0, 0, k*Math.PI/2); B.box('blech', 0, y1, w1, w1*2, 0.09, 0.09, c); const L = Math.hypot(wm*2, hh), a = Math.atan2(hh, wm*2); for (const s of [-1, 1]) if (r() > 0.06) B.box('blech', 0, (y0 + y1)/2, wm, L, 0.055, 0.055, c, 0, 0, s*a); B.end(); } } for (let y = 0.5; y < H; y += 0.42) B.box('blech', 0, y, wAt(y) + 0.1, 0.42, 0.035, 0.04, 0x8a8e94); for (const [y, a] of [[H - 2, 0], [H - 2, 2.1], [H - 2, 4.2], [H - 5, 1], [H - 5, 3.6]]){ B.frame(0, y, 0, a); B.box('blech', 0, 0, 0.95, 0.34, 1.7, 0.16, 0xe0ddd4); B.box('blech', 0, 0, 0.7, 0.08, 0.08, 0.5, 0x6a6e70); B.end(); } B.cyl('putz', 0.75, H*0.6, 0.5, 0.75, 0.35, 0xdcd8cc, 1.2, 0.6, 0, 16, 0.4); B.cyl('blech', 0, H + 1.2, 0, 0.05, 2.6, 0xb0402f, 0, 0, 0, 6); B.ball('licht', 0, H + 0.1, 0, 0.16, 0.2, 0.16, 0xff5a3a); for (let i = 0; i < 16; i++){ const y = r()*7, w = wAt(y) + 0.1; B.leaf((r() < 0.5 ? -1 : 1)*w, y, (r() - 0.5)*2*w, 0.3 + r()*0.25, 0x5f8242); } B.end();
    B.frame(5, 0.1, 2); for (let i = 0; i < 20; i++) for (const s of [-1, 1]) B.box('blech', -2.85 + i*0.3, 1.3, s*(1.2 + (i % 2)*0.06), 0.3, 2.4, 0.08, i % 9 === 4 ? 0x8a5a3a : 0x4f6f7a); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) if (s < 0 || i < 4) B.box('blech', s*3.0, 1.3, -1.05 + i*0.3, 0.08, 2.4, 0.3, 0x4a6872); B.frame(3.0, 1.3, 1.2, -1.1); B.box('blech', 0.02, 0, 0.6, 0.08, 2.35, 1.2, 0x4f6f7a); B.box('blech', 0.09, 0, 0.5, 0.05, 2.3, 0.05, 0xa4a8ac); B.end(); for (let i = 0; i < 12; i++) if (r() > 0.1) B.box('blech', -2.75 + i*0.5, 2.55, 0, 0.49, 0.07, 2.5, r() < 0.3 ? 0x8a5a3a : 0x5f7a82); for (const a of [-1, 1]) for (const b of [-1, 1]) B.box('blech', a*3, 1.3, b*1.25, 0.18, 2.6, 0.18, 0x3f5a64); B.box('blech', 0, 0.08, 0, 6, 0.14, 2.5, 0x5a4a3c); for (let i = 0; i < 7; i++) B.leaf(-2.6 + r()*4, 2.75, (r() - 0.5)*2, 0.35 + r()*0.3, 0x5f8242); B.end();
    for (let i = 0; i < 9; i++){ const a = i/9*5, R0 = 4.6; B.box('blech', Math.cos(a + 2)*R0, 0.9, Math.sin(a + 2)*R0, 0.07, 1.8, 0.07, 0x7a7e80, (r() - 0.5)*0.3, 0, (r() - 0.5)*0.3); } B.kiste(-2.8, 0, 1.6, 0.8, 0x5a6a5a, 0.4); B.kiste(-2.6, 0.8, 1.5, 0.55, 0x6a5a44, 0.9); B.fass(-3.4, 0, 0.6); obs.push([-2.8, 1.5, 0.7]);
    obs.push([0, 0, 1.8], [5, 2, 1.6], [3, 2, 1.4], [7, 2, 1.4]); rubble(16, 7); grün(12, 7); chest = [1.0, 4.2];
  }
  // Schatztruhe (klein, verwittert)
  if (ru.chest){
    const [cx, cz] = chest;
    ru.cl = [cx, cz];
  }
  ru.mesh = B.done(ru.x, ru.z, ru.rot, gy);
  // Hindernisse in Weltkoordinaten
  const c = Math.cos(ru.rot), sn = Math.sin(ru.rot);
  for (const [x, z, rr] of obs) addOb(ru.x + x*c + z*sn, ru.z - x*sn + z*c, rr);
  if (ru.cl){
    const [lx, lz] = ru.cl, wx = ru.x + lx*c + lz*sn, wz = ru.z - lx*sn + lz*c, cg = new THREE.Group();
    const wood = ruinMat('wood'), band = ruinMat('band');
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.6), wood); base.position.y = 0.25; cg.add(base);
    const lid = new THREE.Group(); lid.position.set(0, 0.5, 0.3); cg.add(lid);
    const lm = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 8, 1, false, 0, Math.PI), wood); lm.rotation.z = Math.PI/2; lm.position.z = -0.3; lid.add(lm);
    for (const sx of [-0.32, 0.32]){ const b = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.63), band); b.position.set(sx, 0.25, 0); cg.add(b); }
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({color:0xffe090})); glint.position.set(0, 0.9, 0.2); cg.add(glint);
    cg.position.set(wx, terrH(wx, wz), wz); cg.rotation.y = ru.rot + a2(lx, lz); world.add(cg);
    ru.chestObj = {g:cg, lid, glint};
    const it = {type:'ruin', x:wx, z:wz, ruin:ru}; interact.push(it); ru.int = it;
  }
}
const a2 = (x, z) => Math.atan2(x, z);
function ruinChestReady(ru){ G.ruins = G.ruins || {}; const d = G.ruins[ru.id]; return d == null || G.day - d >= 3; }
function openRuinChest(ru){
  if (!ruinChestReady(ru)) return message('Hier ist nichts mehr. In ein paar Tagen findet sich vielleicht wieder etwas.', '#cfc3a8');
  G.ruins[ru.id] = G.day; sfx('level');
  const lvl = ru.camp ? ru.camp.lvl : Math.max(1, Math.floor(Math.hypot(ru.x - TOWNS[0].x, ru.z - TOWNS[0].z)/230) + 1), got = [];
  const gold = 12 + Math.floor(Math.random()*20*(1 + lvl*0.12)); G.gold += gold; got.push(`${gold} Gold`);
  const mats = ['stein', 'eisenerz', 'silbererz', 'mondkristall', 'knochen', 'harz'].filter(k => ITEMS[k]);
  const n = 1 + (Math.random() < 0.5 ? 1 : 0); for (let i=0;i<n;i++){ const m = mats[Math.floor(Math.random()*mats.length)], q = 1 + Math.floor(Math.random()*2); addItem(m, q, true); got.push(`${q}× ${ITEMS[m].n}`); }
  if (Math.random() < 0.25){ const pool = Object.keys(GEAR).filter(k => k !== 'rost' && (GEAR[k].lvl || 1) <= lvl + 3); if (pool.length){ const t = pool[Math.floor(Math.random()*pool.length)], rr = Math.random() < 0.2 ? 2 : 1; makeGear(t, rr); got.push(`${GEAR[t].n} (${RARITIES[rr][0]})`); } }
  if (ENCH_ON && Math.random() < 0.05 && typeof randomBook === 'function'){ const b = randomBook(1); addItem(b, 1, true); got.push(ITEMS[b].n); }
  if (ENCH_ON && Math.random() < 0.15){ addItem('arkan', 1, true); got.push('1× Arkaner Splitter'); }
  sys('Gefunden: ' + got.join(', ')); popup(new THREE.Vector3(ru.int.x, terrH(ru.int.x, ru.int.z), ru.int.z), 1.4, 'Schatz!', '#ffd84a', 24);
  const o = ru.chestObj; let t = 0; const anim = () => { t += 0.05; o.lid.rotation.x = -Math.min(1.9, t*3); if (t < 0.7) requestAnimationFrame(anim); }; anim();
  refreshInv && refreshInv(); saveGame(false);
}
let ruinT = 0;
function updateRuins(dt){
  if (mode !== 'over') return;
  ruinT -= dt; if (ruinT > 0) return; ruinT = 0.25;
  { let b = null, bd = 190; for (const ru of RUINS){ const d = Math.hypot(ru.x - player.pos.x, ru.z - player.pos.z); if (ru.mesh) ru.mesh.visible = d < 150; else if (d < bd){ bd = d; b = ru; } } if (b) buildRuin(b); }   // erst in der Nähe bauen, eine nach der anderen
  G.ruinSeen = G.ruinSeen || {};
  for (const ru of RUINS){
    const d = Math.hypot(ru.x - player.pos.x, ru.z - player.pos.z);
    if (d < 32 && !G.ruinSeen[ru.id]){ G.ruinSeen[ru.id] = 1; sys(`Du entdeckst eine ${{tempel:'alte Tankstelle', kuppel:'eingestürzten Supermarkt', turm:'Hochhausruine', mauer:'eingestürzte Brücke', brocken:'umgeknickten Funkmast'}[ru.kind]}.${ru.guard ? ' Etwas bewacht sie.' : ru.nest ? ' Monster haben sich hier eingenistet.' : ''}`); }
    if (ru.chestObj && d < 120){ const ready = ruinChestReady(ru); ru.int.off = !ready; ru.chestObj.glint.visible = ready; if (ready && ru.chestObj.lid.rotation.x < -0.1 && d > 20) ru.chestObj.lid.rotation.x = 0; }
  }
}
