// ============================================================ Götterfiguren (Skelett, individuelle Sitzhaltungen, Details) – für das Intro
(() => {
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), DOWN = V3(0, -1, 0);
const std = (color, o = {}) => { const p = {color}; for (const k of ['side', 'transparent', 'opacity', 'flatShading', 'emissive', 'emissiveIntensity']) if (o[k] !== undefined) p[k] = o[k]; return new THREE.MeshLambertMaterial(p); };
const glow = (color, e = color, i = 1) => new THREE.MeshLambertMaterial({color, emissive:e, emissiveIntensity:i});
const GOLD = std(0xe2b84a, {metalness:0.65, roughness:0.3}), SILVER = std(0xd8dde6, {metalness:0.7, roughness:0.28}), STEEL = std(0xc8ccd4, {metalness:0.8, roughness:0.25}), DARK = std(0x2a2420), LEATHER = std(0x5a3a24, {roughness:0.85});
const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
function M(g, m, p = [0,0,0], r = [0,0,0], s = [1,1,1], parent){ const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.set(...r); o.scale.set(...s);  if (parent) parent.add(o); return o; }
const G = new THREE.Group();
// Knochen: Gruppe am Gelenk, Mesh entlang -y, Kindgelenk am Ende
function bone(parent, pos, len, r0, r1, mat){ const j = new THREE.Group(); j.position.copy(pos); parent.add(j); M(new THREE.CylinderGeometry(r1, r0, len, 16), mat, [0, -len/2, 0], [0,0,0], [1,1,1], j); M(new THREE.SphereGeometry(r0*1.02, 14, 10), mat, [0,0,0], [0,0,0], [1,1,1], j); const end = new THREE.Group(); end.position.y = -len; j.add(end); j.userData = {len, end}; return j; }
function aim(g, dirW){ g.parent.updateMatrixWorld(true); const pq = g.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); g.quaternion.setFromUnitVectors(DOWN, dirW.clone().applyQuaternion(pq).normalize()); g.updateMatrixWorld(true); }
function ik(a, T, pole){   // a = oberer Knochen, a.userData.end trägt den unteren
  const b = a.userData.end.children[0], L1 = a.userData.len, L2 = b.userData.len;
  const S = a.getWorldPosition(V3()), d = T.clone().sub(S), dist = Math.min(Math.max(d.length(), 0.02), (L1 + L2)*0.995), dir = d.normalize();
  const A = (L1*L1 - L2*L2 + dist*dist)/(2*dist), H = Math.sqrt(Math.max(0, L1*L1 - A*A)), p = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
  const E = S.clone().addScaledVector(dir, A).addScaledVector(p, H); aim(a, E.clone().sub(S)); aim(b, S.clone().addScaledVector(dir, dist).sub(E));
}
function setWorldQuat(g, q){ g.parent.updateMatrixWorld(true); const pq = g.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); g.quaternion.copy(pq.multiply(q)); g.updateMatrixWorld(true); }
function band(parent, r, y, n, mat, s = 0.012, sz = 1){ for (let k=0;k<n;k++){ const a = k/n*Math.PI*2; M(new THREE.OctahedronGeometry(s), mat, [Math.sin(a)*r, y, Math.cos(a)*r*sz], [0, a, 0], [1, 1.3, 0.5], parent); } }
// ---------------- Thron
function makeThrone(d){
  const t = new THREE.Group(), por = std(0xf4f0e8, {roughness:0.35}), acc = d.throne || GOLD;
  M(new THREE.BoxGeometry(0.66, 0.08, 0.56), por, [0, 0.46, -0.02], [0,0,0], [1,1,1], t); M(new THREE.BoxGeometry(0.62, 0.05, 0.5), std(d.cushion || 0x8a2a3a, {roughness:0.9}), [0, 0.51, -0.02], [0,0,0], [1,1,1], t);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) M(new THREE.CylinderGeometry(0.035, 0.045, 0.42, 10), por, [sx*0.29, 0.21, sz*0.23 - 0.02], [0,0,0], [1,1,1], t);
  M(new THREE.BoxGeometry(0.66, 1.25, 0.07), por, [0, 1.1, -0.3], [0,0,0], [1,1,1], t); M(new THREE.BoxGeometry(0.5, 1.0, 0.02), std(d.cushion || 0x8a2a3a, {roughness:0.9}), [0, 1.05, -0.26], [0,0,0], [1,1,1], t);
  M(new THREE.CylinderGeometry(0.33, 0.33, 0.07, 24, 1, false, -Math.PI/2, Math.PI), por, [0, 1.72, -0.3], [Math.PI/2, 0, 0], [1, 1, 1], t); M(new THREE.TorusGeometry(0.33, 0.015, 6, 24, Math.PI), acc, [0, 1.72, -0.26], [0,0,0], [1,1,1], t);
  M(new THREE.OctahedronGeometry(0.05), d.gem || glow(0xffe0a0, 0xffc060, 0.6), [0, 1.86, -0.25], [0,0,0], [1, 1.4, 0.5], t);
  for (const sx of [-1, 1]){ M(new THREE.BoxGeometry(0.07, 0.05, 0.5), por, [sx*0.34, 0.76, -0.04], [0,0,0], [1,1,1], t); M(new THREE.CylinderGeometry(0.03, 0.035, 0.26, 10), por, [sx*0.34, 0.61, 0.17], [0,0,0], [1,1,1], t); M(new THREE.SphereGeometry(0.045, 12, 8), acc, [sx*0.34, 0.79, 0.2], [0,0,0], [1,1,1], t); M(new THREE.BoxGeometry(0.075, 0.012, 0.5), acc, [sx*0.34, 0.79, -0.04], [0,0,0], [1,1,1], t); }
  M(new THREE.BoxGeometry(0.68, 0.015, 0.58), acc, [0, 0.42, -0.02], [0,0,0], [1,1,1], t);
  return t;
}
// ---------------- Figur mit Skelett
function makeDeity(d){
  const root = new THREE.Group(), w = d.sex === 'w', strong = d.build === 'strong', armor = !!d.armor, robed = !armor;
  const skin = std(d.skin || 0xf0c8a0, {roughness:0.55}), robe = std(d.robe), robe2 = std(d.robe2 || d.robe), trim = d.trim === 'silver' ? SILVER : GOLD, hair = std(d.hair, {roughness:0.72});
  const plate = std(d.plate || d.robe, {metalness:0.45, roughness:0.38});
  const P = new THREE.Group(); root.add(P);   // Becken
  // --- Beine
  const legs = [-1, 1].map(sx => {
    const th = bone(P, V3(sx*0.095, -0.02, 0), 0.44, robed ? 0.088 : (strong ? 0.085 : 0.078), robed ? 0.075 : 0.062, robed ? robe : std(d.robe2 || 0x3a2a22));
    const sh = bone(th.userData.end, V3(), 0.42, robed ? 0.072 : 0.06, robed ? 0.095 : 0.045, robed ? robe : std(d.robe2 || 0x3a2a22));
    if (robed){ M(new THREE.TorusGeometry(0.094, 0.01, 6, 24), trim, [0, -0.41, 0], [Math.PI/2, 0, 0], [1,1,1], sh); band(sh, 0.093, -0.38, 12, trim, 0.009); }
    else { M(new THREE.CylinderGeometry(0.068, 0.062, 0.24, 14), d.greaves ? plate : LEATHER, [0, -0.3, 0.005], [0,0,0], [1,1,1], sh); M(new THREE.TorusGeometry(0.068, 0.012, 6, 16), d.greaves ? trim : LEATHER, [0, -0.18, 0.005], [Math.PI/2, 0, 0], [1,1,1], sh); if (d.greaves) M(new THREE.SphereGeometry(0.06, 12, 8, 0, Math.PI*2, 0, Math.PI/2), plate, [0, 0.0, 0.02], [0.4,0,0], [1, 0.8, 1], sh); }
    const ank = new THREE.Group(); sh.userData.end.add(ank);
    M(new THREE.SphereGeometry(0.06, 12, 8), robed ? (d.shoe ? std(d.shoe) : GOLD) : LEATHER, [0, -0.03, 0.06], [0,0,0], [0.9, 0.55, 1.7], ank);
    return {th, sh, ank, sx};
  });
  // Hüftteil / Rock
  if (robed){ M(lathe([[0.17, 0.16], [0.2, 0.05], [0.235, -0.06], [0.2, -0.12], [0, -0.12]], 32), robe, [0,0,0], [0,0,0], [1, 1, 0.9], P); }
  else { M(lathe([[0.16, 0.16], [0.18, 0.05], [0.2, -0.05], [0, -0.06]]), std(d.robe2 || 0x3a2a22), [0,0,0], [0,0,0], [1,1,0.85], P);
    for (let k=0;k<10;k++){ const a = -1.4 + k*0.31; M(new THREE.BoxGeometry(0.085, 0.2, 0.014), k % 2 ? plate : std(d.robe), [Math.sin(a)*0.205, -0.07, Math.cos(a)*0.18], [0.25, a, 0], [1,1,1], P); M(new THREE.SphereGeometry(0.009, 6, 4), trim, [Math.sin(a)*0.21, 0.02, Math.cos(a)*0.186], [0,0,0], [1,1,1], P); } }
  // --- Oberkörper
  const SP = new THREE.Group(); SP.position.y = 0.14; P.add(SP);
  const tp = w ? [[0.15, -0.12], [0.125, 0.0], [0.148, 0.14], [0.165, 0.23], [0.15, 0.31], [0.11, 0.37], [0.045, 0.42]] : strong ? [[0.18, -0.12], [0.17, 0.0], [0.22, 0.16], [0.25, 0.28], [0.2, 0.37], [0.06, 0.43]] : [[0.165, -0.12], [0.15, 0.0], [0.185, 0.16], [0.2, 0.28], [0.16, 0.37], [0.05, 0.43]];
  M(lathe(tp), armor ? plate : robe2, [0,0,0], [0,0,0], [1, 1, 0.72], SP);
  if (armor){   // Brustpanzer: Mittelgrat, Bauchschienen, Nieten
    M(new THREE.BoxGeometry(0.012, 0.3, 0.02), trim, [0, 0.16, (strong ? 0.25 : 0.2)*0.72 - 0.005], [-0.08, 0, 0], [1,1,1], SP);
    for (let k=0;k<3;k++) M(new THREE.TorusGeometry(strong ? 0.185 : 0.16, 0.008, 6, 28, Math.PI*0.8), trim, [0, -0.04 + k*0.055, 0], [Math.PI/2, 0, Math.PI*0.1], [1, 0.74, 1], SP);
    for (const sx of [-1, 1]) for (let k=0;k<3;k++) M(new THREE.SphereGeometry(0.009, 6, 4), trim, [sx*0.09, 0.1 + k*0.06, 0.165*(strong ? 1.2 : 1)], [0,0,0], [1,1,1], SP);
  } else {   // Gewand: Brustlatz mit Stickerei, Kragenband
    M(new THREE.BoxGeometry(w ? 0.12 : 0.14, 0.34, 0.012), std(d.robe), [0, 0.15, (w ? 0.15 : 0.19)*0.72 + 0.004], [-0.06, 0, 0], [1,1,1], SP);
    for (let k=0;k<6;k++) M(new THREE.OctahedronGeometry(0.013), trim, [0, 0.02 + k*0.05, (w ? 0.15 : 0.19)*0.72 + 0.014 - k*0.001], [0, 0, Math.PI/4], [1, 1, 0.4], SP);
    M(new THREE.TorusGeometry(w ? 0.105 : 0.12, 0.018, 8, 28), trim, [0, 0.35, 0.0], [Math.PI/2 - 0.15, 0, 0], [1, 0.8, 1], SP); band(SP, w ? 0.115 : 0.13, 0.33, 16, trim, 0.01, 0.78);
  }
  // Gürtel mit Schnalle und hängenden Enden
  M(new THREE.TorusGeometry(w ? 0.135 : 0.157, 0.022, 8, 30), armor ? LEATHER : trim, [0, -0.06, 0], [Math.PI/2, 0, 0], [1, 0.76, 1], SP);
  M(new THREE.BoxGeometry(0.06, 0.05, 0.02), trim, [0, -0.06, (w ? 0.135 : 0.157)*0.76 + 0.01], [0,0,0], [1,1,1], SP); M(new THREE.OctahedronGeometry(0.014), d.gem || glow(0xd02040, 0x801020, 0.4), [0, -0.06, (w ? 0.135 : 0.157)*0.76 + 0.024], [0,0,0], [1,1,0.5], SP);
  // Schulterumhang / Pelzkragen
  if (d.mantle){ M(lathe([[0.06, 0.45], [0.2, 0.4], [0.27, 0.3], [0.27, 0.26]], 32), std(d.mantle, {side:THREE.DoubleSide}), [0,0,0], [0,0,0], [1, 1, 0.8], SP); band(SP, 0.27, 0.27, 24, trim, 0.012, 0.8); }
  if (d.fur){ M(new THREE.TorusGeometry(0.17, 0.05, 10, 28), std(0xf6f2ea, {roughness:1}), [0, 0.38, -0.01], [Math.PI/2, 0, 0], [1, 0.8, 0.7], SP); for (let k=0;k<12;k++){ const a = k/12*Math.PI*2; M(new THREE.SphereGeometry(0.008, 6, 4), DARK, [Math.sin(a)*0.17, 0.4, Math.cos(a)*0.136], [0,0,0], [1, 1.6, 1], SP); } }
  if (d.cape){ const c = M(new THREE.CylinderGeometry(0.2, 0.34, 0.95, 24, 1, true, Math.PI*0.6, Math.PI*0.8), std(d.cape, {side:THREE.DoubleSide}), [0, -0.12, -0.03], [0,0,0], [1, 1, 0.55], SP); }
  // Schulterpanzer (mehrlagig)
  const sh = strong ? 0.25 : w ? 0.18 : 0.21;
  if (armor) for (const sx of [-1, 1]) for (let k=0;k<3;k++) M(new THREE.SphereGeometry(0.115 - k*0.012, 16, 10, 0, Math.PI*2, 0, Math.PI/2), k ? plate : trim, [sx*(sh + 0.01 + k*0.012), 0.34 - k*0.04, 0], [0, 0, -sx*(0.35 + k*0.2)], [1, 0.7, 1], SP);
  // --- Hals und Kopf
  M(new THREE.CylinderGeometry(0.045, 0.052, 0.1, 12), skin, [0, 0.44, 0], [0,0,0], [1,1,1], SP);
  const NK = new THREE.Group(); NK.position.y = 0.5; SP.add(NK); const H = new THREE.Group(); H.position.y = 0.065; NK.add(H);
  buildHead(H, d, skin, hair, trim, w);
  // --- Arme
  const sleeve = armor ? std(d.robe2 || d.robe) : robe2;
  const arms = [-1, 1].map(sx => {
    const up = bone(SP, V3(sx*sh, 0.33, 0), 0.29, strong ? 0.068 : 0.054, strong ? 0.058 : 0.046, sleeve);
    const lo = bone(up.userData.end, V3(), 0.26, strong ? 0.056 : 0.044, 0.035, skin);
    if (robed){ M(new THREE.CylinderGeometry(0.052, 0.074, 0.17, 16, 1, true), std(d.robe2 || d.robe, {side:THREE.DoubleSide}), [0, -0.085, 0], [0,0,0], [1,1,1], lo); M(new THREE.TorusGeometry(0.074, 0.007, 6, 18), trim, [0, -0.17, 0], [Math.PI/2, 0, 0], [1,1,1], lo); }
    else { M(new THREE.CylinderGeometry(0.054, 0.048, 0.13, 12), d.bracer ? plate : LEATHER, [0, -0.15, 0], [0,0,0], [1,1,1], lo); for (const y of [-0.095, -0.205]) M(new THREE.TorusGeometry(0.052, 0.007, 6, 14), trim, [0, y, 0], [Math.PI/2, 0, 0], [1,1,1], lo); }
    const hand = new THREE.Group(); lo.userData.end.add(hand);
    M(new THREE.SphereGeometry(0.04, 12, 8), skin, [0, -0.03, 0], [0,0,0], [0.85, 1.15, 0.62], hand);
    M(new THREE.CapsuleGeometry(0.013, 0.04, 4, 6), skin, [sx*-0.034, -0.02, 0.012], [0, 0, sx*0.6], [1,1,1], hand);   // Daumen
    if (d.rings) M(new THREE.TorusGeometry(0.014, 0.004, 6, 10), trim, [0, -0.06, 0], [Math.PI/2, 0, 0], [1,1,1], hand);
    return {up, lo, hand, sx};
  });
  root.userData = {P, SP, NK, H, legs, arms};
  return root;
}
function buildHead(H, d, skin, hair, trim, w){
  const m = (g, mat, p, r, s) => M(g, mat, p, r, s, H);
  m(new THREE.SphereGeometry(0.103, 28, 20), skin, [0, 0, 0], [0,0,0], [0.9, 1.1, 0.98]);
  m(new THREE.SphereGeometry(0.068, 18, 12), skin, [0, -0.043, 0.018], [0,0,0], [w ? 0.76 : 0.84, 0.68, 0.82]);   // Kiefer
  if (w && d.blush !== false) for (const sx of [-1, 1]) m(new THREE.SphereGeometry(0.022, 12, 8), std(0xf0b0a0, {roughness:0.6}), [sx*0.05, -0.02, 0.075], [0,0,0], [1, 0.6, 0.35]);   // Wangen
  m(new THREE.SphereGeometry(0.0105, 12, 8), skin, [0, -0.019, 0.106], [0,0,0], [1.0, 0.85, 0.9]);   // Nasenspitze
  m(new THREE.CylinderGeometry(0.006, 0.011, 0.045, 8), skin, [0, 0.0, 0.103], [0.35, 0, 0], [1, 1, 0.9]);   // Nasenrücken
  const eyeC = d.eyes || 0xf2c45a, irisM = glow(eyeC, eyeC, 0.35), white = std(0xfaf6ee, {roughness:0.3}), lidM = std(new THREE.Color(d.skin || 0xf0c8a0).multiplyScalar(0.85).getHex());
  for (const sx of [-1, 1]){
    m(new THREE.SphereGeometry(0.017, 14, 10), white, [sx*0.037, 0.02, 0.087], [0, 0, sx*-0.12], [1.45, 0.75, 0.62]);
    m(new THREE.SphereGeometry(0.0115, 12, 8), irisM, [sx*0.036, 0.019, 0.098], [0,0,0], [1, 1, 0.5]);
    m(new THREE.SphereGeometry(0.0048, 8, 6), DARK, [sx*0.036, 0.019, 0.1035], [0,0,0], [1, 1, 0.5]);
    m(new THREE.SphereGeometry(0.019, 12, 8, 0, Math.PI*2, 0, Math.PI*0.42), d.shadow ? std(d.shadow) : lidM, [sx*0.037, 0.021, 0.088], [-0.3 + (d.lid || 0), 0, sx*-0.12], [1.5, 0.9, 0.7]);   // Oberlid
    if (w) m(new THREE.BoxGeometry(0.04, 0.004, 0.008), DARK, [sx*0.04, 0.03, 0.098], [0, 0, sx*(-0.25)], [1,1,1]);   // Wimpern
    m(new THREE.BoxGeometry(0.048, 0.0065, 0.012), d.brow ? std(d.brow) : hair, [sx*0.038, 0.052 + (d.frown ? -0.004 : 0), 0.092], [0, sx*0.1, sx*(d.frown ? 0.28 : -0.1)], [1,1,1]);
    m(new THREE.SphereGeometry(0.017, 8, 6), skin, [sx*0.093, 0.0, 0.0], [0,0,0], [0.5, 1, 0.8]);   // Ohr
    if (d.earring) m(new THREE.TorusGeometry(0.01, 0.003, 6, 10), trim, [sx*0.097, -0.025, 0.0], [0, Math.PI/2, 0], [1,1,1]);
  }
  const lipM = std(w ? 0xc0545a : 0xa86058, {roughness:0.45});
  { const tube = (pts, r) => m(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => V3(x, y, z))), 20, r, 8, false), lipM, [0, 0, 0]);
    const s = d.smile || 0;   // Oberlippe mit Bogen, Unterlippe voller; Mundwinkel je nach Stimmung
    tube([[-0.018, -0.047 + s, 0.088], [-0.008, -0.0435, 0.095], [0, -0.045, 0.097], [0.008, -0.0435, 0.095], [0.018, -0.047 + s, 0.088]], 0.0035);
    tube([[-0.015, -0.0485 + s*0.6, 0.089], [-0.006, -0.0535, 0.0945], [0.006, -0.0535, 0.0945], [0.015, -0.0485 + s*0.6, 0.089]], 0.0045); }
  // Gesichtszeichnungen
  if (d.mark === 'ember') for (const sx of [-1, 1]) for (let k=0;k<2;k++) m(new THREE.BoxGeometry(0.022, 0.004, 0.006), glow(0xff8030, 0xff5010, 1), [sx*(0.05 + k*0.008), -0.01 - k*0.012, 0.085], [0, sx*0.5, sx*0.3], [1,1,1]);
  if (d.mark === 'star') m(new THREE.OctahedronGeometry(0.01), glow(0xffffff, 0xbfd0ff, 1.2), [0, 0.07, 0.093], [0,0,0], [1, 1.4, 0.4]);
  if (d.mark === 'dot') m(new THREE.SphereGeometry(0.007, 8, 6), GOLD, [0, 0.067, 0.095], [0,0,0], [1,1,0.5]);
  if (d.mark === 'frost') for (let k=0;k<6;k++) m(new THREE.SphereGeometry(0.003, 6, 4), glow(0xffffff, 0xa0e0ff, 1), [(k % 2 ? 1 : -1)*(0.045 + (k % 3)*0.008), -0.005 - (k % 3)*0.008, 0.085], [0,0,0], [1,1,1]);
  if (d.mark === 'rune') m(new THREE.TorusGeometry(0.012, 0.0025, 4, 6), glow(0xffb040, 0xff8a20, 1), [0, 0.068, 0.094], [0,0,0], [1, 1.3, 1]);
  // ---- Haare
  const hs = d.hairStyle, cap = (rx = -0.5) => m(new THREE.SphereGeometry(0.113, 26, 16, 0, Math.PI*2, 0, Math.PI*0.5), hair, [0, 0.022, -0.01], [rx, 0, 0], [0.97, 1.12, 1.02]);
  const lock = (x, y, z, len, r, rx, rz, mat = hair) => m(new THREE.CapsuleGeometry(r, len, 4, 8), mat, [x, y, z], [rx, 0, rz], [1, 1, 0.75]);
  const strand = (sx, x0, len, r, z0 = 0.02, ph = 0) => { const pts = []; for (let k=0;k<=6;k++) pts.push(V3(sx*(x0 + Math.sin(k*1.3 + ph)*0.007), 0.0 - k*len/6, z0 - k*0.008)); m(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 6, false), hair, [0, 0, 0]); };
  if (hs !== 'bald' && hs !== 'hood'){ cap(); }
  if (hs === 'long' || hs === 'longwhite'){ for (let k=0;k<9;k++){ const a = -1.25 + k*0.31; lock(Math.sin(a)*0.085, -0.13 - Math.abs(a)*0.02, Math.cos(a)*-0.07 - 0.02, 0.24 + (k % 2)*0.04, 0.026, 0.15, -a*0.12); }
    for (const sx of [-1, 1]){ strand(sx, 0.092, 0.24, 0.009, 0.0, 0); strand(sx, 0.09, 0.2, 0.007, 0.025, 1.5); strand(sx, 0.097, 0.22, 0.008, -0.02, 3); }
    for (let k=0;k<5;k++) lock(-0.05 + k*0.025, 0.07, 0.085, 0.03, 0.014, 1.2, (k - 2)*0.15); }
  if (hs === 'bun'){ m(new THREE.SphereGeometry(0.055, 16, 12), hair, [0, 0.085, -0.085], [0,0,0], [1,1,1]); m(new THREE.TorusGeometry(0.05, 0.008, 6, 16), trim, [0, 0.07, -0.07], [0.9, 0, 0], [1,1,1]); for (const sx of [-1, 1]) m(new THREE.CylinderGeometry(0.003, 0.003, 0.14, 6), trim, [sx*0.02, 0.1, -0.09], [0.4, 0, sx*0.9], [1,1,1]); for (const sx of [-1, 1]) strand(sx, 0.088, 0.13, 0.006, 0.03, sx); }
  if (hs === 'braid'){ for (let k=0;k<9;k++) m(new THREE.SphereGeometry(0.03 - k*0.0018, 10, 8), hair, [0.03 + (k % 2 ? 0.008 : -0.008), -0.05 - k*0.045, -0.1 - Math.sin(k*0.35)*0.02], [0, 0, (k % 2 ? 0.4 : -0.4)], [1, 1.25, 0.9]); m(new THREE.TorusGeometry(0.018, 0.005, 6, 12), trim, [0.03, -0.46, -0.11], [Math.PI/2, 0, 0], [1,1,1]); for (let k=0;k<6;k++) lock(-0.06 + k*0.024, 0.075, 0.08, 0.025, 0.012, 1.3, (k - 2.5)*0.2); }
  if (hs === 'side'){ for (let k=0;k<7;k++){ const a = -1.1 + k*0.37; lock(Math.sin(a)*0.09, -0.07, Math.cos(a)*-0.075, 0.12, 0.03, 0.15, -a*0.15); } lock(0.06, 0.08, 0.07, 0.07, 0.022, 1.0, -0.9); }
  if (hs === 'short') for (let k=0;k<6;k++) lock(-0.06 + k*0.024, 0.08, 0.075, 0.02, 0.013, 1.25, (k - 2.5)*0.25);
  if (hs === 'flame'){ for (let k=0;k<13;k++){ const a = -1.5 + k*0.25, hh = 0.13 + (k % 3)*0.05, z = -0.02 - Math.abs(Math.cos(a))*0.04; m(new THREE.ConeGeometry(0.03, hh, 8), glow(0xff6a20, 0xff4a10, 0.8), [Math.sin(a)*0.075, 0.1 + Math.cos(a)*0.02, z], [-0.55, 0, -a*0.55]); m(new THREE.ConeGeometry(0.016, hh*0.6, 6), glow(0xffd040, 0xffb020, 1.1), [Math.sin(a)*0.075, 0.1 + Math.cos(a)*0.02 + hh*0.35, z - hh*0.18], [-0.55, 0, -a*0.55]); } }
  if (hs === 'hood'){ cap(); m(new THREE.SphereGeometry(0.138, 24, 16, 0, Math.PI*2, 0, Math.PI*0.62), std(d.hood || d.robe, {side:THREE.DoubleSide}), [0, 0.02, -0.045], [-0.9, 0, 0], [1, 1.15, 1.1]); m(new THREE.ConeGeometry(0.17, 0.45, 24, 1, true), std(d.hood || d.robe, {side:THREE.DoubleSide}), [0, -0.2, -0.07], [0.15, 0, 0], [1, 1, 0.7]); for (const sx of [-1, 1]) for (const off of [0, 0.012]){ const pts = []; for (let k=0;k<=6;k++) pts.push(V3(sx*(0.09 + off + Math.sin(k*1.3 + off*200)*0.007), 0.0 - k*0.03, 0.02 - off - k*0.008)); m(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0065 - off*0.15, 6, false), hair, [0, 0, 0]); } }
  // ---- Bart
  if (d.beard){ const n = d.beard === 'long' ? 7 : d.beard === 'full' ? 7 : 5, L = d.beard === 'long' ? 0.24 : d.beard === 'full' ? 0.12 : 0.05;
    for (let k=0;k<n;k++){ const a = -0.9 + k*1.8/(n - 1), ll = L*(1 - Math.abs(a)*0.35); lock(Math.sin(a)*0.06, -0.075 - ll/2, 0.05 + Math.cos(a)*0.03, ll, d.beard === 'short' ? 0.022 : 0.028, -0.12, a*0.15); }
    for (const sx of [-1, 1]) m(new THREE.CapsuleGeometry(0.011, 0.04, 4, 6), hair, [sx*0.022, -0.035, 0.1], [0, 0, sx*1.2], [1,1,0.8]);   // Schnurrbart
    if (d.beard === 'long') m(new THREE.TorusGeometry(0.016, 0.005, 6, 10), trim, [0, -0.27, 0.075], [Math.PI/2 - 0.1, 0, 0], [1,1,1]); }
  // ---- Kopfschmuck
  if (d.crown === 'king'){ m(new THREE.CylinderGeometry(0.112, 0.102, 0.065, 24, 1, true), std(0xe2b84a, {metalness:0.65, roughness:0.3, side:THREE.DoubleSide}), [0, 0.1, 0], [0,0,0], [1,1,1]); band(H, 0.112, 0.08, 18, std(0xc89a30, {metalness:0.6, roughness:0.35}), 0.008); for (let k=0;k<8;k++){ const a = k/8*Math.PI*2; m(new THREE.ConeGeometry(0.018, 0.09 + (k % 2)*0.045, 6), GOLD, [Math.sin(a)*0.108, 0.16 + (k % 2)*0.022, Math.cos(a)*0.108], [0,0,0], [1,1,1]); m(new THREE.SphereGeometry(0.009, 8, 6), k % 2 ? glow(0x3060e0, 0x1030a0, 0.5) : glow(0xd02040, 0x801020, 0.5), [Math.sin(a)*0.114, 0.1, Math.cos(a)*0.114], [0,0,0], [1,1,1]); } m(new THREE.OctahedronGeometry(0.02), glow(0xd02040, 0x801020, 0.5), [0, 0.12, 0.112], [0,0,0], [1, 1.4, 0.6]); }
  if (d.crown === 'circlet'){ m(new THREE.TorusGeometry(0.108, 0.007, 6, 30), trim, [0, 0.055, 0], [Math.PI/2 - 0.2, 0, 0], [1,1,1]); for (const sx of [-1, 1]) m(new THREE.SphereGeometry(0.03, 10, 6), std(0xf4f4ff), [sx*0.1, 0.06, -0.01], [0, 0, sx*0.6], [0.4, 1.4, 0.15]); m(new THREE.OctahedronGeometry(0.012), glow(0xa0c8ff, 0x6090ff, 0.6), [0, 0.07, 0.105], [0,0,0], [1, 1.3, 0.5]); }
  if (d.crown === 'leaves'){ m(new THREE.TorusGeometry(0.11, 0.007, 6, 30), std(0x5a7a3a), [0, 0.06, 0], [Math.PI/2 - 0.2, 0, 0], [1,1,1]); for (let k=0;k<18;k++){ const a = k/18*Math.PI*2; m(new THREE.SphereGeometry(0.022, 8, 6), std(k % 4 ? 0x6aa84a : 0x8ac060), [Math.sin(a)*0.112, 0.07 + Math.cos(a)*0.022, Math.cos(a)*0.112], [0, a, 0.6], [0.55, 1, 1.7]); } for (const [a, c] of [[0.5, 0xf4a0c0], [-0.6, 0xffffff], [2.6, 0xf4d060]]) m(new THREE.SphereGeometry(0.014, 8, 6), std(c), [Math.sin(a)*0.115, 0.085, Math.cos(a)*0.115], [0,0,0], [1,1,1]); }
  if (d.crown === 'ice') for (let k=-4;k<=4;k++) m(new THREE.ConeGeometry(0.012, 0.05 + (4 - Math.abs(k))*0.025, 5), new THREE.MeshLambertMaterial({color:0xdff4ff, emissive:0x6ab8e8, emissiveIntensity:0.5, transparent:true, opacity:0.9, roughness:0.12, metalness:0.1}), [Math.sin(k*0.24)*0.106, 0.105 + (4 - Math.abs(k))*0.01, Math.cos(k*0.24)*0.106], [0.3, 0, -k*0.1], [1,1,1]);
  if (d.crown === 'stone'){ m(new THREE.TorusGeometry(0.106, 0.01, 6, 24), std(0x6a6058), [0, 0.07, 0], [Math.PI/2 - 0.15, 0, 0], [1,1,1]); for (let k=0;k<7;k++){ const a = -1.1 + k*0.37; m(new THREE.DodecahedronGeometry(0.026), std(0x8a8070, {flatShading:true}), [Math.sin(a)*0.1, 0.1 + (k % 2)*0.015, Math.cos(a)*0.1], [k, k, 0], [1, 1.5, 1]); } m(new THREE.OctahedronGeometry(0.014), glow(0xffb040, 0xff8a20, 0.9), [0, 0.11, 0.105], [0,0,0], [1,1.4,0.5]); }
  if (d.crown === 'moon'){ m(new THREE.TorusGeometry(0.055, 0.011, 8, 24, Math.PI*1.3), glow(0xe8e8ff, 0x9a90ff, 0.8), [0, 0.21, 0.03], [0, 0, 0.6], [1,1,1]); for (let k=0;k<3;k++) m(new THREE.OctahedronGeometry(0.008), glow(0xffffff, 0xc0b0ff, 1), [-0.05 + k*0.05, 0.27 + (k % 2)*0.02, 0.02], [0,0,0], [1,1,1]); }
  if (d.halo){ const hm = glow(0xfff0b0, 0xffd870, 1.2); m(new THREE.TorusGeometry(0.2, 0.011, 8, 48), hm, [0, 0.07, -0.15]); m(new THREE.TorusGeometry(0.15, 0.005, 6, 40), hm, [0, 0.07, -0.15]); for (let k=0;k<16;k++){ const a = k/16*Math.PI*2; m(new THREE.ConeGeometry(0.01, k % 2 ? 0.05 : 0.09, 4), hm, [Math.cos(a)*(0.23 + (k % 2 ? 0 : 0.02)), 0.07 + Math.sin(a)*(0.23 + (k % 2 ? 0 : 0.02)), -0.15], [0, 0, a - Math.PI/2]); } }
  if (d.stars){ const sm = glow(0xffffff, 0xbfd0ff, 1.1); m(new THREE.TorusGeometry(0.16, 0.003, 4, 40, Math.PI), std(0xc0c8e8, {metalness:0.6}), [0, 0.06, -0.05], [0, 0, 0], [1, 0.6, 1]); for (let k=0;k<7;k++){ const a = 0.25 + k*0.44; m(new THREE.OctahedronGeometry(k % 3 ? 0.012 : 0.02), sm, [Math.cos(a)*0.16, 0.06 + Math.sin(a)*0.096, -0.05], [0,0,0], [1,1,1]); } }
}
// ---------------- Gegenstände (Hand hält bei y = 0, Gegenstand zeigt entlang +y)
function makeItem(d){
  const g = new THREE.Group(), A = d.item, m = (geo, mat, p, r, s) => M(geo, mat, p, r, s, g);
  const wrap = (y0, y1, r, mat = LEATHER) => { for (let y = y0; y < y1; y += 0.03) m(new THREE.TorusGeometry(r, r*0.35, 6, 12), mat, [0, y, 0], [Math.PI/2, 0.3, 0]); };
  const shaft = (len, y0, r, mat) => m(new THREE.CylinderGeometry(r, r*1.1, len, 10), mat, [0, y0 + len/2, 0]);
  if (A === 'sword'){ const bl = std(0xdde2ea, {metalness:0.85, roughness:0.2});
    m(new THREE.BoxGeometry(0.06, 0.82, 0.014), bl, [0, 0.56, 0]); m(new THREE.ConeGeometry(0.0425, 0.1, 4), bl, [0, 1.02, 0], [0, Math.PI/4, 0], [1, 1, 0.33]);
    for (const sz of [-1, 1]) m(new THREE.BoxGeometry(0.012, 0.66, 0.004), std(0x8a909a, {metalness:0.8}), [0, 0.5, sz*0.008]);   // Hohlkehle
    m(new THREE.BoxGeometry(0.24, 0.03, 0.04), GOLD, [0, 0.12, 0]); for (const sx of [-1, 1]) m(new THREE.TorusGeometry(0.025, 0.009, 6, 12, Math.PI*1.3), GOLD, [sx*0.13, 0.135, 0], [0, 0, sx > 0 ? -0.5 : Math.PI - 0.8]);
    m(new THREE.OctahedronGeometry(0.02), glow(0xff5020, 0xff3010, 0.8), [0, 0.12, 0.024], [0,0,0], [1, 1.3, 0.5]);
    shaft(0.16, -0.06, 0.018, std(0x3a2418)); wrap(-0.05, 0.09, 0.02, GOLD); m(new THREE.SphereGeometry(0.032, 12, 8), GOLD, [0, -0.08, 0]);
    if (d.flame){ m(new THREE.BoxGeometry(0.1, 0.84, 0.02), new THREE.MeshLambertMaterial({color:0xff7a30, emissive:0xff4a10, emissiveIntensity:0.9, transparent:true, opacity:0.35}), [0, 0.58, 0]); for (let k=0;k<6;k++) m(new THREE.ConeGeometry(0.02, 0.09, 6), glow(0xffa040, 0xff6010, 1), [(k % 2 ? 0.04 : -0.04), 0.3 + k*0.12, 0], [0, 0, (k % 2 ? -0.4 : 0.4)]); } }
  if (A === 'axe'){ const bl = std(0x9a3a30, {metalness:0.6, roughness:0.35});
    shaft(1.05, -0.35, 0.021, std(0x3a2418)); wrap(-0.05, 0.25, 0.024);
    for (const sx of [-1, 1]){ m(new THREE.CylinderGeometry(0.19, 0.19, 0.022, 24, 1, false, 0, Math.PI*0.9), bl, [sx*0.02, 0.6, 0], [0, 0, sx*Math.PI/2], [1, 1, 0.75]); m(new THREE.TorusGeometry(0.19, 0.007, 4, 24, Math.PI*0.9), STEEL, [sx*0.02, 0.6, 0], [0, sx > 0 ? 0 : Math.PI, -Math.PI*0.45], [0.75, 1, 1]); }
    m(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10), GOLD, [0, 0.6, 0]); m(new THREE.ConeGeometry(0.025, 0.14, 6), STEEL, [0, 0.74, 0]); m(new THREE.SphereGeometry(0.014, 8, 6), glow(0xff4020, 0xc02010, 0.8), [0, 0.6, 0.036]); }
  if (A === 'hammer'){ shaft(0.85, -0.3, 0.022, std(0x5a3a24)); wrap(-0.05, 0.2, 0.025); for (const y of [0.3, 0.42]) m(new THREE.TorusGeometry(0.026, 0.007, 6, 12), STEEL, [0, y, 0], [Math.PI/2, 0, 0]);
    m(new THREE.BoxGeometry(0.28, 0.14, 0.14), std(0x5a5a62, {metalness:0.7, roughness:0.4}), [0, 0.58, 0]); for (const sx of [-1, 1]) m(new THREE.BoxGeometry(0.02, 0.16, 0.16), GOLD, [sx*0.1, 0.58, 0]); for (let k=0;k<3;k++) m(new THREE.BoxGeometry(0.03, 0.006, 0.003), glow(0xffb040, 0xff8020, 1.1), [-0.03 + k*0.03, 0.58 + (k % 2)*0.02, 0.072], [0, 0, k*0.8]); }
  if (A === 'stonehammer'){ shaft(1.3, -0.45, 0.022, std(0x5a3a24)); wrap(-0.05, 0.2, 0.025); m(new THREE.DodecahedronGeometry(0.13), std(0x8a8070, {flatShading:true}), [0, 0.92, 0], [0.4, 0.3, 0], [1.4, 0.9, 0.9]); for (let k=0;k<3;k++) m(new THREE.TorusGeometry(0.1, 0.008, 4, 14), std(0xb0905a, {roughness:1}), [-0.06 + k*0.06, 0.92, 0], [0, Math.PI/2, 0], [1, 0.9, 0.9]); for (let k=0;k<4;k++) m(new THREE.BoxGeometry(0.004, 0.035, 0.004), glow(0xffb040, 0xff8020, 1.2), [-0.09 + k*0.06, 0.92, 0.12], [0, 0, (k % 2 ? 0.5 : -0.5)]); }
  if (A === 'scepter'){ shaft(0.7, -0.25, 0.017, GOLD); for (const y of [-0.22, 0.1, 0.3]) m(new THREE.TorusGeometry(0.024, 0.008, 6, 12), GOLD, [0, y, 0], [Math.PI/2, 0, 0]); m(new THREE.SphereGeometry(0.055, 16, 12), GOLD, [0, 0.5, 0]); m(new THREE.TorusGeometry(0.058, 0.006, 6, 20), GOLD, [0, 0.5, 0], [0, 0, 0]); m(new THREE.TorusGeometry(0.058, 0.006, 6, 20), GOLD, [0, 0.5, 0], [0, Math.PI/2, 0]); m(new THREE.OctahedronGeometry(0.022), glow(0xd02040, 0x801020, 0.6), [0, 0.5, 0.058], [0,0,0], [1, 1.3, 0.6]); m(new THREE.ConeGeometry(0.014, 0.07, 6), GOLD, [0, 0.59, 0]); }
  if (A === 'staff' || A === 'starstaff' || A === 'vine' || A === 'icestaff'){
    const wood = A === 'icestaff' ? std(0xdff2ff, {roughness:0.15, metalness:0.2}) : A === 'vine' ? std(0x6a4a2a, {roughness:0.9}) : std(0x3a2a4a), top = 1.25;
    shaft(1.85, -0.6, 0.019, wood); if (A !== 'vine') wrap(-0.06, 0.12, 0.022, A === 'icestaff' ? SILVER : LEATHER);
    if (A === 'starstaff'){ m(new THREE.TorusGeometry(0.1, 0.008, 6, 30), SILVER, [0, top + 0.1, 0]); for (let k=0;k<4;k++){ const a = k*Math.PI/2; m(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 6), SILVER, [Math.cos(a)*0.05, top + 0.1 + Math.sin(a)*0.05, 0], [0, 0, a + Math.PI/2]); } m(new THREE.OctahedronGeometry(0.06), glow(0xffffff, 0x9ab8ff, 1.3), [0, top + 0.1, 0], [0, 0, 0.4], [1, 1.5, 1]); for (let k=0;k<5;k++){ const a = k*1.25; m(new THREE.OctahedronGeometry(0.013), glow(0xffffff, 0xbfd0ff, 1.2), [Math.cos(a)*0.15, top + 0.1 + Math.sin(a)*0.15, 0.02]); } }
    if (A === 'icestaff'){ for (let k=0;k<5;k++){ const a = k/5*Math.PI*2; m(new THREE.ConeGeometry(0.02, 0.16, 5), new THREE.MeshLambertMaterial({color:0xcfeeff, emissive:0x6ab8e8, emissiveIntensity:0.6, transparent:true, opacity:0.85, roughness:0.1}), [Math.cos(a)*0.03, top + 0.08, Math.sin(a)*0.03], [Math.sin(a)*0.35, 0, -Math.cos(a)*0.35]); } m(new THREE.OctahedronGeometry(0.06), new THREE.MeshLambertMaterial({color:0xe8f8ff, emissive:0x8ad0ff, emissiveIntensity:0.9, transparent:true, opacity:0.9, roughness:0.05}), [0, top + 0.15, 0], [0,0,0], [0.8, 1.9, 0.8]); }
    if (A === 'vine'){ for (let k=0;k<10;k++){ const a = k*1.3; m(new THREE.SphereGeometry(0.03, 8, 6), std(k % 3 ? 0x6aa84a : 0x8ac060), [Math.sin(a)*0.04, top - 0.6 + k*0.07, Math.cos(a)*0.04], [0, a, 0.6], [0.5, 1, 1.6]); } for (const s of [-1, 1]) m(new THREE.CylinderGeometry(0.008, 0.012, 0.22, 6), std(0x6a4a2a), [s*0.06, top + 0.05, 0], [0, 0, -s*0.5]); for (const [x, y, c] of [[0, 0.12, 0xf090b0], [-0.11, 0.13, 0xffffff], [0.11, 0.14, 0xf4d060]]){ for (let p=0;p<5;p++){ const a = p/5*Math.PI*2; m(new THREE.SphereGeometry(0.014, 8, 6), std(c), [x + Math.cos(a)*0.016, top + y + Math.sin(a)*0.016, 0.01], [0, 0, a], [1.4, 0.8, 0.5]); } m(new THREE.SphereGeometry(0.009, 6, 4), std(0xf4c040), [x, top + y, 0.016]); } }
    if (A === 'staff') m(new THREE.SphereGeometry(0.06, 14, 10), glow(0xfff0c0, 0xffd070, 1), [0, top + 0.05, 0]); }
  if (A === 'orb'){ m(new THREE.SphereGeometry(0.085, 20, 16), glow(0xfff6d8, 0xffe090, 1.4), [0, 0.0, 0]); m(new THREE.TorusGeometry(0.12, 0.005, 6, 40), glow(0xfff0b0, 0xffd870, 1), [0, 0, 0], [1.1, 0.3, 0]); m(new THREE.TorusGeometry(0.11, 0.004, 6, 40), glow(0xfff0b0, 0xffd870, 1), [0, 0, 0], [0.2, 1.2, 0]); }
  if (A === 'feather'){ m(new THREE.CylinderGeometry(0.003, 0.004, 0.36, 6), std(0xe0d8c8), [0, 0.14, 0]); for (let k=0;k<12;k++){ const y = 0.04 + k*0.022, wv = 0.035*Math.sin((k + 1)/13*Math.PI); for (const s of [-1, 1]) m(new THREE.BoxGeometry(wv, 0.016, 0.002), std(k > 8 ? 0x9ab0d0 : 0xf4f4ff), [s*wv/2, y + 0.01, 0], [0, 0, s*0.5]); } }
  if (A === 'dagger'){ const bl = std(0xb0a8d8, {metalness:0.8, roughness:0.2}); m(new THREE.ConeGeometry(0.028, 0.3, 4), bl, [0, 0.21, 0], [0, Math.PI/4, 0.12], [1, 1, 0.3]); m(new THREE.TorusGeometry(0.04, 0.006, 6, 16, Math.PI*1.2), SILVER, [0, 0.05, 0], [0, 0, -0.3]); shaft(0.1, -0.05, 0.012, DARK); m(new THREE.TorusGeometry(0.02, 0.006, 6, 14, Math.PI*1.4), glow(0xe8e8ff, 0x9a90ff, 0.8), [0, -0.08, 0], [0, 0, 0.8]); }
  return g;
}
// ---------------- Posen: Ziele in Thron-Koordinaten (Sitzfläche bei y = 0.53, Blick nach +z)
const v = (x, y, z) => V3(x, y, z);
function pose(fig, throne, d){
  const u = fig.userData, p = d.pose, S = d.size || 1;
  u.P.position.set(...(p.hip || [0, 0.6, -0.04])); u.P.rotation.set(p.hipRot ? p.hipRot[0] : 0, p.hipRot ? p.hipRot[1] : 0, p.hipRot ? p.hipRot[2] : 0);
  u.SP.rotation.set(...(p.spine || [0, 0, 0])); u.NK.rotation.set(...(p.head || [0, 0, 0]));
  const W = q => throne.localToWorld(V3(...q));
  throne.updateMatrixWorld(true);
  u.legs.forEach((L, i) => { const s = p.legs[i]; ik(L.th, W([s.foot[0], s.foot[1] + 0.06, s.foot[2]]), V3(...(s.pole || [0, 0.3, 1])).normalize());
    const yaw = s.yaw != null ? s.yaw : 0; setWorldQuat(L.ank, new THREE.Quaternion().setFromEuler(new THREE.Euler(s.footPitch || 0, yaw, 0))); });
  u.arms.forEach((A, i) => { const s = p.arms[i]; ik(A.up, W(s.hand), V3(...(s.pole || [i ? 1 : -1, -0.5, -0.4])).normalize()); });
  // Gewandbahn zwischen den Knien (bei Gewändern und nicht überschlagenen Beinen)
  if (!d.armor && !p.crossed){
    const kL = u.legs[0].sh.getWorldPosition(V3()), kR = u.legs[1].sh.getWorldPosition(V3()), inv = throne.matrixWorld.clone().invert();
    const a = kL.applyMatrix4(inv), b = kR.applyMatrix4(inv);
    if (a.distanceTo(b) < 0.55){
      const fy = 0.015, sg = Math.sign(b.x - a.x) || 1, pts = [a.x - sg*0.085, a.y + 0.03, a.z + 0.02, b.x + sg*0.085, b.y + 0.03, b.z + 0.02, b.x + sg*0.13, fy, b.z + 0.08, a.x - sg*0.13, fy, a.z + 0.08];
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute([...pts.slice(0, 9), ...pts.slice(0, 3), ...pts.slice(6, 12)], 3)); gg.computeVertexNormals();
      const dr = new THREE.Mesh(gg, std(d.robe, {side:THREE.DoubleSide})); fig.add(dr);
      const pnl = new THREE.Mesh(new THREE.PlaneGeometry(0.1, Math.max(0.1, (a.y + b.y)/2 - 0.04)), std(d.robe2 || d.robe, {side:THREE.DoubleSide})); const mx = (a.x + b.x)/2, mz = (a.z + b.z)/2 + 0.012;
      pnl.position.set(mx, ((a.y + b.y)/2 + 0.02)/2 + 0.01, mz + 0.06); pnl.rotation.x = -0.12; fig.add(pnl);
      for (let k=0;k<5;k++){ const o = new THREE.Mesh(new THREE.OctahedronGeometry(0.012), d.trim === 'silver' ? SILVER : GOLD); o.position.set(mx, 0.08 + k*((a.y + b.y)/2 - 0.12)/4, mz + 0.075 - k*0.008); o.scale.set(1, 1.3, 0.4); fig.add(o); }
      const hm = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(a.x - b.x) + 0.27, 0.025, 0.02), d.trim === 'silver' ? SILVER : GOLD); hm.position.set(mx, 0.03, mz + 0.1); fig.add(hm);
    }
  }
  // Gegenstand
  if (d.item && d.item !== 'none'){
    const it = makeItem(d), s = p.item; const hand = u.arms[s.hand].hand; hand.add(it); it.position.set(0, -0.035, 0.0);
    if (s.at){ fig.add(it); it.position.copy(V3(...s.at)); }
    const dir = V3(...s.dir).normalize(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir); if (s.roll) q.multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), s.roll));
    if (s.at) it.quaternion.copy(q); else { throne.updateMatrixWorld(true); const tq = throne.getWorldQuaternion(new THREE.Quaternion()); setWorldQuat(it, tq.multiply(q)); }
    if (s.slide) it.translateY(s.slide);
  }
}
// ---------------- Götter: Aussehen + Sitzhaltung
const LOOKS = [
  {n:'Orm', title:'Gott der Tiefe', sex:'m', skin:0xc68a5a, robe:0x6e5e4c, robe2:0x4a3e32, hair:0x9a9aa0, hairStyle:'short', beard:'long', crown:'stone', item:'stonehammer', frown:true, eyes:0xd8a040, mark:'rune', mantle:0x5a4a3a, cushion:0x4a5a3a, lid:0.25,
   pose:{spine:[0.38, 0, 0], head:[-0.25, 0, 0], legs:[{foot:[-0.2, 0.02, 0.4]}, {foot:[0.2, 0.02, 0.4]}], arms:[{hand:[-0.04, 0.88, 0.42], pole:[-1, 0, 0]}, {hand:[0.04, 0.83, 0.42], pole:[1, 0, 0]}], item:{hand:0, at:[0, 0.02, 0.44], dir:[0, 1, 0.02]}}},
  {n:'Sylvara', title:'Göttin der Wälder', sex:'w', robe:0x4f8a46, robe2:0x7ab868, hair:0x6a3a1e, hairStyle:'long', crown:'leaves', item:'vine', pose:{hip:[0.03, 0.6, -0.04], hipRot:[0, 0.35, 0], spine:[0.05, -0.25, 0.04], head:[0.05, -0.2, 0.12], legs:[{foot:[-0.24, 0.02, 0.32], pole:[-0.2, 0.3, 1], yaw:-0.6}, {foot:[-0.08, 0.02, 0.4], pole:[0.1, 0.3, 1], yaw:-0.5}], arms:[{hand:[-0.1, 0.72, 0.28], pole:[-1, -0.3, 0]}, {hand:[0.3, 0.92, 0.12], pole:[1, -0.5, -0.4]}], item:{hand:1, dir:[0.05, 1, 0.05], slide:-0.55}}, eyes:0x9ad860, earring:true, cushion:0x3a6a3a, rings:true},
  {n:'Kaar', title:'Gott des Feuers', sex:'m', armor:true, robe:0x9a3420, robe2:0x3a2018, plate:0xb04020, hair:0xff6a20, brow:0xff8030, hairStyle:'flame', beard:'short', item:'sword', flame:true, frown:true, eyes:0xffa040, mark:'ember', bracer:true, greaves:true, cushion:0x5a1a10,
   pose:{spine:[0.42, 0, 0], head:[-0.35, 0.1, 0], legs:[{foot:[-0.36, 0.02, 0.36], pole:[-0.5, 0.2, 1]}, {foot:[0.36, 0.02, 0.36], pole:[0.5, 0.2, 1]}], arms:[{hand:[-0.04, 0.92, 0.5], pole:[-1, -0.2, -0.3]}, {hand:[0.05, 0.9, 0.5], pole:[1, -0.2, -0.3]}], item:{hand:0, at:[0.0, 0.97, 0.52], dir:[0.0, -1, 0.04]}}},
  {n:'Brontes', title:'Gott der Schmiede', sex:'m', build:'strong', size:1.08, armor:true, robe:0x6a5040, robe2:0x3a2a20, plate:0x6a6a70, skin:0xb07a52, hair:0x1a1412, hairStyle:'bald', beard:'full', item:'hammer', frown:true, rings:false, greaves:true, cushion:0x4a3020,
   pose:{spine:[0.12, 0, 0], legs:[{foot:[-0.32, 0.02, 0.34], pole:[-0.4, 0.2, 1]}, {foot:[0.3, 0.02, 0.38], pole:[0.4, 0.2, 1]}], arms:[{hand:[-0.25, 0.7, 0.34], pole:[-1, 0, -0.4]}, {hand:[0.27, 0.7, 0.36], pole:[1, 0, -0.4]}], item:{hand:1, at:[0.44, 0.3, 0.26], dir:[-0.15, 1, 0.05]}}},
  {n:'Isra', title:'Göttin des Frosts', sex:'w', skin:0xfbe4d0, robe:0x7ab8e0, robe2:0xd8f0ff, trim:'silver', hair:0xf4f6ff, hairStyle:'braid', crown:'ice', item:'icestaff', eyes:0x9ae0ff, mark:'frost', cushion:0x5a7aa0, shoe:0xd8e8f8,
   pose:{spine:[-0.05, 0, 0], head:[0.05, 0, 0], legs:[{foot:[-0.06, 0.02, 0.4]}, {foot:[0.06, 0.02, 0.4]}], arms:[{hand:[-0.03, 0.66, 0.26], pole:[-1, -0.4, 0]}, {hand:[0.06, 0.72, 0.24], pole:[1, -0.4, 0]}], item:{hand:1, dir:[0.32, 1, 0.12], slide:-0.45}}},
  {n:'Velun', title:'Gott der Winde', sex:'m', robe:0x8a8ab8, robe2:0xc8c8e0, trim:'silver', hair:0xe8d8a8, hairStyle:'long', crown:'circlet', item:'feather', mantle:0xa8a8d0, cushion:0x6a6a9a,
   pose:{hip:[0, 0.6, -0.02], spine:[-0.22, 0.1, 0.06], head:[0.1, -0.25, 0.1], legs:[{foot:[-0.14, 0.04, 0.72], pole:[0, 1, 0.3], footPitch:-0.5}, {foot:[0.16, 0.02, 0.32]}], arms:[{hand:[-0.36, 0.95, -0.15], pole:[-1, -0.2, -0.6]}, {hand:[0.24, 0.82, 0.2], pole:[1, -0.4, -0.2]}], item:{hand:1, dir:[0.2, 1, 0.4]}, crossed:false}},
  {n:'Gorrath', title:'Gott des Krieges', sex:'m', build:'strong', armor:true, robe:0x6a2420, robe2:0x2a1a1a, plate:0x4a4a52, hair:0x3a2416, hairStyle:'short', beard:'full', item:'axe', cape:0x3a1414, frown:true, eyes:0xff6040, bracer:true, greaves:true, cushion:0x3a1a1a,
   pose:{hip:[0, 0.6, 0.0], spine:[-0.18, 0, 0], head:[0.1, -0.15, 0], legs:[{foot:[-0.42, 0.02, 0.42], pole:[-0.6, 0.2, 1]}, {foot:[0.4, 0.02, 0.48], pole:[0.6, 0.2, 1]}], arms:[{hand:[-0.34, 0.83, 0.16], pole:[-1, -0.2, -0.4]}, {hand:[0.2, 1.12, 0.12], pole:[1, -1, 0]}], item:{hand:1, dir:[-0.25, 0.55, -1], slide:-0.15}}},
  {n:'Lumen', title:'Göttin des Lichts', sex:'w', robe:0xfff4dc, robe2:0xf4e0b0, hair:0xd8a850, hairStyle:'bun', halo:true, item:'orb', mark:'dot', earring:true, cushion:0xe8c870,
   pose:{spine:[0.05, 0, 0], head:[0.15, 0.1, -0.12], legs:[{foot:[0.02, 0.02, 0.36], pole:[0.4, 0.3, 1], yaw:0.35}, {foot:[0.16, 0.02, 0.38], pole:[0.4, 0.3, 1], yaw:0.4}], arms:[{hand:[-0.04, 0.82, 0.3], pole:[-1, -0.6, 0]}, {hand:[0.06, 0.8, 0.3], pole:[1, -0.6, 0]}], item:{hand:0, at:[0.01, 0.89, 0.33], dir:[0, 1, 0]}}},
  {n:'Asterion', title:'Gott der Sterne', sex:'m', robe:0x26347a, robe2:0x3a4aa0, trim:'silver', hair:0xf0f0f0, hairStyle:'longwhite', beard:'long', stars:true, item:'starstaff', mantle:0x1a2050, eyes:0xbfd0ff, mark:'star', cushion:0x1a2a5a, brow:0xffffff,
   pose:{spine:[0.25, 0, 0], head:[-0.05, 0, 0], legs:[{foot:[-0.18, 0.02, 0.36]}, {foot:[0.12, 0.02, 0.42]}], arms:[{hand:[-0.36, 0.98, 0.34], pole:[-1, -0.3, -0.3]}, {hand:[0.13, 0.7, 0.38], pole:[1, -0.3, -0.3]}], item:{hand:0, at:[-0.37, 0.62, 0.36], dir:[0.02, 1, 0.0]}}},
  {n:'Nyx', title:'Göttin der Nacht', sex:'w', skin:0xd8a078, robe:0x2e2048, robe2:0x4a3470, trim:'silver', hair:0x1a1412, hood:0x221838, hairStyle:'hood', blush:false, crown:'moon', item:'dagger', eyes:0xc0a0ff, shadow:0x4a2a6a, cushion:0x2a1a3a, rings:true, lid:0.2,
   pose:{hip:[0, 0.6, -0.04], hipRot:[0, -0.15, 0], spine:[-0.12, 0.15, -0.05], head:[0.05, 0.25, -0.1], crossed:true, legs:[{foot:[0.14, 0.3, 0.5], pole:[0.3, 1, 0.4], footPitch:0.3, yaw:0.3}, {foot:[0.1, 0.02, 0.34]}], arms:[{hand:[-0.36, 0.81, 0.12], pole:[-1, -0.3, -0.2]}, {hand:[0.3, 1.02, 0.16], pole:[1, -0.8, 0.2]}], item:{hand:1, dir:[0.3, 1, 0.3]}}},
  {n:'Vaelor', title:'König der Götter', sex:'m', size:1.12, robe:0xd8b048, robe2:0xf4ecd8, hair:0xd8a850, hairStyle:'side', beard:'full', crown:'king', item:'scepter', cape:0x8a1a2a, fur:true, rings:true, cushion:0x8a1a2a, gem:glow(0x3060e0, 0x1030a0, 0.6),
   pose:{spine:[-0.04, 0, 0], head:[-0.08, 0, 0], legs:[{foot:[-0.16, 0.02, 0.4], pole:[-0.2, 0.3, 1]}, {foot:[0.16, 0.02, 0.4], pole:[0.2, 0.3, 1]}], arms:[{hand:[-0.34, 0.83, 0.16], pole:[-1, -0.3, -0.3]}, {hand:[0.34, 0.83, 0.17], pole:[1, -0.3, -0.3]}], item:{hand:1, dir:[0, 1, 0.12], slide:-0.05}}},
  {n:'Aurion', title:'der erste Gott – der Vergessene', sex:'m', skin:0xf2dcc8, robe:0xf0ece2, robe2:0xe4ded0, trim:'silver', hair:0xe8e0c8, hairStyle:'short', item:'none', eyes:0xcfe0ff, cushion:0xb8b0a0, lid:0.15,
   pose:{spine:[0.12, 0, 0], head:[0.3, 0, 0], legs:[{foot:[-0.1, 0.02, 0.38]}, {foot:[0.1, 0.02, 0.38]}], arms:[{hand:[-0.12, 0.66, 0.36], pole:[-1, -0.3, 0]}, {hand:[0.12, 0.66, 0.36], pole:[1, -0.3, 0]}]}},
];

