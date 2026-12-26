// ============================================================ Die alte Welt: verlassene Städte wie in Deutschland, 80 Jahre nach Somnis
// Große Städte (wie Berlin): gläserner Kern aus der Zukunft, Altbau-Blöcke mit Innenhöfen, Plattenbauten, Einfamilienhäuser am Rand.
// Kleinere Städte (wie Leipzig): Altbau-Mitte mit Kirche. Flüsse mit Brücken, Alleebäume, Parks mit Wegen.
// Dazwischen leere Autobahnen mit stehengebliebenen Autos und blauen Schildern. Überall Zurückgelassenes.
const OLDC = [], ABSEG = [], ABPATH = [];
const OLDB = new Map();   // alles je Stück (CH x CH)
const oldKey = (x, z) => Math.floor((x + HALF)/CH)*1000 + Math.floor((z + HALF)/CH);
const oldList = k => { let l = OLDB.get(k); if (!l) OLDB.set(k, l = {b:[], car:[], lamp:[], sl:[], tree:[], pyl:[], beam:[], sign:[], rail:[], deck:[], board:[], hedge:[], bake:[], pp:[]}); return l; };
const DECKS = [];
const OLD_DRY = {car:6, hedge:4, lamp:1, tree:2, sign:1, board:1, sl:1, pp:2};   // diese Dinge nie ins Wasser stellen
const oldPut = (x, z, o) => { if (o.t === 'deck') DECKS.push(o); const p = OLD_DRY[o.t]; if (p !== undefined && (inRiver(x, z, p) || inLake(x, z, p))) return false; oldList(oldKey(x, z))[o.t].push(o); return true; };
{
  const names = ['Astravia', 'Kronfall', 'Port Vesper', 'Sankt Lethe', 'Hohenstille', 'Dämmerbrück', 'Lunavelle', 'Grauwerder'];
  const free = (x, z, r) => Math.abs(x) < HALF - r - 60 && Math.abs(z) < HALF - r - 60
    && !TOWNS.some(t => Math.hypot(t.x - x, t.z - z) < t.r + r + 70) && Math.hypot(HOME.x - x, HOME.z - z) > HOME.r + r + 50
    && !RANGES.some(R => Math.hypot((R.x - x)/(R.rx + r*0.6), (R.z - z)/(R.rz + r*0.6)) < 1) && !CAVES.some(c => Math.hypot(c.x - x, c.z - z) < r + 60)
    && !OLDC.some(c => Math.hypot(c.x - x, c.z - z) < c.r + r + 120);
  let os = 777; const orr = (a, b) => a + (b - a)*((os = (os*16807) % 2147483647)/2147483647);
  for (const [lo, hi, big] of [[380, 480, true], [300, 380, true], [220, 300, false], [160, 220, false]])
    for (let tries = 0; tries < 2500 && OLDC.length < names.length; tries++){ const r = orr(lo, hi), x = orr(-HALF + 250, HALF - 250), z = orr(-HALF + 250, HALF - 250);
      if (!free(x, z, r)) continue; OLDC.push({name:names[OLDC.length], x, z, r, rot:orr(-0.6, 0.6), big, capital:OLDC.length === 0}); if (OLDC.filter(c => c.r >= lo && c.r <= hi).length >= 2) break; }
  // keine Seen mitten in der Stadt – am Rand dürfen sie bleiben (dort liegt dann ein Park)
  for (let i = LAKES.length - 1; i >= 0; i--){ const L = LAKES[i]; if (OLDC.some(c => Math.hypot(L.x - c.x, L.z - c.z) < c.r*0.88)) LAKES.splice(i, 1); }
}
const COVER = new Set(), cvk = (x, z) => Math.floor(x/4)*100003 + Math.floor(z/4), covered = (x, z) => COVER.has(cvk(x, z));
const cover = P => { const xs = P.map(p => p[0]), zs = P.map(p => p[1]); for (let x = Math.min(...xs) - 4; x <= Math.max(...xs) + 4; x += 4) for (let z = Math.min(...zs) - 4; z <= Math.max(...zs) + 4; z += 4){ let ins = true, sg = 0; for (let i = 0; i < P.length; i++){ const a = P[i], b = P[(i + 1) % P.length], c = ((b[0] - a[0])*(z - a[1]) - (b[1] - a[1])*(x - a[0]))/Math.hypot(b[0] - a[0], b[1] - a[1]); if (!sg) sg = Math.sign(c); if (c*sg < -5) ins = false; } if (ins) COVER.add(cvk(x, z)); } };
const oldCityAt = (x, z, pad = 0) => OLDC.find(c => Math.hypot(x - c.x, z - c.z) < c.r*(0.9 + 0.25*vnoise(x*0.5 + c.x, z*0.5, 60)) + pad);
const redZone = (x, z) => { let v = 0; for (const c of OLDC){ const d = Math.hypot(x - c.x, z - c.z)/(c.r*(c.big ? 0.95 : 0.7)); if (d < 1) v = Math.max(v, 1 - d); } return v; };
const AB_GRID = new Map();
const nearAB = (x, z, w) => { const l = AB_GRID.get(oldKey(x, z)); return !!l && l.some(s => segDist(x, z, s) < w); };
let RIVERS = [];
const RV_GRID = new Map();
const inRiver = (x, z, w = 0) => { const R = 9 + w, test = l => !!l && l.some(s => segDist(x, z, s) < R);   // auch Nachbarfelder, wenn der Abstand groß ist
  if (test(RV_GRID.get(oldKey(x, z)))) return true; if (R < 14) return false; const st = Math.min(R, CH);
  for (let dx = -R; dx <= R + 0.1; dx += st) for (let dz = -R; dz <= R + 0.1; dz += st){ if (!dx && !dz) continue; if (test(RV_GRID.get(oldKey(x + dx, z + dz)))) return true; } return false; };
{
  let bs = 4242; const br = (a = 0, b = 1) => a + (b - a)*((bs = (bs*16807) % 2147483647)/2147483647);
  const pick = a => a[Math.floor(br()*a.length)];
  const nearRoadB = (x, z) => !oldCityAt(x, z, -20) && roadPath.some(s => segDist(x, z, s) < 9);
  // ---------- Flüsse: jede große Stadt wird von einem Fluss durchzogen
  for (const C of OLDC){ if (!C.big) continue; const a0 = C.rot + br(0.6, 1.2), pts = []; const L = C.r*1.25;
    for (let k = -8; k <= 8; k++){ const f = k/8, u = f*L, v = Math.sin(f*2.6 + br(0, 0.3))*C.r*0.18 + C.r*0.12; pts.push([C.x + u*Math.cos(a0) - v*Math.sin(a0), C.z + u*Math.sin(a0) + v*Math.cos(a0)]); }
    { const wet = ([x, z]) => inLake(x, z, 12); let best = [0, -1], st = -1;   // längstes trockenes Stück; endet es an einem See, mündet der Fluss dort
      for (let k = 0; k <= pts.length; k++){ const w = k === pts.length || wet(pts[k]); if (!w && st < 0) st = k; if (w && st >= 0){ if (k - 1 - st > best[1] - best[0]) best = [st, k - 1]; st = -1; } }
      if (best[1] - best[0] < 4) continue;
      const shore = (a, b) => { let lo = a, hi = b; for (let it = 0; it < 8; it++){ const m = [(lo[0] + hi[0])/2, (lo[1] + hi[1])/2]; if (wet(m)) hi = m; else lo = m; } return lo; };
      const keep = pts.slice(best[0], best[1] + 1); if (best[0] > 0) keep.unshift(shore(pts[best[0]], pts[best[0] - 1])); if (best[1] < pts.length - 1) keep.push(shore(pts[best[1]], pts[best[1] + 1]));
      pts.length = 0; pts.push(...keep); }
    // außerhalb der Stadt weiterfließen, bis ein See, das Gebirge oder der Kartenrand kommt – um Siedlungen herum
    const grow = (front) => { const out = []; let [x, z] = pts[front ? 0 : pts.length - 1], [px, pz] = pts[front ? 1 : pts.length - 2], a = Math.atan2(z - pz, x - px); const a0 = a;
      const crowded = (nx, nz) => [...pts, ...out].slice(0, -2).some(([qx, qz]) => Math.hypot(qx - nx, qz - nz) < 45) || RIVERS.some(R => R.some(sg => segDist(nx, nz, sg) < 60));
      for (let k = 0; k < 140; k++){ let ok = false;
        for (const da of [0, 0.25, -0.25, 0.5, -0.5]){ let b = a + da + br(-0.12, 0.12); b = a0 + Math.max(-0.7, Math.min(0.7, Math.atan2(Math.sin(b - a0), Math.cos(b - a0))));   // sanft schlängeln, nie zurück
          const nx = x + Math.cos(b)*28, nz = z + Math.sin(b)*28; if (crowded(nx, nz)) continue;
          if (TOWNS.some(t => Math.hypot(nx - t.x, nz - t.z) < t.r + 45) || Math.hypot(HOME.x - nx, HOME.z - nz) < HOME.r + 30 || CAVES.some(c => Math.hypot(c.x - nx, c.z - nz) < 45) || OLDC.some(o => o !== C && Math.hypot(o.x - nx, o.z - nz) < o.r + 30)) continue;
          a = b; x = nx; z = nz; ok = true; break; }
        if (!ok) break; out.push([x, z]);
        if (inRange(x, z, 0)){ out.pond = true; return out; }   // Quelle am Gebirge
        if (inLake(x, z, 4) || Math.abs(x) > HALF - 40 || Math.abs(z) > HALF - 40) return out; }
      out.pond = true; return out; };   // kommt der Fluss nicht weiter, entspringt er einem Teich
    { const h = grow(true), t2 = grow(false), head = h.slice().reverse(); pts.unshift(...head); pts.push(...t2);
      for (const [g, p] of [[h, pts[0]], [t2, pts[pts.length - 1]]]) if (g.pond && !inLake(p[0], p[1], 0)) LAKES.push({x:p[0], z:p[1], r:br(26, 38), p:[br(0, 6), br(0, 6), br(0, 6)], e:br(0.75, 1), rot:br(0, 3)}); }
    const segs = []; for (let k = 0; k + 1 < pts.length; k++) segs.push([pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1]]);
    if (segs.some(s => TOWNS.some(t => segDist(t.x, t.z, s) < t.r + 20))) continue;
    for (const sg of segs) for (const key of new Set([oldKey(sg[0], sg[1]), oldKey(sg[2], sg[3]), oldKey((sg[0] + sg[2])/2, (sg[1] + sg[3])/2), oldKey(sg[0] + 20, sg[1]), oldKey(sg[0] - 20, sg[1]), oldKey(sg[0], sg[1] + 20), oldKey(sg[0], sg[1] - 20)])){ let l = RV_GRID.get(key); if (!l) RV_GRID.set(key, l = []); l.push(sg); }
    RIVERS.push(segs); C.river = segs; }
  // ---------- Autobahnen: verbinden die Städte (kürzeste Verbindungen), leer, mit stehengebliebenen Autos
  const A_NAMES = ['A 2', 'A 4', 'A 7', 'A 9', 'A 10', 'A 13', 'A 14', 'A 24', 'A 38'];
  const AW = 24, edges = [], inT = new Set([0]);
  while (inT.size < OLDC.length){ let best = null; for (const i of inT) for (let j = 0; j < OLDC.length; j++) if (!inT.has(j)){ const d = Math.hypot(OLDC[i].x - OLDC[j].x, OLDC[i].z - OLDC[j].z); if (!best || d < best[2]) best = [i, j, d]; } if (!best) break; inT.add(best[1]); edges.push(best); }
  { const extra = []; for (let i = 0; i < OLDC.length; i++) for (let j = i + 1; j < OLDC.length; j++){ const d = Math.hypot(OLDC[i].x - OLDC[j].x, OLDC[i].z - OLDC[j].z); if (d < 1500 && !edges.some(e => (e[0] === i && e[1] === j) || (e[0] === j && e[1] === i))) extra.push([i, j, d]); } extra.sort((a, b) => a[2] - b[2]); edges.push(...extra.slice(0, 3)); }
  const CARC = [0xe8e8ec, 0xb8bcc4, 0x2a2e34, 0x3a6a9a, 0xc84a3a, 0x4a8a8a, 0xe8c56e, 0x6a6a5a];
  const abFrom = GOPS.length;
  edges.forEach(([i, j], ei) => {
    const A = OLDC[i], B = OLDC[j], dx = B.x - A.x, dz = B.z - A.z, D = Math.hypot(dx, dz), ux = dx/D, uz = dz/D, nx = -uz, nz = ux, ang = Math.atan2(-dz, dx);
    const s0 = A.r*0.97, s1 = D - B.r*0.97, bend = br(-0.12, 0.12)*D;
    const P = f => { const t = s0 + (s1 - s0)*f, b = Math.sin(f*Math.PI)*bend; return [A.x + ux*t + nx*b, A.z + uz*t + nz*b]; };
    const n = Math.ceil((s1 - s0)/30), pts = []; for (let k = 0; k <= n; k++) pts.push(P(k/n));
    if (pts.some(([x, z]) => inLake(x, z, 16) || inRange(x, z, 10) || TOWNS.some(t => Math.hypot(x - t.x, z - t.z) < t.r + 30) || CAVES.some(c => Math.hypot(c.x - x, c.z - z) < 30))) return;
    const name = A_NAMES[ei % A_NAMES.length];
    const cap = (c, w) => { for (let k = 0; k < n; k++) opLine(...pts[k], ...pts[k + 1], w, c, 'butt'); for (let k = 1; k < n; k++) opCircle(pts[k][0], pts[k][1], w/2, c); };
    cap('#8a887e', AW + 6); cap('#55565a', AW); cap('#6a7a5a', 3.2);
    { const cum = [0]; for (let k = 1; k <= n; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); const at = (d, off) => { let k = 1; while (k < n && cum[k] < d) k++; const L = cum[k] - cum[k - 1], tx = (pts[k][0] - pts[k - 1][0])/L, tz = (pts[k][1] - pts[k - 1][1])/L, q = d - cum[k - 1]; return [pts[k - 1][0] + tx*q - tz*off, pts[k - 1][1] + tz*q + tx*off]; };
      for (let d = 0; d < cum[n] - 5; d += 5) for (const off of [-AW/2 + 1, -2.2, 2.2, AW/2 - 1]) opLine(...at(d - 0.02, off), ...at(d + 5.02, off), 0.32, 'rgb(188,188,180)', 'butt');
      for (let d = 2; d < cum[n] - 6; d += 12) for (const off of [-AW/4 - 1.2, AW/4 + 1.2]) opLine(...at(d, off), ...at(d + 5, off), 0.28, 'rgb(188,188,180)', 'butt'); }
    for (const [C, k0, k1] of [[A, 0, 1], [B, n, n - 1]]){ const dx2 = pts[k0][0] - pts[k1][0], dz2 = pts[k0][1] - pts[k1][1], l2 = Math.hypot(dx2, dz2); (C.mouths = C.mouths || []).push({x:pts[k0][0], z:pts[k0][1], dx:dx2/l2, dz:dz2/l2}); }   // hier mündet die Autobahn in die Stadt
    ABPATH.push(pts);
    for (let k = 0; k < n; k++){ const [x1, z1] = pts[k], [x2, z2] = pts[k + 1], s = [x1, z1, x2, z2]; ABSEG.push(s);
      for (const key of new Set([oldKey(x1, z1), oldKey(x2, z2), oldKey((x1 + x2)/2, (z1 + z2)/2)])){ let l = AB_GRID.get(key); if (!l) AB_GRID.set(key, l = []); l.push(s); }
      const sx = x2 - x1, sz = z2 - z1, L = Math.hypot(sx, sz), tx = sx/L, tz = sz/L, qx = -tz, qz = tx;
      oldPut((x1 + x2)/2, (z1 + z2)/2, {t:'rail', x:(x1 + x2)/2, z:(z1 + z2)/2, len:L, rot:Math.atan2(-sz, sx), sos:br() < 0.08, k:k});   // Leitplanken, Leitpfosten
      // stehengebliebene Autos, oft im Stau
      if (br() < 0.55){ const jam = br() < 0.3 ? 5 : 1 + Math.floor(br()*3), side = br() < 0.5 ? -1 : 1, d0 = br(4, L - 10);
        for (let c = 0; c < jam; c++){ const d = d0 + c*6.2*(br() < 0.5 ? 1 : -1)*0 + c*6.2, lane = side*(br() < 0.5 ? 4 : 8.5), x = x1 + tx*d + qx*lane, z = z1 + tz*d + qz*lane; if (d > L) break;
          oldPut(x, z, {t:'car', x, z, rot:Math.atan2(-sz, sx) + (side < 0 ? Math.PI : 0) + (br() < 0.12 ? br(-1, 1) : br(-0.08, 0.08)), c:pick(CARC), tip:br() < 0.05}); } }
    }
    // blaue Autobahnschilder in beide Richtungen und gelbe Ortsschilder an den Enden
    const km = d => Math.max(1, Math.round(d/120));
    for (const [f, dir] of [[0.12, 1], [0.88, -1], [0.5, 1], [0.5, -1]]){ const [x, z] = P(f), [xa, za] = P(Math.min(1, f + 0.01)), tx = (xa - x), tz = (za - z), L = Math.hypot(tx, tz), qx = -tz/L, qz = tx/L, side = dir*(AW/2 + 3.5);
      const tgt = dir > 0 ? B : A, dist = Math.hypot(tgt.x - x, tgt.z - z);
      const gx = x + qx*dir*AW/4, gz = z + qz*dir*AW/4; oldPut(gx, gz, {t:'board', x:gx, z:gz, rot:Math.atan2(-tz, tx) + (dir > 0 ? Math.PI/2 : -Math.PI/2), kind:'blue', gantry:true, l1:name, l2:`${tgt.name}  ${km(dist)} km`}); }
    // Ausfahrt vor jeder Stadt: Ankündigung, dann das Schild mit Pfeil (am rechten Rand)
    for (const [f, dir, was] of [[0.76, 1, '300 m'], [0.93, 1, ''], [0.24, -1, '300 m'], [0.07, -1, '']]){ const [x, z] = P(f), [xa, za] = P(f + 0.01), tx = xa - x, tz = za - z, L = Math.hypot(tx, tz), o = dir*(AW/2 + 4.6), gx = x - tz/L*o, gz = z + tx/L*o;
      oldPut(gx, gz, {t:'board', x:gx, z:gz, rot:Math.atan2(-tz, tx) + (dir > 0 ? Math.PI/2 : -Math.PI/2), kind:'exit', l1:(dir > 0 ? B : A).name, l2:was}); }
    for (const [f, C] of [[0.02, A], [0.98, B]]){ const [x, z] = P(f), [xa, za] = P(f + (f < 0.5 ? 0.01 : -0.01)), tx = xa - x, tz = za - z, L = Math.hypot(tx, tz), qx = -tz/L, qz = tx/L;
      oldPut(x + qx*(AW/2 + 3), z + qz*(AW/2 + 3), {t:'board', x:x + qx*(AW/2 + 3), z:z + qz*(AW/2 + 3), rot:Math.atan2(-tz, tx) + Math.PI/2, kind:'yellow', l1:C.name, l2:'verlassen · Schlafzone'}); }
  });
  const abOps = GOPS.splice(abFrom);   // Autobahn-Belag kommt nach den Städten, damit ihn kein Grundstück überdeckt
  // ---------- Städte: gewachsener Grundriss mit Rangordnung – Einfallstraßen, Hauptstraßen, Wohnstraßen, Gassen, Fußwege
  const GLASSC = [0xb8c8d8, 0xa8b8c4, 0xc8d0d8, 0x98a8b8, 0xd0d8e0], ALTC = [0xf0e2b8, 0xe8c8a8, 0xd8a890, 0xc8d8e0, 0xc8e0c8, 0xf4ecd8, 0xe0b8b8, 0xd8c098, 0xb8c8d8, 0xe8d090, 0xc0a890, 0xf0d8c8], PLATC = [0xc8c4bc, 0xd8d0b8, 0xb8c4c8, 0xc8d4c0, 0xe0d0c0], HOUSEC = [0xf4f0e8, 0xe8dcc0, 0xd8e0e8, 0xf0d8c0, 0xe0e8d0, 0xe8c8b0, 0xc8d0d8], ROOFC = [0x8a4a3a, 0x5a5e66, 0x6a4a3a, 0x9a5a40];
  for (const C of OLDC){
    const SP = C.big ? 54 : 47, co = Math.cos(C.rot), si = Math.sin(C.rot), swirl = (br() < 0.5 ? -1 : 1)*br(0.18, 0.42), amp = br(14, 24), ox = br(0, 900), oz = br(0, 900);
    // Verbiegen: leichte Drehung nach außen + sanfte Wellen → krumme Straßen, keine Quadrate
    const W = (u, v) => { const k = Math.hypot(u, v)/C.r, a = swirl*Math.sin(Math.min(1.4, k)*1.7), f = Math.min(1, k*1.8)*amp*2, u1 = u*Math.cos(a) - v*Math.sin(a) + (vnoise(u + ox, v + oz, 170) - 0.5)*f, v1 = u*Math.sin(a) + v*Math.cos(a) + (vnoise(u + oz, v + ox + 500, 170) - 0.5)*f; return [C.x + u1*co + v1*si, C.z - u1*si + v1*co]; };
    const blocked = (x, z, pad) => inLake(x, z, pad) || inRiver(x, z, pad) || TOWNS.some(t => Math.hypot(x - t.x, z - t.z) < t.r + 30) || nearRoadB(x, z) || nearAB(x, z, 16 + pad) || CAVES.some(c => Math.hypot(c.x - x, c.z - z) < 40);
    const n = Math.ceil(C.r*1.35/SP), MAIN = C.big ? 16 : 13, RR = C.big ? 37 : 33;
    const line = () => { const p = {0:-SP/2, 1:SP/2}, w = {}; for (let i = 2; i <= n + 1; i++) p[i] = p[i - 1] + SP*br(0.82, 1.4); for (let i = -1; i >= -n; i--) p[i] = p[i + 1] - SP*br(0.82, 1.4); let k = 1 + Math.floor(br(0, 2)); for (let i = -n; i <= n + 1; i++){ if (((i + 40) % 4) === k) w[i] = MAIN; else w[i] = br() < 0.42 ? 7 : 10; } return [p, w]; };
    const [us, wU] = line(), [vs, wV] = line(), node = (i, j) => W(us[i], vs[j]);
    const zoneOf = dr => C.big ? (dr < 0.28 ? 'future' : dr < 0.62 ? 'alt' : dr < 0.82 ? 'platte' : 'haus') : (dr < 0.5 ? 'alt' : dr < 0.75 ? 'platte' : 'haus');
    // Straßen sammeln: {pts, w, zone, id, br} – br = darf den Fluss überqueren
    const paths = []; C.streets = []; const RN = new Map(), rk = (x, z) => Math.floor(x/24)*100003 + Math.floor(z/24);
    const addPath = (pts, w, o) => { const p = Object.assign({pts, w, id:paths.length}, o); paths.push(p); for (let k = 0; k + 1 < pts.length; k++){ const [a, b] = [pts[k], pts[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), seg = [a[0], a[1], b[0], b[1], w/2, p.id]; const seen = new Set(); for (let d = 0; d <= L; d += 8){ const x = a[0] + (b[0] - a[0])*d/L, z = a[1] + (b[1] - a[1])*d/L; for (const dx of [-24, 0, 24]) for (const dz of [-24, 0, 24]) seen.add(rk(x + dx, z + dz)); } for (const key of seen){ let l = RN.get(key); if (!l) RN.set(key, l = []); l.push(seg); } } return p; };
    const roadD = (x, z, skip) => { let m = 99; const l = RN.get(rk(x, z)); if (l) for (const s of l) if (s[5] !== skip) m = Math.min(m, segDist(x, z, s) - s[4]); return m; };   // Abstand zum nächsten Fahrbahnrand
    C.roadD = roadD;
    // Ring um die Mitte und Einfallstraßen von jeder Autobahn dorthin
    const ring = Array.from({length:33}, (_, k) => [C.x + Math.cos(k/32*Math.PI*2)*RR, C.z + Math.sin(k/32*Math.PI*2)*RR]); if (!inLake(C.x, C.z, RR)) addPath(ring, 11, {zone:'alt', br:true, ring:true});
    for (const M of C.mouths || []){ const a0 = Math.atan2(M.z - C.z, M.x - C.x); let best = null; for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) for (const h of [0.3, 0.5]){ const a = a0 + da, E = [C.x + Math.cos(a)*RR, C.z + Math.sin(a)*RR], L = Math.hypot(E[0] - M.x, E[1] - M.z), c1 = [M.x + M.dx*L*h, M.z + M.dz*L*h], c2 = [E[0] + Math.cos(a)*L*h, E[1] + Math.sin(a)*L*h], N = Math.ceil(L/9), pts = []; let cost = Math.abs(da)*6;
          for (let k = 0; k <= N; k++){ const t = k/N, q = 1 - t, p = [0, 1].map(i => q*q*q*[M.x, M.z][i] + 3*q*q*t*c1[i] + 3*q*t*t*c2[i] + t*t*t*E[i]); pts.push(p); if (inLake(p[0], p[1], 9)) cost += 60; if (inRiver(p[0], p[1], 2)) cost += 2; if (TOWNS.some(t2 => Math.hypot(p[0] - t2.x, p[1] - t2.z) < t2.r + 14)) cost += 60; }
          for (const q of paths) if (q.ave) for (const p of pts.slice(0, -4)) if (q.pts.some(o => Math.hypot(o[0] - p[0], o[1] - p[1]) < 44)) cost += 9; if (!best || cost < best[0]) best = [cost, pts]; }
      addPath(best[1], MAIN + 1, {zone:'alt', br:true, ave:true}); }
    // Ohne schlechte Mündungen: Straßen enden genau AUF der Mitte von Ring oder Allee, Stummel werden entfernt, Flüsse nur mit ganzer Brücke überquert
    const foot = [], big = paths.slice(), nk = (x, z) => Math.round(x) + ',' + Math.round(z), BIG = new Set(), wetN = p => inRiver(p[0], p[1], 11) || inLake(p[0], p[1], 8);
    let edges2 = [];
    for (const horiz of [false, true]) for (let l = -n; l <= n + 1; l++){ const w = horiz ? wV[l] : wU[l], bridge = w >= MAIN || (w > 8 && l % 2 === 0); let i = -n; while (i <= n){ const nd = k => horiz ? node(k, l) : node(l, k), md = k => { const m = (horiz ? us[k] + us[k + 1] : vs[k] + vs[k + 1])/2; return horiz ? W(m, vs[l]) : W(us[l], m); };
        const pts = [nd(i)]; let j = i, ok = !wetN(pts[0]); do { pts.push(md(j), nd(j + 1)); j++; } while (j <= n && j - i < 4 && wetN(nd(j)));   // nasser Knoten: Straße läuft bis zum nächsten trockenen weiter
        const wet = pts.some((p, k) => k && [0.25, 0.5, 0.75, 1].some(f => inRiver(pts[k - 1][0] + (p[0] - pts[k - 1][0])*f, pts[k - 1][1] + (p[1] - pts[k - 1][1])*f, w/2 + 2))), last = pts[pts.length - 1];
        ok = ok && !wetN(last) && pts.every(p => oldCityAt(p[0], p[1], 16) === C && !nearAB(p[0], p[1], 15) && !inLake(p[0], p[1], 8)) && (!wet || bridge); i = j; if (!ok) continue;
        if (w < MAIN && !wet && br() < 0.15){ foot.push([pts[0], last]); continue; } edges2.push({pts, w, br:wet || bridge}); } }
    const cross = (p, q, a, b) => { const d = (q[0] - p[0])*(b[1] - a[1]) - (q[1] - p[1])*(b[0] - a[0]); if (Math.abs(d) < 1e-6) return null; const t = ((a[0] - p[0])*(b[1] - a[1]) - (a[1] - p[1])*(b[0] - a[0]))/d, u = ((a[0] - p[0])*(q[1] - p[1]) - (a[1] - p[1])*(q[0] - p[0]))/d; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t, Math.abs(d)/(Math.hypot(q[0] - p[0], q[1] - p[1])*Math.hypot(b[0] - a[0], b[1] - a[1]))] : null; };
    const len = P => { let L = 0; for (let k = 1; k < P.length; k++) L += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); return L; };
    const dBig = (B, p) => { let m = 1e9, q = null; for (let k = 1; k < B.pts.length; k++){ const [a, b] = [B.pts[k - 1], B.pts[k]], L2 = (b[0] - a[0])**2 + (b[1] - a[1])**2 || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0])*(b[0] - a[0]) + (p[1] - a[1])*(b[1] - a[1]))/L2)), x = [a[0] + (b[0] - a[0])*t, a[1] + (b[1] - a[1])*t], d = Math.hypot(x[0] - p[0], x[1] - p[1]); if (d < m){ m = d; q = x; } } return [m, q]; };
    for (const B of big){ const out = []; for (const E of edges2){ const hits = []; for (let k = 1; k < E.pts.length; k++) for (let m = 1; m < B.pts.length; m++){ const h = cross(E.pts[k - 1], E.pts[k], B.pts[m - 1], B.pts[m]); if (h) hits.push([k, h[0], h[1]]); }
          const gap = B.w/2 + E.w/2 + 7, inR = p => B.ring && Math.hypot(p[0] - C.x, p[1] - C.z) < RR;
          if (!hits.length){ if (inR(E.pts[0]) && inR(E.pts[E.pts.length - 1])) continue; const D = E.pts.map(p => dBig(B, p)), last = D.length - 1; if (D.slice(1, last).some(d => d[0] < gap)) continue; const a0 = D[0][0] < gap, b0 = D[last][0] < gap; if (a0 && b0) continue;
            if (a0 && !E.a){ E.pts[0] = D[0][1]; E.a = true; } if (b0 && !E.b){ E.pts[last] = D[last][1]; E.b = true; } out.push(E); continue; }
          if (hits.length > 1 || hits[0][2] < 0.5) continue; const [k, t] = hits[0], X = [0, 1].map(c => E.pts[k - 1][c] + (E.pts[k][c] - E.pts[k - 1][c])*t);
          for (const P of [{pts:[...E.pts.slice(0, k), X], a:E.a, b:true}, {pts:[X, ...E.pts.slice(k)], a:true, b:E.b}]){ const far = P.b && P.pts[P.pts.length - 1] === X ? P.pts[0] : P.pts[P.pts.length - 1], mid = P.pts[Math.floor(P.pts.length/2)]; if (len(P.pts) < 24 || inR(far) || (B.ring && inR([(P.pts[0][0] + P.pts[P.pts.length - 1][0])/2, (P.pts[0][1] + P.pts[P.pts.length - 1][1])/2])) || dBig(B, far)[0] < gap) continue; out.push(Object.assign({w:E.w, br:E.br}, P)); } }
      edges2 = out; }
    // Landstraßen, die am Stadtrand abgeschnitten würden, an die nächste Straße anschließen
    const inC = q => oldCityAt((q[0] + q[2])/2, (q[1] + q[3])/2, -15) === C; for (const q of roadPath){ if (inC(q)) continue; for (const [x, z] of [[q[0], q[1]], [q[2], q[3]]]){ if (Math.hypot(x - C.x, z - C.z) > C.r*1.3 || !roadPath.some(o => o !== q && inC(o) && ((Math.hypot(o[0] - x, o[1] - z) < 1) || (Math.hypot(o[2] - x, o[3] - z) < 1)))) continue;
        let bd = 130, bp = null; for (const E of edges2) for (const p of [E.pts[0], E.pts[E.pts.length - 1]]){ const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd){ bd = d; bp = p; } } if (bp && bd > 6 && ![0.2, 0.4, 0.6, 0.8].some(f => wetN([x + (bp[0] - x)*f, z + (bp[1] - z)*f]) || nearAB(x + (bp[0] - x)*f, z + (bp[1] - z)*f, 14))) edges2.push({pts:[[x, z], [(x + bp[0])/2, (z + bp[1])/2], bp.slice()], w:7, br:false, a:true}); } }
    // Sackgassen abknipsen, bis nur noch verbundene Straßen übrig sind
    const ends = E => [E.a ? null : nk(...E.pts[0]), E.b ? null : nk(...E.pts[E.pts.length - 1])]; for (let q = 0; q < 40; q++){ const deg = new Map(); for (const E of edges2) for (const k of ends(E)) if (k) deg.set(k, (deg.get(k) || 0) + 1); const keep = edges2.filter(E => ends(E).every(k => !k || deg.get(k) > 1)); if (keep.length === edges2.length) break; edges2 = keep; }
    const NW = new Map(); for (const E of edges2) for (const k of ends(E)) if (k){ let l = NW.get(k); if (!l) NW.set(k, l = []); l.push(E.w); }
    const capW = k => { if (!k) return 0; const l = NW.get(k).slice().sort((a, b) => b - a); return l[1] || 0; };   // Eckradius richtet sich nach der zweitbreitesten Straße: keine Beulen
    for (const E of edges2){ const m = E.pts[Math.floor(E.pts.length/2)], k = ends(E); addPath(E.pts, E.w, {zone:zoneOf(Math.hypot(m[0] - C.x, m[1] - C.z)/C.r), br:E.br, c0:capW(k[0]), c1:capW(k[1])}); }
    // Punkt auf einem Weg: Abstand d vom Anfang, off = seitlich (rechts positiv)
    for (const p of paths){ p.cum = [0]; for (let k = 1; k < p.pts.length; k++) p.cum.push(p.cum[k - 1] + Math.hypot(p.pts[k][0] - p.pts[k - 1][0], p.pts[k][1] - p.pts[k - 1][1])); p.L = p.cum[p.cum.length - 1];
      p.at = (d, off = 0) => { let k = 1; while (k < p.pts.length - 1 && p.cum[k] < d) k++; const [a, b] = [p.pts[k - 1], p.pts[k]], L = p.cum[k] - p.cum[k - 1] || 1, tx = (b[0] - a[0])/L, tz = (b[1] - a[1])/L, s = d - p.cum[k - 1]; return [a[0] + tx*s - tz*off, a[1] + tz*s + tx*off, Math.atan2(-tz, tx)]; };
      p.clear = (d, off, pad = 0.4) => { if (p.ave && d < 46 && Math.abs(off) > p.w/2 - 2) return false; const [x, z] = p.at(d, off); return roadD(x, z, p.id) > pad && !inRiver(x, z, 3) && !inLake(x, z, 3); };
      for (let k = 0; k + 1 < p.pts.length; k++) C.streets.push([p.pts[k][0], p.pts[k][1], p.pts[k + 1][0], p.pts[k + 1][1], p.zone]); }
    C.paths = paths;
    const postSpots = [], kerb = p => p.w/2;
    // ---------- Möbel an den Straßen
    for (const p of paths){ const main = p.w >= MAIN, H = kerb(p), z0 = p.zone;
      for (let d = 13, s = 1; d < p.L; d += main ? 22 : p.w < 8 ? 34 : 26, s = -s) for (const sd of main ? [s, -s] : [s]) if ((sd === s || p.ave) && p.clear(d, sd*(H + 0.6), 0.5)){ const [x, z, r] = p.at(d, sd*(H + 0.6)), tx = Math.cos(r), tz = -Math.sin(r); oldPut(x, z, {t:'lamp', x, z, rot:Math.atan2(tx*sd, tz*sd), lean:br() < 0.12 ? br(0.15, 0.4) : 0}); }
      if (z0 !== 'future' && p.w > 8) for (let d = 19.5; d < p.L; d += 13) for (const sd of [-1, 1]) if (br() < 0.72 && p.clear(d, sd*(H + 2.6), 2.4)){ const [x, z] = p.at(d, sd*(H + 2.6)); oldPut(x, z, {t:'tree', x, z, s:br(0.6, 0.8)}); }
      if (p.ave) for (let d = 46; d < p.L - 14; d += 11) if (br() < 0.7 && p.clear(d, 0, 5)){ const [x, z] = p.at(d); oldPut(x, z, {t:'tree', x, z, s:br(0.45, 0.6)}); }   // Bäume auf dem Mittelstreifen
      if (!p.ring) for (const sd of p.w < 8 ? [1] : [-1, 1]){ let d = br(8, 14); while (d < p.L - 7){ if (br() < (p.ave ? 0.34 : 0.6) && p.clear(d, sd*(H - 1.25), 2.6) && p.clear(d + 2, sd*(H - 1.25), 1.6) && p.clear(d - 2, sd*(H - 1.25), 1.6)){ const [x, z, r] = p.at(d, sd*(H - 1.25)); oldPut(x, z, {t:'car', x, z, rot:r + (sd > 0 ? 0 : Math.PI) + br(-0.05, 0.05), c:0, tip:br() < 0.03}); } d += br(5.2, 9); } }
      for (let q = 0; q < p.L/(main ? 45 : 230); q++) if (br() < 0.75){ const d = br(12, Math.max(13, p.L - 12)), sd = br() < 0.5 ? -1 : 1, off = main ? sd*br(2.6, H - 4) : br(-1.5, 1.5); if (p.w > 8 && p.clear(d, off, -99)){ const [x, z, r] = p.at(d, off); oldPut(x, z, {t:'car', x, z, rot:r + (sd < 0 && main ? Math.PI : 0) + (br() < 0.25 ? br(-0.8, 0.8) : br(-0.12, 0.12)), c:0, tip:br() < 0.1}); } }   // mitten auf der Straße stehen geblieben
      for (const sd of [-1, 1]){ const rk2 = br(), d = br(8, Math.max(9, p.L - 8));
        if (rk2 < 0.1){ if (p.clear(d, sd*(H + 3), 1)){ const [x, z, r] = p.at(d, sd*(H + 3)); oldPut(x, z, {t:'pp', k:'rack', x, z, rot:r}); for (let b = 0; b < 3; b++) if (br() < 0.55){ const [bx3, bz3] = p.at(d + (b - 1)*0.9, sd*(H + 3)); oldPut(bx3, bz3, {t:'pp', k:'bike', x:bx3, z:bz3, rot:r + Math.PI/2, tilt:0, c:pick([0x2a5a9a, 0xc83a3a, 0x2a2a2a, 0x3a8a4a, 0xd8d8d0])}); } } }
        else if (rk2 < 0.15){ if (p.clear(d, sd*(H + 2.4), 0.8)){ const [x, z] = p.at(d, sd*(H + br(1.5, 3.2))); oldPut(x, z, {t:'pp', k:'bike', x, z, rot:br(0, 6.28), tilt:Math.PI/2, c:pick([0x2a5a9a, 0xc83a3a, 0x2a2a2a, 0x3a8a4a])}); } }
        else if (rk2 < 0.3 && p.clear(d, sd*(H + 0.7), 0.5)){ const [x, z, r] = p.at(d, sd*(H + 0.7)); oldPut(x, z, {t:'pp', k:'bin', x, z, rot:r}); } }
      { const d = br(15, Math.max(16, p.L - 15)), sd = br() < 0.5 ? -1 : 1; if (p.clear(d, sd*(H + 3.2), 1)) postSpots.push(p.at(d, sd*(H + 3.2))); }
      // Ampeln nur an Hauptstraßen, wo sie eine andere Straße kreuzen
      if (main && !p.ave) for (const [d, sd] of [[p.L - 13, 1], [13, -1]]) if (br() < 0.5 && p.clear(d, sd*(H + 0.9), 0.5)){ const [x, z, r] = p.at(d, sd*(H + 0.9)); oldPut(x, z, {t:'pp', k:'tl', x, z, rot:r + (sd > 0 ? -Math.PI/2 : Math.PI/2)}); } }
    // ---------- Häuserblöcke zwischen den Straßen (schiefe Vierecke mit eigener Ausrichtung)
    const placed = [], obb = (a, b) => { const ax = [[Math.cos(a.rot), -Math.sin(a.rot)], [Math.sin(a.rot), Math.cos(a.rot)]], bx = [[Math.cos(b.rot), -Math.sin(b.rot)], [Math.sin(b.rot), Math.cos(b.rot)]], dx = b.x - a.x, dz = b.z - a.z, pr = (A, o, x, z) => Math.abs(A[0][0]*x + A[0][1]*z)*o.w/2 + Math.abs(A[1][0]*x + A[1][1]*z)*o.d/2; for (const [x, z] of [...ax, ...bx]) if (Math.abs(dx*x + dz*z) > pr(ax, a, x, z) + pr(bx, b, x, z)) return false; return true; };
    const fits = o => { const c = Math.cos(o.rot), s = Math.sin(o.rot), pad = o.kind === 'haus' ? 2.4 : 3.1; for (let a = -1; a <= 1; a += 0.25) for (const [u, v] of [[a, -1], [a, 1], [-1, a], [1, a]]){ const lu = u*o.w/2, lv = v*o.d/2; if (roadD(o.x + lu*c + lv*s, o.z - lu*s + lv*c, -1) < pad) return false; } return roadD(o.x, o.z, -1) > pad; };
    const putB = (x, z, rot, w, d, h, kind, c, extra, frU, frV, grp) => { if (blocked(x, z, Math.max(w, d)/2 + 1)) return null; let o = {t:'b', x, z, w, d, h, rot, kind}; for (let q = 0; !fits(o); q++){ if (q > 3 || kind === 'haus') return null; o.w *= 0.86; o.d *= 0.86; if (Math.min(o.w, o.d) < 6) return null; }
      if (placed.some(b => b.grp !== grp && Math.hypot(b.x - o.x, b.z - o.z) < 60 && obb(b, o))) return null;
      Object.assign(o, {c, broken:kind !== 'haus' && br() < (kind === 'future' ? 0.5 : 0.24), vine:br(), seed:Math.floor(br()*1e6), steps:kind === 'future' ? Math.floor(br(1, 4)) : 1, fr:Math.abs(frV) >= Math.abs(frU) ? [0, frV < 0 ? -1 : 1] : [frU < 0 ? -1 : 1, 0]}, extra || {}); o.grp = grp; placed.push(o); oldPut(x, z, o); if (o.round) addOb(x, z, o.w/2); else addBox(x, z, o.w/2, o.d/2, o.rot); return o; };
    let special = 0;
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++){
      const A = node(i, j), B2 = node(i + 1, j), D2 = node(i + 1, j + 1), E2 = node(i, j + 1), wl = wU[i], wr2 = wU[i + 1], wt = wV[j], wb = wV[j + 1], ctr = i === 0 && j === 0;
      let bx = (A[0] + B2[0] + D2[0] + E2[0])/4, bz = (A[1] + B2[1] + D2[1] + E2[1])/4; if (oldCityAt(bx, bz) !== C) continue;
      const hx = (B2[0] - A[0] + D2[0] - E2[0])/2, hz = (B2[1] - A[1] + D2[1] - E2[1])/2, vx = (E2[0] - A[0] + D2[0] - B2[0])/2, vz = (E2[1] - A[1] + D2[1] - B2[1])/2, LH = Math.hypot(hx, hz), LV = Math.hypot(vx, vz), rot = Math.atan2(-hz, hx), c0 = Math.cos(rot), s0 = Math.sin(rot), shear = Math.abs((hx*vx + hz*vz)/(LH*LV));
      let hu = LH/2 - (wl + wr2)/4, hv = LV/2 - (wt + wb)/4; const cu = (wl - wr2)/4, cv2 = (wt - wb)/4; bx += cu*c0 + cv2*s0; bz += -cu*s0 + cv2*c0; hu -= shear*hv*0.45; hv -= shear*hu*0.45;
      const P = (u, v) => [bx + u*c0 + v*s0, bz - u*s0 + v*c0], bu = hu - 4, bv = hv - 4, grp = i*1000 + j, dr = Math.hypot(bx - C.x, bz - C.z)/C.r, zone = zoneOf(dr), roll = br(), half = Math.min(hu, hv), bh = half - 4;
      if (ctr){ if (inRiver(bx, bz, 12) || inLake(bx, bz, 12)) continue; opCircle(C.x, C.z, RR - 5, C.capital ? '#a8a49a' : '#7aa05a'); if (C.capital) putB(C.x, C.z, rot, 9, 9, 90, 'tower', 0xd8dcd8, {round:true}, 0, 1, grp); else if (!C.big) putB(C.x, C.z, rot, 14, 22, 14, 'church', 0xa8584a, {broken:false}, 0, 1, grp); else oldPut(C.x, C.z, {t:'pp', k:'fount', x:C.x, z:C.z, rot});
        for (let k = 0; k < 12; k++){ const a = k/12*6.283 + 0.2, x = C.x + Math.cos(a)*(RR - 11), z = C.z + Math.sin(a)*(RR - 11); if (br() < 0.7) oldPut(x, z, {t:'tree', x, z, s:br(0.7, 1)}); else oldPut(x, z, {t:'pp', k:'bench', x, z, rot:-a - Math.PI/2}); } continue; }
      if (bh < 5 || inRiver(bx, bz, half*0.6) || blocked(bx, bz, 14) || [A, B2, D2, E2].some(q => nearAB(q[0], q[1], 15))) continue;
      if ([[A, B2], [B2, D2], [D2, E2], [E2, A]].filter(([p, q]) => roadD((p[0] + q[0])/2, (p[1] + q[1])/2, -1) < 6).length < 2) continue;   // kein Haus ohne Straße
      cover([A, B2, D2, E2]);
      const poly = c => opPoly([A, B2, D2, E2], c), rect = (u, v, w, d, c) => opPoly([P(u - w/2, v - d/2), P(u + w/2, v - d/2), P(u + w/2, v + d/2), P(u - w/2, v + d/2)], c), free = (x, z, r) => roadD(x, z, -1) > r && !inRiver(x, z, 2) && !inLake(x, z, 2);
      const put = (u, v, w, d, h, kind, c, extra) => { const [x, z] = P(u, v); return putB(x, z, rot, w, d, h, kind, c, extra, u/bu, v/bv, grp); }, prop = (k, u, v, r = 0, more) => { const [x, z] = P(u, v); if (free(x, z, 2)) oldPut(x, z, Object.assign({t:'pp', k, x, z, rot:rot + r}, more)); }, tree = (u, v, s) => { const [x, z] = P(u, v); if (free(x, z, 2)) oldPut(x, z, {t:'tree', x, z, s}); }, car = (u, v, r) => { const [x, z] = P(u, v); if (free(x, z, 2.5)) oldPut(x, z, {t:'car', x, z, rot:rot + r, c:0, tip:br() < 0.05}); };
      const nearW = inLake(bx, bz, half + 30) || inRiver(bx, bz, half + 6), park = roll < 0.08 + (zone === 'platte' ? 0.05 : 0) || nearW, kind2 = !park && roll > 0.86 && zone !== 'future' ? ['lot', 'halle', 'tank', 'bolz', 'markt'][special++ % 5] : '';
      if (park){ poly('#7aa05a'); const bend = br(-0.4, 0.4)*hv; let last = P(-hu, bend); for (let k = 1; k <= 8; k++){ const q = P(-hu + k/4*hu, bend*Math.cos(k/8*Math.PI) + Math.sin(k/8*Math.PI)*bend*0.5); opLine(last[0], last[1], q[0], q[1], 2.2, '#c8bc9a'); last = q; } { const a = P(0, -hv), b = P(0, hv); opLine(a[0], a[1], b[0], b[1], 2.2, '#c8bc9a', 'butt'); }
        const what = br(); if (what < 0.16 && bu > 11 && !nearW && !C.glass){ C.glass = true; prop('glashaus', -bu*0.45, -bv*0.4); prop('blume', -bu*0.45, bv*0.15, 0, {n:9, R:2.6}); } else if (what < 0.5) prop('fount', 0, 0); const sq = br() < 0.5 ? 1 : -1; if (br() < 0.7) prop('sand', sq*bu*0.55, bv*0.6); for (const [u, v, r] of [[3.4, 5.5, -Math.PI/2], [-3.4, -5.5, Math.PI/2], [3.4, -9, -Math.PI/2]]) if (br() < 0.7) prop('bench', u, v, r);
        for (let k = 0; k < 14; k++){ const u = br(-1, 1)*bu, v = br(-1, 1)*bv; if (Math.abs(u) < 3.6 || Math.abs(v - bend*0.6) < 4 || (Math.abs(u - sq*bu*0.55) < 4.5 && Math.abs(v - bv*0.6) < 4.5)) continue; tree(u, v, br(0.8, 1.5)); } continue; }
      if (kind2 === 'lot' || kind2 === 'halle'){ poly('#6a6a68'); const top = kind2 === 'halle' ? -0.05 : -0.85; if (kind2 === 'halle') put(0, -bv*0.52, bu*1.9, bv*0.9, 6.5, 'platte', 0xd8d4c8, {stripe:pick([0xc83a3a, 0xe0a020, 0x2f62b0]), hall:true, broken:false, fr:[0, 1]});   // Supermarkt mit Parkplatz
        for (let v = bv*top + (kind2 === 'halle' ? 7 : 3); v < bv - 1; v += 11) for (let u = -bu + 2; u < bu - 1; u += 2.9){ const a = P(u - 1.45, v - 2.6), b = P(u - 1.45, v + 2.6); if (free(a[0], a[1], 3)) opLine(a[0], a[1], b[0], b[1], 0.16, 'rgba(235,235,220,0.65)', 'butt'); if (br() < 0.34) car(u, v, Math.PI/2*(br() < 0.5 ? 1 : -1) + br(-0.06, 0.06)); } continue; }
      if (kind2 === 'tank'){ poly('#74767a'); prop('zapf', 2, 2); put(-bu*0.55, -bv*0.62, Math.min(14, bu*0.8), 7, 4.2, 'platte', 0xe4e0d4, {stripe:0xc83a3a, hall:true, broken:false, fr:[0, 1]}); for (const [u, v] of [[-1, 5], [6, -2], [bu*0.7, bv*0.7]]) if (br() < 0.7) car(u, v, br(-0.1, 0.1)); for (let k = 0; k < 4; k++) tree(br(0.5, 1)*bu, -bv*br(0.6, 1), 0.8); continue; }   // Tankstelle
      if (kind2 === 'bolz'){ poly('#7a9a5a'); const w2 = Math.min(30, bu*1.7), d2 = Math.min(18, bv*1.4), wh = 'rgba(240,240,232,0.8)'; rect(0, 0, w2, d2, '#5f8f4a'); const E3 = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => P(a*w2/2, b*d2/2)); for (let k = 0; k < 4; k++) opLine(...E3[k], ...E3[(k + 1) % 4], 0.18, wh); opLine(...P(0, -d2/2), ...P(0, d2/2), 0.18, wh, 'butt'); for (let k = 0; k < 20; k++) opLine(...P(Math.cos(k/20*6.283)*3.4, Math.sin(k/20*6.283)*3.4), ...P(Math.cos((k + 1)/20*6.283)*3.4, Math.sin((k + 1)/20*6.283)*3.4), 0.18, wh); prop('tor', -w2/2, 0, Math.PI/2); prop('tor', w2/2, 0, -Math.PI/2); for (let k = 0; k < 8; k++) tree(br(-1, 1)*bu, (br() < 0.5 ? -1 : 1)*(bv + 0.5), br(0.8, 1.2)); continue; }   // Bolzplatz
      if (kind2 === 'markt'){ poly('#b8b0a0'); for (let u = -bu; u < bu; u += 4.5) opLine(...P(u, -bv), ...P(u, bv), 0.12, 'rgba(90,84,74,0.35)', 'butt'); prop('fount', 0, 0); for (let k = 0; k < 7; k++){ const a = k/7*6.283; if (br() < 0.8) prop('stand', Math.cos(a)*bu*0.66, Math.sin(a)*bv*0.66, -a - Math.PI/2, {c:pick([0xb8483a, 0x3a6a9a, 0xd8a83a, 0x4a7a4a])}); } continue; }   // Marktplatz
      poly(zone === 'haus' ? '#8a9a62' : zone === 'platte' ? '#86907a' : '#8a877e');
      if (zone === 'future'){
        const k = br(); if (k < 0.3) put(0, 0, bh*1.7, bh*1.7, br(32, 55), 'future', pick(GLASSC), {round:true});
        else if (k < 0.5 && bu > 12){ const h1 = br(28, 46), h2 = h1*br(0.75, 1), a = put(-bu/2, 0, bu - 3, bv*1.6, h1, 'future', pick(GLASSC)), b = put(bu/2, 0, bu - 3, bv*1.6, h2, 'future', pick(GLASSC));
          if (a && b && !a.broken && !b.broken) oldPut(bx, bz, {t:'b', x:bx, z:bz, w:bu, d:5, h:2.4, y0:Math.min(h1, h2)*0.7, rot, kind:'bridge', c:0xc8d0d8, seed:1}); }
        else { const o = put(0, 0, bu*2 - 4, bv*2 - 4, br(30, 58), 'future', pick(GLASSC));
          if (o && br() < 0.45){ const [sx, sz] = P((br() < 0.5 ? -1 : 1)*(o.w/2 + 0.3), br(-0.3, 0.3)*o.d); oldPut(sx, sz, {t:'sign', x:sx, z:sz, y:br(8, 20), rot:rot + Math.PI/2, col:pick([0x3ad0e0, 0xe04ab0, 0xe8c56e]), on:br() < 0.25}); } }
      } else if (zone === 'alt'){   // Altbau: mal geschlossener Block, mal offenes U oder L, mal Einzelhäuser in Reihe
        const h = br(13, 19), dep = Math.min(10, bh*0.85), form = br(), sides = form < 0.42 ? [1, 1, 1, 1] : form < 0.68 ? (br() < 0.5 ? [1, 1, 1, 0] : [1, 0, 1, 1]) : form < 0.85 ? [1, 0, 0, 1] : [2, 2, 0, 0], hh = () => h*br(0.8, 1.12);
        const row = (v, sg) => { const m = Math.max(2, Math.round(bu*2/11)); for (let k = 0; k < m; k++) if (br() < 0.86){ const w1 = bu*2/m; put(-bu + (k + 0.5)*w1, v, w1 - (br() < 0.3 ? 2 : 0.1), dep*br(0.85, 1), hh(), 'alt', pick(ALTC), {fr:[0, sg]}); } };
        if (sides[0] === 2 || br() < 0.5 && sides[0]) row(-bv + dep/2, -1); else if (sides[0]) put(0, -bv + dep/2, bu*2, dep, hh(), 'alt', pick(ALTC), {fr:[0, -1]});
        if (sides[1] === 2 || br() < 0.5 && sides[1]) row(bv - dep/2, 1); else if (sides[1]) put(0, bv - dep/2, bu*2, dep, hh(), 'alt', pick(ALTC), {fr:[0, 1]});
        if (bv*2 - dep*2 > 7){ if (sides[2]) put(-bu + dep/2, 0, dep, bv*2 - dep*2 - 0.1, hh(), 'alt', pick(ALTC), {fr:[-1, 0]}); if (sides[3]) put(bu - dep/2, 0, dep, bv*2 - dep*2 - 0.1, hh(), 'alt', pick(ALTC), {fr:[1, 0]}); }
        for (let k = 0; k < 3; k++) tree(br(-0.3, 0.3)*bu, br(-0.3, 0.3)*bv, br(0.7, 1.0)); if (br() < 0.3) prop('sand', 0, bv*0.1);
      } else if (zone === 'platte'){   // Plattenbau: Riegel, Punkthochhäuser oder versetzte Zeilen, dazwischen Grün
        const st = () => ({stripe:pick([0x6a9a7a, 0xc87a4a, 0x5a7aa8, 0xd8b050, 0xa85a5a])}), f = br();
        if (f < 0.36) put(0, -bv*0.45, bu*2 - 2, 11, br(15, 33), 'platte', pick(PLATC), st()); else if (f < 0.62) put(-bu*0.45, 0, 11, bv*2 - 2, br(15, 33), 'platte', pick(PLATC), st()); else if (f < 0.82){ put(-bu*0.5, -bv*0.42, 13, 13, br(26, 42), 'platte', pick(PLATC), st()); put(bu*0.5, bv*0.42, 13, 13, br(26, 42), 'platte', pick(PLATC), st()); } else { put(-bu*0.3, -bv*0.55, bu*1.3, 10, br(12, 18), 'platte', pick(PLATC), st()); put(bu*0.3, bv*0.55, bu*1.3, 10, br(12, 18), 'platte', pick(PLATC), st()); }
        for (let k = 0; k < 5; k++){ const u = br(-1, 1)*bu*0.9, v = br(-1, 1)*bv*0.9; tree(u, v, br(0.8, 1.3)); } if (br() < 0.35) prop('sand', bu*0.4, bv*0.75); if (br() < 0.5) prop('skip', bu*0.75, -bv*0.8, 0, {c:pick([0x3a6a4a, 0x9a5a2a, 0x3a5a7a])});
      } else {   // Einfamilienhäuser mit Garten, Hecke, Auffahrt – nicht alle in Reih und Glied
        const m = Math.max(1, Math.round(bu/9)); for (const sv of [-1, 1]) for (let k = 0; k < m; k++) if (br() < 0.86){ const u = -bu + (k + 0.5)*bu*2/m + br(-1.5, 1.5), v = sv*(bv - br(5.5, 8)), o = put(u, v, br(7, 10), br(6.5, 9), br(3, br() < 0.35 ? 6 : 3.8), 'haus', pick(HOUSEC), {roof:pick(ROOFC), fr:[0, sv]});
          if (o){ const [hx2, hz2] = P(u - 2.2, sv*(bv + 0.2)); if (free(hx2, hz2, 3)) oldPut(hx2, hz2, {t:'hedge', x:hx2, z:hz2, rot, w:bu*2/m*0.5}); if (br() < 0.6){ rect(u + o.w/2 + 1.6, sv*(bv - 3), 2.8, 12, '#9a958a'); if (br() < 0.5) car(u + o.w/2 + 1.6, sv*(bv - 3.5), Math.PI/2*sv); } if (br() < 0.7) tree(u + br(-3, 3), sv*br(1, 4), br(0.7, 1.2)); } }
      }
      for (let k = 0; k < 2; k++) if (br() < 0.55 - dr*0.3){ const [x, z] = P((br() < 0.5 ? -1 : 1)*(bu + 2), br(-bv, bv)); if (free(x, z, 0.8)) oldPut(x, z, {t:'sl', x, z, rot:br(0, 6.28)}); } }
    // Häuserfronten entlang der Einfallstraßen: füllen die schrägen Lücken
    for (const p of paths) if (p.ave) for (const sd of [-1, 1]) for (let d = 40; d < p.L - 12; d += 13.5){ const w1 = 13, dep = 10, [x, z, r] = p.at(d, sd*(p.w/2 + 4.6 + dep/2)), dr = Math.hypot(x - C.x, z - C.z)/C.r, zn = zoneOf(dr); if (oldCityAt(x, z) !== C || br() < 0.12) continue;
      const o = putB(x, z, r, w1, dep, zn === 'haus' ? br(4, 6) : br(11, 17), zn === 'haus' ? 'haus' : 'alt', pick(zn === 'haus' ? HOUSEC : ALTC), {roof:pick(ROOFC), fr:[0, -sd]}, 0, -sd, 'ave' + p.id + sd); if (!o && br() < 0.5){ const [tx, tz] = p.at(d, sd*(p.w/2 + 8)); if (roadD(tx, tz, -1) > 2.5 && !blocked(tx, tz, 2) && !placed.some(b => Math.hypot(b.x - tx, b.z - tz) < Math.max(b.w, b.d)*0.7 + 2)) oldPut(tx, tz, {t:'tree', x:tx, z:tz, s:br(0.7, 1.1)}); } }
    for (let k = 0; k < 3 && postSpots.length; k++){ const [x, z, r] = postSpots.splice(Math.floor(br()*postSpots.length), 1)[0]; oldPut(x, z, {t:'pp', k:'post', x, z, rot:r}); }   // genau drei gelbe Briefkästen pro Stadt
    // ---------- Straßen malen: erst alle Gehwege, dann Bordsteine, dann Asphalt – so gehen Kreuzungen sauber ineinander über
    for (const [p, q] of foot) if ([0.2, 0.5, 0.8].every(f => { const x = p[0] + (q[0] - p[0])*f, z = p[1] + (q[1] - p[1])*f; return roadD(x, z, -1) > 5 && covered(x, z) && !inRiver(x, z, 4) && !inLake(x, z, 3); })) opLine(p[0], p[1], q[0], q[1], 3, '#b0a890');
    const runs = [];
    for (const p of paths){ const N = Math.ceil(p.L/1.5), wet = []; for (let k = 0; k <= N; k++){ const [x, z] = p.at(k*p.L/N); wet.push(inLake(x, z, p.w/2 + 3) ? 'L' : inRiver(x, z, p.w/2 + 2) ? 'R' : ''); }
      for (let k = 0; k <= N; ){ if (wet[k] !== 'R'){ k++; continue; } let k2 = k; while (k2 <= N && wet[k2] === 'R') k2++;
        if (p.br && (k > 0 || p.ave) && k2 <= N){ const d0 = Math.max(0, k - 1)*p.L/N, d1 = k2*p.L/N, np = p.ave || p.ring ? Math.max(1, Math.round((d1 - d0)/9)) : 1; for (let q = 0; q < np; q++){ const a = p.at(d0 + (d1 - d0)*q/np), b = p.at(d0 + (d1 - d0)*(q + 1)/np), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; oldPut((a[0] + b[0])/2, (a[1] + b[1])/2, {t:'deck', x:(a[0] + b[0])/2, z:(a[1] + b[1])/2, rot:Math.atan2(-(b[1] - a[1])/L, (b[0] - a[0])/L), len:L + (np > 1 ? 1.2 : 3), w:p.w + 5, road:p.w}); } for (let q = k; q < k2; q++) wet[q] = ''; } k = k2; }
      p.wet = (d) => !!wet[Math.max(0, Math.min(N, Math.round(d/p.L*N)))];
      let st = -1; for (let k = 0; k <= N + 1; k++){ const dry = k <= N && !wet[k]; if (dry && st < 0) st = k; if (!dry && st >= 0){ if (k - 1 > st) runs.push([p, st*p.L/N, (k - 1)*p.L/N, st > 0, k <= N]); st = -1; } } }
    const strip = (r, w, c, trim) => { const [p, a, b, e0, e1] = r, ds = [a, ...p.cum.filter(d => d > a + 0.5 && d < b - 0.5), b]; if (trim !== 'c') for (let k = 0; k + 1 < ds.length; k++){ const s = p.at(ds[k]), e = p.at(ds[k + 1]); opLine(s[0], s[1], e[0], e[1], w, c, 'butt'); } if (trim !== 'l') ds.forEach((d, k) => { if (p.ave && d < 20) return; const first = k === 0, end = k === ds.length - 1; if ((first && (e0 || p.ave)) || (end && (e1 || p.ave))) return; let R = w; if (!p.ring && !p.ave && (first || end)){ const cw = first ? p.c0 : p.c1; if (!cw) return; R = Math.min(w, cw + (w - p.w)); } const q = p.at(d); opCircle(q[0], q[1], R/2, c); }); };
    // jede Straße hat ihren eigenen Belag: Hauptstraßen Asphalt, kleine je nach Viertel Pflaster, Betonplatten, Klinker oder alter Asphalt
    for (const p of paths){ const q = p.at(p.L/2), zn = zoneOf(Math.hypot(q[0] - C.x, q[1] - C.z)/C.r), h = hash(Math.floor(q[0]/190), Math.floor(q[1]/190)), h2 = hash(Math.floor(q[1]/190) + 7, Math.floor(q[0]/190)), small = !p.ave && !p.ring && p.w < MAIN; p.sf = !small ? '#4e5054' : zn === 'alt' ? (h < 0.6 ? '#7e766a' : h < 0.8 ? '#5f5e59' : '#4e5054') : zn === 'platte' ? (h < 0.5 ? '#8c8a82' : h < 0.75 ? '#5f5e59' : '#4e5054') : zn === 'haus' ? (h < 0.3 ? '#8a6656' : h < 0.5 ? '#7e766a' : '#5f5e59') : h < 0.4 ? '#8c8a82' : '#4e5054';
      p.sw = zn === 'alt' ? (h2 < 0.45 ? '#a39d90' : '#b4afa4') : zn === 'haus' ? (h2 < 0.5 ? '#987060' : '#b4afa4') : h2 < 0.2 ? '#987060' : '#b4afa4'; if (!small) p.sw = '#b4afa4'; }
    runs.sort((a, b) => a[0].w - b[0].w);   // breite Straßen liegen an Kreuzungen oben
    // Übergang Autobahn → Einfallstraße (wird auf 40 m schmaler): Schicht für Schicht mit den anderen Straßen, damit sein Gehweg keine Querstraße überdeckt
    const trans = (add, c) => { for (const p of paths) if (p.ave){ const q = (d, o) => p.at(d, o).slice(0, 2); for (let k = 0; k < 6; k++){ const d1 = k ? k*6.5 : -2.5, d2 = k*6.5 + 6.7, w = f => 24 + (p.w - 24)*f + add - (add === 8 ? 2*(1 - f) : 0), a = w(k/6), b = w((k + 1)/6); opPoly([q(d1, -a/2), q(d2, -b/2), q(d2, b/2), q(d1, a/2)], c); } } };
    for (const r of runs) strip(r, r[0].w + 8, r[0].sw); trans(8, '#9a978c'); for (const r of runs) strip(r, r[0].w + 0.7, '#d0ccc2'); trans(0.7, '#d0ccc2');
    // Fahrbahn: erst alle Ecken und Knoten, dann die geraden Stücke – so liegt keine runde Platte mehr auf der Kreuzung
    for (const r of runs) strip(r, r[0].w, r[0].sf, 'c'); for (const r of runs) strip(r, r[0].w, r[0].sf, 'l'); trans(0, '#4e5054');
    for (const p of paths) if (p.ave) for (let k = 0; k < 6; k++){ const a = p.at(k*6.5), b = p.at(k*6.5 + 6.5), seg = [a[0], a[1], b[0], b[1], (24 + (p.w - 24)*k/6)/2, p.id], seen = new Set(); for (const [x, z] of [a, b]) for (const dx of [-24, 0, 24]) for (const dz of [-24, 0, 24]) seen.add(rk(x + dx, z + dz)); for (const key of seen){ let l = RN.get(key); if (!l) RN.set(key, l = []); l.push(seg); } }   // Markierungen und Zebrastreifen kennen jetzt auch die breite Stelle
    for (const [p, a, b, e0, e1] of runs) for (const [end, d, sg] of [[e0, a, 1], [e1, b, -1]]) if (end){ const [x, z, r] = p.at(d + sg*2.5), tx = Math.cos(r)*sg, tz = -Math.sin(r)*sg; oldPut(x, z, {t:'bake', x, z, rot:r + Math.PI/2, w:p.w + 1, tx, tz}); addBox(x, z, p.w/2 + 0.5, 0.35, r + Math.PI/2); }
    // Markierungen: nie quer durch eine Kreuzung
    const WHITE = 'rgba(235,235,220,0.72)', dash = (p, off, len, gap, w, c, from = 0) => { for (let d = from + 1; d < p.L - len; d += len + gap){ if (p.wet(d) || p.wet(d + len) || roadD(...p.at(d, off).slice(0, 2), p.id) < 1.6 || roadD(...p.at(d + len, off).slice(0, 2), p.id) < 1.6) continue; const a = p.at(d, off), b = p.at(d + len, off); opLine(a[0], a[1], b[0], b[1], w, c, 'butt'); } };
    for (const p of paths){ if (p.w < 8 || (p.sf && p.sf !== '#4e5054' && p.sf !== '#5f5e59')) continue; const H = p.w/2;
      if (p.ave){ for (const o of [-1, 1]) dash(p, o*(H/2 + 0.6), 3.5, 5, 0.22, WHITE, 38); for (let d = 40; d < p.L - 12; d += 2){ if (roadD(...p.at(d).slice(0, 2), p.id) < 6 || roadD(...p.at(d + 2).slice(0, 2), p.id) < 6 || p.wet(d) || p.wet(d + 2)) continue; const a = p.at(d - 0.05), b = p.at(d + 2.05); opLine(a[0], a[1], b[0], b[1], 2.4, '#d0ccc2', 'butt'); opLine(a[0], a[1], b[0], b[1], 2.0, '#6f8a55', 'butt'); } }
      else if (p.w >= MAIN){ for (const o of [-0.22, 0.22]) dash(p, o, 2, 0, 0.16, WHITE); for (const o of [-1, 1]) dash(p, o*(H - 2.7)*(p.w > 14 ? 0.52 : 1), 3, 4, 0.18, WHITE); }
      else if (!p.ring) dash(p, 0, 3, 4.2, 0.2, WHITE);
      if (p.w >= MAIN || p.ring) for (const o of [-1, 1]) dash(p, o*(H - 0.35), 2, 0, 0.14, 'rgba(235,235,220,0.5)', p.ave ? 40 : 0); }
    if (C.big){ const row = Object.keys(wV).map(Number).filter(j => wV[j] === MAIN).sort((a, b) => Math.abs(vs[a]) - Math.abs(vs[b]))[0], L = C.r*0.45, step = 26, v0 = vs[row];   // Magnetbahn über einer Hauptstraße im Kern
      for (let u = -L; u < L; u += step){ const [x, z] = W(u, v0), [x2, z2] = W(u + step, v0); if (!oldCityAt(x, z) || inLake(x, z, 4) || inRiver(x, z, 14) || inRiver(x2, z2, 4) || nearRoadB(x, z) || placed.some(b => Math.hypot(b.x - x, b.z - z) < Math.max(b.w, b.d)*0.6 + 2)) continue;
        oldPut(x, z, {t:'pyl', x, z}); addOb(x, z, 1.1); oldPut(x, z, {t:'beam', x:(x + x2)/2, z:(z + z2)/2, rot:Math.atan2(-(z2 - z), x2 - x), fallen:br() < 0.18, side:br() < 0.5 ? -1 : 1}); } }
  }
  GOPS.push(...abOps);
  // Landstraßen und Autobahnen über Flüsse: Brücke an jeder Kreuzung
{ const X = (a, b) => { const d = (a[2] - a[0])*(b[3] - b[1]) - (a[3] - a[1])*(b[2] - b[0]); if (Math.abs(d) < 1e-6) return null; const t = ((b[0] - a[0])*(b[3] - b[1]) - (b[1] - a[1])*(b[2] - b[0]))/d, u = ((b[0] - a[0])*(a[3] - a[1]) - (b[1] - a[1])*(a[2] - a[0]))/d; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + (a[2] - a[0])*t, a[1] + (a[3] - a[1])*t] : null; };
  // jede nasse Strecke einer Straße wird überbrückt – auch wenn Straße und Fluss ein Stück nebeneinander laufen (dann als lange Hochbrücke)
  const span = (s, w, len0, wide) => { const L = Math.hypot(s[2] - s[0], s[3] - s[1]); if (L < 1) return; const ux = (s[2] - s[0])/L, uz = (s[3] - s[1])/L; let st = -1;
    for (let d = 0; d <= L + 2; d += 2){ const dd = Math.min(d, L), x = s[0] + ux*dd, z = s[1] + uz*dd, wet = d <= L && inRiver(x, z, w);
      if (wet && st < 0) st = dd; if (!wet && st >= 0){ const a = Math.max(0, st - 6), b = Math.min(L, dd + 6), m = (a + b)/2, cx = s[0] + ux*m, cz = s[1] + uz*m;
        if (!(wide === 8 && oldCityAt(cx, cz, -15))) oldPut(cx, cz, {t:'deck', x:cx, z:cz, rot:Math.atan2(-uz, ux), len:Math.max(len0, b - a + 12), w:wide}); st = -1; } } };
  for (const s of roadPath) span(s, 4, 30, 8);
  for (const pts of ABPATH){ let run = []; const wetAt = (x, z) => inRiver(x, z, 13) || inLake(x, z, 3), flush = () => { if (run.length < 2){ run = []; return; } for (let k = 0; k + 1 < run.length; k++){ const [a, b] = [run[k], run[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue; oldPut((a[0] + b[0])/2, (a[1] + b[1])/2, {t:'deck', x:(a[0] + b[0])/2, z:(a[1] + b[1])/2, rot:Math.atan2(-(b[1] - a[1])/L, (b[0] - a[0])/L), len:L + 0.5, w:29, road:24, ab:true}); } run = []; };
    for (let k = 0; k + 1 < pts.length; k++){ const [a, b] = [pts[k], pts[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), N = Math.ceil(L/2); for (let q = 0; q < N; q++){ const p = [a[0] + (b[0] - a[0])*q/N, a[1] + (b[1] - a[1])*q/N], w = wetAt(...p); if (w && !run.length) run.push(p); else if (!w && run.length){ run.push(p); flush(); } else if (w && q === 0) run.push(p); } } flush(); }
  // Geländer sind fest: man fällt nicht seitlich von der Brücke
  for (const d of DECKS){ const c0 = Math.cos(d.rot), s0 = Math.sin(d.rot), w = d.w || 14; for (const sd of [-1, 1]) addBox(d.x + sd*(w/2)*s0, d.z + sd*(w/2)*c0, d.len/2, 0.2, d.rot); } }
// Landstraßen enden am Stadtrand: ihre Bemalung innerhalb der Städte entfernen
for (let i = GOPS.length - 1; i >= 0; i--){ const o = GOPS[i]; if (o.k === 'l' && (o.c === '#8a877e' || o.c === '#66656a') && (oldCityAt((o.x1 + o.x2)/2, (o.z1 + o.z2)/2, -15) || nearAB((o.x1 + o.x2)/2, (o.z1 + o.z2)/2, 18))) GOPS.splice(i, 1); }   // (unter der Autobahn führt sie durch – ohne Kreuzung auf der Fahrbahn)
// Flüsse malen (Ufermauer, Wasser) – nach den Straßen, Brücken liegen als Platten darüber
  for (const R of RIVERS){ for (const s of R) opLine(s[0], s[1], s[2], s[3], 22, '#8a8880'); for (const s of R) opLine(s[0], s[1], s[2], s[3], 17, '#3e6a86'); for (const s of R) opLine(s[0], s[1], s[2], s[3], 6, '#4a7690'); }   // erst Ufer, dann Wasser – so entstehen keine Ringe
}
// Ein Punkt: 2 = dort steht etwas (nichts wächst), 1 = Straße/Platz/Autobahn (nichts wächst), 0 = Natur
function oldBlockAt(x, z){
  for (const C of OLDC) if (C.rohr && Math.hypot(x - C.rohr.x, z - C.rohr.z - 3) < 10) return 1;   // freie Sicht aufs Fernrohr (stadtbau.js)
  if (covered(x, z)) return 1; for (const C of OLDC) if (C.roadD && Math.hypot(x - C.x, z - C.z) < C.r*1.5 && C.roadD(x, z, -1) < 7) return 1;   // echte Stadtfläche statt Kreis: kein Wald in Häusern und Autos
  if (nearAB(x, z, 17) || inRiver(x, z, 3)) return 1;
  if (!oldCityAt(x, z, 10)) return 0;
  return 1;
}
// steht hier ein Gebäude, Auto oder Baum? (für Monsterlager)
function oldSolidAt(x, z){
  if (!oldCityAt(x, z, 10) && !nearAB(x, z, 17)) return false;
  for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++){ const l = OLDB.get(oldKey(x + di*CH*0.5, z + dj*CH*0.5)); if (!l) continue;
    for (const b of l.b){ if (b.kind === 'bridge') continue; const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), s = Math.sin(b.rot), lx = dx*c - dz*s, lz = dx*s + dz*c; if (Math.abs(lx) < b.w/2 + 2 && Math.abs(lz) < b.d/2 + 2) return true; }
    for (const a of l.car) if (Math.hypot(x - a.x, z - a.z) < 3) return true; }
  return inRiver(x, z, 2);
}
// Brücke an dieser Stelle? (dann schwimmt man nicht)
function oldDeckAt(x, z){ {
  for (const d of DECKS){ if (Math.abs(x - d.x) > d.len/2 + 16 || Math.abs(z - d.z) > d.len/2 + 16) continue; const dx = x - d.x, dz = z - d.z, c = Math.cos(d.rot), s = Math.sin(d.rot), lx = dx*c - dz*s, lz = dx*s + dz*c; if (Math.abs(lx) < d.len/2 + 0.5 && Math.abs(lz) < (d.w || 14)/2 + 0.5) return true; } } return false; }
