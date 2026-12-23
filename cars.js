// ============================================================ Autos: jedes wird aus Formen und Zufall erzeugt (fester Zufall je Standort – die Welt sieht immer gleich aus)
// Maße in Metern. c = Fahrgastzelle: Heckscheibe unten/oben, Frontscheibe oben/unten (Anteil der Länge von -0.5 Heck bis 0.5 Front)
const CAR_T = {
  klein:   {p:15, L:3.65, W:1.62, g:0.26, belt:0.93, hood:0.84, H:1.50, c:[-0.49, -0.42, 0.10, 0.28], r:0.29, win:2},
  kompakt: {p:22, L:4.20, W:1.76, g:0.25, belt:0.92, hood:0.80, H:1.47, c:[-0.47, -0.35, 0.07, 0.24], r:0.31, win:2},
  limo:    {p:18, L:4.65, W:1.80, g:0.24, belt:0.91, hood:0.80, H:1.42, c:[-0.35, -0.22, 0.05, 0.20], r:0.32, win:2},
  kombi:   {p:16, L:4.70, W:1.80, g:0.24, belt:0.92, hood:0.80, H:1.48, c:[-0.49, -0.42, 0.04, 0.20], r:0.32, win:3},
  suv:     {p:11, L:4.55, W:1.90, g:0.38, belt:1.12, hood:1.04, H:1.74, c:[-0.48, -0.42, 0.07, 0.21], r:0.39, win:3},
  sport:   {p:5,  L:4.35, W:1.86, g:0.18, belt:0.78, hood:0.66, H:1.18, c:[-0.36, -0.12, 0.04, 0.22], r:0.33, win:1},
  oldie:   {p:5,  L:4.00, W:1.58, g:0.28, belt:0.90, hood:0.80, H:1.46, c:[-0.40, -0.20, 0.05, 0.15], r:0.32, win:1, round:true},
  bulli:   {p:9,  L:4.80, W:1.92, g:0.30, belt:1.14, hood:0.98, H:2.08, c:[-0.495, -0.475, 0.24, 0.42], r:0.34, win:3, van:true},
  pickup:  {p:4,  L:4.85, W:1.86, g:0.40, belt:1.08, hood:1.00, H:1.76, c:[-0.10, -0.06, 0.10, 0.21], r:0.40, win:1, bed:true},
  bus:     {p:0,  L:11.2, W:2.50, g:0.32, belt:1.25, hood:1.22, H:3.05, c:[-0.498, -0.492, 0.485, 0.497], r:0.48, win:7, van:true}
};
const CAR_COL = [0xe6e6ea, 0xb4b8c0, 0x7e848c, 0x24282e, 0x2f5a8c, 0x24406a, 0xb8382e, 0x7a2a2a, 0x3c7a78, 0x47683c, 0xd8b04a, 0xc87a38, 0x9a8a6c, 0x5a4a6a, 0x8ab0c4];
const carRng = (x, z) => { let s = (Math.floor(Math.abs(x)*97.3) * 73856093 ^ Math.floor(Math.abs(z)*89.7) * 19349663 ^ (x < 0 ? 77 : 0) ^ (z < 0 ? 7919 : 0)) >>> 0 || 1;
  const f = (a = 0, b = 1) => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + (b - a)*(((t ^ t >>> 14) >>> 0)/4294967296); }; f(); return f; };
// Welcher Typ steht hier? maxL = Platz bis zum Nachbarn
function carSpec(a, maxL){ const r = carRng(a.x, a.z), ks = Object.keys(CAR_T).filter(k => CAR_T[k].p && CAR_T[k].L*1.03 <= Math.max(3.8, maxL)); let sum = 0; for (const k of ks) sum += CAR_T[k].p;
  let v = r(0, sum), k = ks[0]; for (const q of ks){ v -= CAR_T[q].p; if (v <= 0){ k = q; break; } } a.k = k; a.hl = CAR_T[k].L/2; a.hw = CAR_T[k].W/2; }