// ---------------- Teile zusammenfassen: aus ~250 Einzelteilen pro Figur werden wenige Meshes (eins je Material)
function bake(root, skip){
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map();
  const walk = o => { if (o === skip) return; if (o.isMesh){ let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (!g.attributes.normal) g.computeVertexNormals(); g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(g); } for (const c of o.children) walk(c); };
  for (const c of root.children) walk(c);
  const out = [];
  for (const [mat, gs] of by){ let n = 0; for (const g of gs) n += g.attributes.position.count; const P = new Float32Array(n*3), N = new Float32Array(n*3); let o = 0; for (const g of gs){ P.set(g.attributes.position.array, o*3); N.set(g.attributes.normal.array, o*3); o += g.attributes.position.count; g.dispose(); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.computeBoundingSphere(); geo.userData.own = true; out.push(new THREE.Mesh(geo, mat)); }
  return out;
}
// Ein Gott auf seinem Thron: posiert, zusammengefasst. Gibt die (skalierte) Gruppe, die Figur und den drehbaren Kopf zurück.
function seatGod(i, parent){
  const d = LOOKS[i], grp = new THREE.Group(), t = makeThrone(d), f = makeDeity(d); grp.add(t); t.add(f); grp.scale.setScalar(3.2*(d.size || 1)); parent.add(grp); grp.updateMatrixWorld(true);
  pose(f, t, d); grp.updateMatrixWorld(true);
  const NK = f.userData.NK, fInv = f.matrixWorld.clone().invert(), rel = fInv.multiply(NK.matrixWorld);
  const head = bake(NK, null), body = bake(f, NK), thr = bake(t, f);
  for (const c of [...f.children]) f.remove(c); for (const c of [...t.children]) if (c !== f) t.remove(c);
  body.forEach(m => f.add(m)); thr.forEach(m => t.add(m));
  const hd = new THREE.Group(); rel.decompose(hd.position, hd.quaternion, hd.scale); head.forEach(m => hd.add(m)); f.add(hd); hd.userData.baseQ = hd.quaternion.clone();
  return {grp, fig:f, head:hd, def:d};
}
window.GODS2 = {LOOKS, seatGod};
})();