// im Wasser? (See oder Fluss, aber nicht auf einer Brücke)
function inWater(x, z){ return mode === 'over' && (inLake(x, z, -1.4) || inRiver(x, z, -1.5)) && !oldDeckAt(x, z); }
buildLakes();
// Flusswasser als sichtbare Oberfläche (über der gemalten Rinne), damit man darin schwimmt statt auf Farbe läuft
(function(){ const rMat = waterFx(new THREE.MeshLambertMaterial({color:0x4a86b4}), 0.7);
  for (const segs of RIVERS){ const pos = [], idx = []; let n = 0;
    for (const s of segs){ const dx = s[2]-s[0], dz = s[3]-s[1], L = Math.hypot(dx, dz) || 1, ux = dx/L, uz = dz/L, nx = -uz*8.4, nz = ux*8.4, e = 4;
      const ax = s[0]-ux*e, az = s[1]-uz*e, bx = s[2]+ux*e, bz = s[3]+uz*e;
      pos.push(ax+nx, 0.07, az+nz, ax-nx, 0.07, az-nz, bx+nx, 0.07, bz+nz, bx-nx, 0.07, bz-nz); idx.push(n, n+2, n+1, n+1, n+2, n+3); n += 4;
      // runde Gelenke an Knicken
      for (let k = 0; k < 10; k++){ const a0 = k/10*Math.PI*2, a1 = (k+1)/10*Math.PI*2; pos.push(s[2], 0.068, s[3], s[2]+Math.cos(a0)*8.4, 0.068, s[3]+Math.sin(a0)*8.4, s[2]+Math.cos(a1)*8.4, 0.068, s[3]+Math.sin(a1)*8.4); idx.push(n, n+2, n+1); n += 3; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, rMat); m.layers.set(1); m.renderOrder = 1; scene.add(m); } })();
// ---------- Aussehen
const mkTex = (draw) => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; draw(cv.getContext('2d')); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
const moss = (g, r, n) => { for (let k = 0; k < n; k++){ g.fillStyle = `rgba(${r() < 0.5 ? 60 : 90},${90 + r()*40},50,${0.15 + r()*0.25})`; g.fillRect(r()*128, r()*128, 2 + r()*8, 6 + r()*30); } };
const altTex = mkTex(g => { let s = 9; const r = () => (s = s*16807 % 2147483647)/2147483647;   // Altbau: hohe Fenster, Gesims, Stuck
  g.fillStyle = '#f2ece0'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ddd4c2'; g.fillRect(0, 0, 128, 8); g.fillRect(0, 64, 128, 8);
  for (const y of [16, 80]) for (const x of [14, 74]){ const broken = r() < 0.3; g.fillStyle = '#d8ceb8'; g.fillRect(x - 5, y - 6, 50, 6); g.fillStyle = broken ? '#16181c' : '#3a4450'; g.fillRect(x, y, 40, 40); if (!broken){ g.fillStyle = '#e8e2d6'; g.fillRect(x + 18, y, 4, 40); g.fillRect(x, y + 14, 40, 3); } g.fillStyle = '#d0c6b0'; g.fillRect(x - 3, y + 40, 46, 4); }
  moss(g, r, 30); });
const platteTex = mkTex(g => { let s = 23; const r = () => (s = s*16807 % 2147483647)/2147483647;   // Plattenbau: Raster aus Platten, kleine Fenster
  g.fillStyle = '#e4e0d8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#c4c0b6'; g.lineWidth = 2; for (let k = 0; k <= 128; k += 32){ g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 128); g.moveTo(0, k); g.lineTo(128, k); g.stroke(); }
  for (let y = 6; y < 128; y += 32) for (let x = 6; x < 128; x += 32){ const b = r() < 0.3; g.fillStyle = b ? '#16181c' : '#3c4652'; g.fillRect(x, y + 4, 20, 14); }
  moss(g, r, 20); });