const CAR_M = new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide});
// Baut alle Autos eines Weltstücks in EIN Netz (weniger Zeichenaufrufe als vorher)
function carMesh(list){
  const P = [], N = [], C = [], tmp = new THREE.Color(), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), nn = new THREE.Vector3(), q = new THREE.Quaternion(), qr = new THREE.Quaternion();
  let ox = 0, oy = 0, oz = 0;
  const V = (p, o) => o.set(p[0], p[1], p[2]).applyQuaternion(q);
  const hex = h => { tmp.setHex(h); return [tmp.r, tmp.g, tmp.b]; };
  // Dreieck; ref = Punkt im Inneren, damit die Fläche immer nach außen zeigt
  const tri = (a, b, c, ca, cb, cc, ref) => { V(a, A); V(b, B); V(c, D); nn.copy(B).sub(A).cross(D.clone().sub(A)); if (nn.lengthSq() < 1e-10) return; nn.normalize();
    let sw = false; if (ref){ const m = V(ref, new THREE.Vector3()); if (nn.dot(A.clone().sub(m)) < 0){ sw = true; nn.negate(); } }
    for (const [v, k] of sw ? [[A, ca], [D, cc], [B, cb]] : [[A, ca], [B, cb], [D, cc]]){ P.push(v.x + ox, v.y + oy, v.z + oz); N.push(nn.x, nn.y, nn.z); C.push(k[0], k[1], k[2]); } };
  const quad = (a, b, c, d, col, ref) => { tri(a, b, c, col, col, col, ref); tri(a, c, d, col, col, col, ref); };
  const poly = (pts, col, ref) => { for (let i = 1; i < pts.length - 1; i++) tri(pts[0], pts[i], pts[i + 1], col, col, col, ref); };
  const box = (x, y, z, sx, sy, sz, col, f = p => p) => { const v = []; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) v.push(f([x + i*sx/2, y + j*sy/2, z + k*sz/2])); const m = f([x, y, z]);
    for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) quad(v[a], v[b], v[c], v[d], col, m); };
  const disc = (x, y, z, r, n, col, sd, half) => { const pts = []; for (let i = 0; i <= n; i++){ const t = half ? i/n*Math.PI : i/n*Math.PI*2; pts.push([x + Math.cos(t)*r, y + Math.sin(t)*r, z]); } poly(pts, col, [x, y, z - sd]); };
  for (const a of list){
    const r = carRng(a.x, a.z); r(); const T = CAR_T[a.k || 'kompakt'], big = a.k === 'bus', L = T.L*r(0.97, 1.02), w = T.W/2, H = T.H*r(0.98, 1.03), belt = T.belt, c = T.c.map(v => v*L);
    const taxi = a.k === 'limo' && r() < 0.14, rett = a.k === 'bulli' && r() < 0.16;
    // Lack: ausgeblichen, staubig, unten rostig
    const base = new THREE.Color(big ? [0xd8c050, 0xb8483a, 0xe4e2da][Math.floor(r(0, 3))] : taxi ? 0xe8ddb0 : rett ? 0xeceae4 : CAR_COL[Math.floor(r(0, CAR_COL.length))]);
    base.multiplyScalar(r(0.88, 1.06)).lerp(tmp.setHex(0x9a8f7c), r(0.05, 0.34)); const old = r(), low = base.clone().lerp(tmp.setHex(0x6b4630), 0.25 + old*0.4);
    const pc = [base.r, base.g, base.b], lc = [low.r, low.g, low.b], roofC = r() < 0.08 && !big ? hex(0x2a2c30) : pc;
    const dark = hex(0x1b1d20), tyre = hex(0x232426), rim = hex([0xa6abb2, 0x8a8f96, 0x5c6066, 0xc0c4c8][Math.floor(r(0, 4))]), trim = hex(0x33363a), rustC = hex(0x7a4526), mossC = hex([0x5c7a36, 0x4f6e34, 0x6d8440][Math.floor(r(0, 3))]);
    const glassC = () => r() < 0.22 ? hex(0x14171a) : (tmp.setHex(0x5b7685).lerp(new THREE.Color(0x8c9484), r(0, 0.5)), [tmp.r, tmp.g, tmp.b]);
    // Lage: steht schief, wenn Reifen platt sind; umgekippte liegen auf der Seite
    const flat = [0, 1, 2, 3].map(() => r() < 0.3), gone = r() < 0.12 ? Math.floor(r(0, 4)) : -1, sink = flat.filter(Boolean).length*0.018;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), a.rot); if (a.tip) q.multiply(qr.setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI/2*(r() < 0.5 ? 1 : -1))); else q.multiply(qr.setFromEuler(new THREE.Euler((flat[0] + flat[2] - flat[1] - flat[3])*0.012, 0, (flat[0] + flat[1] - flat[2] - flat[3])*0.006)));
    ox = a.x; oy = a.tip ? w + 0.02 : 0.03 - sink; oz = a.z; const cen = [0, (T.g + belt)/2, 0]; if (a.tip){ const m = V([0, H*0.45, 0], new THREE.Vector3()); ox -= m.x; oz -= m.z; }
    // ---- Karosserie: Querschnitte von hinten nach vorn, dazwischen Flächen
    const ring = (x, top, k) => [[-w*0.9*k, T.g], [-w*k, T.g + 0.2], [-w*k, top - 0.13], [-w*0.9*k, top], [w*0.9*k, top], [w*k, top - 0.13], [w*k, T.g + 0.2], [w*0.9*k, T.g]].map(([z, y]) => [x, y, z]);
    const hoodTop = T.hood, tail = T.bed ? belt - 0.42 : a.k === 'limo' || a.k === 'sport' || T.round ? belt - 0.05 : belt - 0.02;
    const st = big ? [[-L/2, belt, 0.97], [-L/2 + 0.15, belt, 1], [L/2 - 0.15, belt, 1], [L/2, belt, 0.96]]
      : T.round ? [[-L/2, tail - 0.3, 0.72], [-L/2 + 0.22, tail - 0.1, 0.92], [c[0], tail, 1], [c[3], belt, 1], [L*0.38, hoodTop, 0.94], [L/2 - 0.12, hoodTop - 0.12, 0.84], [L/2, hoodTop - 0.32, 0.66]]
      : [[-L/2, tail - 0.1, 0.92], [-L/2 + 0.16, tail, 0.985], [T.bed ? c[0] - 0.02 : c[0], tail, 1], [T.bed ? c[0] : c[0] + 0.02, belt, 1], [c[3], belt, 1], [L/2 - 0.42, hoodTop, 0.985], [L/2 - 0.1, hoodTop - 0.07, 0.94], [L/2, hoodTop - 0.2, 0.86]];
    const rings = st.map(s => ring(...s));
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < 8; j++){ const k = (j + 1) % 8, R1 = rings[i], R2 = rings[i + 1], cj = j === 0 || j === 7 ? lc : pc, ck = k === 0 || k === 7 ? lc : pc, m = [(R1[0][0] + R2[0][0])/2, cen[1], 0]; if (j === 7) continue;
      const ca = j === 1 ? lc : cj, cb = k === 6 ? lc : ck; tri(R1[j], R1[k], R2[k], ca, cb, cb, m); tri(R1[j], R2[k], R2[j], ca, cb, ca, m); }
    quad([-L/2, T.g, -w*0.8], [L/2, T.g, -w*0.8], [L/2, T.g, w*0.8], [-L/2, T.g, w*0.8], dark, cen);
    poly(rings[0], pc, cen); poly(rings[rings.length - 1], pc, cen);
    // Stoßstangen, Grill, Lichter, Kennzeichen
    const kF = st[st.length - 1][2], fH = st[st.length - 1][1], rH = st[0][1];
    box(L/2 + 0.03, T.g + 0.13, 0, 0.14, 0.2, w*2*kF*1.04, r() < 0.5 ? trim : lc); if (r() > 0.1) box(-L/2 - 0.03, T.g + 0.13, 0, 0.14, 0.2, w*1.84, r() < 0.5 ? trim : lc);
    box(L/2 + 0.01, T.g + 0.34, 0, 0.05, Math.max(0.1, fH - T.g - 0.42), w*0.95*kF, dark);
    const lamp = r() < 0.15 ? dark : hex(0xe8e6d4); for (const sd of [-1, 1]){ T.round ? disc(0, 0, 0, 0, 3, lamp, 1) : 0; box(L/2 - 0.02, fH - 0.13, sd*w*kF*0.74, 0.1, T.round ? 0.24 : 0.15, T.round ? 0.24 : w*0.36, sd > 0 ? lamp : hex(0xdcd8c4)); box(-L/2 - 0.005, rH - 0.2, sd*w*0.76, 0.06, a.k === 'suv' || T.van ? 0.34 : 0.17, w*0.26, hex(0x9a2622)); }
    if (r() > 0.2) box(L/2 + 0.105, T.g + 0.14, 0, 0.012, 0.11, 0.5, hex(0xe8e8e0)); box(-L/2 - 0.045 - 0.06, T.g + 0.16, 0, 0.012, 0.11, 0.5, hex(0xe8e8e0));
    // ---- Fahrgastzelle: lackierter Rahmen, darin versenkt wirkende Scheiben
    const wb = w*0.9, wt = w*(big ? 0.88 : T.van ? 0.82 : 0.71), y0 = belt - 0.01, yT = H, cm = [(c[0] + c[3])/2, (belt + H)/2, 0];
    const b4 = sd => [[c[0], y0, sd*wb], [c[1], yT - 0.05, sd*wt], [c[2], yT - 0.05, sd*wt], [c[3], y0, sd*wb]], Lf = b4(-1), Rt = b4(1);
    quad(...Lf, pc, cm); quad(...Rt, pc, cm); quad(Lf[0], Lf[1], Rt[1], Rt[0], pc, cm); quad(Lf[3], Lf[2], Rt[2], Rt[3], pc, cm);
    { const i = 0.16, z = wt - 0.1, t = [[c[1] + i, yT, -z], [c[2] - i, yT, -z], [c[2] - i, yT, z], [c[1] + i, yT, z]]; quad(...t, roofC, cm); const e = [Lf[1], Lf[2], Rt[2], Rt[1]]; for (let k = 0; k < 4; k++) quad(e[k], e[(k + 1) % 4], t[(k + 1) % 4], t[k], roofC, cm); }
    const mixP = (p1, p2, t) => p1.map((v, i) => v + (p2[i] - v)*t);
    const pane = (f, u0, u1, v0, v1, col, out) => { const S = (u, v) => { const p = mixP(mixP(f[0], f[3], u), mixP(f[1], f[2], u), v); return [p[0] + out[0], p[1] + out[1], p[2] + out[2]]; }; quad(S(u0, v0), S(u0, v1), S(u1, v1), S(u1, v0), col, cm); };
    pane([Lf[3], Lf[2], Rt[2], Rt[3]], 0.07, 0.93, 0.08, 0.93, glassC(), [0.014, 0.01, 0]); if (!T.van || big || r() < 0.6) pane([Lf[0], Lf[1], Rt[1], Rt[0]], 0.09, 0.91, big ? 0.35 : 0.12, 0.9, glassC(), [-0.014, 0.01, 0]);
    const panel = T.van && !big && r() < 0.55;   // Kastenwagen: hinten Blech statt Fenster
    for (const [f, sd] of [[Lf, -1], [Rt, 1]]) for (let k = 0; k < T.win; k++){ if (panel && k < T.win - 1) continue; const u0 = 0.05 + k*0.9/T.win, u1 = 0.05 + (k + 1)*0.9/T.win; pane(f, u0 + 0.012, u1 - (k < T.win - 1 ? 0.022 : 0.012), 0.1, 0.9, glassC(), [0, 0.003, sd*0.014]); }
    // Türfugen, Griffe, Zierleiste, Spiegel
    if (!big) for (const sd of [-1, 1]){ const z = sd*(w + 0.004), xs = T.win === 1 ? [c[3] - 0.1, c[0] + (T.bed ? 0.1 : (c[3] - c[0])*0.38)] : [c[3] - 0.12, (c[0] + c[3])/2 + 0.06, c[0] + (c[3] - c[0])*0.18];
      for (const x of xs) box(x, (T.g + belt)/2 + 0.02, z, 0.018, belt - T.g - 0.3, 0.012, dark); for (const x of xs.slice(1)) box(x + 0.18, belt - 0.2, z, 0.16, 0.03, 0.03, trim);
      if (r() < 0.45) box((c[0] + c[3])/2, T.g + 0.3, z, (c[3] - c[0])*0.92, 0.05, 0.015, trim);
      if (r() > 0.18) box(c[3] - 0.18, belt + 0.09, sd*(w + 0.06), 0.1, 0.13, 0.2, r() < 0.5 ? pc : trim); }
    // ---- Räder: Radkasten, Reifen, Felge; manche platt, manche geklaut
    const ax = big ? [L*0.29, -L*0.24] : [L*0.315, -L*0.295];
    for (let k = 0; k < 4; k++){ const x = ax[k >> 1], sd = k % 2 ? 1 : -1, zo = sd*(w + 0.008), R = T.r, arch = []; for (let i = 0; i <= 8; i++){ const t = i/8*Math.PI; arch.push([x + Math.cos(t)*R*1.2, Math.max(T.g, R*0.9) + Math.sin(t)*R*0.98, zo]); } arch.push([x - R*1.2, T.g, zo], [x + R*1.2, T.g, zo]); poly(arch, dark, [x, R, 0]);
      if (k === gone){ box(x, R, sd*(w - 0.1), 0.2, 0.2, 0.16, rustC); continue; } const fy = flat[k] ? 0.86 : 1, n = 12, z1 = sd*(w - 0.2), z2 = sd*(w + 0.03), pt = (i, z, rr) => { const t = i/n*Math.PI*2; return [x + Math.cos(t)*rr*(fy < 1 ? 1.05 : 1), Math.max(0.0, R + Math.sin(t)*rr*1 - (1 - fy)*R*0.0), z]; }, m = [x, R, (z1 + z2)/2];
      for (let i = 0; i < n; i++) quad(pt(i, z1, R), pt(i + 1, z1, R), pt(i + 1, z2, R), pt(i, z2, R), tyre, m); disc(x, R, z2, R, n, tyre, sd); disc(x, R, z2 + sd*0.006, R*0.64, 10, r() < 0.12 ? rustC : rim, sd); disc(x, R, z2 + sd*0.012, R*0.18, 6, dark, sd);
      if (flat[k]) box(x, 0.05, sd*(w - 0.08), R*1.5, 0.08, 0.27, tyre);
      for (let i = 0; i < 5; i++){ const t = i/5*Math.PI*2 + 0.3; quad([x + Math.cos(t)*R*0.2, R + Math.sin(t)*R*0.2, z2 + sd*0.013], [x + Math.cos(t + 0.35)*R*0.55, R + Math.sin(t + 0.35)*R*0.55, z2 + sd*0.013], [x + Math.cos(t + 0.75)*R*0.55, R + Math.sin(t + 0.75)*R*0.55, z2 + sd*0.013], [x + Math.cos(t + 0.9)*R*0.2, R + Math.sin(t + 0.9)*R*0.2, z2 + sd*0.013], trim, m); } }
    // ---- Besonderes je Typ
    if (T.round) for (const sd of [-1, 1]) for (const x of ax) box(x, T.r*2 + 0.1, sd*(w + 0.02), T.r*2.3, 0.1, 0.22, pc);
    if (T.bed){ const x0 = -L/2 + 0.1, x1 = c[0] - 0.06; for (const sd of [-1, 1]) box((x0 + x1)/2, belt - 0.22, sd*(w - 0.05), x1 - x0, 0.42, 0.09, pc); box(x0, belt - 0.22, 0, 0.09, 0.42, w*1.9, pc); quad([x0, tail + 0.012, -w*0.88], [x1, tail + 0.012, -w*0.88], [x1, tail + 0.012, w*0.88], [x0, tail + 0.012, w*0.88], dark, cen);
      if (r() < 0.6) for (let i = 0; i < 3; i++){ const s = r(0.3, 0.55); box(r(x0 + 0.4, x1 - 0.4), tail + s/2, r(-0.45, 0.45), s, s, s*r(0.8, 1.4), hex([0x8a6a44, 0x5a6a4a, 0x6a6e74][i])); } }
    if (taxi) box(0, H + 0.09, 0, 0.16, 0.16, 0.5, hex(0xf0c020));
    if (rett){ for (const sd of [-1, 1]) box(-0.1, T.g + 0.45, sd*(w + 0.004), L*0.86, 0.2, 0.014, hex(0xd8542a)); box(c[2] - 0.35, H + 0.07, 0, 0.26, 0.14, wt*1.5, hex(0x2f62b0)); }
    if (big){ for (const sd of [-1, 1]) box(0, belt - 0.32, sd*(w + 0.006), L*0.96, 0.14, 0.014, hex(0x3a3d42)); box(L/2 - 0.02, H - 0.3, 0, 0.09, 0.28, w*1.2, dark); box(-L*0.15, H + 0.12, 0, 2, 0.24, 1.3, hex(0xb8b8b2)); for (const x of [L*0.4, -L*0.02]) box(x, (T.g + H)/2 - 0.15, w*0.955, 1.1, H - T.g - 0.6, 0.09, hex(0x2c3a42)); }
    if (!big && !T.bed && !taxi && !rett && a.k !== 'sport'){ const v = r(); if (v < 0.07) box((c[1] + c[2])/2, H + 0.2, 0.05, 1.5, 0.3, 0.7, hex(0x2c2f34)); else if (v < 0.2) for (const sd of [-1, 1]) box((c[1] + c[2])/2, H + 0.05, sd*(wt - 0.12), (c[2] - c[1])*0.85, 0.04, 0.05, hex(0x8a9096)); }
    if (!big && !a.tip && !T.van && r() < 0.09){ const s = r(0.7, 1.05), x0 = c[3] + 0.06, len = L/2 - 0.12 - x0;   // offene Motorhaube
      box(x0 + len/2, belt - 0.05, 0, len*0.9, 0.05, w*1.3, dark); box(x0 + len/2, belt, 0, len, 0.04, w*1.7, pc, p => { const u = p[0] - x0, v = p[1] - belt; return [x0 + u*Math.cos(s) - v*Math.sin(s), belt + u*Math.sin(s) + v*Math.cos(s), p[2]]; }); }
    if (!big && !a.tip && r() < 0.1){ const sd = r() < 0.5 ? -1 : 1, s = r(0.6, 1.1), xh = c[3] - 0.12, len = 1.0;   // offene Tür
      box(xh - len/2, (T.g + belt)/2 + 0.03, sd*w, len, belt - T.g - 0.18, 0.07, pc, p => { const u = xh - p[0], v = (p[2] - sd*w); return [xh - u*Math.cos(s), p[1], sd*w + sd*u*Math.sin(s) + v*Math.cos(s)]; }); box(xh - 0.52, (T.g + belt)/2 + 0.02, sd*(w + 0.004), 0.92, belt - T.g - 0.2, 0.012, hex(0x15171a)); }
    // ---- 80 Jahre Natur: Rostflecken, Moos, Laub, Gras an den Rädern
    const blob = (x, y, z, s, col, up, sd) => { const pts = []; for (let i = 0; i < 7; i++){ const t = i/7*Math.PI*2, k = s*r(0.6, 1.15); pts.push(up ? [x + Math.cos(t)*k*1.3, y, z + Math.sin(t)*k] : [x + Math.cos(t)*k*1.4, y + Math.sin(t)*k*0.6, z]); } poly(pts, col, up ? [x, y - 1, z] : [x, y, z - sd]); };
    for (let i = 0; i < 1 + old*4; i++){ const sd = r() < 0.5 ? -1 : 1; blob(r(-L*0.42, L*0.4), T.g + r(0.24, Math.max(0.3, belt - T.g - 0.28)), sd*(w + 0.006), r(0.06, 0.16), rustC, false, sd); }
    if (r() < 0.65) blob((c[1] + c[2])/2 + r(-0.3, 0.3), H + 0.008, r(-0.25, 0.25), r(0.2, 0.42), mossC, true); if (!big && old > 0.45 && !T.bed) blob((c[3] + L/2)/2 - 0.1, belt + 0.004, r(-0.3, 0.3), r(0.14, 0.26), mossC, true);
    if (!a.tip) for (let i = 0; i < 4 + old*8; i++){ const x = r(-L/2, L/2), sd = r() < 0.5 ? -1 : 1, z = sd*(w + r(-0.05, 0.16)), h = r(0.14, 0.4), t = r(-0.12, 0.12); tri([x - 0.05, -oy, z], [x + 0.05, -oy, z], [x + t, h, z + sd*0.08], mossC, mossC, hex(0x86a04c), [x, 0, 0]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, CAR_M); m.castShadow = true; m.receiveShadow = true; return m;
}