const glassTex = mkTex(g => { let s = 17; const r = () => (s = s*16807 % 2147483647)/2147483647;
  const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#a8c4d8'); gr.addColorStop(1, '#6a8aa8'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32){ if (r() < 0.22){ g.fillStyle = '#1c242c'; g.fillRect(x + 2, y + 2, 28, 28); } else { g.fillStyle = `rgba(230,245,255,${0.1 + r()*0.2})`; g.beginPath(); g.moveTo(x + 2, y + 30); g.lineTo(x + 30, y + 2); g.lineTo(x + 30, y + 12); g.lineTo(x + 12, y + 30); g.fill(); } }
  g.fillStyle = '#d6dade'; for (let k = 0; k <= 128; k += 32){ g.fillRect(k - 2, 0, 4, 128); g.fillRect(0, k - 2, 128, 4); }
  moss(g, r, 20); });
const brickTex = mkTex(g => { g.fillStyle = '#a8584a'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(60,30,24,0.35)'; for (let y = 0; y < 128; y += 8){ g.fillRect(0, y, 128, 1.5); for (let x = (y/8) % 2 ? 0 : 8; x < 128; x += 16) g.fillRect(x, y, 1.5, 8); }
  g.fillStyle = '#2a2420'; for (const x of [20, 84]){ g.beginPath(); g.moveTo(x, 110); g.lineTo(x, 50); g.arc(x + 12, 50, 12, Math.PI, 0); g.lineTo(x + 24, 110); g.fill(); } });
const houseTex = mkTex(g => { g.fillStyle = '#f0ece4'; g.fillRect(0, 0, 128, 128); for (const x of [16, 78]){ g.fillStyle = '#3c4652'; g.fillRect(x, 30, 34, 40); g.fillStyle = '#f0ece4'; g.fillRect(x + 15, 30, 4, 40); g.fillStyle = '#7a8088'; g.fillRect(x - 4, 26, 6, 48); g.fillRect(x + 32, 26, 6, 48); } });
const winTex = altTex;   // für ältere Teile (Hauptquartier in den Siedlungen)
const decoTex = mkTex(g => { let s = 31; const r = () => (s = s*16807 % 2147483647)/2147483647;   // Kalkstein: schmale Fensterbahnen zwischen Pfeilern, Brüstungen mit Rautenrelief
  g.fillStyle = '#efe6d0'; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(120,104,76,0.35)'; for (let y = 0; y <= 128; y += 16){ g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(128, y + 0.5); g.stroke(); }
  for (const x of [12, 52, 92]){ g.fillStyle = '#d2c6a8'; g.fillRect(x - 3, 0, 30, 128); for (const y of [6, 70]){ g.fillStyle = r() < 0.3 ? '#14181a' : '#3a4a4e'; g.fillRect(x, y, 24, 42); g.fillStyle = '#b9a878'; g.fillRect(x + 11, y, 2, 42); g.fillStyle = '#b59a5c'; g.beginPath(); g.moveTo(x + 12, y + 44); g.lineTo(x + 22, y + 53); g.lineTo(x + 12, y + 62); g.lineTo(x + 2, y + 53); g.fill(); } }
  moss(g, r, 14); });
const OLDM = {};
for (const [k, t] of [['alt', altTex], ['platte', platteTex], ['glass', glassTex], ['brick', brickTex], ['haus', houseTex], ['deco', decoTex]]) OLDM[k] = new THREE.MeshLambertMaterial({map:t, vertexColors:true, side:THREE.DoubleSide});
OLDM.flat = new THREE.MeshLambertMaterial({vertexColors:true, flatShading:true, side:THREE.DoubleSide});
const oldWallM = OLDM.alt, oldGlassM = OLDM.glass, oldFlatM = OLDM.flat;
// Durchsicht: Was zwischen Kamera und Figur liegt, wird ausgespart, damit man sich in den Straßen nie verliert
const OLD_U = {uP:{value:new THREE.Vector3()}, uC:{value:new THREE.Vector3()}, uAb:{value:0}};   // uAb = Abend- und Morgenlicht auf den oberen Stockwerken
for (const m of Object.values(OLDM)) m.onBeforeCompile = sh => {
  sh.uniforms.uP = OLD_U.uP; sh.uniforms.uC = OLD_U.uC; sh.uniforms.uAb = OLD_U.uAb;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform vec3 uP; uniform vec3 uC; uniform float uAb;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.95, 0.88, 1.04), vec3(1.6, 1.12, 0.66), smoothstep(1.0, 9.0, vW.y)), uAb);').replace('void main() {', `void main() {
    { vec3 d = uP - uC; float t = clamp(dot(vW - uC, d)/dot(d, d), 0.0, 1.0); float dist = length(vW - (uC + d*t));
      float r = 4.5 + 2.0*t; if (t < 0.97 && vW.y > uP.y + 0.9){ if (dist < r - 1.2) discard; if (dist < r && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 2.0) < 1.0) discard; } }`);
};
// violetter Somnis-Blütenstaub, der in den Schlafzonen durch die Luft treibt
const RDUST = (() => { const n = 500, p = new Float32Array(n*3); for (let i=0;i<n;i++){ p[i*3+1] = Math.random()*22; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const tx = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const c = cv.getContext('2d'), gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(cv); })();
  const m = new THREE.Points(g, new THREE.PointsMaterial({color:0xb7a4dc, size:0.24, transparent:true, opacity:0, depthWrite:false, map:tx})); m.frustumCulled = false; m.visible = false; scene.add(m); return m; })();
let rdustT = 0;
function oldTick(){ { const h = hourOf(CUT.clock ?? G.clock); OLD_U.uAb.value = Math.max(csm(cseg(h, 16.6, 18.4))*(1 - csm(cseg(h, 19.4, 20.4))), csm(cseg(h, 5.6, 6.4))*(1 - csm(cseg(h, 7.4, 9)))); } OLD_U.uP.value.set(player.pos.x, player.pos.y || 0, player.pos.z); OLD_U.uC.value.copy(camera.position);
  const rz = mode === 'over' && !CUT.on ? redZone(player.pos.x, player.pos.z) : 0; const was = RDUST.visible; RDUST.visible = rz > 0.02; if (!RDUST.visible) return;
  if (!was){ const a = RDUST.geometry.attributes.position.array; for (let i=0;i<a.length;i+=3){ a[i] = player.pos.x + (Math.random() - 0.5)*70; a[i+2] = player.pos.z + (Math.random() - 0.5)*70; } }
  RDUST.material.opacity = Math.min(0.9, rz*1.4); rdustT += 0.016;
  const p = RDUST.geometry.attributes.position, a = p.array, px = player.pos.x, pz = player.pos.z;
  for (let i=0;i<a.length;i+=3){ a[i] += Math.sin(rdustT + i)*0.02 + 0.03; a[i+1] -= 0.012; a[i+2] += Math.cos(rdustT*0.7 + i)*0.02;
    if (a[i+1] < 0) a[i+1] += 22; const dx = a[i] - px, dz = a[i+2] - pz; if (dx > 35) a[i] -= 70; else if (dx < -35) a[i] += 70; if (dz > 35) a[i+2] -= 70; else if (dz < -35) a[i+2] += 70; }
  p.needsUpdate = true; }
// Schilder: Texturen werden einmal je Text gebaut
const boardTex = {};
function boardMat(b){ const key = b.kind + b.l1 + b.l2; if (boardTex[key]) return boardTex[key];
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const g = cv.getContext('2d'), yel = b.kind === 'yellow';
  g.fillStyle = yel ? '#f2c400' : '#1f4fa0'; g.fillRect(0, 0, 512, 256); g.strokeStyle = yel ? '#1a1a1a' : '#ffffff'; g.lineWidth = 10; g.strokeRect(10, 10, 492, 236);
  g.fillStyle = yel ? '#1a1a1a' : '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (b.kind === 'exit'){ g.textAlign = 'left'; g.font = '700 66px Arial, sans-serif'; g.fillText('Ausfahrt', 36, 78, 300); g.font = '700 58px Arial, sans-serif'; g.fillText(b.l1, 36, 178, b.l2 ? 440 : 330);
    if (b.l2){ g.font = '700 46px Arial, sans-serif'; g.textAlign = 'right'; g.fillText(b.l2, 476, 80); } else { g.lineWidth = 24; g.lineCap = 'butt'; g.beginPath(); g.moveTo(392, 206); g.lineTo(452, 96); g.stroke(); g.beginPath(); g.moveTo(474, 52); g.lineTo(482, 128); g.lineTo(412, 90); g.fill(); } }
  else if (!yel){ g.fillStyle = '#ffffff'; g.fillRect(36, 40, 130, 70); g.fillStyle = '#1f4fa0'; g.font = '700 50px Arial, sans-serif'; g.fillText(b.l1, 101, 77); g.fillStyle = '#ffffff'; g.font = '700 54px Arial, sans-serif'; g.fillText(b.l2, 256, 175); }
  else { g.font = '700 88px Arial, sans-serif'; g.fillText(b.l1, 256, 105); g.font = '600 34px Arial, sans-serif'; g.fillText(b.l2, 256, 190); g.strokeStyle = '#c8323a'; g.lineWidth = 14; g.beginPath(); g.moveTo(40, 230); g.lineTo(472, 30); g.stroke(); }
  // Rost und Moos
  for (let k = 0; k < 40; k++){ g.fillStyle = `rgba(${100 + Math.random()*40},${60 + Math.random()*30},30,${Math.random()*0.35})`; g.beginPath(); g.arc(Math.random()*512, Math.random()*256, 3 + Math.random()*14, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return boardTex[key] = new THREE.MeshLambertMaterial({map:t}); }
// Straßenmöbel aus Quadern (0) und Zylindern (1): [x, y, z, Breite, Höhe, Tiefe, Farbe, Zylinder?, Drehung um x]
const PROP_CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
const PROP_PARTS = {
  bike: a => [[-0.5, 0.35, 0, 0.7, 0.04, 0.7, 0x1e1e1e, 1, Math.PI/2], [0.5, 0.35, 0, 0.7, 0.04, 0.7, 0x1e1e1e, 1, Math.PI/2], [0, 0.6, 0, 0.95, 0.06, 0.06, a.c], [-0.18, 0.5, 0, 0.06, 0.32, 0.06, a.c], [-0.22, 0.86, 0, 0.26, 0.06, 0.13, 0x2a2a2a], [0.45, 0.8, 0, 0.06, 0.06, 0.5, 0x5a5a5a]],
  rack: () => [-0.9, 0, 0.9].flatMap(d => [[d, 0.4, -0.35, 0.05, 0.8, 0.05, 0x8a9098], [d, 0.4, 0.35, 0.05, 0.8, 0.05, 0x8a9098], [d, 0.8, 0, 0.05, 0.05, 0.75, 0x8a9098]]),
  bin: () => [[0, 0.45, 0, 0.45, 0.9, 0.45, 0x4a5a4e, 1], [0, 0.92, 0, 0.5, 0.06, 0.5, 0x3a4a3e, 1]],
  post: () => [[0, 0.3, 0, 0.1, 0.6, 0.1, 0x3a3a3a], [0, 0.95, 0, 0.55, 0.75, 0.42, 0xf2c200], [0, 1.36, 0, 0.58, 0.08, 0.45, 0xd8aa00], [0, 1.1, 0.215, 0.32, 0.05, 0.02, 0x2a2a2a], [0, 0.85, 0.215, 0.22, 0.14, 0.02, 0x2a2a2a]],
  tl: () => [[0, 1.6, 0, 0.13, 3.2, 0.13, 0x4a4e54, 1], [0, 3.0, 0.1, 0.34, 1.0, 0.28, 0x22252a], [0, 3.3, 0.25, 0.2, 0.2, 0.04, 0x5a1c1c], [0, 3.0, 0.25, 0.2, 0.2, 0.04, 0x5a4410], [0, 2.7, 0.25, 0.2, 0.2, 0.04, 0x1c4a24], [0, 1.15, 0.1, 0.22, 0.32, 0.12, 0xe8c840]],
  fount: () => [[0, 0.3, 0, 5.2, 0.6, 5.2, 0xb8b2a6, 1], [0, 0.56, 0, 4.6, 0.04, 4.6, 0x4a7a7a, 1], [0, 1.1, 0, 0.6, 1.6, 0.6, 0xa8a296, 1], [0, 1.95, 0, 1.7, 0.22, 1.7, 0xb8b2a6, 1], [0, 2.08, 0, 1.4, 0.04, 1.4, 0x4a7a7a, 1]],
  sand: () => [[0, 0.06, 0, 3.8, 0.12, 3.8, 0xe0cc90], [0, 0.15, 1.95, 4.1, 0.3, 0.2, 0x8a6a40], [0, 0.15, -1.95, 4.1, 0.3, 0.2, 0x8a6a40], [1.95, 0.15, 0, 0.2, 0.3, 3.7, 0x8a6a40], [-1.95, 0.15, 0, 0.2, 0.3, 3.7, 0x8a6a40], [0.8, 0.25, 0.6, 0.26, 0.26, 0.26, 0xd83a3a, 1], [-0.6, 0.2, -0.7, 0.6, 0.2, 0.5, 0xe0cc90, 1]],
  stop: a => [[0, 2.45, 0, 4.2, 0.12, 1.6, 0x6a7076], [0, 2.44, 0.81, 4.24, 0.2, 0.05, 0xe8c420], [-1.1, 2.53, 0.1, 1.3, 0.07, 0.9, 0x5a7a44], [0.7, 2.53, -0.35, 0.8, 0.06, 0.6, 0x6b8a4c], [1.55, 2.52, 0.4, 0.5, 0.05, 0.4, 0x8a6a3a], [-2.9, 1.5, 0.55, 0.32, 0.05, 0.01, 0x2a4a7a], [-2.9, 1.4, 0.55, 0.32, 0.015, 0.01, 0x55585a], [-2.9, 1.34, 0.55, 0.32, 0.015, 0.01, 0x55585a], [-1.5, 1.35, -0.69, 0.75, 1.0, 0.02, 0xd9d2bc], [-1.5, 1.35, -0.675, 0.06, 0.8, 0.02, 0xb8503a], [-1.5, 1.45, -0.675, 0.6, 0.05, 0.02, 0x3a6a9a], [-1.6, 1.15, -0.675, 0.4, 0.05, 0.02, 0x4a8a5a], [-1.95, 1.2, -0.7, 0.09, 2.4, 0.09, 0x5a6066], [1.95, 1.2, -0.7, 0.09, 2.4, 0.09, 0x5a6066], [-1.95, 1.2, 0.6, 0.09, 2.4, 0.09, 0x5a6066], [1.95, 1.2, 0.6, 0.09, 2.4, 0.09, 0x5a6066],
    [-0.98, 1.25, -0.72, 1.8, 1.9, 0.04, 0x9cb4bc], ...(a.v ? [] : [[0.98, 1.25, -0.72, 1.8, 1.9, 0.04, 0x9cb4bc]]), [1.95, 1.25, 0, 0.05, 1.8, 1.0, a.v ? 0xb8703a : 0x46708c], [-0.4, 0.5, -0.4, 2.2, 0.08, 0.42, 0x8a6040], [-1.3, 0.25, -0.4, 0.08, 0.5, 0.36, 0x3a3a3a], [0.5, 0.25, -0.4, 0.08, 0.5, 0.36, 0x3a3a3a],
    [-2.9, 1.4, 0.5, 0.08, 2.8, 0.08, 0x6a7076], [-2.9, 2.65, 0.5, 0.62, 0.62, 0.05, 0xe8c420], [-2.9, 2.65, 0.53, 0.46, 0.46, 0.03, 0x2a7a44], [-2.98, 2.65, 0.55, 0.06, 0.3, 0.02, 0xe8c420], [-2.82, 2.65, 0.55, 0.06, 0.3, 0.02, 0xe8c420], [-2.9, 2.65, 0.55, 0.12, 0.06, 0.02, 0xe8c420], [-2.9, 1.5, 0.53, 0.4, 0.55, 0.03, 0xd8d8d0]],
  phone: () => [[0, 0.06, 0, 1.0, 0.12, 1.0, 0x4a4a4a], [0, 2.3, 0.54, 0.7, 0.13, 0.02, 0x2a2c30], [0.15, 2.44, 0, 0.7, 0.06, 0.6, 0x5a7a44], [0.47, 1.25, 0.95, 0.04, 1.9, 0.85, 0xb8ccd0], [0.47, 0.32, 0.95, 0.06, 0.1, 0.9, 0xe0b818], [0.47, 2.18, 0.95, 0.06, 0.1, 0.9, 0xe0b818], [-0.12, 0.95, -0.2, 0.02, 0.5, 0.02, 0x16181a], [-0.12, 0.66, -0.2, 0.07, 0.2, 0.07, 0x16181a], [0.25, 0.95, -0.3, 0.3, 0.05, 0.25, 0xd9d2bc], [0, 2.3, 0, 1.06, 0.24, 1.06, 0xe0b818], ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([i, j]) => [i*0.45, 1.15, j*0.45, 0.09, 2.2, 0.09, 0xe0b818]), [0, 1.25, -0.44, 0.8, 1.9, 0.03, 0x9cb4bc], [-0.44, 1.25, 0, 0.03, 1.9, 0.8, 0x9cb4bc], [0, 1.35, -0.32, 0.36, 0.5, 0.16, 0x2a2c30], [-0.26, 1.36, -0.25, 0.08, 0.32, 0.1, 0x16181a]],
  col: a => [[0, 1.5, 0, 1.25, 3.0, 1.25, 0xc8c0ac, 1], [0, 0.18, 0, 1.45, 0.36, 1.45, 0x6a6a64, 1], [0, 3.08, 0, 1.55, 0.18, 1.55, 0x4f6a5a, 1], [0, 3.3, 0, 0.8, 0.3, 0.8, 0x4f6a5a, 1], [0, 1.7, 0.6, 0.72, 1.1, 0.1, a.c], [0.6, 1.4, 0, 0.1, 0.9, 0.66, 0x9a8a5a], [-0.6, 1.8, 0.05, 0.1, 1.0, 0.7, 0x5a7a8a], [0, 1.4, -0.6, 0.7, 0.9, 0.1, 0xa85a4a]],
  skip: a => [[0, 0.62, 0, 2.4, 1.0, 1.4, a.c], [0, 0.14, 0, 1.9, 0.12, 1.2, 0x2a2a2a], [0, 1.15, 0, 2.55, 0.1, 1.55, 0x3a3e40], [-0.6, 1.24, 0.1, 0.6, 0.3, 0.6, 0x5a4a3a], [0.35, 1.28, -0.15, 0.8, 0.36, 0.55, 0x2c2e32], [0.85, 1.2, 0.3, 0.4, 0.25, 0.4, 0x8a8478]],
  tonne: a => [0x3a3e42, 0x7a5a30, 0x2f5a8a, 0xd0b030].flatMap((c, i) => a.v >> i & 1 ? [[(i - 1.5)*0.68, 0.5, 0, 0.54, 0.95, 0.6, 0x33373a], [(i - 1.5)*0.68, 1.01, 0.02, 0.58, 0.09, 0.68, c], [(i - 1.5)*0.68, 0.1, -0.28, 0.5, 0.2, 0.1, 0x1c1c1c]] : []),
  kasten: () => [[0, 0.65, 0, 1.1, 1.2, 0.4, 0x8a9088], [0, 1.28, 0, 1.18, 0.07, 0.48, 0x70766e], [0, 0.65, 0.205, 0.02, 1.1, 0.02, 0x4a4e4a], [0.25, 0.85, 0.207, 0.3, 0.26, 0.015, 0xc85a8a]],
  kuebel: () => [[0, 0.3, 0, 1.3, 0.6, 1.3, 0xa8a49a], [0, 0.61, 0, 1.12, 0.05, 1.12, 0x4a3a2a], [0, 0.95, 0, 0.9, 0.7, 0.9, 0x4f7a3a, 0, 0.5], [0.3, 0.8, 0.3, 0.5, 0.5, 0.5, 0x6a9440, 0, 0.8], [-0.35, 0.78, -0.2, 0.45, 0.45, 0.45, 0x3f6a32, 0, 0.3]],
  schutt: a => [[0, 0.16, 0, 1.0, 0.34, 0.8, 0x9a948a, 0, 0.3], [0.8, 0.12, 0.3, 0.6, 0.26, 0.5, 0x8a847a, 0, -0.4], [-0.6, 0.1, 0.5, 0.5, 0.2, 0.6, 0xa8a298, 0, 0.5], [0.2, 0.3, -0.3, 1.5, 0.07, 0.07, 0x7a4a30, 0, 0.6], [-0.4, 0.08, -0.6, 0.4, 0.16, 0.3, a.c]],
  kegel: () => [[0, 0.03, 0, 0.44, 0.05, 0.44, 0x2a2a2a], [0, 0.2, 0, 0.3, 0.3, 0.3, 0xe0602a, 1], [0, 0.42, 0, 0.21, 0.15, 0.21, 0xece8e0, 1], [0, 0.58, 0, 0.13, 0.18, 0.13, 0xe0602a, 1]],
  zapf: () => [[0, 4.4, 0, 11, 0.5, 7, 0xe8e4d8], [0, 4.4, 3.52, 11.05, 0.42, 0.06, 0xc83a3a], [0, 4.4, -3.52, 11.05, 0.42, 0.06, 0xc83a3a], ...[-3.6, 3.6].flatMap(x => [[x, 2.1, 0, 0.35, 4.2, 0.35, 0xb8bcc0], [x, 0.1, 0, 1.4, 0.2, 3.4, 0x9a968c], [x, 0.95, 1, 0.7, 1.5, 0.5, 0xd8d4c8], [x, 1.35, 1.26, 0.5, 0.4, 0.03, 0x22282c], [x, 0.95, -1, 0.7, 1.5, 0.5, 0xd8d4c8], [x, 1.8, 1, 0.74, 0.22, 0.54, 0xc83a3a], [x, 1.8, -1, 0.74, 0.22, 0.54, 0xc83a3a]])],
  tor: () => [[-2.6, 1.05, 0, 0.1, 2.1, 0.1, 0xe8e8e4], [2.6, 1.05, 0, 0.1, 2.1, 0.1, 0xe8e8e4], [0, 2.1, 0, 5.3, 0.1, 0.1, 0xe8e8e4], [-2.6, 0.9, -0.8, 0.05, 0.05, 1.7, 0xa8a8a4], [2.6, 0.9, -0.8, 0.05, 0.05, 1.7, 0xa8a8a4], [0, 0.05, -1.5, 5.2, 0.06, 0.06, 0xa8a8a4]],
  stand: a => [[0, 0.5, 0, 3, 0.9, 1.3, 0x8a6a44], [0, 0.98, 0, 3.2, 0.07, 1.5, 0xa88452], ...[[-1.5, -0.8], [1.5, -0.8], [-1.5, 0.8], [1.5, 0.8]].map(([x, z]) => [x, 1.25, z, 0.08, 2.5, 0.08, 0x6a5034]), ...[-1.2, -0.6, 0, 0.6, 1.2].map((x, i) => [x, 2.55, 0, 0.6, 0.09, 2.2, i % 2 ? 0xe0dac8 : a.c]), [-0.8, 1.12, 0.1, 0.6, 0.22, 0.5, 0x6a4a2a], [0.5, 1.1, -0.1, 0.7, 0.18, 0.6, 0x5a6a3a]],
  blume: a => { const r = carRng(a.x, a.z), P = []; for (let k = 0; k < a.n; k++){ const g = r(0, 6.28), d = Math.sqrt(r())*a.R, x = Math.cos(g)*d, z = Math.sin(g)*d, h = r(0.35, 0.85), c = [0x9b8ab8, 0xa997c8, 0x8674a8][Math.floor(r(0, 3))]; P.push([x, h/2, z, 0.05, h, 0.05, 0x4d6b4a], [x + 0.1, h*0.35, z, 0.26, 0.04, 0.12, 0x5f8053, 0, 0.4], [x, h, z, 0.34, 0.07, 0.13, c, 0, 0.35], [x, h, z, 0.13, 0.07, 0.34, c, 0, -0.35], [x, h + 0.05, z, 0.1, 0.1, 0.1, 0xe4dcc0]); } return P; },   // Schlafblumen: wachsen nur, wo Somnis ist
  glashaus: () => { const F = 0x9aa79a, P = [[0, 0.25, 0, 9.4, 0.5, 6.4, 0x8a8576], [0, 0.52, 0, 8.8, 0.06, 5.8, 0x4c4638]]; for (let i = 0; i <= 4; i++){ const x = -4.5 + i*2.25; for (const s of [-1, 1]){ P.push([x, 1.8, s*3, 0.12, 2.7, 0.12, F]); if (i % 3 !== 1 || s > 0) P.push([x, 3.75, s*1.5, 0.1, 0.1, 3.45, F, 0, s*0.45]); } if (i < 4) for (const s of [-1, 1]) if ((i + (s > 0)) % 3) P.push([x + 1.12, 1.75, s*3, 2.1, 2.2, 0.03, 0xa9c0ba]); }
    P.push([0, 4.45, 0, 9.2, 0.14, 0.14, F], [0, 3.12, 3, 9.1, 0.12, 0.12, F], [0, 3.12, -3, 9.1, 0.12, 0.12, F]); for (const x of [-4.5, 4.5]) P.push([x, 3.12, 0, 0.12, 0.12, 6, F]); for (const [x, z] of [[-3, -1.4], [0, -1.4], [3, -1.4], [-3, 1.4], [3, 1.4]]) P.push([x, 0.75, z, 2, 0.4, 1, 0x7a5c3e], [x, 1.15, z, 1.7, 0.6, 0.8, 0x4f7550, 0, 0.2]); return P; },
  bench: () => [[0, 0.45, 0, 1.8, 0.08, 0.5, 0x8a6040], [0, 0.78, -0.22, 1.8, 0.38, 0.06, 0x8a6040], [-0.75, 0.22, 0, 0.08, 0.45, 0.45, 0x3a3a3a], [0.75, 0.22, 0, 0.08, 0.45, 0.45, 0x3a3a3a]]
};
const PROP_OB = {blume:0, glashaus:[4.7, 3.2], zapf:0, tor:0, stand:[1.6, 0.75], stop:[2.1, 0.8], phone:[0.55, 0.55], col:0.75, skip:[1.25, 0.75], tonne:[1.3, 0.35], kasten:[0.6, 0.25], kuebel:0.75, schutt:0, kegel:0, bike:0, rack:[1.2, 0.45], bin:0.3, post:0.4, tl:0.2, fount:2.7, sand:0, bench:[0.95, 0.3]};
const OLDV = {pole:new THREE.CylinderGeometry(0.08, 0.12, 6, 6), bar:new THREE.BoxGeometry(2.2, 0.14, 0.3),
  cube:new THREE.BoxGeometry(1, 1, 1), leaf:new THREE.IcosahedronGeometry(1, 0),
  pyl:new THREE.BoxGeometry(1.6, 10, 1.6), beam:new THREE.BoxGeometry(26, 1.2, 3.6), rail:new THREE.BoxGeometry(26, 0.3, 0.5), sign:new THREE.BoxGeometry(7, 4, 0.3), screen:new THREE.BoxGeometry(6.4, 3.4, 0.34),
  board:new THREE.PlaneGeometry(6, 3), sphere:new THREE.SphereGeometry(1, 16, 12), fence:new THREE.PlaneGeometry(1, 1.3)};
const veinM = new THREE.MeshBasicMaterial({color:0xa98fd8}), lightM = new THREE.MeshLambertMaterial({color:0x878c85});   // kein Strom: stumpfe, verstaubte Leuchte
const AW_HALF = 12;
const bakePostM = new THREE.MeshLambertMaterial({color:0x2e3034});
const bakeLightM = new THREE.MeshLambertMaterial({color:0x8a6420});   // Baulampen: seit 80 Jahren ohne Strom
const deadEndM = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');   // Sackgasse (blau, weißes T mit rotem Balken)
  g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#1f5aa8'; g.fillRect(3, 3, 58, 58); g.fillStyle = '#fff'; g.fillRect(27, 20, 10, 36); g.fillStyle = '#d0302a'; g.fillRect(14, 10, 36, 10);
  const t = new THREE.CanvasTexture(cv); return new THREE.MeshLambertMaterial({map:t}); })();
const bakeM = (() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 16; const g = cv.getContext('2d'); g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#d0302a'; for (let x = -16; x < 64; x += 16){ g.beginPath(); g.moveTo(x, 16); g.lineTo(x + 8, 0); g.lineTo(x + 16, 0); g.lineTo(x + 8, 16); g.fill(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1); return new THREE.MeshLambertMaterial({map:t}); })();
function oldChunk(c, x0, z0){
  const l = OLDB.get(Math.floor((x0 + 1 + HALF)/CH)*1000 + Math.floor((z0 + 1 + HALF)/CH)); if (!l) return;
  const A = {}, set = k => A[k] = A[k] || [[], [], [], []], col = new THREE.Color(), mossC = new THREE.Color(0x4f7a3a);
  const quad = (k, Av, Bv, Cv, Dv, n, uv, cA, cB) => { const [p, nn, u, cl] = set(k);
    for (const [v, t, cc] of [[Av, uv && uv[0], cA], [Bv, uv && uv[1], cA], [Cv, uv && uv[2], cB], [Av, uv && uv[0], cA], [Cv, uv && uv[2], cB], [Dv, uv && uv[3], cB]]){ p.push(v[0], v[1], v[2]); nn.push(n[0], n[1], n[2]); u.push(t ? t[0] : 0, t ? t[1] : 0); cl.push(cc.r, cc.g, cc.b); } };
  const roofC = tint => col.copy(tint).multiplyScalar(0.55).lerp(mossC, 0.35).clone();
  const prism = (k, x, z, w, d, y0, y1, rot, tint, sides, mossH, tile = 4, vt = 3.2) => {
    const c0 = Math.cos(rot), s0 = Math.sin(rot), Wp = (u, v, y) => [x + u*c0 + v*s0, y, z - u*s0 + v*c0];
    const pts = sides === 4 ? [[-w/2, -d/2], [w/2, -d/2], [w/2, d/2], [-w/2, d/2]] : Array.from({length:sides}, (_, q) => [Math.cos(q/sides*Math.PI*2)*w/2, Math.sin(q/sides*Math.PI*2)*d/2]);
    let along = 0;
    for (let q = 0; q < pts.length; q++){ const [u1, v1] = pts[q], [u2, v2] = pts[(q + 1) % pts.length], L = Math.hypot(u2 - u1, v2 - v1), nx = (v2 - v1)/L, nz = -(u2 - u1)/L, n = [nx*c0 + nz*s0, 0, -nx*s0 + nz*c0];
      const bands = mossH > y0 ? [[y0, Math.min(y1, mossH), true], [Math.min(y1, mossH), y1, false]] : [[y0, y1, false]];
      for (const [ya, yb, m] of bands){ if (yb - ya < 0.01) continue; const ca = m ? col.copy(tint).lerp(mossC, 0.6).clone() : tint;
        quad(k, Wp(u1, v1, ya), Wp(u2, v2, ya), Wp(u2, v2, yb), Wp(u1, v1, yb), n, [[along/tile, ya/vt], [(along + L)/tile, ya/vt], [(along + L)/tile, yb/vt], [along/tile, yb/vt]], ca, tint); }
      along += L; }
    const tc = roofC(tint); for (let q = 1; q < pts.length - 1; q++) quad('flat', Wp(...pts[0], y1), Wp(...pts[q + 1], y1), Wp(...pts[q + 1], y1), Wp(...pts[q], y1), [0, 1, 0], null, tc, tc);
  };
  const gable = (b, y0, rh, rc) => { const c0 = Math.cos(b.rot), s0 = Math.sin(b.rot), Wp = (u, v, y) => [b.x + u*c0 + v*s0, y, b.z - u*s0 + v*c0], ridge = y0 + rh, tint = new THREE.Color(b.c);
    for (const sd of [-1, 1]) quad('flat', Wp(-b.w/2 - 0.3, sd*(b.d/2 + 0.4), y0 - 0.2), Wp(b.w/2 + 0.3, sd*(b.d/2 + 0.4), y0 - 0.2), Wp(b.w/2 + 0.3, 0, ridge), Wp(-b.w/2 - 0.3, 0, ridge), [sd*0.7*s0, 0.7, sd*0.7*c0], null, rc, rc);
    for (const su of [-1, 1]) quad('flat', Wp(su*b.w/2, -b.d/2, y0), Wp(su*b.w/2, b.d/2, y0), Wp(su*b.w/2, 0, ridge), Wp(su*b.w/2, 0, ridge), [su*c0, 0, -su*s0], null, tint, tint); };
  let rs = 1; const rr = (a = 0, b = 1) => a + (b - a)*((rs = (rs*16807) % 2147483647)/2147483647);
  const vines = [], leaves = [], boxes = [];
  // Einzelheiten am Haus: Türen, Läden, Balkone, Dächer, Schornsteine … (eigener Zufall je Haus)
  const houseDeco = (b, top, tw, td) => { const r = carRng(b.x*1.7 + 3, b.z*1.3 + 5), c0 = Math.cos(b.rot), s0 = Math.sin(b.rot), Wp = (u, v, y) => [b.x + u*c0 + v*s0, y, b.z - u*s0 + v*c0], hx = h => new THREE.Color(h), rnd = a => a[Math.floor(r(0, a.length))];
    const face = (pts, n, cl) => quad('flat', ...pts.map(p => Wp(...p)), [n[0]*c0 + n[2]*s0, n[1], -n[0]*s0 + n[2]*c0], null, cl, cl);
    const bx = (u, y, v, sx, sy, sz, h) => { const cl = hx(h), a = u - sx/2, e = u + sx/2, l0 = y - sy/2, l1 = y + sy/2, f = v - sz/2, g = v + sz/2;
      face([[a, g, l0], [e, g, l0], [e, g, l1], [a, g, l1]], [0, 0, 1], cl); face([[e, f, l0], [a, f, l0], [a, f, l1], [e, f, l1]], [0, 0, -1], cl); face([[e, g, l0], [e, f, l0], [e, f, l1], [e, g, l1]], [1, 0, 0], cl); face([[a, f, l0], [a, g, l0], [a, g, l1], [a, f, l1]], [-1, 0, 0], cl); face([[a, g, l1], [e, g, l1], [e, f, l1], [a, f, l1]], [0, 1, 0], cl); };
    // Vorderseite: F(entlang, Abstand vor der Wand) → Hauskoordinaten
    const fr = b.fr || [0, 1], vert = fr[0] === 0, len = vert ? b.w : b.d, F = (t, o) => vert ? [t, fr[1]*(b.d/2 + o)] : [fr[0]*(b.w/2 + o), t], fb = (t, y, o, st, sy, so, h) => { if (b.tor && y - sy/2 < b.tor.h - 0.05 && Math.abs(t - b.tor.t) < (st + b.tor.b)/2) return; const [u, v] = F(t, o); vert ? bx(u, y, v, st, sy, so, h) : bx(u, y, v, so, sy, st, h); };
    const roofTop = (n, y) => { for (let k = 0; k < n; k++){ const v = r(), u = r(-0.36, 0.36)*tw, w2 = r(-0.36, 0.36)*td; if (v < 0.4){ bx(u, y + 0.5, w2, 1.6, 1, 1.2, 0x9aa0a4); bx(u, y + 1.03, w2, 1.1, 0.08, 0.8, 0x3a3e42); } else if (v < 0.7) bx(u, y + 0.45, w2, 0.35, 0.9, 0.35, 0xb0b4b6); else { bx(u, y + 1.2, w2, 0.08, 2.4, 0.08, 0x7a7e84); for (const q2 of [1.5, 1.9, 2.3]) bx(u, y + q2, w2, 0.9 - (q2 - 1.5)*0.5, 0.05, 0.05, 0x7a7e84); } } };
    if (b.kind === 'haus'){ const dt = r(-0.2, 0.2)*len; fb(dt, 1.05, 0.04, 1.0, 2.1, 0.1, rnd([0x6a3a2a, 0x3a5a4a, 0x2f4a6a, 0x8a8478])); fb(dt, 0.1, 0.6, 1.6, 0.2, 1.2, 0xa8a49a); fb(dt, 2.45, 0.55, 1.9, 0.1, 1.1, b.roof); for (const q2 of [-0.85, 0.85]) fb(dt + q2, 1.25, 1.0, 0.09, 2.4, 0.09, 0xd8d4c8);
      const cu = r(-0.3, 0.3)*b.w; bx(cu, top + 1.9, b.d*0.16, 0.6, 1.9, 0.6, 0x8a4a3a); bx(cu, top + 2.9, b.d*0.16, 0.75, 0.12, 0.75, 0x5a5a58);
      if (r() < 0.35) fb(dt + (dt > 0 ? -1 : 1)*2.4, 0.55, 0.35, 1.5, 0.5, 0.4, 0x7a5a3c); return; }
    if (b.round){ if (!b.broken) roofTop(3, top); return; }
    const alt = b.kind === 'alt', fl = alt ? 3.6 : 3.2, nF = Math.floor(top/fl);
    if (alt){
      const dc = hx(b.c).lerp(hx(0x8a8474), 0.45).getHex(); fb(0, fl + 0.05, 0.1, len + 0.2, 0.28, 0.24, dc);   // Gurtgesims über dem Erdgeschoss
      const n = Math.max(1, Math.floor(len/6.5)), dr0 = Math.floor(r(0, n));
      for (let k = 0; k < n; k++){ const t = (k + 0.5)/n*len - len/2; if (k === dr0){ fb(t, 1.35, 0.06, 1.7, 2.7, 0.14, rnd([0x5a3a26, 0x2f4438, 0x40302a])); fb(t, 2.95, 0.12, 2.3, 0.35, 0.3, dc); fb(t, 0.1, 0.4, 2.1, 0.2, 0.8, 0x9a968c); continue; }
        if (r() < 0.62){ const c2 = rnd([0x8a3a32, 0x2f5a4c, 0x34567a, 0xb0823a, 0x5a4a6a]); fb(t, 1.35, 0.05, 4.4, 2.1, 0.12, r() < 0.4 ? 0x15181b : 0x4c626c); fb(t, 0.2, 0.08, 4.6, 0.4, 0.18, 0x5a4a3c); fb(t, 2.75, 0.12, 4.7, 0.5, 0.22, c2);   // Laden mit Schaufenster und Schild
          if (r() < 0.6 && !(b.tor && Math.abs(t - b.tor.t) < 4)){ const [a1, a2] = [t - 2.2, t + 2.2], cl = hx(c2).lerp(hx(0xd8d0bc), 0.3), wht = hx(0xd8d2c2), m = 6; for (let q2 = 0; q2 < m; q2++){ if (r() < 0.12) continue; const x1 = a1 + (a2 - a1)*q2/m, x2 = a1 + (a2 - a1)*(q2 + 1)/m, [p1, p2, p3, p4] = [F(x1, 0.1), F(x2, 0.1), F(x2, 1.35), F(x1, 1.35)]; face([[p1[0], p1[1], 2.55], [p2[0], p2[1], 2.55], [p3[0], p3[1], 2.05], [p4[0], p4[1], 2.05]], [fr[0]*0.3, 0.95, fr[1]*0.3], q2 % 2 ? cl : wht); } } } }   // zerrissene Markise
      for (let k = 0; k < n; k++) if (r() < 0.4){ const t = (k + 0.5)/n*len - len/2; for (let f = 1; f < nF; f++){ if (r() < 0.25) continue; const y = f*fl + 0.35; fb(t, y, 0.6, 2.8, 0.18, 1.2, 0xb8b0a0); fb(t, y + 0.95, 1.15, 2.8, 0.07, 0.07, 0x34383c); for (let q2 = -3; q2 <= 3; q2++) fb(t + q2*0.45, y + 0.5, 1.15, 0.05, 0.9, 0.05, 0x34383c); if (r() < 0.4) fb(t, y + 0.3, 1.32, 2.2, 0.35, 0.28, 0x4f7a3a); } }
      if (b.flach){ for (const q2 of [-1, 1]){ bx(0, top + 0.35, q2*(td/2 - 0.12), tw, 0.7, 0.24, dc); bx(q2*(tw/2 - 0.12), top + 0.35, 0, 0.24, 0.7, td, dc); } bx(tw*0.32, top + 1.1, -td*0.18, 2.2, 2.2, 2.0, 0xa89c88); roofTop(3, top); }
      else if (!b.broken){ const rc = hx(rnd([0x8a4a3a, 0x7a4234, 0x5a5e66, 0x6a4a3a])).lerp(mossC, r(0.05, 0.3)), e = 0.5, hh = 3.2, i2 = 2.6, a = b.w/2 + e, g = b.d/2 + e, a2 = b.w/2 - i2, g2 = b.d/2 - i2, y1 = top, y2 = top + hh;   // schräges Dach statt flacher Kiste
        face([[-a, g, y1], [a, g, y1], [a2, g2, y2], [-a2, g2, y2]], [0, 0.7, 0.7], rc); face([[a, -g, y1], [-a, -g, y1], [-a2, -g2, y2], [a2, -g2, y2]], [0, 0.7, -0.7], rc); face([[a, g, y1], [a, -g, y1], [a2, -g2, y2], [a2, g2, y2]], [0.7, 0.7, 0], rc); face([[-a, -g, y1], [-a, g, y1], [-a2, g2, y2], [-a2, -g2, y2]], [-0.7, 0.7, 0], rc); face([[-a2, g2, y2], [a2, g2, y2], [a2, -g2, y2], [-a2, -g2, y2]], [0, 1, 0], rc.clone().multiplyScalar(0.8));
        for (let k = 0; k < n; k++){ const t = (k + 0.5)/n*len - len/2; if (Math.abs(t) > len/2 - 3) continue; fb(t, top + 1.4, -1.0, 1.7, 1.7, 1.6, dc); fb(t, top + 1.4, -0.17, 1.1, 1.1, 0.08, 0x36424c); fb(t, top + 2.32, -0.95, 2.0, 0.16, 1.9, 0x4a4a4e); }   // Gauben
        for (let k = 0; k < 2; k++){ const u = r(-0.35, 0.35)*b.w, v = r(-0.2, 0.2)*b.d; bx(u, top + hh + 0.5, v, 1.4, 1.6, 0.6, 0x8a5040); bx(u, top + hh + 1.35, v, 1.55, 0.12, 0.75, 0x55524e); } }
    } else if (b.kind === 'platte'){
      const n = Math.max(2, Math.floor(len/7)), st = b.stripe || 0x6a9a7a;
      if (b.hall){ fb(0, top - 0.7, 0.06, len + 0.1, 1.2, 0.16, st); fb(0, 1.5, 0.05, Math.min(5, len*0.4), 2.8, 0.14, 0x2a343a); fb(0, 3.1, 0.9, Math.min(7, len*0.5), 0.16, 1.8, 0xc8c4b8); for (const q2 of [-0.34, 0.34]) fb(q2*len, 1.5, 0.05, len*0.22, 2.0, 0.12, 0x4c626c); roofTop(3, top); return; }
      for (let k = 0; k < n; k++){ const t = (k + 0.5)/n*len - len/2; if (k % 2 === 0){ fb(t, 1.2, 0.05, 1.6, 2.4, 0.12, 0x3c464e); fb(t, 2.65, 0.8, 2.8, 0.16, 1.6, 0x9a9890); fb(t, 0.1, 0.6, 2.6, 0.2, 1.2, 0xa8a69e); for (let f = 1; f < nF; f++) fb(t, f*fl + 1.5, 0.05, 1.3, 1.2, 0.1, 0x3c4652); fb(t, top/2 + 1.4, 0.03, 1.9, top - 2.9, 0.05, st); }
        else for (let f = 1; f < nF; f++){ const y = f*fl; fb(t, y + 0.1, 0.65, 3.4, 0.16, 1.3, 0xb8b6ae); if (r() > 0.12) fb(t, y + 0.6, 1.26, 3.4, 0.9, 0.09, st); if (r() < 0.14) fb(t + r(-0.9, 0.9), y + 1.7, 0.95, 0.7, 0.7, 0.12, 0xd4d4d0); if (r() < 0.2) fb(t, y + 1.12, 1.26, 2.8, 0.25, 0.3, 0x4f7a3a); } }   // Balkone mit farbiger Brüstung, Schüsseln, Bewuchs
      if (!b.broken){ for (const q2 of [-1, 1]){ bx(0, top + 0.3, q2*(td/2 - 0.12), tw, 0.6, 0.24, 0xa8a69e); bx(q2*(tw/2 - 0.12), top + 0.3, 0, 0.24, 0.6, td, 0xa8a69e); } bx(0, top + 1.2, 0, 3, 2.4, 3, 0xbcbab2); roofTop(5, top); }
    } else if (b.kind === 'future'){
      fb(0, 1.8, 0.1, Math.min(6, len*0.4), 3.6, 0.2, 0x22303a); fb(0, 3.9, 1.3, Math.min(8, len*0.5), 0.25, 2.8, 0xd4d8dc); for (const q2 of [-1, 1]) fb(q2*Math.min(3.6, len*0.22), 1.9, 2.4, 0.22, 3.8, 0.22, 0xb0b6bc);
      if (!b.broken) roofTop(4, top); } };
  for (const b of l.b){
    rs = b.seed || 7; const tint = new THREE.Color(b.c), sides = b.round ? 16 : 4, c0 = Math.cos(b.rot), s0 = Math.sin(b.rot);
    if (b.kind === 'bridge'){ prism('glass', b.x, b.z, b.w, b.d, b.y0, b.y0 + b.h, b.rot, tint, 4, 0); continue; }
    if (b.kind === 'haus'){ prism('haus', b.x, b.z, b.w, b.d, 0, b.h, b.rot, tint, 4, 1.0, 6, b.h); gable(b, b.h, 2.4, new THREE.Color(b.roof).lerp(mossC, rr(0.1, 0.4))); houseDeco(b, b.h, b.w, b.d); continue; }
    if (b.kind === 'church'){ prism('brick', b.x, b.z, b.w, b.d, 0, b.h, b.rot, new THREE.Color(0xffffff), 4, 2, 8, b.h); gable(b, b.h, 6, new THREE.Color(0x4a6a5a));   // Kirchenschiff + Turm
      const tx = b.x + (b.d/2 + 3)*s0, tz = b.z + (b.d/2 + 3)*c0; prism('brick', tx, tz, 7, 7, 0, 34, b.rot, new THREE.Color(0xffffff), 4, 3, 8, 12);
      boxes.push([tx, 40, tz, 0.2, 12, 0.2, b.rot, 0x4a6a5a]); for (let k = 0; k < 4; k++) boxes.push([tx, 34 + k*2.4, tz, 6 - k*1.4, 2.4, 6 - k*1.4, b.rot + 0.785, 0x4a6a5a]); continue; }
    if (b.kind === 'tower'){   // Fernsehturm: Schaft, Kugel, Antenne
      prism('platte', b.x, b.z, 7, 7, 0, 58, 0, new THREE.Color(0xe0e0dc), 16, 4, 6, 8); boxes.push([b.x, 61, b.z, 6.5, 6.5, 6.5, 0, 0x8a9aa8, true]); prism('platte', b.x, b.z, 2.4, 2.4, 61, 80, 0, new THREE.Color(0xe8e8e8), 8, 0, 4, 8);
      for (let k = 0; k < 4; k++) boxes.push([b.x, 68 + k*3, b.z, 0.6, 3, 0.6, 0, k % 2 ? 0xffffff : 0xd04a3a]); continue; }
    const mat = b.kind === 'future' ? 'glass' : b.kind === 'platte' ? 'platte' : 'alt', tile = b.kind === 'alt' ? 5 : 4, vt = b.kind === 'alt' ? 3.6 : 3.2;
    const HH = {box:(u, y, v, w, h, d, f) => { const cl = new THREE.Color(f), P = (a, e, g) => [b.x + (u + a*w/2)*c0 + (v + g*d/2)*s0, y + e*h/2, b.z - (u + a*w/2)*s0 + (v + g*d/2)*c0], N = (a, g) => [a*c0 + g*s0, 0, -a*s0 + g*c0];   // aus dem Material der Wände, damit auch das vor der Figur durchsichtig wird
        quad('flat', P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), N(0, 1), null, cl, cl); quad('flat', P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), N(0, -1), null, cl, cl); quad('flat', P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), N(1, 0), null, cl, cl); quad('flat', P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), N(-1, 0), null, cl, cl); quad('flat', P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), [0, 1, 0], null, cl, cl); }, rund:(u, v, r, y0, y1, f) => prism('flat', b.x + u*c0 + v*s0, b.z - u*s0 + v*c0, r*2, r*2, y0, y1, b.rot, new THREE.Color(f), 12, 0), blatt:(u, y, v, s) => leaves.push([b.x + u*c0 + v*s0, y, b.z - u*s0 + v*c0, s])};
    if (b.plan){ for (const p of b.plan) prism(b.deco ? 'deco' : mat, b.x + p.u*c0 + p.v*s0, b.z - p.u*s0 + p.v*c0, p.w, p.d, p.y0, p.y1, b.rot, tint, 4, p.y0 ? 0 : Math.min(p.y1, 1.5 + b.vine*4), 4, b.deco ? 4 : 3.2); bauDeko(b, HH, carRng(b.x + 5, b.z + 9)); continue; }
    let y = 0, w = b.w, d = b.d, tw = w, td = d; const top = b.broken ? b.h*rr(0.6, 0.88) : b.h, n = b.steps;
    if (b.tor){ y = b.tor.h; for (const p of b.torTeile) prism(mat, b.x + p.u*c0 + p.v*s0, b.z - p.u*s0 + p.v*c0, p.w, p.d, 0, y, b.rot, tint, 4, Math.min(y, 1.5 + b.vine*6), tile, vt);   // Durchfahrt: Decke und Torbogen
      const A = bauAchse(b), q = bauTeil(b, b.tor.t - b.tor.b/2, b.tor.t + b.tor.b/2, -A.tief/2, A.tief/2, 0, 0); HH.box(q.u, y - 0.06, q.v, q.w, 0.12, q.d, 0x6a6458); for (const sq of [-1, 1]){ const [t0, D] = [b.tor.t, sq*(A.tief/2 + 0.08)], bo = (t, y2, st, sy) => { const [u, v] = A.vert ? [t, D] : [D, t]; HH.box(u, y2, v, A.vert ? st : 0.3, sy, A.vert ? 0.3 : st, 0xb4a88e); }; for (const s2 of [-1, 1]){ bo(t0 + s2*(b.tor.b/2 + 0.14), y/2, 0.4, y); bo(t0 + s2*(b.tor.b/2 - 0.3), y - 0.3, 0.7, 0.4); } bo(t0, y + 0.12, b.tor.b + 0.9, 0.36); } }
    for (let s = 0; s < n; s++){ const y1 = s === n - 1 ? top : y + (top - y)*rr(0.35, 0.6); prism(mat, b.x, b.z, w, d, y, y1, b.rot, tint, sides, s === 0 && !b.tor ? Math.min(y1, 1.5 + b.vine*6) : 0, b.round ? 5 : tile, vt);
      if (s < n - 1) boxes.push([b.x, y1 + 0.2, b.z, w + 0.6, 0.4, d + 0.6, b.rot, 0x8a9098]); y = y1; tw = w; td = d; w *= rr(0.7, 0.85); d *= rr(0.7, 0.85); }
    houseDeco(b, top, tw, td); if (b.wt) bauWassertank(b, top, HH);
    if (b.broken){ for (let k = 0; k < 3; k++){ const fw = w*rr(0.3, 0.6), fd = d*rr(0.3, 0.6), u = rr(-1, 1)*(w - fw)/2, v = rr(-1, 1)*(d - fd)/2, t2 = top + (b.h - top)*rr(0.2, 0.9); prism(mat, b.x + u*c0 + v*s0, b.z - u*s0 + v*c0, fw, fd, top, t2, b.rot, tint, b.round ? 6 : 4, 0); }
      for (let k = 0; k < 5; k++) leaves.push([b.x + rr(-1, 1)*w*0.3, top + 0.4, b.z + rr(-1, 1)*d*0.3, rr(0.8, 1.8)]); }
    else if (b.kind === 'future') boxes.push([b.x, top + 1.2, b.z, 0.25, 2.4, 0.25, b.rot, 0x8a9098]);
    const nv = Math.floor(b.vine*(b.kind === 'future' ? 6 : 4));
    for (let k = 0; k < nv; k++){ const side = Math.floor(rr(0, 4)), along = rr(-0.45, 0.45), hh = rr(3, Math.min(top, 18)); let u, v;
      if (side === 0){ u = along*b.w; v = -b.d/2 - 0.15; } else if (side === 1){ u = along*b.w; v = b.d/2 + 0.15; } else if (side === 2){ u = -b.w/2 - 0.15; v = along*b.d; } else { u = b.w/2 + 0.15; v = along*b.d; }
      if (b.round){ const a = rr(0, 6.28); u = Math.cos(a)*b.w/2; v = Math.sin(a)*b.d/2; }
      if (b.tor){ const A = bauAchse(b), t = A.vert ? u : v; if (Math.abs(t - b.tor.t) < 3.4) continue; }
      vines.push([b.x + u*c0 + v*s0, hh/2, b.z - u*s0 + v*c0, side < 2 ? rr(0.8, 2.4) : 0.3, hh, side < 2 ? 0.3 : rr(0.8, 2.4), b.rot]); }
  }
  const group = c.group;
  for (const k in A){ const [p, n, u, cl] = A[k]; if (!p.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.computeBoundingSphere();
    const ms = new THREE.Mesh(g, OLDM[k]); ms.castShadow = true; ms.receiveShadow = true; group.add(ms); }
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), cc = new THREE.Color(), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const inst = (geo, m, list, fn, shadow) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach((e, i) => fn(im, e, i)); im.castShadow = !!shadow; im.receiveShadow = true; group.add(im); return im; };
  { const lv = []; vines.forEach(([x, y, z, w, h, d, r], vi) => { const c0 = Math.cos(r), s0 = Math.sin(r), along = w >= d, W = Math.max(w, d), n = Math.min(12, Math.ceil(h/1.25)); for (let k = 0; k < n; k++) for (let q2 = 0; q2 < (k < n*0.5 ? 2 : 1); q2++){ const t = (k + 0.4)/n, u = (Math.sin(vi*7.3 + k*2.1 + q2*3.7)*0.5)*W*(1.1 - t*0.6), s = (0.62 + 0.3*Math.sin(vi*3.1 + k*5.7 + q2))*(1.15 - t*0.55); lv.push([x + (along ? u*c0 : u*s0), t*h, z + (along ? -u*s0 : u*c0), s, along ? r : r + Math.PI/2, vi + k]); } });   // Efeu: viele Blattbüschel statt grüner Platten
    inst(OLDV.leaf, VEG.white, lv, (im, [x, y, z, s, r, k], i) => { q.setFromEuler(new THREE.Euler(k*0.4, r, 0, 'YXZ')); mx.compose(V3(x, y, z), q, V3(s*1.05, s*0.95, s*0.42)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex([0x3f6340, 0x4d7348, 0x36573a, 0x5d8052][k % 4])); }); }
  inst(OLDV.leaf, VEG.white, leaves, (im, [x, y, z, s], i) => { q.setFromEuler(new THREE.Euler(i, i*0.7, 0)); mx.compose(V3(x, y, z), q, V3(s, s*0.7, s)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex([0x4f7a48, 0x43693f, 0x5f8853][i % 3])); });
  inst(OLDV.cube, VEG.white, boxes.filter(b => !b[8]), (im, [x, y, z, w, h, d, r, c], i) => { q.setFromAxisAngle(up, r); mx.compose(V3(x, y, z), q, V3(w, h, d)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(c)); }, true);
  inst(OLDV.sphere, VEG.white, boxes.filter(b => b[8]), (im, [x, y, z, w, h, d, r, c], i) => { mx.compose(V3(x, y, z), q.identity(), V3(w, h, d)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(c)); }, true);
  if (l.car.length) group.add(carMesh(l.car));
  inst(OLDV.pole, VEG.white, l.lamp, (im, a, i) => { q.setFromEuler(new THREE.Euler(a.lean, a.rot, 0, 'YXZ')); mx.compose(V3(a.x, 3, a.z), q, V3(1, 1, 1)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(0x5a5e66)); }, true);
  inst(OLDV.bar, lightM, l.lamp, (im, a, i) => { q.setFromEuler(new THREE.Euler(a.lean, a.rot, 0, 'YXZ')); const o = V3(0.9, 3, 0).applyQuaternion(q); mx.compose(V3(a.x + o.x, 3 + o.y, a.z + o.z), q, V3(1, 1, 1)); im.setMatrixAt(i, mx); });
  // Zurückgelassenes: Koffer, Schuhe und violette Blüten (nach 80 Jahren liegt hier niemand mehr)
  { const at = (a, x, y, z) => { const p = V3(x, y, z).applyAxisAngle(up, a.rot); return p.set(p.x + a.x, p.y, p.z + a.z); };
    inst(OLDV.cube, VEG.white, l.sl.flatMap((a, i) => [[a, 0, 0.2, 0, 0.62, 0.4, 0.22, [0x6a4a34, 0x4a5a5a, 0x7a3f34, 0x5a5a44, 0x8a7352][i % 5], 0], [a, 0, 0.43, 0, 0.2, 0.05, 0.05, 0x2e2a26, 0], [a, 0.55, 0.06, 0.32, 0.1, 0.11, 0.27, 0x4a3a30, 0.3], [a, 0.74, 0.06, 0.24, 0.1, 0.11, 0.27, 0x4a3a30, 0.05]]), (im, [a, x, y, z, w, h, d, c, r], i) => { q.setFromAxisAngle(up, a.rot + r); mx.compose(at(a, x, y, z), q, V3(w, h, d)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(c)); }, true);
    const fl = l.sl.flatMap((a, i) => Array.from({length:7}, (_, k) => [a, Math.sin(k*2.4 + i)*0.62, 0.2 + ((k*37 + i*11) % 10)*0.016, Math.cos(k*2.4 + i)*0.55, k]));
    inst(OLDV.leaf, veinM, fl, (im, [a, x, y, z, k], i) => { q.setFromAxisAngle(up, k); mx.compose(at(a, x, y, z), q, V3(0.055, 0.03, 0.055)); im.setMatrixAt(i, mx); });
    inst(OLDV.cube, VEG.white, fl, (im, [a, x, y, z], i) => { mx.compose(at(a, x, y/2, z), q.identity(), V3(0.018, y, 0.018)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(0x4d6e42)); }); }
  plantTrees(c, l.tree.map(a => [a.x, a.z, a.s*1.12, 's', 0]));
  { const hd = l.hedge.flatMap((a, i) => { const n = Math.max(1, Math.round(a.w/0.85)); return Array.from({length:n}, (_, k) => { const u = ((k + 0.5)/n - 0.5)*a.w; return [a.x + u*Math.cos(a.rot), a.z - u*Math.sin(a.rot), i*3 + k]; }); }), im = inst(NAT.bush[0], NAT.leaf, hd, (im, [x, z, k], i) => { q.setFromAxisAngle(up, k*1.9); mx.compose(V3(x, 0.55, z), q, V3(0.72, 0.8 + (k % 3)*0.07, 0.66)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex([0x4a7440, 0x537f47, 0x42693b][k % 3])); }, true); if (im) im.userData.lod = NAT.bush; }
  if (l.pp.length){ const cubes = [], cyls = [], E = new THREE.Euler(), qq = new THREE.Quaternion();
    for (const a of l.pp){ const parts = PROP_PARTS[a.k](a); E.set(a.tilt || 0, a.rot, 0, 'YXZ'); qq.setFromEuler(E);
      for (const [lx, ly, lz, sx, sy, sz, c, g, rx] of parts){ const o = V3(lx, ly, lz).applyQuaternion(qq), qp = qq.clone(); if (rx) qp.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), rx));
        (g ? cyls : cubes).push([a.x + o.x, (a.tilt ? 0.05 : 0) + o.y, a.z + o.z, sx, sy, sz, c, qp]); } }
    const put = (im, [x, y, z, sx, sy, sz, c, qp], i) => { mx.compose(V3(x, y, z), qp, V3(sx, sy, sz)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(c)); };
    inst(OLDV.cube, VEG.white, cubes, put, true); inst(PROP_CYL, VEG.white, cyls, put, true); }
  // Autobahn: doppelte Mittelleitplanke mit Schutzplanken außen, Pfosten, Leitpfosten, Notrufsäulen
  if (l.rail.length){ const rails = [], posts = [], pfosten = [], sos = [];
    for (const a of l.rail){ const c0 = Math.cos(a.rot), s0 = Math.sin(a.rot), P = (u, v) => [a.x + u*c0 + v*s0, a.z - u*s0 + v*c0];
      for (const v of [-0.8, 0.8, -AW_HALF - 1.2, AW_HALF + 1.2]){ const [x, z] = P(0, v); const LU = AB_LUECKE.filter(g => Math.hypot(g[0] - x, g[1] - z) < a.len/2 + g[2]), offen = (px, pz) => LU.some(g => Math.hypot(g[0] - px, g[1] - pz) < g[2]); if (!LU.length) rails.push([x, 0.62, z, a.len, 0.32, 0.08, a.rot]); else { let st = null; for (let u = -a.len/2; u <= a.len/2 + 0.01; u += 0.5){ const o = offen(...P(u, v)), ende = u > a.len/2 - 0.4; if (!o && st === null) st = u; if (st !== null && (o || ende)){ if (u - st > 0.6){ const [mx2, mz2] = P((st + u)/2, v); rails.push([mx2, 0.62, mz2, u - st, 0.32, 0.08, a.rot]); } st = null; } } } for (let u = -a.len/2; u < a.len/2; u += 4){ const [px, pz] = P(u, v + (v > 0 ? 0.08 : -0.08)); if (LU.length && offen(px, pz)) continue; posts.push([px, 0.36, pz, 0.12, 0.72, 0.12, a.rot]); } }
      for (const v of [-AW_HALF - 2.4, AW_HALF + 2.4]){ const [x, z] = P((a.k % 2 ? 1 : -1)*a.len/4, v); pfosten.push([x, z, a.rot]); }
      if (a.sos){ const [x, z] = P(0, AW_HALF + 3.2); sos.push([x, 0.7, z, 0.45, 1.4, 0.35, a.rot]); } }
    inst(OLDV.cube, VEG.white, rails, (im, [x, y, z, w, h, d, r], i) => { q.setFromAxisAngle(up, r); mx.compose(V3(x, y, z), q, V3(w, h, d)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(0xc8ccd0)); }, true);
    inst(OLDV.cube, VEG.white, posts, (im, [x, y, z, w, h, d, r], i) => { q.setFromAxisAngle(up, r); mx.compose(V3(x, y, z), q, V3(w, h, d)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(0x8a8e94)); });
    inst(OLDV.cube, VEG.white, pfosten.map(([x, z, r]) => [x, 0.55, z, 0.14, 1.1, 0.14, r]), (im, [x, y, z, w, h, d, r], i) => { q.setFromAxisAngle(up, r); mx.compose(V3(x, y, z), q, V3(w, h, d)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(0xf0f0ec)); });
    inst(OLDV.cube, VEG.white, pfosten.map(([x, z, r]) => [x, 0.92, z, 0.16, 0.18, 0.16, r]), (im, [x, y, z, w, h, d, r], i) => { q.setFromAxisAngle(up, r); mx.compose(V3(x, y, z), q, V3(w, h, d)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(0x1a1a1a)); });
    inst(OLDV.cube, VEG.white, sos, (im, [x, y, z, w, h, d, r], i) => { q.setFromAxisAngle(up, r); mx.compose(V3(x, y, z), q, V3(w, h, d)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(0xe8742a)); }, true);
    }
  { const parts = []; for (const a of l.deck){ const c0 = Math.cos(a.rot), s0 = Math.sin(a.rot), w = a.w || 14;   // Brücke: Fahrbahn, Geländer, Pfeiler
      parts.push([a.x, -0.13, a.z, a.len, 0.5, w, a.rot, a.road ? 0x7d7a73 : 0x4a494c]);
      if (a.road){ const strip = (u, v, L2, W2, c, y = 0.125) => parts.push([a.x + u*c0 + v*s0, y, a.z - u*s0 + v*c0, L2, 0.02, W2, a.rot, c]); strip(0, 0, a.len, a.road, a.ab ? 0x3c3d40 : 0x37383b);   // Fahrbahn und Linien laufen über die Brücke weiter
        if (a.ab){ strip(0, 0, a.len, 3.2, 0x4b563f, 0.13); for (const v of [-11, -2.2, 2.2, 11]) strip(0, v, a.len, 0.32, 0x9a9a94, 0.135); for (let u = -a.len/2 + 2; u < a.len/2 - 3; u += 12) for (const v of [-7.2, 7.2]) strip(u + 2.5, v, 5, 0.28, 0x9a9a94, 0.135); }
        else if (a.road > 8) for (let u = -a.len/2 + 2; u < a.len/2 - 3; u += 7) strip(u + 1.5, 0, 3, 0.2, 0x9a9a94, 0.135); } for (const sd of [-1, 1]){ parts.push([a.x + sd*(w/2)*s0, 1.05, a.z + sd*(w/2)*c0, a.len, 0.12, 0.15, a.rot, 0xb8bcc0]); for (let u = -a.len/2; u <= a.len/2; u += 3) parts.push([a.x + u*c0 + sd*(w/2)*s0, 0.58, a.z - u*s0 + sd*(w/2)*c0, 0.1, 0.94, 0.1, a.rot, 0x9aa0a6]); }
      { const np = Math.max(2, Math.round(a.len/16)); for (let k = 0; k < np; k++){ const u = (k/(np - 1) - 0.5)*a.len*0.68; parts.push([a.x + u*c0, -1.4, a.z - u*s0, 1.6, 2, w*0.8, a.rot, 0x8a8a84]); } } }
    inst(OLDV.cube, VEG.white, parts, (im, [x, y, z, w, h, d, r, c], i) => { q.setFromAxisAngle(up, r); mx.compose(V3(x, y, z), q, V3(w, h, d)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(c)); }, true); }
  if (l.bake.length){   // Straßensperre: zwei rot-weiße Bretter, Pfosten, gelbe Warnleuchten und ein Sackgassen-Schild davor
    const boards = [], posts = [], lights = [], signs = [];
    for (const a of l.bake){ const c0 = Math.cos(a.rot), s0 = Math.sin(a.rot);
      for (const y of [0.55, 1.25]) boards.push([a.x, y, a.z, a.w, 0.42, 0.22, a.rot]);
      for (const u of [-a.w/2, -a.w/6, a.w/6, a.w/2]){ const px = a.x + u*c0, pz = a.z - u*s0; posts.push([px, 0.75, pz, 0.14, 1.5, 0.14, a.rot]); if (Math.abs(u) > a.w/3) lights.push([px, 1.62, pz, 0.32, 0.32, 0.32, a.rot]); }
      const sx = a.x + (a.tx || 0)*8 + (a.w/2 + 0.6)*c0, sz = a.z + (a.tz || 0)*8 - (a.w/2 + 0.6)*s0; posts.push([sx, 1.3, sz, 0.1, 2.6, 0.1, a.rot]); signs.push([sx, 2.4, sz, 0.9, 0.9, 0.06, a.rot]); }
    const put = (im, [x, y, z, w, h, d, r], i) => { q.setFromAxisAngle(up, r); mx.compose(V3(x, y, z), q, V3(w, h, d)); im.setMatrixAt(i, mx); };
    inst(OLDV.cube, bakeM, boards, put, true); inst(OLDV.cube, bakePostM, posts, put, true); inst(OLDV.cube, bakeLightM, lights, put, false); inst(OLDV.cube, deadEndM, signs, put, true); }
  // Magnetbahn
  inst(OLDV.pyl, VEG.white, l.pyl, (im, a, i) => { mx.makeTranslation(a.x, 5, a.z); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(0xb8bcc0)); }, true);
  inst(OLDV.beam, VEG.white, l.beam, (im, a, i) => { q.setFromEuler(new THREE.Euler(a.fallen ? 0.12*a.side : 0, a.rot, a.fallen ? 0.36*a.side : 0, 'YXZ')); mx.compose(V3(a.x, a.fallen ? 4.2 : 10.6, a.z), q, V3(1, 1, 1)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(0xd8dce0)); }, true);
  // tote Werbeschirme (ohne Strom alle dunkel)
  inst(OLDV.sign, VEG.white, l.sign, (im, a, i) => { q.setFromAxisAngle(up, a.rot); mx.compose(V3(a.x, a.y, a.z), q, V3(1, 1, 1)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(0x2a2e34)); });
  // Schilder an der Autobahn
  for (const b of l.board){ const g = new THREE.Group(); g.position.set(b.x, 0, b.z); g.rotation.y = b.rot;
    if (b.gantry){ const pm = new THREE.MeshLambertMaterial({color:0x9aa0a8}), span = AW_HALF + 2;   // Schilderbrücke über die Fahrbahn
      for (const sx of [-span/2 - 1, span/2 + 1]){ const p = new THREE.Mesh(OLDV.cube, pm); p.scale.set(0.5, 7.6, 0.5); p.position.set(sx, 3.8, 0); g.add(p); }
      const beam = new THREE.Mesh(OLDV.cube, pm); beam.scale.set(span + 3, 0.5, 0.6); beam.position.y = 7.4; g.add(beam);
      const bd = new THREE.Mesh(OLDV.board, boardMat(b)); bd.scale.set(1.05, 1.05, 1); bd.position.set(0, 9.2, 0.35); bd.rotation.x = -0.5; g.add(bd); const back = new THREE.Mesh(OLDV.board, pm); back.rotation.set(-0.5, Math.PI, 0); back.position.set(0, 9.2, 0.33); back.scale.set(1.05, 1.05, 1); g.add(back);
      group.add(g); continue; }
    const hgt = b.kind === 'yellow' ? 2.2 : 3.4;
    const pm = new THREE.MeshLambertMaterial({color:0x8a8e94}); for (const sx of [-2.4, 2.4]){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, hgt + 1.5, 6), pm); p.position.set(sx, (hgt + 1.5)/2, -0.05); g.add(p); }
    const bd = new THREE.Mesh(OLDV.board, boardMat(b)); bd.position.y = hgt + 1.5; g.add(bd); const back = new THREE.Mesh(OLDV.board, pm); back.rotation.y = Math.PI; back.position.set(0, hgt + 1.5, -0.03); g.add(back); group.add(g); }
}
// ---------- Mehr Einzelheiten in den Straßen (eigener Zufall – Häuser, Bäume und Flüsse bleiben genau, wo sie waren)
for (const C of OLDC){ const r = carRng(C.x, C.z), rnd = a => a[Math.floor(r(0, a.length))], near = (x, z) => [0, -1, 1, -1000, 1000, -1001, -999, 999, 1001].map(d => OLDB.get(oldKey(x, z) + d)).filter(Boolean);
  const dryAt = (x, z) => !inRiver(x, z, 5) && !inLake(x, z, 5) && !nearAB(x, z, 16), free = (x, z, R) => dryAt(x, z) && !near(x, z).some(l => [l.lamp, l.pp, l.tree, l.sl, l.pyl, l.bake].some(L => L.some(a => Math.hypot(a.x - x, a.z - z) < R)));
  const spots = C.paths.filter(p => p.w > 8 && !p.ring && p.L > 34).map(p => ({p, zone:p.zone, L:p.L, H:p.w/2, w:p.w, at:p.at, clear:p.clear}));
  // off > 0 = rechte Seite; die Vorderseite (+z) der Möbel zeigt zur Fahrbahn
  const put = (s, k, d, off, R, more) => { const [x, z, rot] = s.at(d, off); if (!free(x, z, R) || !s.clear(d, off, Math.min(2, R*0.5))) return false; return oldPut(x, z, Object.assign({t:'pp', k, x, z, rot:rot + (off > 0 ? Math.PI : 0)}, more)); };
  const few = (n, f) => { let c = 0; for (let t = 0; t < 60 && c < n && spots.length; t++) if (f(rnd(spots))) c++; };
  few(4, s => { const sd = r() < 0.5 ? -1 : 1; const d = s.L/2; if (s.zone === 'haus' || !s.clear(d - 5, sd*(s.H - 1.6), 1) || !s.clear(d + 5, sd*(s.H - 1.6), 1) || !put(s, 'stop', d, sd*(s.H + 2.7), 3.4, {v:r() < 0.4 ? 1 : 0})) return false;   // Bushaltestelle, manchmal mit liegengebliebenem Bus
    if (r() < 0.6){ const [x, z, rot] = s.at(d, sd*(s.H - 1.6)); for (const l of near(x, z)) l.car = l.car.filter(a => Math.hypot(a.x - x, a.z - z) > 8.2); oldPut(x, z, {t:'car', x, z, rot:rot + (sd > 0 ? 0 : Math.PI), k:'bus', hl:5.6, hw:1.25}); } return true; });
  few(3, s => put(s, 'phone', r(8, s.L - 8), (r() < 0.5 ? -1 : 1)*(s.H + 3.2), 2.4));
  few(3, s => s.zone === 'alt' && put(s, 'col', r(8, s.L - 8), (r() < 0.5 ? -1 : 1)*(s.H + 2.4), 2.8, {c:rnd([0xc84a3a, 0x3a6a9a, 0xd8a83a])}));
  few(4, s => put(s, 'skip', r(10, s.L - 10), (r() < 0.5 ? -1 : 1)*(s.H + 2.9), 2.8, {c:rnd([0x3a6a4a, 0x9a5a2a, 0x3a5a7a])}));
  for (const s of spots) for (const sd of [-1, 1]){ const v = r(), o = sd*(s.H + 3.3), d = r(7, s.L - 7);
    if (v < 0.13 && s.zone !== 'future') put(s, 'tonne', d, o, 2.2, {v:Math.floor(r(1, 16))}); else if (v < 0.19) put(s, 'kasten', d, sd*(s.H + 3.6), 1.8); else if (v < 0.25 && s.zone !== 'haus') put(s, 'kuebel', d, sd*(s.H + 2.2), 2.4);
    else if (v < 0.33) put(s, 'schutt', d, o, 2, {c:rnd([0xa8584a, 0x8a8478, 0x6a7a8a])}); else if (v < 0.36){ for (let k = 0; k < 3; k++) put(s, 'kegel', d + k*1.6, sd*(s.H + 0.5), 0.8); } }
  for (const s of C.paths){ const n = s.zone === 'haus' ? 0.1 : 0.34; if (!s.at || r() > n) continue; const d = r(6, Math.max(7, s.L - 6)), sd = r() < 0.5 ? -1 : 1, [x, z] = s.at(d, sd*(s.w/2 + r(1.6, 3.4))); if (s.clear(d, sd*(s.w/2 + 2.4), 0.6) && free(x, z, 1.6)) oldPut(x, z, {t:'pp', k:'blume', x, z, rot:0, n:3 + Math.floor(r(0, 6)), R:r(0.5, 1.3)}); }   // violette Schlafblumen brechen durch den Gehweg
  for (const s of spots) if (s.zone !== 'haus' && r() < 0.6){ let hit = null; for (let d = 5; d < s.L - 5 && !hit; d += 0.7) if (!s.clear(d, 0, 1.4) && s.clear(d + 0.9, 0, 1.4) && [-1, 1].every(q => s.clear(d + 1.6, q*(s.H - 1), 1.2) && s.clear(d + 4.2, q*(s.H - 1), 1.2))) hit = d + 2.6;   // verblasste Zebrastreifen dicht an Kreuzungen
    if (hit) for (let q = -s.H + 0.8; q <= s.H - 0.8; q += 1.2){ if (r() < 0.1) continue; const a = s.at(hit - 1.4, q), b = s.at(hit + 1.4, q); opLine(a[0], a[1], b[0], b[1], 0.58, 'rgba(228,226,214,0.7)', 'butt'); } }
  for (const s of spots) for (let k = 0; k < 2; k++) if (r() < 0.4){ const [x, z] = s.at(r(12, s.L - 12), r(-3, 3)); if (!k) opPoly(Array.from({length:7}, (_, i) => { const t = i/7*6.283, R = r(0.6, 1.6); return [x + Math.cos(t)*R*1.4, z + Math.sin(t)*R]; }), 'rgba(96,120,62,0.75)'); } }   // Gullydeckel, Gras im Asphalt
// Autos: keine ineinander, dann bekommt jedes seinen Typ (nur so lang, wie Platz ist)
{ const all = []; for (const l of OLDB.values()) for (const a of l.car) all.push(a); const G2 = new Map(), key = (x, z) => Math.floor(x/8)*100003 + Math.floor(z/8), axes = a => { const c = Math.cos(a.rot), s = Math.sin(a.rot); return [[c, -s], [s, c]]; };
  const hit = (a, b) => { const A = axes(a), B = axes(b), dx = b.x - a.x, dz = b.z - a.z, ha = [a.hl || 1.95, a.hw || 0.95], hb = [b.hl || 1.95, b.hw || 0.95]; for (const [x, z] of [...A, ...B]){ const p = H => H[0].reduce((t, v, i) => t + Math.abs(v[0]*x + v[1]*z)*H[1][i], 0); if (Math.abs(dx*x + dz*z) > p([A, ha]) + p([B, hb]) + 0.08) return false; } return true; };
  const nb = a => { const o = [], i = Math.floor(a.x/8), j = Math.floor(a.z/8); for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) o.push(...(G2.get((i + u)*100003 + j + v) || [])); return o; };
  const drop = new Set(); all.sort((a, b) => (b.k === 'bus') - (a.k === 'bus')); for (const a of all){ if (nb(a).some(b => hit(a, b))){ drop.add(a); continue; } const k = key(a.x, a.z); G2.has(k) ? G2.get(k).push(a) : G2.set(k, [a]); }
  for (const l of OLDB.values()) l.car = l.car.filter(a => !drop.has(a));
  for (const a of all) if (!drop.has(a) && a.k !== 'bus'){ let m = 9; for (const b of nb(a)) if (b !== a && b.k !== 'bus') m = Math.min(m, Math.hypot(a.x - b.x, a.z - b.z)); carSpec(a, m - 0.35); if (nb(a).some(b => b !== a && hit(a, b))){ a.k = 'klein'; a.hl = 1.85; a.hw = 0.82; } } }
// ---------- Was auf dem Boden liegt. Erst weiche Flecken (Laub, Pfützen, Schlaglöcher, Blumenwiesen …), darauf passende Kleinteile als 3D-Formen
const PATCH = new Map(), PT = {soil:20, leaf:21, water:22, hole:23, grass:24, bloom:25, clover:26, dry:27, gravel:28, lid:29, drain:30, skid:31, brick:32};
const gndRng = (x0, z0, k) => { let s = ((Math.floor(x0)*73856093 ^ Math.floor(z0)*19349663) + k*83492791) >>> 0 || 1; return (a = 0, b = 1) => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; let t = s ^ s >>> 15; t = Math.imul(t, 0x2c1b3c6d); t ^= t >>> 12; return a + (b - a)*((t >>> 0)/4294967296); }; };
const gndInfo = (x0, z0) => { const cities = OLDC.filter(C => C.roadD && Math.hypot(C.x - x0 - CH/2, C.z - z0 - CH/2) < C.r*1.4 + CH), near = [0, -1, 1, -1000, 1000, -1001, -999, 999, 1001].map(d => OLDB.get(oldKey(x0 + 1, z0 + 1) + d)).filter(Boolean).flatMap(l => l.b).filter(b => b.kind !== 'bridge'), rp = roadPath.filter(s => Math.min(s[0], s[2]) < x0 + CH + 12 && Math.max(s[0], s[2]) > x0 - 12 && Math.min(s[1], s[3]) < z0 + CH + 12 && Math.max(s[1], s[3]) > z0 - 12);
  return {cities, inB:(x, z, p = 0.2) => near.some(b => { const dx = x - b.x, dz = z - b.z, co = Math.cos(b.rot), si = Math.sin(b.rot); return Math.abs(dx*co - dz*si) < b.w/2 + p && Math.abs(dx*si + dz*co) < b.d/2 + p; }), rd:(x, z) => { let d = 99; for (const C of cities) d = Math.min(d, C.roadD(x, z, -1)); return d; }, country:(x, z) => { let d = 99; for (const s of rp) d = Math.min(d, segDist(x, z, s)); return d; }}; };
function groundPatches(x0, z0, size){ const key = x0*7919 + z0; if (PATCH.has(key)) return PATCH.get(key); const L = [], r = gndRng(x0, z0, 5), I = gndInfo(x0, z0); PATCH.set(key, L); if (PATCH.size > 90) PATCH.delete(PATCH.keys().next().value);
  const add = (x, z, a, b, rot, t) => { const m = Math.max(a, b); if (m > 1.1 && t !== 'skid'){ const d = I.rd(x, z); if (d < 4.6){ const u = Math.cos(rot)*a*0.95, v = Math.sin(rot)*a*0.95, d1 = I.rd(x + u, z + v), d2 = I.rd(x - u, z - v); if (Math.abs(d1 - d) > 0.7 || Math.abs(d2 - d) > 0.7) return false; } } if (x - m < x0 || x + m > x0 + size || z - m < z0 || z + m > z0 + size) return false; L.push([x, z, a, b, rot, PT[t]]); return true; };
  const dirAt = (x, z) => { const e = 0.6, gx = I.rd(x + e, z) - I.rd(x - e, z), gz = I.rd(x, z + e) - I.rd(x, z - e); return Math.atan2(gz, gx) + Math.PI/2; };   // Richtung der Straße
  for (let k = 0; k < 190; k++){ const x = x0 + r(2, size - 2), z = z0 + r(2, size - 2), v = r(), v2 = r(), rot = r(0, 3.14); if (inLake(x, z, 3) || inRiver(x, z, 4) || nearAB(x, z, 15)) continue; const tw = inTown(x, z, -3), d = tw ? 99 : I.rd(x, z);
    if (tw){ if (v < 0.09) add(x, z, r(0.7, 1.8), r(0.5, 1.1), rot, 'leaf'); else if (v < 0.13) add(x, z, r(0.8, 1.7), r(0.6, 1), rot, 'water'); else if (v < 0.24) add(x, z, r(1, 2.4), r(0.6, 1.4), rot, 'soil'); else if (v < 0.36) add(x, z, r(0.8, 2), r(0.6, 1.2), rot, 'grass'); continue; }
    if (d < -0.5){ const D = dirAt(x, z);   // Fahrbahn
      if (v < 0.13) add(x, z, r(0.8, 2.2), r(0.5, 1.2), D + r(-0.3, 0.3), 'hole'); else if (v < 0.25) add(x, z, r(1.2, 3.2), r(0.7, 1.5), D + r(-0.2, 0.2), 'water'); else if (v < 0.37) add(x, z, r(1.2, 3.6), r(0.7, 1.6), D, 'soil'); else if (v < 0.47) add(x, z, r(0.9, 2.4), r(0.7, 1.5), rot, 'leaf'); else if (v < 0.54 && d < -2) add(x, z, 0.46, 0.46, rot, 'lid'); else if (v < 0.58 && d < -2.6) add(x, z, r(4, 7), 0.95, D + r(-0.12, 0.12), 'skid'); else if (v < 0.68) add(x, z, r(0.8, 2.6), r(0.4, 1.1), D, 'grass'); else if (v < 0.73) add(x, z, r(1, 2.2), r(0.8, 1.5), rot, 'gravel');
      if (v2 < 0.8){ const n = D - Math.PI/2, g = -d, s2 = r(); const ex = x + Math.cos(n)*(g - 0.5), ez = z + Math.sin(n)*(g - 0.5), q = I.rd(ex, ez); if (q < 0.3 && q > -1.2){ if (s2 < 0.32) add(ex, ez, r(1.6, 4.2), r(0.4, 0.9), D, 'leaf'); else if (s2 < 0.72) add(ex, ez, r(1.6, 4.5), r(0.4, 0.9), D, 'soil'); else if (s2 < 0.88) add(ex, ez, r(1.4, 3.4), r(0.4, 0.8), D, 'grass'); else add(ex, ez, 0.44, 0.27, D, 'drain'); } } continue; }   // Rinnstein
    if (d < 4.2){ const D = dirAt(x, z); if (d < 0.6) continue; if (v < 0.18) add(x, z, r(0.9, 2.6), r(0.5, 1.1), D, 'grass'); else if (v < 0.42) add(x, z, r(0.9, 2.4), r(0.6, 1.2), rot, 'leaf'); else if (v < 0.5) add(x, z, r(0.7, 1.6), r(0.5, 0.9), D, 'water'); else if (v < 0.62) add(x, z, r(0.8, 2), r(0.6, 1.2), rot, 'soil'); else if (v < 0.65) add(x, z, r(0.8, 1.7), r(0.6, 1.1), rot, 'brick'); continue; }   // Gehweg
    if (I.cities.length && covered(x, z)){ if (I.inB(x, z, 0.4)) continue; const t = v < 0.2 ? 'grass' : v < 0.36 ? 'leaf' : v < 0.46 ? 'soil' : v < 0.58 ? 'bloom' : v < 0.68 ? 'clover' : v < 0.76 ? 'gravel' : v < 0.79 ? 'brick' : v < 0.9 ? 'dry' : ''; if (t) add(x, z, r(1.4, 4), r(1, 2.6), rot, t); continue; }   // Höfe und Gärten
    if (terrH(x, z) > 0.4) continue; const cr = I.country(x, z); if (cr < 4.4){ const t = v < 0.25 ? (cr < 1.6 ? 'hole' : 'soil') : v < 0.5 ? 'soil' : v < 0.75 ? 'grass' : v < 0.88 ? 'water' : 'gravel'; add(x, z, r(0.8, 2.2), r(0.5, 1.2), rot, t); continue; }
    const f = forest(x, z)[0], t = f ? (v < 0.4 ? 'leaf' : v < 0.62 ? 'soil' : v < 0.85 ? 'clover' : 'gravel') : v < 0.3 ? 'bloom' : v < 0.52 ? 'clover' : v < 0.72 ? 'dry' : v < 0.84 ? 'soil' : v < 0.92 ? 'gravel' : 'grass'; const S = t === 'soil' || t === 'gravel' ? [1.2, 3] : [2.4, 7]; add(x, z, r(...S), r(...S)*0.7, rot, t); }   // Wiese und Wald
  return L; }
const CLUT = (() => { const mk = (P, C) => { const g = new THREE.BufferGeometry(), N = []; for (let i = 0; i < P.length/3; i++) N.push(0, 1, 0); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };
  const blades = (n, h0, w, lean) => { const P = [], C = []; for (let k = 0; k < n; k++){ const a = k*2.4, l = h0*(0.65 + (k*37 % 10)/16), R = 0.03 + (k % 3)*0.03, bx = Math.cos(a)*R, bz = Math.sin(a)*R, tx = bx + Math.cos(a)*l*lean, tz = bz + Math.sin(a)*l*lean, px = -Math.sin(a)*w, pz = Math.cos(a)*w; P.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx, l, tz); C.push(0.95, 1, 0.85, 0.95, 1, 0.85, 1.6, 1.6, 1.35); } return [P, C]; };
  const [fp, fc] = blades(4, 0.26, 0.012, 0.18); for (let k = 0; k < 3; k++){ const a = k*2.1 + 0.4, cx = Math.cos(a)*0.09, cz = Math.sin(a)*0.09, y = 0.24 + k*0.05; for (let q = 0; q < 5; q++){ const u = q/5*6.283, v = u + 0.95; fp.push(cx, y, cz, cx + Math.cos(v)*0.062, y + 0.02, cz + Math.sin(v)*0.062, cx + Math.cos(u)*0.062, y + 0.02, cz + Math.sin(u)*0.062); fc.push(9, 9, 9, 9, 9, 9, 9, 9, 9); } }
  const [wp, wc] = [[], []]; for (let k = 0; k < 7; k++){ const a = k*0.9, L = 0.2 + (k % 2)*0.09, w = 0.07, c = Math.cos(a), s = Math.sin(a), mx = c*L*0.55, mz = s*L*0.55; wp.push(0, 0.02, 0, mx - s*w, 0.13, mz + c*w, c*L, 0.05, s*L, 0, 0.02, 0, c*L, 0.05, s*L, mx + s*w, 0.13, mz - c*w); wc.push(0.55, 0.6, 0.5, 1, 1, 0.9, 1.1, 1.1, 1, 0.55, 0.6, 0.5, 1.1, 1.1, 1, 0.85, 0.9, 0.8); }
  const leafG = new THREE.CircleGeometry(0.085, 5); leafG.rotateX(-Math.PI/2); leafG.scale(1.5, 1, 0.8); const wh = g => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n*3).fill(1), 3)); return g; };
  const brick = box(0.24, 0.1, 0.12); brick.translate(0, 0.04, 0); const twig = cyl(0.012, 0.022, 0.7, 4); twig.rotateZ(Math.PI/2); twig.translate(0, 0.02, 0);
  const m = new THREE.MeshLambertMaterial({color:0xffffff, side:THREE.DoubleSide, vertexColors:true}); m.defines = {OHNEKORN:1}; const mf = m.clone(); mf.defines = m.defines; const lit = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; m.onBeforeCompile = lit; m.customProgramCacheKey = () => 'halm'; mf.customProgramCacheKey = () => 'bluete'; mf.onBeforeCompile = sh => { lit(sh); sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nif (color.r < 5.0) vColor.rgb = vec3(0.36, 0.5, 0.25)*color; else vColor.rgb = instanceColor.rgb;'); };   // Stiele grün, Blüten farbig
  return {tuft:mk(...blades(9, 0.26, 0.022, 0.45)), tall:mk(...blades(11, 0.42, 0.017, 0.32)), flower:mk(fp, fc), weed:mk(wp, wc), leaf:wh(leafG), stone:wh(rockGeo(21, 0).scale(0.1, 0.1, 0.1)), brick:wh(brick), twig:wh(twig), m, mf}; })();
// Farn aus gebogenen Wedeln (vorher ein fünfeckiger Kegel, der von oben wie ein grünes Fünfeck aussah)
{ const P = [], C = []; for (let k = 0; k < 9; k++){ const a = k*0.698 + (k % 3)*0.12, L = 0.5 + (k*7 % 5)*0.045, c = Math.cos(a), s = Math.sin(a), n = 6, at = t => [t*L, 0.03 + 0.34*Math.sin(t*2.3)*(0.8 + (k % 2)*0.3)], pt = (t, o) => { const [r, y] = at(t); P.push(c*r - s*o, y, s*r + c*o); const b = 0.6 + t*0.75; C.push(b, b, b*0.85); };
    for (let q = 0; q < n; q++) for (const sd of [-1, 1]){ const t = 0.12 + q/n*0.88, w = 0.17*Math.sin(Math.min(1, t*1.25)*2.6)*(1 - t*0.35) + 0.02; pt(t, 0); pt(Math.min(1, t + 0.13), 0); pt(Math.min(1.02, t + 0.14), sd*w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); VEG.fern = g; }
function groundClutter(c, x0, z0){ const dens = isTouch ? 0.55 : 1, r = gndRng(x0, z0, 1), I = gndInfo(x0, z0), A = {tuft:[], tall:[], flower:[], weed:[], leaf:[], stone:[], brick:[], twig:[]}, tr = CAVES.filter(c => c.stadt && Math.abs(c.x - x0 - CH/2) < CH && Math.abs(c.z - z0 - CH/2) < CH), push = (k, x, y, z, s) => { if (!tr.some(c => { const s = Math.sin(c.rot || 0), k = Math.cos(c.rot || 0), u = (x - c.x)*k - (z - c.z)*s, v = (x - c.x)*s + (z - c.z)*k; return Math.abs(u) < 2.4 && v > -1.8 && v < 3.9; })) A[k].push([x, y, z, s]); };   // nichts wächst auf den Treppen der U-Bahnhöfe
  for (const [x, z, a, b, rot, t] of groundPatches(x0, z0, CH)){ const n = {20:3, 21:9, 23:3, 24:9, 25:16, 26:7, 27:11, 28:7, 32:8}[t]; if (!n) continue; const nn = Math.min(46, Math.round(n*Math.sqrt(a*b)*dens));   // Kleinteile passend zum Fleck
    for (let k = 0; k < nn; k++){ const q = Math.sqrt(r())*0.82, w = r(0, 6.283), u = Math.cos(w)*q*a, v = Math.sin(w)*q*b, co = Math.cos(rot), si = Math.sin(rot), X = x + u*co - v*si, Z = z + u*si + v*co, e = r(); if (I.inB(X, Z)) continue;
      if (t === 21) push('leaf', X, 0.025, Z, r(0.8, 1.5)); else if (t === 24) push(e < 0.68 ? 'tuft' : e < 0.88 ? 'weed' : 'flower', X, 0, Z, r(0.7, 1.4)); else if (t === 25) push(e < 0.62 ? 'flower' : 'tuft', X, 0, Z, r(0.8, 1.5)); else if (t === 26) push(e < 0.6 ? 'weed' : 'tuft', X, 0, Z, r(0.7, 1.3)); else if (t === 27) push('tall', X, 0, Z, r(0.7, 1.25)); else if (t === 32) push(e < 0.7 ? 'brick' : 'stone', X, 0.01, Z, r(0.7, 1.3)); else push('stone', X, 0.02, Z, r(0.5, 1.8)); } }
  for (let k = 0; k < 900*dens; k++){ const x = x0 + r(0, CH), z = z0 + r(0, CH), v = r(); if (inLake(x, z, 1) || inRiver(x, z, 1.5) || inTown(x, z, -2)) continue; const d = I.rd(x, z), cov = I.cities.length && covered(x, z), y = terrH(x, z);
    if (nearAB(x, z, 13)){ if (v < 0.12) push('stone', x, y, z, r(0.5, 1.2)); continue; }
    if (d < 0){ if (d > -0.8 ? v < 0.5 : v < 0.05) push('leaf', x, 0.025, z, r(0.7, 1.4)); else if (v > 0.95) push('stone', x, 0.02, z, r(0.4, 1)); continue; }   // Laub sammelt sich am Bordstein
    if (d < 4){ if (v < 0.13) push('tuft', x, 0, z, r(0.5, 0.9)); else if (v < 0.3) push('leaf', x, 0.025, z, r(0.7, 1.4)); else if (v < 0.35) push('stone', x, 0.02, z, r(0.5, 1.1)); else if (v < 0.4) push('weed', x, 0, z, r(0.6, 1)); continue; }
    if (cov && I.inB(x, z)) continue; if (I.country(x, z) < 3.4){ if (v < 0.2) push('stone', x, y, z, r(0.6, 1.3)); continue; }
    if (v < 0.62) push('tuft', x, y, z, r(0.75, cov ? 1.35 : 1.75)); else if (v < 0.72) push('weed', x, y, z, r(0.8, 1.6)); else if (v < 0.78) push('tall', x, y, z, r(0.6, 1.1)); else if (v < 0.84) push('flower', x, y, z, r(0.8, 1.4)); else if (v < 0.9) push('leaf', x, y + 0.02, z, r(0.7, 1.4)); else if (v < 0.94) push('twig', x, y + 0.01, z, r(0.7, 1.5)); else push('stone', x, y + 0.02, z, r(0.6, 1.9)); }
  const GR = [0x5f8a4c, 0x6f9656, 0x52794a, 0x86995a, 0x7a9e5e], PAL = {tuft:GR, weed:[0x4f7f45, 0x5e8f4e, 0x6b8a4a], tall:[0xb8a860, 0xa89a58, 0x9aa05c, 0xc4b470], flower:[0xf0d060, 0xf4efe0, 0xd8705a, 0x8aa0d8, 0xe8c4d0], leaf:[0x94784a, 0x84643c, 0x7a8450, 0xa08a58, 0x6e5238], stone:[0x8e8b82, 0x77756e, 0xa29d90], brick:[0x86604f, 0x765449, 0x947362, 0x8f897d], twig:[0x6a5038, 0x5a4430]};
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cc = new THREE.Color(), sph0 = new THREE.Sphere(new THREE.Vector3(x0 + CH/2, 0, z0 + CH/2), CH*0.75);
  for (const k in A){ const l = A[k]; if (!l.length) continue; const flat = k === 'leaf' || k === 'stone' || k === 'brick', src = CLUT[k], geo = new THREE.BufferGeometry(); geo.index = src.index; for (const n in src.attributes) geo.setAttribute(n, src.attributes[n]); geo.boundingSphere = sph0;   // so wird das ganze Stück ausgelassen, wenn es nicht im Bild ist
    const im = new THREE.InstancedMesh(geo, k === 'flower' ? CLUT.mf : CLUT.m, l.length); l.forEach(([x, y, z, sc], i) => { e.set(flat ? r(-0.25, 0.25) : 0, r(0, 6.28), 0); q.setFromEuler(e); mx.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sc, sc*(flat ? 1 : r(0.8, 1.35)), sc)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(PAL[k][Math.floor(r(0, PAL[k].length))])); }); im.frustumCulled = true; im.layers.set(1); im.receiveShadow = true; c.group.add(im); } }
// Hindernisse
// Aufräumen: nichts steckt in einem Gebäude (Bäume samt Krone, Hecken, Autos, Straßenmöbel)
{ const inB = (x, z, pad) => { const k0 = oldKey(x, z); for (const dk of [0, -1, 1, -1000, 1000, -1001, -999, 999, 1001]){ const l = OLDB.get(k0 + dk); if (!l) continue;
    for (const b of l.b){ if (b.kind === 'bridge') continue; const dx = x - b.x, dz = z - b.z; if (b.round){ if (Math.hypot(dx, dz) < b.w/2 + pad) return true; continue; }
      const c = Math.cos(b.rot), sn = Math.sin(b.rot), lx = dx*c - dz*sn, lz = dx*sn + dz*c; if (Math.abs(lx) < b.w/2 + pad && Math.abs(lz) < b.d/2 + pad) return true; } } return false; };
  const carHit = (x, z, r) => { const k0 = oldKey(x, z); for (const dk of [0, -1, 1, -1000, 1000, -1001, -999, 999, 1001]){ const l = OLDB.get(k0 + dk); if (l) for (const a of l.car){ const dx = x - a.x, dz = z - a.z, c = Math.cos(a.rot), sn = Math.sin(a.rot), u = Math.abs(dx*c - dz*sn) - (a.hl || 2.2), v = Math.abs(dx*sn + dz*c) - (a.hw || 0.95); if (Math.hypot(Math.max(u, 0), Math.max(v, 0)) < r) return true; } } return false; };
  let rm = 0; for (const l of OLDB.values()){ const n0 = l.tree.length + l.hedge.length + l.car.length + l.pp.length;
    l.tree = l.tree.filter(a => !inB(a.x, a.z, 2.1*a.s + 1.1) && !carHit(a.x, a.z, 1.9*a.s)); l.hedge = l.hedge.filter(a => !inB(a.x, a.z, 0.2)); l.car = l.car.filter(a => !inB(a.x, a.z, 1.2)); l.pp = l.pp.filter(a => !inB(a.x, a.z, 0.5) && !carHit(a.x, a.z, 0.35)); l.lamp = l.lamp.filter(a => !inB(a.x, a.z, 0.6) && !carHit(a.x, a.z, 0.3));
    rm += n0 - (l.tree.length + l.hedge.length + l.car.length + l.pp.length); } window.__oldRemoved = rm; }
for (const l of OLDB.values()){ for (const a of l.car) addBox(a.x, a.z, a.hl + 0.05, a.tip ? 0.9 : a.hw + 0.05, a.rot); for (const a of l.lamp) addOb(a.x, a.z, 0.3); for (const a of l.tree) addOb(a.x, a.z, 0.5*a.s); for (const a of l.beam) if (a.fallen) addBox(a.x, a.z, 12, 1.8, a.rot);
  for (const a of l.pp){ const o = PROP_OB[a.k]; if (Array.isArray(o)) addBox(a.x, a.z, o[0], o[1], a.rot); else if (o) addOb(a.x, a.z, o); }
  for (const a of l.board) addOb(a.x, a.z, 0.6); for (const a of l.hedge) addBox(a.x, a.z, a.w/2, 0.4, a.rot); }
