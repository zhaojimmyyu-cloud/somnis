// ============================================================ Kreaturen-Modelle (aus den Entwürfen, für das Spiel vereinfacht)
const MOBMODEL = (() => {
const _T = window.THREE, Q = 0.45, q = (n, m) => Math.max(m, Math.round(n*Q));
const THREE = Object.assign({}, _T, {
  SphereGeometry: class extends _T.SphereGeometry { constructor(r, w = 32, h = 16, ...x){ super(r, q(w, 6), q(h, 4), ...x); } },
  CylinderGeometry: class extends _T.CylinderGeometry { constructor(a, b, h, s = 8, ...x){ super(a, b, h, q(s, 5), ...x); } },
  ConeGeometry: class extends _T.ConeGeometry { constructor(r, h, s = 8, ...x){ super(r, h, Math.max(4, Math.round(s*0.7)), ...x); } },
  TorusGeometry: class extends _T.TorusGeometry { constructor(r, t, a = 12, b = 48, ...x){ super(r, t, q(a, 4), q(b, 8), ...x); } },
  LatheGeometry: class extends _T.LatheGeometry { constructor(p, s = 12, ...x){ super(p, q(s, 8), ...x); } },
  CircleGeometry: class extends _T.CircleGeometry { constructor(r, s = 32, ...x){ super(r, q(s, 8), ...x); } },
});
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI*2;
// ---------- Werkzeuge
function hash3(x, y, z){ let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0)/4294967296; }
function noise3(x, y, z){ const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, s = t => t*t*(3 - 2*t), a = s(u), b = s(v), c = s(w);
  const L = (p, q, r) => hash3(i + p, j + q, k + r), m = (p, q, t) => p + (q - p)*t;
  return m(m(m(L(0,0,0), L(1,0,0), a), m(L(0,1,0), L(1,1,0), a), b), m(m(L(0,0,1), L(1,0,1), a), m(L(0,1,1), L(1,1,1), a), b), c); }
const fbm = (x, y, z) => noise3(x, y, z)*0.55 + noise3(x*2.1, y*2.1, z*2.1)*0.3 + noise3(x*4.3, y*4.3, z*4.3)*0.15;
const keys = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i=1;i<K.length;i++) if (t <= K[i][0]){ const [t0, a] = K[i-1], [t1, b] = K[i], f = (t - t0)/(t1 - t0), s = f*f*(3 - 2*f); return a + (b - a)*s; } return K[K.length-1][1]; };
// Körper als Folge von Querschnitten entlang einer Achse: f(t) → {c:[x,y,z] Mittelpunkt, w Breite, hu Höhe oben, hd Höhe unten}, axis = Richtung der Folge
function loft(f, n = 48, seg = 40, shape){ n = q(n, 8); seg = q(seg, 8);
  const pos = [], idx = [];
  for (let j=0;j<=n;j++){ const t = j/n, s = f(t);
    for (let i=0;i<=seg;i++){ const a = i/seg*TAU, ca = Math.cos(a), sa = Math.sin(a), k = shape ? shape(t, a) : 1, h = sa > 0 ? s.hu : s.hd;
      const lx = ca*s.w*k, ly = sa*h*k;
      if (s.axis === 'y') pos.push(s.c[0] + lx, s.c[1], s.c[2] + ly); else pos.push(s.c[0] + lx, s.c[1] + ly, s.c[2]); } }
  for (let j=0;j<n;j++) for (let i=0;i<seg;i++){ const a = j*(seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.parameters = {widthSegments:seg, heightSegments:n}; g.computeVertexNormals(); naht(g); return g;
}
// Röhre entlang einer Kurve mit veränderlicher Dicke r(t) (Beine, Schwänze, Wurzeln, Borsten)
function sweep(points, r, n = 32, seg = 12, rn = 0){ n = q(n, 4); seg = Math.max(4, Math.round(seg*0.6));
  const curve = new THREE.CatmullRomCurve3(points.map(p => V3(...p))), fr = curve.computeFrenetFrames(n, false), pos = [], idx = [];
  for (let j=0;j<=n;j++){ const t = j/n, P = curve.getPointAt(t), N = fr.normals[j], B = fr.binormals[j], R = typeof r === 'function' ? r(t) : r;
    for (let i=0;i<=seg;i++){ const a = i/seg*TAU, rr = R*(1 + (rn ? (noise3(P.x*9 + Math.cos(a)*2, P.y*9, P.z*9 + Math.sin(a)*2) - 0.5)*rn : 0)); pos.push(P.x + (N.x*Math.cos(a) + B.x*Math.sin(a))*rr, P.y + (N.y*Math.cos(a) + B.y*Math.sin(a))*rr, P.z + (N.z*Math.cos(a) + B.z*Math.sin(a))*rr); } }
  for (let j=0;j<n;j++) for (let i=0;i<seg;i++){ const a = j*(seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Relief entlang der Normalen und Farbe je Punkt. naht: an der Nahtstelle von Kugeln und Körpern dieselbe Normale, sonst reißt die Haut dort auf
function naht(g){ const P = g.parameters || {}, w = P.widthSegments, h = P.heightSegments; if (!w || !h || (P.phiLength && P.phiLength < 6.28)) return; const n = g.attributes.normal; if (n.count !== (w + 1)*(h + 1)) return; for (let y = 0; y <= h; y++){ const a = y*(w + 1), b = a + w, x = n.getX(a) + n.getX(b), k = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, k, z) || 1; n.setXYZ(a, x/l, k/l, z/l); n.setXYZ(b, x/l, k/l, z/l); } }
function relief(g, fn){ g.computeVertexNormals(); naht(g); const p = g.attributes.position, nn = g.attributes.normal, v = V3(), n = V3(); for (let i=0;i<p.count;i++){ v.fromBufferAttribute(p, i); n.fromBufferAttribute(nn, i); const d = fn(v, n); p.setXYZ(i, v.x + n.x*d, v.y + n.y*d, v.z + n.z*d); } g.computeVertexNormals(); naht(g); return g; }
function paint(g, fn){ const p = g.attributes.position, nn = g.attributes.normal, col = new Float32Array(p.count*3), v = V3(), n = V3(), c = new THREE.Color(); for (let i=0;i<p.count;i++){ v.fromBufferAttribute(p, i); n.fromBufferAttribute(nn, i); fn(v, n, c); col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; }
const VC = (o = {}) => new THREE.MeshLambertMaterial(Object.assign({vertexColors:true}, o)), VCP = (o = {}) => new THREE.MeshPhongMaterial(Object.assign({vertexColors:true, shininess:30}, o));
const lam = (color, o = {}) => new THREE.MeshLambertMaterial(Object.assign({color}, o)), phong = (color, o = {}) => new THREE.MeshPhongMaterial(Object.assign({color, shininess:60}, o));
const glow = (color, e = color, i = 1) => new THREE.MeshLambertMaterial({color, emissive:e, emissiveIntensity:i});
function M(geo, mat, p = [0,0,0], r = [0,0,0], s = [1,1,1], parent){ const o = new THREE.Mesh(geo, mat); o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); o.castShadow = true; o.receiveShadow = true; if (parent) parent.add(o); return o; }
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, t)));
// Auge mit Lid: Augapfel, Iris, Pupille (rund oder Schlitz), Glanzpunkt, Oberlid
function eye(g, p, s, o = {}){
  const e = new THREE.Group(); e.position.set(...p); if (o.rot) e.rotation.set(...o.rot); g.add(e);
  M(new THREE.SphereGeometry(s, 20, 16), phong(o.white || 0xfaf6ea, {shininess:90}), [0,0,0], [0,0,0], [1,1,1], e);
  M(new THREE.SphereGeometry(s*0.66, 18, 14), o.glow ? glow(o.iris, o.iris, 0.8) : phong(o.iris || 0x3a2a1a, {shininess:120}), [0, 0, s*0.78], [0,0,0], [1, 1, 0.35], e);
  M(new THREE.SphereGeometry(s*0.34, 14, 10), phong(0x0a0806, {shininess:140}), [0, 0, s*0.92], [0,0,0], o.slit ? [0.35, 1.2, 0.35] : [1, 1, 0.35], e);
  M(new THREE.SphereGeometry(s*0.16, 8, 6), lam(0xffffff, {emissive:0xffffff, emissiveIntensity:0.8}), [-s*0.28, s*0.3, s*1.03], [0,0,0], [1,1,0.5], e);
  if (o.lid) M(new THREE.SphereGeometry(s*1.08, 20, 12, 0, TAU, 0, Math.PI*0.5), lam(o.lid), [0, 0, 0], [o.lidAng || -0.35, 0, 0], [1,1,1], e);
  return e;
}
// ================= Eigene Kreaturen (keine echten Tiere)
function petalGeo(len, wid, cup, curl, c0, c1){
  const g = new THREE.PlaneGeometry(1, 1, 6, 12), p = g.attributes.position, col = [];
  for (let i=0;i<p.count;i++){ const x = p.getX(i)*2, y = p.getY(i) + 0.5, w = wid*0.5*Math.pow(Math.sin(Math.PI*Math.pow(y, 0.7)), 0.8);
    p.setXYZ(i, x*w, y*len, cup*x*x*w + curl*y*y*len); const c = mix(c0, c1, y); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function zSprite(txt, size, col = '#e8f0ff'){ const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.font = 'bold 100px sans-serif'; x.fillStyle = col; x.strokeStyle = '#2a3050'; x.lineWidth = 8; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText(txt, 64, 64); x.fillText(txt, 64, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv), transparent:true})); s.scale.setScalar(size); return s; }
function bolt(g, a, b, col = 0xcfe4ff, seed = 1){ const pts = [a]; for (let k=1;k<6;k++){ const t = k/6; pts.push([a[0] + (b[0] - a[0])*t + (hash3(k, seed, 1) - 0.5)*0.3, a[1] + (b[1] - a[1])*t + (hash3(k, seed, 2) - 0.5)*0.3, a[2] + (b[2] - a[2])*t + (hash3(k, seed, 3) - 0.5)*0.3]); } pts.push(b);
  const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'catmullrom', 0); M(new THREE.TubeGeometry(c, 40, 0.014, 5), new THREE.MeshBasicMaterial({color:0xffffff}), [0,0,0], [0,0,0], [1,1,1], g); M(new THREE.TubeGeometry(c, 40, 0.045, 6), new THREE.MeshBasicMaterial({color:col, transparent:true, opacity:0.45, depthWrite:false}), [0,0,0], [0,0,0], [1,1,1], g); }
const spineGeo = (c0, c1, c2) => { const g = new THREE.ConeGeometry(0.024, 1, 6, 4); g.translate(0, 0.5, 0); const p = g.attributes.position, col = []; for (let i=0;i<p.count;i++){ const y = p.getY(i), c = y < 0.5 ? mix(c0, c1, y/0.5) : mix(c1, c2, (y - 0.5)/0.5); col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; };
function spike(g, geo, base, dir, len, mat){ const m = new THREE.Mesh(geo, mat || VC()); m.position.copy(base); m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize()); m.scale.set(1, len, 1); m.castShadow = true; g.add(m); return m; }
const veins = (amp, sc = 5) => (q, n) => Math.pow(1 - Math.abs(noise3(q.x*sc, q.y*sc, q.z*sc) - 0.5)*2, 10)*amp;
const ghost = (col, op) => new THREE.MeshBasicMaterial({color:col, transparent:true, opacity:op, depthWrite:false, side:THREE.DoubleSide, forceSinglePass:true});

const nos = m => m, groundRing = () => {}, dust = () => {}, streaks = () => {};
function slime(scale = 1, mood = 0){
  const g = new THREE.Group();
  const body = new THREE.SphereGeometry(0.55, 72, 54), p = body.attributes.position, v = V3();
  for (let i=0;i<p.count;i++){ v.fromBufferAttribute(p, i); const u = v.y/0.55;   // Tropfenform: unten breit auslaufend, oben zur Spitze, leicht wabbelig
    let k = 1 + (fbm(v.x*2.5 + 3, v.y*2.5, v.z*2.5) - 0.5)*0.16; if (u < 0){ const f = -u; v.x *= 1 + f*0.3 - f*f*f*0.25; v.z *= 1 + f*0.3 - f*f*f*0.25; v.y *= 0.36; } else { v.y *= 0.92 + u*0.18; v.x *= 1 - u*u*0.18; v.z *= 1 - u*u*0.18; }
    v.multiplyScalar(k); p.setXYZ(i, v.x, v.y + 0.2, v.z); }
  body.computeVertexNormals();
  paint(body, (q, n, c) => c.copy(mix(0x3a9a48, 0x9af0a0, (q.y - 0.05)/0.7)).lerp(new THREE.Color(0x2a6a30), Math.max(0, 0.15 - q.y)*3));
  M(body, VCP({transparent:true, opacity:0.74, shininess:120, specular:0xd8ffd8}), [0,0,0], [0,0,0], [1,1,1], g);
  // Kern mit Membran, Bläschen, eingeschlossenes Blatt und Steinchen
  M(relief(new THREE.SphereGeometry(0.17, 28, 20), q => (noise3(q.x*14, q.y*14, q.z*14) - 0.5)*0.03), phong(0x1e7a2e, {transparent:true, opacity:0.85, shininess:80}), [0.03, 0.36, -0.06], [0,0,0], [1, 0.9, 1], g);
  M(new THREE.SphereGeometry(0.23, 24, 18), phong(0x8af090, {transparent:true, opacity:0.25}), [0.03, 0.36, -0.06], [0,0,0], [1, 0.9, 1], g);
  for (let k=0;k<14;k++){ const a = k*2.4, r = 0.15 + (k % 4)*0.08, y = 0.15 + (k % 5)*0.09; M(new THREE.SphereGeometry(0.012 + (k % 3)*0.01, 8, 6), phong(0xffffff, {transparent:true, opacity:0.6, shininess:140}), [Math.cos(a)*r, y, Math.sin(a)*r*0.8], [0,0,0], [1,1,1], g); }
  { const lf = relief(new THREE.SphereGeometry(0.11, 20, 12), q => -Math.abs(q.y)*0.6); lf.scale(1, 0.12, 0.55); M(lf, lam(0x7aa83a), [-0.22, 0.28, -0.1], [0.5, 0.4, 0.8], [1,1,1], g); M(sweep([[-0.3, 0.26, -0.14], [-0.14, 0.3, -0.06]], 0.006, 8, 5), lam(0x5a7a2a), [0,0,0], [0,0,0], [1,1,1], g); }
  M(relief(new THREE.DodecahedronGeometry(0.06, 1), q => (noise3(q.x*30, q.y*30, q.z*30) - 0.5)*0.02), lam(0x8a8478), [0.22, 0.22, 0.12], [1, 2, 0], [1, 0.8, 1], g);
  // Gesicht: große Augen mit Lidern, Mund mit Zunge
  for (const sx of [-1, 1]) eye(g, [sx*0.16, 0.5, 0.42], 0.095, {lid:0x4ac058, lidAng:-0.55 + mood*0.3, rot:[0, sx*0.25, 0]});
  M(sweep([[-0.09, 0.37, 0.5], [-0.03, 0.34, 0.53], [0.03, 0.34, 0.53], [0.09, 0.37, 0.5]], 0.014, 16, 8), lam(0x1a4a1e), [0,0,0], [0,0,0], [1,1,1], g);
  M(new THREE.SphereGeometry(0.03, 10, 8), lam(0xd86a7a), [0.02, 0.335, 0.53], [0,0,0], [1, 0.5, 0.6], g);
  // Tropfen, die am Rand herunterlaufen, Pfütze
  for (const [a, h] of []){ const r0 = 0.55; M(sweep([[Math.cos(a)*r0*0.9, h, Math.sin(a)*r0*0.9], [Math.cos(a)*r0*1.02, h*0.5, Math.sin(a)*r0*1.02], [Math.cos(a)*r0*1.08, 0.03, Math.sin(a)*r0*1.08]], t => 0.035*(1 - t*0.4) + Math.max(0, t - 0.8)*0.12, 16, 8), phong(0x6ad870, {transparent:true, opacity:0.7, shininess:120}), [0,0,0], [0,0,0], [1,1,1], g); }
  M(relief(new THREE.CircleGeometry(0.75, 40), q => 0), phong(0x4ab858, {transparent:true, opacity:0.4, shininess:140}), [0, 0.012, 0], [-Math.PI/2, 0, 0], [1, 1, 1], g);
  M(new THREE.SphereGeometry(0.1, 12, 8), lam(0xffffff, {transparent:true, opacity:0.6, emissive:0xffffff, emissiveIntensity:0.4}), [-0.18, 0.7, 0.25], [0, 0, 0.4], [1.6, 0.5, 1], g);
  g.scale.setScalar(scale); return g;
}
// ================= GRASWOLF
function wolf(howl = false){
  const g = new THREE.Group();
  const furCol = (q, n, c, base = 0x6e7c54) => { const back = Math.max(0, n.y)*0.7 + Math.max(0, q.y - 0.85)*1.5, belly = Math.max(0, -n.y); c.copy(mix(base, 0x3a4a2c, back)).lerp(new THREE.Color(0xc8ccb0), belly*0.8); const m = fbm(q.x*6, q.y*6, q.z*6); c.multiplyScalar(0.85 + m*0.3); };
  const fur = (amp, sc = 28) => (q, n) => (noise3(q.x*sc, q.y*sc, q.z*sc*0.5) - 0.45)*amp;
  // Rumpf: Becken, eingezogene Taille, tiefe Brust
  const body = loft(t => { const z = -0.55 + t*1.0; return {c:[0, keys([[0, 0.86], [0.5, 0.84], [0.85, 0.82], [1, 0.9]], t), z], w:keys([[0, 0.02], [0.08, 0.16], [0.2, 0.19], [0.5, 0.14], [0.8, 0.2], [0.95, 0.17], [1, 0.12]], t), hu:keys([[0, 0.02], [0.1, 0.16], [0.5, 0.14], [0.85, 0.19], [1, 0.14]], t), hd:keys([[0, 0.02], [0.1, 0.15], [0.45, 0.11], [0.8, 0.3], [1, 0.16]], t)}; }, 56, 40);
  relief(body, fur(0.025)); paint(body, (q, n, c) => furCol(q, n, c)); M(body, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  // Hals mit zotteliger Krause
  const neck = sweep([[0, 0.88, 0.32], [0, 0.98, 0.5], [0, 1.06, 0.6]], t => 0.17 - t*0.04, 20, 24); relief(neck, (q, n) => (noise3(q.x*22, q.y*22, q.z*8) - 0.35)*0.07); paint(neck, (q, n, c) => furCol(q, n, c, 0x96a080)); M(neck, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  // Kopf: Schädel → Wangen → Schnauze
  const head = new THREE.Group(); head.position.set(0, 1.06, 0.6); head.rotation.x = howl ? -0.85 : 0.08; g.add(head);
  const skull = loft(t => ({c:[0, keys([[0, 0.02], [0.4, 0.0], [1, -0.07]], t), -0.1 + t*0.48], w:keys([[0, 0.04], [0.18, 0.14], [0.42, 0.12], [0.75, 0.06], [0.97, 0.045], [1, 0.0]], t), hu:keys([[0, 0.04], [0.2, 0.13], [0.5, 0.08], [0.95, 0.04], [1, 0]], t), hd:keys([[0, 0.04], [0.2, 0.1], [0.55, 0.06], [0.95, 0.03], [1, 0]], t)}), 40, 32);
  relief(skull, fur(0.012, 40)); paint(skull, (q, n, c) => { furCol(q, n, c, 0x7c876a); if (q.z > 0.18) c.lerp(new THREE.Color(0xb8bca0), Math.min(1, (q.z - 0.18)*4)*Math.max(0, -n.y + 0.4)); }); M(skull, VC(), [0,0,0], [0,0,0], [1,1,1], head);
  M(new THREE.SphereGeometry(0.035, 14, 10), phong(0x141210, {shininess:100}), [0, -0.05, 0.38], [0,0,0], [1.3, 0.9, 1], head);   // Nase
  const jaw = loft(t => ({c:[0, -0.065 - t*0.015, 0.02 + t*0.29], w:keys([[0, 0.07], [0.7, 0.035], [1, 0.0]], t), hu:0.02, hd:keys([[0, 0.03], [1, 0.008]], t)}), 20, 20); paint(jaw, (q, n, c) => c.set(0x9a9e86)); const jm = M(jaw, VC(), [0, 0, 0], [howl ? 0.55 : 0.05, 0, 0], [1,1,1], head);
  if (howl){ M(new THREE.SphereGeometry(0.05, 12, 8), lam(0x8a2a2a), [0, -0.1, 0.2], [0,0,0], [1, 0.5, 2], head); for (const sx of [-1, 1]) M(new THREE.ConeGeometry(0.008, 0.035, 5), lam(0xfff8e8), [sx*0.035, -0.07, 0.3], [Math.PI, 0, 0], [1,1,1], head); }
  for (const sx of [-1, 1]){
    eye(head, [sx*0.075, 0.035, 0.16], 0.03, {iris:0xffc830, glow:true, lid:0x5a6448, lidAng:-0.25, rot:[0, sx*0.35, 0]});
    M(sweep([[sx*0.04, 0.075, 0.19], [sx*0.08, 0.085, 0.16], [sx*0.11, 0.07, 0.12]], 0.009, 10, 6), lam(0x3e4634), [0,0,0], [0,0,0], [1,1,1], head);   // Brauenwulst
    const ear = loft(t => ({c:[sx*(0.08 + t*0.03), 0.1 + t*0.16, -0.02 - t*0.02], axis:'y', w:keys([[0, 0.06], [1, 0.004]], t), hu:keys([[0, 0.035], [1, 0.004]], t), hd:keys([[0, 0.02], [1, 0.003]], t)}), 16, 16);
    paint(ear, (q, n, c) => c.copy(n.z > 0.3 ? mix(0xc8a898, 0x7c876a, 0.3) : new THREE.Color(0x56604a))); M(ear, VC(), [0,0,0], [0, sx*0.3, sx*0.15], [1,1,1], head);
  }
  // Beine: Schulter/Oberschenkel kräftig, Gelenke schmal, Pfoten mit Zehen
  const legs = [[1, 1, [[0.13, 0.84, 0.32], [0.14, 0.52, 0.37], [0.135, 0.2, 0.37], [0.13, 0.06, 0.4]]], [-1, 1, [[-0.13, 0.84, 0.32], [-0.14, 0.52, 0.34], [-0.135, 0.2, 0.33], [-0.13, 0.06, 0.36]]],
                [1, -1, [[0.14, 0.86, -0.4], [0.16, 0.56, -0.26], [0.15, 0.3, -0.48], [0.14, 0.06, -0.44]]], [-1, -1, [[-0.14, 0.86, -0.4], [-0.16, 0.56, -0.3], [-0.15, 0.3, -0.52], [-0.14, 0.06, -0.48]]]];
  for (const [sx, f, pts] of legs){
    const L = sweep(pts, t => keys(f > 0 ? [[0, 0.085], [0.3, 0.06], [0.55, 0.035], [0.85, 0.032], [1, 0.034]] : [[0, 0.11], [0.3, 0.075], [0.55, 0.038], [0.8, 0.03], [1, 0.034]], t), 28, 14);
    relief(L, fur(0.012, 34)); paint(L, (q, n, c) => furCol(q, n, c)); M(L, VC(), [0,0,0], [0,0,0], [1,1,1], g);
    const [px, , pz] = pts[3]; M(relief(new THREE.SphereGeometry(0.055, 16, 12), fur(0.006)), lam(0x5a6248), [px, 0.04, pz + 0.03], [0,0,0], [1, 0.55, 1.35], g);
    for (let k=0;k<4;k++) M(new THREE.SphereGeometry(0.018, 8, 6), lam(0x3a4030), [px + (k - 1.5)*0.022, 0.02, pz + 0.09], [0,0,0], [1, 0.8, 1.3], g);
  }
  // Schwanz: buschig, helle Spitze
  const tail = sweep([[0, 0.9, -0.52], [0, 0.86, -0.72], [0, 0.66, -0.92], [0, 0.44, -1.0]], t => keys([[0, 0.05], [0.45, 0.095], [0.85, 0.07], [1, 0.0]], t), 28, 14);
  relief(tail, (q, n) => (noise3(q.x*30, q.y*16, q.z*30) - 0.4)*0.05); paint(tail, (q, n, c) => { furCol(q, n, c); if (q.y < 0.55) c.lerp(new THREE.Color(0xdedcc8), Math.min(1, (0.55 - q.y)*8)); }); M(tail, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  // Gras und Moos im Rückenfell
  for (let k=0;k<16;k++){ const z = -0.4 + k*0.055, x = (k % 3 - 1)*0.05; M(sweep([[x, 1.0 + Math.sin(k)*0.01, z], [x + (k % 2 ? 0.02 : -0.02), 1.08, z + 0.01], [x + (k % 2 ? 0.05 : -0.05), 1.13 + (k % 3)*0.02, z + 0.03]], t => 0.008*(1 - t), 8, 4), lam(k % 4 ? 0x5a9a3a : 0x8ab84a), [0,0,0], [0,0,0], [1,1,1], g); }
  for (const [x, z] of [[0.06, -0.2], [-0.05, 0.1]]) M(relief(new THREE.SphereGeometry(0.06, 12, 8), q => (noise3(q.x*40, q.y*40, q.z*40) - 0.5)*0.02), lam(0x4e7a32), [x, 1.0, z], [0,0,0], [1.3, 0.4, 1.1], g);
  return g;
}

function wicht(burrow = false){
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); if (burrow) body.position.y = -0.66;
  const barkCol = (q, n, c) => { const r = noise3(q.x*18, q.y*5, q.z*18); c.copy(mix(0x5a3c22, 0x8a6240, r)); const mo = fbm(q.x*5 + 9, q.y*5, q.z*5); if (mo > 0.58 && n.y > -0.2) c.lerp(new THREE.Color(0x4e7a32), Math.min(1, (mo - 0.58)*6)); };
  const bark = (amp) => (q, n) => { const a = Math.atan2(q.z, q.x); return (Math.sin(a*9 + noise3(q.x*6, q.y*3, q.z*6)*5 + q.y*3) * 0.5 + 0.5)*amp + (noise3(q.x*20, q.y*20, q.z*20) - 0.5)*amp*0.8; };
  // Rumpf: verdrehter, knorriger Stamm
  const trunk = loft(t => ({c:[Math.sin(t*3)*0.02, 0.22 + t*0.66, Math.cos(t*2.5)*0.015], axis:'y', w:keys([[0, 0.17], [0.3, 0.13], [0.7, 0.12], [1, 0.1]], t), hu:keys([[0, 0.15], [0.5, 0.11], [1, 0.09]], t), hd:keys([[0, 0.15], [0.5, 0.11], [1, 0.09]], t)}), 40, 36, (t, a) => 1 + 0.16*Math.sin(a*5 + t*4) + 0.08*Math.sin(a*3 - t*6));
  relief(trunk, bark(0.03)); paint(trunk, barkCol); M(trunk, VC(), [0,0,0], [0,0,0], [1,1,1], body);
  // Kopf: Knoten mit Augenhöhlen, Nasenknubbel, Mund
  const head = relief(new THREE.SphereGeometry(0.2, 48, 36), (q, n) => (fbm(q.x*9, q.y*9, q.z*9) - 0.5)*0.09 + Math.max(0, n.z - 0.8)*0.0 - (Math.max(0, 1 - Math.hypot(Math.abs(q.x) - 0.075, q.y - 0.03)/0.05)*(q.z > 0 ? 0.04 : 0)));
  head.scale(1, 1.12, 0.95); paint(head, barkCol); M(head, VC(), [0, 1.02, 0.02], [0.15, 0.3, 0], [1,1,1], body);
  for (const sx of [-1, 1]){ M(new THREE.SphereGeometry(0.045, 14, 10), lam(0x140c06), [sx*0.075, 1.05, 0.17], [0,0,0], [1, 1.2, 0.5], body); M(new THREE.SphereGeometry(0.024, 12, 8), glow(0xb0ff70, 0x70ff30, 1.4), [sx*0.075, 1.05, 0.19], [0,0,0], [1,1,1], body); }
  M(sweep([[0, 1.0, 0.17], [0.01, 0.97, 0.25], [0.03, 0.95, 0.28]], t => 0.028*(1 - t*0.6), 10, 8, 0.4), lam(0x6a4a2a), [0,0,0], [0,0,0], [1,1,1], body);
  M(sweep([[-0.07, 0.915, 0.17], [-0.02, 0.9, 0.19], [0.03, 0.905, 0.19], [0.07, 0.92, 0.17]], 0.012, 14, 6), lam(0x140c06), [0,0,0], [0,0,0], [1,1,1], body);
  for (const x of [-0.03, 0.02]) M(new THREE.ConeGeometry(0.01, 0.025, 4), lam(0xe8d8b0), [x, 0.915, 0.19], [Math.PI, 0, 0], [1,1,1], body);
  // Blätterkrone: geschwungene Blätter mit Mittelrippe, ein Trieb
  for (let k=0;k<8;k++){ const a = k/8*TAU + 0.2, leaf = new THREE.PlaneGeometry(0.1, 0.22, 4, 8), lp = leaf.attributes.position;
    for (let i=0;i<lp.count;i++){ const x = lp.getX(i), y = lp.getY(i) + 0.11, w = Math.sin(Math.PI*y/0.22)*0.05; lp.setX(i, Math.sign(x)*Math.min(Math.abs(x), w)); lp.setZ(i, y*y*1.6 + Math.abs(x)*0.4); lp.setY(i, y); }
    leaf.computeVertexNormals(); const L = M(leaf, lam(k % 3 ? 0x6aaa44 : 0x8ac24e, {side:THREE.DoubleSide}), [Math.cos(a)*0.06, 1.2, Math.sin(a)*0.06], [0, 0, 0], [1,1,1], body); L.rotation.set(-0.5, -a + Math.PI/2, 0, 'YXZ'); }
  M(sweep([[0.02, 1.18, 0], [0.05, 1.36, -0.02], [0.12, 1.46, 0.02], [0.16, 1.47, 0.06]], t => 0.014*(1 - t*0.6), 14, 6), lam(0x5a3c22), [0,0,0], [0,0,0], [1,1,1], body);
  // Arme aus Ästen mit Zweigfingern
  for (const sx of [-1, 1]){
    M(sweep([[sx*0.1, 0.74, 0], [sx*0.25, 0.7, 0.05], [sx*0.33, 0.58, 0.1], [sx*0.38, 0.46, 0.14]], t => 0.06 - t*0.026, 20, 10, 0.5), lam(0x6a4a2a), [0,0,0], [0,0,0], [1,1,1], body);
    for (let f=0;f<3;f++){ const ang = (f - 1)*0.45; M(sweep([[sx*0.38, 0.46, 0.14], [sx*(0.4 + Math.sin(ang)*0.04), 0.4, 0.16 + Math.cos(ang)*0.02], [sx*(0.42 + Math.sin(ang)*0.08), 0.33, 0.17 + Math.cos(ang)*0.05]], t => 0.014*(1 - t*0.8), 10, 6), lam(0x5a3c22), [0,0,0], [0,0,0], [1,1,1], body); }
  }
  // Wurzelbeine, knotig, ins Erdreich auslaufend
  for (let k=0;k<6;k++){ const a = k/6*TAU + 0.3, r1 = 0.12, r2 = 0.3 + (k % 2)*0.08; M(sweep([[Math.cos(a)*0.05, 0.3, Math.sin(a)*0.05], [Math.cos(a)*r1*1.6, 0.16, Math.sin(a)*r1*1.6], [Math.cos(a)*r2, 0.04, Math.sin(a)*r2], [Math.cos(a + 0.2)*(r2 + 0.12), -0.03, Math.sin(a + 0.2)*(r2 + 0.12)]], t => 0.055*(1 - t*0.85), 24, 10, 0.6), lam(k % 2 ? 0x6a4a2a : 0x5a3c22), [0,0,0], [0,0,0], [1,1,1], body); }
  // Moos, Flechte, kleiner Pilz auf der Schulter
  M(relief(new THREE.SphereGeometry(0.09, 16, 10), q => (noise3(q.x*50, q.y*50, q.z*50) - 0.5)*0.03), lam(0x4e7a32), [0.12, 0.84, -0.02], [0,0,0], [1, 0.45, 0.9], body);
  M(new THREE.CylinderGeometry(0.014, 0.02, 0.07, 8), lam(0xf0e0c0), [-0.13, 0.86, 0.06], [0, 0, 0.2], [1,1,1], body); M(relief(new THREE.SphereGeometry(0.045, 14, 8, 0, TAU, 0, Math.PI/2), q => 0), lam(0xc84a3a), [-0.14, 0.895, 0.06], [0, 0, 0.2], [1, 0.65, 1], body);
  if (burrow){
    const mound = relief(new THREE.SphereGeometry(0.55, 32, 16, 0, TAU, 0, Math.PI/2), q => (fbm(q.x*8, q.y*8, q.z*8) - 0.5)*0.12); paint(mound, (q, n, c) => c.copy(mix(0x5a4430, 0x8a6a48, fbm(q.x*12, 0, q.z*12)))); M(mound, VC(), [0, -0.02, 0], [0,0,0], [1, 0.4, 1], g);
    const tx = 1.7, tz = 0.95; M(new THREE.RingGeometry(0.7, 0.86, 48), new THREE.MeshBasicMaterial({color:0xff5a3a, transparent:true, opacity:0.75, side:THREE.DoubleSide, forceSinglePass:true}), [tx, 0.03, tz], [-Math.PI/2, 0, 0], [1,1,1], g);
    for (let k=0;k<9;k++){ const a = k/9*TAU, d = 0.12 + (k % 3)*0.17, h = 0.55 + (k % 3)*0.3; M(sweep([[tx + Math.cos(a)*d, -0.05, tz + Math.sin(a)*d], [tx + Math.cos(a)*(d + 0.05), h*0.5, tz + Math.sin(a)*(d + 0.05)], [tx + Math.cos(a)*(d + 0.15), h, tz + Math.sin(a)*(d + 0.15)]], t => 0.07*(1 - t), 16, 8, 0.5), lam(k % 2 ? 0x6a4a2a : 0x4a321c), [0,0,0], [0,0,0], [1,1,1], g); }
    for (let k=0;k<6;k++){ const a = k*1.05; M(new THREE.BoxGeometry(0.5, 0.008, 0.035), lam(0x2a1a0a), [Math.cos(a)*0.58, 0.012, Math.sin(a)*0.58], [0, -a, 0], [1,1,1], g); }
    M(sweep([[0.45, 0.0, 0.2], [0.85, 0.02, 0.4], [1.25, 0.0, 0.72]], 0.035, 16, 8, 0.6), lam(0x4a321c), [0,0,0], [0,0,0], [1,1,1], g);
  }
  return g;
}

function pilz(spores = false){
  const g = new THREE.Group();
  // Hut: gewölbt mit eingerollter Krempe, erhabene Tupfen
  const spots = [[0.2, 0.5], [1.5, 0.75], [2.7, 0.4], [3.9, 0.8], [5.1, 0.5], [0.8, 1.15], [3.3, 1.2], [4.6, 1.15], [2.0, 1.25], [5.7, 1.0]];
  const capPts = []; for (let k=0;k<=24;k++){ const t = k/24, a = t*Math.PI*0.62; capPts.push(new THREE.Vector2(Math.sin(a)*0.52 + (t > 0.85 ? -(t - 0.85)*0.25 : 0), 0.3*Math.cos(a)*1.05 - (t > 0.9 ? (t - 0.9)*0.4 : 0))); }
  capPts.push(new THREE.Vector2(0.44, -0.02)); capPts.push(new THREE.Vector2(0.18, 0.02));
  capPts.reverse(); const cap = new THREE.LatheGeometry(capPts, 64); const sp = (q) => { const a = Math.atan2(q.z, q.x), e = Math.acos(Math.min(1, Math.max(-1, q.y/0.33))); let m = 0; for (const [sa, se] of spots){ const d = Math.hypot(((a - sa + 9*Math.PI) % TAU) - Math.PI, (e - se)*1.4); m = Math.max(m, 1 - d/0.28); } return m; };
  relief(cap, (q, n) => n.y > 0.05 ? Math.max(0, sp(q))*0.035 + (noise3(q.x*14, q.y*14, q.z*14) - 0.5)*0.015 : 0);
  paint(cap, (q, n, c) => { if (n.y < -0.2){ c.set(0xe8d4b0); return; } const s = sp(q); c.copy(mix(0xd8402e, 0xa82a22, q.y/0.33)).lerp(new THREE.Color(0xf2a040), Math.max(0, 0.06 - q.y)*6); if (s > 0.25) c.lerp(new THREE.Color(0xfff4e4), Math.min(1, (s - 0.25)*3)); });
  M(cap, VC({side:THREE.DoubleSide}), [0, 0.6, 0], [0,0,0], [1,1,1], g);
  // Lamellen unter dem Hut
  const gill = new THREE.RingGeometry(0.17, 0.45, 96, 3), gp = gill.attributes.position; for (let i=0;i<gp.count;i++){ const x = gp.getX(i), y = gp.getY(i), a = Math.atan2(y, x), r = Math.hypot(x, y); gp.setZ(i, (Math.abs(Math.sin(a*48)) )*0.03*(r - 0.17)/0.28 + (r - 0.17)*0.12); } gill.computeVertexNormals();
  M(gill, lam(0xd8c09a, {side:THREE.DoubleSide}), [0, 0.6, 0], [Math.PI/2, 0, 0], [1,1,1], g);
  // Stiel: Fuß-Knolle, Taille, Ring
  const stem = new THREE.LatheGeometry([[0, 0], [0.2, 0.0], [0.25, 0.06], [0.23, 0.15], [0.18, 0.28], [0.165, 0.42], [0.17, 0.56], [0.16, 0.62], [0, 0.62]].map(([r, y]) => new THREE.Vector2(r, y)), 48);
  relief(stem, (q, n) => (noise3(q.x*10, q.y*30, q.z*10) - 0.5)*0.01); paint(stem, (q, n, c) => c.copy(mix(0xd8c8a8, 0xf6ecd8, q.y/0.5)).multiplyScalar(0.94 + noise3(q.x*20, q.y*60, q.z*20)*0.1)); M(stem, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  const ring = new THREE.LatheGeometry([[0.17, 0.5], [0.25, 0.46], [0.28, 0.41], [0.26, 0.4], [0.17, 0.47]].map(([r, y]) => new THREE.Vector2(r, y)), 48); relief(ring, q => Math.sin(Math.atan2(q.z, q.x)*14)*0.008); M(ring, lam(0xfff4e4, {side:THREE.DoubleSide}), [0,0,0], [0,0,0], [1,1,1], g);
  // Gesicht: schläfrige Augen mit Lidern, Wangen, Mund
  for (const sx of [-1, 1]){ eye(g, [sx*0.075, 0.3, 0.19], 0.045, {lid:0xf0e4cc, lidAng:spores ? -0.25 : 0.25, rot:[0, sx*0.3, 0]}); M(new THREE.SphereGeometry(0.03, 10, 8), lam(0xf0a8a0), [sx*0.13, 0.24, 0.18], [0,0,0], [1, 0.6, 0.4], g); }
  M(sweep([[-0.03, 0.22, 0.205], [0, 0.205, 0.21], [0.03, 0.22, 0.205]], 0.007, 10, 6), lam(0x5a3a2a), [0,0,0], [0,0,0], [1,1,1], g);
  for (const sx of [-1, 1]){ M(sweep([[sx*0.17, 0.32, 0.03], [sx*0.24, 0.27, 0.06], [sx*0.26, 0.19, 0.08]], t => 0.03 - t*0.012, 12, 8), lam(0xf0e4cc), [0,0,0], [0,0,0], [1,1,1], g); M(new THREE.SphereGeometry(0.075, 14, 10), lam(0xe0d0b0), [sx*0.12, 0.04, 0.06], [0,0,0], [1, 0.55, 1.4], g); }
  // Pilzbabys auf dem Hut
  for (const [x, z, s, ry] of [[0.2, 0.12, 1, 0.3], [-0.16, -0.18, 0.75, -0.2], [0.05, -0.25, 0.55, 0.1]]){ const b = new THREE.Group(); b.position.set(x, 0.86 - Math.hypot(x, z)*0.4, z); b.rotation.set(z*0.8, 0, -x*0.8); b.scale.setScalar(s); g.add(b);
    M(new THREE.CylinderGeometry(0.02, 0.028, 0.09, 10), lam(0xf6ecd8), [0, 0.04, 0], [0,0,0], [1,1,1], b); M(new THREE.SphereGeometry(0.065, 16, 10, 0, TAU, 0, Math.PI/2), lam(0xd8402e), [0, 0.085, 0], [0,0,0], [1, 0.7, 1], b); M(new THREE.SphereGeometry(0.012, 6, 4), lam(0xfff4e4), [0.03, 0.12, 0.02], [0,0,0], [1, 0.4, 1], b); }
  if (spores){
    M(new THREE.SphereGeometry(1.6, 28, 18), new THREE.MeshLambertMaterial({color:0xd8e060, transparent:true, opacity:0.14, depthWrite:false, emissive:0x505010}), [0, 0.7, 0], [0,0,0], [1, 0.55, 1], g);
    M(new THREE.RingGeometry(1.5, 1.62, 64), new THREE.MeshBasicMaterial({color:0xd8e060, transparent:true, opacity:0.6, side:THREE.DoubleSide, forceSinglePass:true}), [0, 0.03, 0], [-Math.PI/2, 0, 0], [1,1,1], g);
    for (let k=0;k<12;k++){ const a = k*0.52, r = 0.4 + (k % 4)*0.3; M(new THREE.SphereGeometry(0.18 + (k % 3)*0.08, 12, 8), new THREE.MeshLambertMaterial({color:0xe8e890, transparent:true, opacity:0.22, depthWrite:false, emissive:0x606020}), [Math.cos(a)*r, 0.4 + (k % 5)*0.18, Math.sin(a)*r], [0,0,0], [1,1,1], g); }
    for (let k=0;k<110;k++){ const a = Math.random()*TAU, d = Math.sqrt(Math.random())*1.5, y = 0.1 + Math.random()*1.3; M(new THREE.SphereGeometry(0.012 + Math.random()*0.02, 6, 4), glow(0xf0f080, 0xc8c840, 0.9), [Math.cos(a)*d, y, Math.sin(a)*d], [0,0,0], [1,1,1], g); }
  }
  return g;
}

function hetzer(bloom = false){
  const g = new THREE.Group();
  const strands = (q, n) => Math.abs(Math.sin(Math.atan2(q.y - 0.75, q.x)*8 + q.z*22))*0.022;
  const col = (q, n, c) => c.copy(mix(0x2a4426, 0x7a9a52, Math.abs(Math.sin(Math.atan2(q.y - 0.75, q.x)*8 + q.z*22))*0.6 + Math.max(0, -n.y)*0.4));
  const rnd = t => { const u = t*2 - 1; return Math.pow(Math.max(0, 1 - u*u), 0.5); };
  const body = loft(t => ({c:[0, keys([[0, 0.78], [1, 0.82]], t), -0.6 + t*1.1], w:0.17*rnd(t)*keys([[0, 0.9], [0.7, 1.1], [1, 1]], t), hu:0.17*rnd(t), hd:keys([[0, 0.15], [0.7, 0.22], [1, 0.18]], t)*rnd(t)}), 48, 32);
  relief(body, strands); paint(body, col); M(body, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  for (let k=0;k<7;k++){ const z = -0.45 + k*0.13; M(new THREE.SphereGeometry(0.035 + (k % 2)*0.01, 12, 8), glow(0xe8ff80, 0xb8ff30, bloom ? 2 : 1.2), [0, 0.98 - Math.abs(z)*0.08, z], [0,0,0], [1, 1.3, 1], g); M(new THREE.CylinderGeometry(0.012, 0.02, 0.06, 6), lam(0x3a5a2a), [0, 0.94 - Math.abs(z)*0.08, z], [0,0,0], [1,1,1], g); }
  for (const z of [0.32, 0.0, -0.32]) for (const sx of [-1, 1]){
    const L = sweep([[sx*0.12, 0.72, z], [sx*0.4, 0.9, z + 0.04], [sx*0.5, 0.45, z + 0.08], [sx*0.48, 0.02, z + 0.1]], t => 0.05 - t*0.032, 30, 8); relief(L, strands); paint(L, col); M(L, VC(), [0,0,0], [0,0,0], [1,1,1], g);
    M(new THREE.SphereGeometry(0.035, 10, 8), lam(0x5a7a42), [sx*0.4, 0.9, z + 0.04], [0,0,0], [1,1,1], g);
    for (let k=0;k<2;k++) M(new THREE.ConeGeometry(0.012, 0.06, 5), lam(0x1a2010), [sx*0.48 + (k - 0.5)*0.03, 0.02, z + 0.14], [Math.PI/2, 0, 0], [1,1,1], g); }
  const neck = sweep([[0, 0.86, 0.42], [0, 0.9, 0.6], [0, 0.84, 0.78]], t => 0.11 - t*0.03, 20, 14); relief(neck, strands); paint(neck, col); M(neck, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  const H = [0, 0.84, 0.8];
  for (let k=0;k<3;k++){ const pv = new THREE.Group(); pv.position.set(...H); pv.rotation.z = k/3*TAU + Math.PI/2; g.add(pv); const inner = new THREE.Group(); inner.rotation.x = 0; pv.add(inner);
    const pt = M(petalGeo(0.32, 0.2, 0.35, -0.12, 0x4a6a32, bloom ? 0xe83a5a : 0x7a9a4a), VC({side:THREE.DoubleSide}), [0, 0, 0], [0,0,0], [1,1,1], inner);
    pt.rotation.set(bloom ? 0.2 : 1.35, 0, 0); pt.rotation.order = 'XYZ'; pt.position.set(0, 0.02, 0); }
  if (bloom){ M(new THREE.SphereGeometry(0.08, 16, 12), lam(0x6a0a1a), [H[0], H[1], H[2] + 0.02], [0,0,0], [1,1,1], g); for (let k=0;k<8;k++){ const a = k/8*TAU; M(new THREE.ConeGeometry(0.012, 0.05, 5), lam(0xf8f0d8), [H[0] + Math.cos(a)*0.08, H[1] + Math.sin(a)*0.08, H[2] + 0.04], [0, 0, a - Math.PI/2], [1,1,1], g); }
    for (let k=0;k<3;k++) nos(M(new THREE.TorusGeometry(0.2 + k*0.14, 0.012, 6, 32), ghost(0xf0ffb0, 0.7 - k*0.2), [H[0], H[1] + 0.05 + k*0.06, H[2] + 0.3 + k*0.25], [0,0,0], [1,1,1], g));
    for (let k=0;k<30;k++) nos(M(new THREE.SphereGeometry(0.012, 6, 4), glow(0xffff90, 0xe0e040, 1.5), [Math.sin(k*1.7)*0.4, H[1] + Math.cos(k*2.3)*0.3, H[2] + 0.2 + (k % 6)*0.15], [0,0,0], [1,1,1], g)); }
  const tail = sweep([[0, 0.84, -0.6], [0, 0.9, -0.85], [0.05, 0.7, -1.1], [0.1, 0.5, -1.15]], t => 0.05*(1 - t) + 0.01, 30, 8); paint(tail, col); M(tail, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  const lf = M(petalGeo(0.22, 0.12, 0.2, 0.1, 0x5a8a3a, 0x9aca5a), VC({side:THREE.DoubleSide}), [0.1, 0.5, -1.15], [0,0,0], [1,1,1], g); lf.rotation.set(2.6, 0, 0.3);
  return g;
}

function glimm(mode = 0){   // 0 Tag, 1 Nacht, 2 Lichtblitz + Sprint
  const g = new THREE.Group(), night = mode === 1, fl = mode === 2, up = new THREE.Group(); g.add(up); if (night) up.position.y = -0.38;
  const sac = relief(new THREE.SphereGeometry(0.5, 56, 42), (q, n) => veins(0.025, 4)(q, n) + (noise3(q.x*9, q.y*9, q.z*9) - 0.5)*0.015);
  paint(sac, (q, n, c) => { const v = Math.pow(1 - Math.abs(noise3(q.x*4, q.y*4, q.z*4) - 0.5)*2, 10); c.copy(mix(night ? 0x8a7a5a : 0xffd070, night ? 0x5a4a3a : 0xc86a20, v)); });
  M(sac, night ? VCP({transparent:true, opacity:0.9, shininess:40}) : VCP({transparent:true, opacity:0.62, shininess:110, emissive:fl ? 0xfff0a0 : 0xff9a20, emissiveIntensity:fl ? 0.9 : 0.45}), [0, 1.15, 0], [0,0,0], night ? [1.05, 0.6, 1.05] : [1,1,1], up);
  if (!night){
    M(new THREE.SphereGeometry(0.17, 20, 14), glow(0xfff4b0, 0xffd040, fl ? 2 : 1.2), [0, 1.12, 0], [0,0,0], [1,1,1], up);
    for (let k=0;k<14;k++){ const a = k*2.4, r = 0.12 + (k % 4)*0.07; M(new THREE.SphereGeometry(0.018 + (k % 3)*0.008, 8, 6), glow(0xfff8d0, 0xffd060, 1.4), [Math.cos(a)*r, 1.0 + (k % 5)*0.07, Math.sin(a)*r], [0,0,0], [1,1,1], up); }
  }
  // Mantel mit Rüschenrand
  const mantle = loft(t => ({c:[0, 0.84 - t*0.2, 0], axis:'y', w:keys([[0, 0.38], [1, 0.46]], t), hu:keys([[0, 0.38], [1, 0.46]], t), hd:keys([[0, 0.38], [1, 0.46]], t)}), 16, 64, (t, a) => 1 + t*t*0.13*Math.sin(a*11));
  relief(mantle, q => (noise3(q.x*14, q.y*14, q.z*14) - 0.5)*0.015); paint(mantle, (q, n, c) => c.copy(mix(0x9a5a7a, 0x5a2a4a, (0.84 - q.y)*4)).multiplyScalar(0.9 + fbm(q.x*8, q.y*8, q.z*8)*0.2));
  M(mantle, VC({side:THREE.DoubleSide}), [0,0,0], [0,0,0], [1,1,1], up);
  M(new THREE.CircleGeometry(0.44, 40), lam(0x4a2040), [0, 0.65, 0], [Math.PI/2, 0, 0], [1,1,1], up);
  // Gesicht: zwei Stielaugen, breiter Mund mit Zähnchen
  for (const sx of [-1, 1]){ M(sweep([[sx*0.1, 0.78, 0.36], [sx*0.14, 0.9, 0.44], [sx*0.17, 0.99, 0.5]], t => 0.035 - t*0.01, 14, 8), lam(0x8a4a6a), [0,0,0], [0,0,0], [1,1,1], up);
    eye(up, [sx*0.17, 1.02, 0.52], 0.06, {iris:0xffb020, glow:!night, lid:0x8a4a6a, lidAng:night ? 1.45 : -0.45, rot:[0, sx*0.3, 0]}); }
  M(sweep([[-0.16, 0.74, 0.4], [-0.06, 0.7, 0.45], [0.06, 0.7, 0.45], [0.16, 0.74, 0.4]], 0.02, 20, 8), lam(0x2a0a1a), [0,0,0], [0,0,0], [1,1,1], up);
  for (let k=0;k<6;k++) M(new THREE.ConeGeometry(0.012, 0.035, 5), lam(0xf8f0e0), [-0.11 + k*0.044, 0.725, 0.455], [Math.PI, 0, 0], [1,1,1], up);
  // sechs Tentakelbeine mit eingerollten Spitzen
  for (let k=0;k<6;k++){ const a = k/6*TAU + 0.26, C = Math.cos(a), S = Math.sin(a), sy = night ? 0 : 1;
    const pts = night ? [[C*0.3, 0.32, S*0.3], [C*0.6, 0.1, S*0.6], [C*0.85, 0.04, S*0.85], [C*1.0, 0.05, S*1.0], [C*1.02, 0.1, S*1.02]] : [[C*0.3, 0.7, S*0.3], [C*0.52, 0.55, S*0.52], [C*0.64, 0.22, S*0.64], [C*0.72, 0.04, S*0.72], [C*0.82, 0.06, S*0.82], [C*0.8, 0.14, S*0.8]];
    const T = sweep(pts, t => 0.065*(1 - t*0.8), 36, 10); paint(T, (q, n, c) => c.copy(mix(0x7a3a5a, 0xe0b0c8, Math.max(0, -n.y)*0.7 + (1 - q.y)*0.2)));
    relief(T, (q, n) => Math.max(0, -n.y)*Math.max(0, Math.sin(q.length()*90))*0.006); M(T, VC(), [0,0,0], [0,0,0], [1,1,1], g); }
  if (night){ for (const [x, y, s] of [[0.3, 1.02, 0.12], [0.44, 1.16, 0.16], [0.6, 1.33, 0.2]]){ const z = zSprite('Z', s); z.position.set(x, y, 0.5); g.add(z); } }
  if (fl){
    for (let k=0;k<16;k++){ const a = k/16*TAU, d = V3(Math.cos(a), Math.sin(a)*0.8, 0.35*Math.sin(a*3)).normalize(); spike(up, new THREE.ConeGeometry(0.06, 1, 6).translate(0, 0.5, 0), V3(0, 1.15, 0).add(d.clone().multiplyScalar(0.5)), d, 0.6 + (k % 2)*0.4, ghost(0xfff4c0, 0.55)); }
    M(new THREE.SphereGeometry(0.95, 24, 16), ghost(0xfff0b0, 0.15), [0, 1.15, 0], [0,0,0], [1,1,1], up);
    M(new THREE.RingGeometry(1.1, 1.3, 48), ghost(0xffe080, 0.6), [0, 0.02, 0], [-Math.PI/2, 0, 0], [1,1,1], g);
    for (let k=1;k<=2;k++) M(new THREE.SphereGeometry(0.5, 24, 18), ghost(0xffc860, 0.22/k), [0, 1.1, -0.75*k], [0,0,0], [1,1,1], g);
    for (let k=0;k<6;k++) M(new THREE.PlaneGeometry(0.04, 1.6), ghost(0xffffff, 0.4), [-0.5 + k*0.2, 0.5 + (k % 3)*0.35, -1.4], [Math.PI/2, 0, 0], [1,1,1], g);
  }
  return g;
}

function brecher(slam = false){
  const g = new THREE.Group();
  const flesh = (q, n, c) => c.copy(mix(0x7a3a2e, 0xb8705a, Math.max(0, n.z)*0.6 + Math.max(0, -n.y)*0.3)).multiplyScalar(0.88 + fbm(q.x*6, q.y*6, q.z*6)*0.24);
  const wrinkle = (q, n) => Math.sin(q.y*55 + noise3(q.x*6, q.y*6, q.z*6)*4)*0.008 + (fbm(q.x*4, q.y*4, q.z*4) - 0.5)*0.04;
  const shell = relief(new THREE.SphereGeometry(0.8, 56, 42), (q, n) => (fbm(q.x*2.5, q.y*2.5, q.z*2.5) - 0.5)*0.3 - Math.pow(1 - Math.abs(noise3(q.x*3, q.y*3 + 7, q.z*3) - 0.5)*2, 14)*0.06);
  paint(shell, (q, n, c) => { c.copy(mix(0x5e5a52, 0x9c968a, noise3(q.x*5, q.y*5, q.z*5))); if (n.y > 0.35 && fbm(q.x*4 + 2, q.y*4, q.z*4) > 0.48) c.lerp(new THREE.Color(0x56783a), 0.85); if (Math.pow(1 - Math.abs(noise3(q.x*3, q.y*3 + 7, q.z*3) - 0.5)*2, 14) > 0.4) c.set(0x2a2420); });
  M(shell, VC(), [0, 1.82, -0.12], [0,0,0], [1.18, 0.82, 1.0], g);
  for (const [x, z, h, r] of [[0.2, -0.3, 0.45, 0.4], [-0.3, -0.1, 0.35, -0.3], [0.45, 0.05, 0.28, -0.6], [-0.05, -0.55, 0.3, 0.2]]) M(new THREE.ConeGeometry(0.09, h, 5), phong(0x8ab0c8, {shininess:120, transparent:true, opacity:0.9}), [x, 2.4 - Math.abs(x)*0.3, z], [r*0.4, 0, r], [1,1,1], g);
  const belly = loft(t => ({c:[0, 0.98 + t*0.66, 0.05], axis:'y', w:keys([[0, 0.5], [0.6, 0.66], [1, 0.7]], t), hu:keys([[0, 0.42], [0.6, 0.55], [1, 0.5]], t), hd:keys([[0, 0.4], [1, 0.5]], t)}), 30, 44);
  relief(belly, wrinkle); paint(belly, flesh); M(belly, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  // Brustmaul
  M(new THREE.SphereGeometry(0.2, 24, 18), lam(0x1a0606), [0, 1.32, 0.55], [0,0,0], [0.75, 1.5, 0.35], g);
  for (const sx of [-1, 1]){ M(sweep([[sx*0.02, 1.65, 0.53], [sx*0.17, 1.45, 0.6], [sx*0.17, 1.18, 0.6], [sx*0.02, 1.0, 0.53]], 0.05, 24, 10), lam(0x9a4a3a), [0,0,0], [0,0,0], [1,1,1], g);
    for (let k=0;k<6;k++){ const y = 1.06 + k*0.1, w = Math.sin((y - 1.0)/0.65*Math.PI)*0.14; M(new THREE.ConeGeometry(0.022, 0.09, 6), lam(0xf2e8d0), [sx*w, y, 0.6], [0, 0, sx*Math.PI/2], [1,1,1], g); } }
  // drei Augen unter dem Stirnwulst
  M(sweep([[-0.36, 1.82, 0.62], [0, 1.88, 0.76], [0.36, 1.82, 0.62]], 0.07, 20, 10, 0.5), lam(0x6a665e), [0,0,0], [0,0,0], [1,1,1], g);
  for (const x of [-0.2, 0, 0.2]){ M(new THREE.SphereGeometry(0.06, 14, 10), lam(0x140a06), [x, 1.72, 0.72 - Math.abs(x)*0.25], [0,0,0], [1, 0.8, 0.5], g); M(new THREE.SphereGeometry(0.032, 12, 8), glow(0x9affd0, 0x40ffa0, 1.5), [x, 1.72, 0.75 - Math.abs(x)*0.25], [0,0,0], [1,1,1], g); }
  // Keulenarm rechts
  const [A0, A1, A2, B] = slam ? [[0.82, 1.62, 0.05], [0.95, 1.35, 0.7], [0.55, 0.85, 1.25], [0.38, 0.38, 1.6]] : [[0.82, 1.62, 0.0], [1.2, 1.25, 0.15], [1.25, 0.9, 0.38], [1.25, 0.48, 0.55]];
  const arm = sweep([A0, A1, A2, B], t => keys([[0, 0.24], [0.4, 0.2], [0.75, 0.15], [1, 0.12]], t), 36, 16); relief(arm, wrinkle); paint(arm, flesh); M(arm, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  const club = relief(new THREE.SphereGeometry(0.34, 36, 28), (q, n) => Math.sin(q.y*30)*0.012 + (noise3(q.x*8, q.y*8, q.z*8) - 0.5)*0.05); paint(club, (q, n, c) => c.copy(mix(0xb8ab90, 0xeee4cc, noise3(q.x*10, q.y*10, q.z*10))));
  M(club, VC(), B, [0,0,0], [1, 1.1, 1], g);
  for (let k=0;k<9;k++){ const y = 1 - (k + 0.5)/9*2, r = Math.sqrt(1 - y*y), a = k*2.4, d = V3(Math.cos(a)*r, y, Math.sin(a)*r); spike(g, new THREE.ConeGeometry(0.07, 1, 7).translate(0, 0.5, 0), V3(...B).add(d.clone().multiplyScalar(0.3)), d, 0.22, lam(0xe8dcc0)); }
  // kleiner Greifarm links
  const L = sweep([[-0.78, 1.5, 0.12], [-1.0, 1.18, 0.35], [-0.92, 0.92, 0.58]], t => 0.12 - t*0.05, 24, 12); relief(L, wrinkle); paint(L, flesh); M(L, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  for (let k=0;k<3;k++){ const a = (k - 1)*0.5; M(sweep([[-0.92, 0.92, 0.58], [-0.92 + Math.sin(a)*0.08, 0.82, 0.66], [-0.92 + Math.sin(a)*0.1, 0.76, 0.6]], t => 0.03*(1 - t*0.8), 10, 6), lam(0x2a2018), [0,0,0], [0,0,0], [1,1,1], g); }
  // Beine und Füße mit drei Zehen
  for (const sx of [-1, 1]){
    const Lg = sweep([[sx*0.38, 1.05, 0], [sx*0.62, 0.6, 0.14], [sx*0.55, 0.12, 0.02]], t => keys([[0, 0.25], [0.5, 0.18], [1, 0.15]], t), 24, 14); relief(Lg, wrinkle); paint(Lg, flesh); M(Lg, VC(), [0,0,0], [0,0,0], [1,1,1], g);
    M(relief(new THREE.SphereGeometry(0.2, 18, 12), wrinkle), lam(0x8a4a3a), [sx*0.55, 0.07, 0.1], [0,0,0], [1, 0.45, 1.3], g);
    for (let k=0;k<3;k++) M(new THREE.ConeGeometry(0.05, 0.16, 6), lam(0xe8dcc0), [sx*0.55 + (k - 1)*0.12, 0.06, 0.36], [Math.PI/2, 0, 0], [1,1,1], g);
  }
  if (slam){
    const I = [0.35, 0.01, 1.75];
    M(new THREE.RingGeometry(0.55, 0.7, 48), ghost(0xffe0b0, 0.6), I, [-Math.PI/2, 0, 0], [1,1,1], g);
    for (let k=0;k<10;k++){ const a = k/10*TAU; M(new THREE.BoxGeometry(0.55, 0.01, 0.04), lam(0x1a1008), [I[0] + Math.cos(a)*0.42, 0.012, I[2] + Math.sin(a)*0.42], [0, -a, 0], [1,1,1], g); }
    for (const da of [-0.55, 0, 0.55]){ const dx = Math.sin(da), dz = Math.cos(da);
      for (let k=0;k<7;k++){ const d = 0.6 + k*0.42, x = I[0] + dx*d + Math.sin(k*2.3)*0.06, z = I[2] + dz*d;
        M(new THREE.BoxGeometry(0.07, 0.012, 0.45), glow(0xff8020, 0xff5010, 1.2), [x, 0.012, z], [0, da + Math.sin(k)*0.25, 0], [1,1,1], g);
        if (k > 2) M(new THREE.DodecahedronGeometry(0.1 + k*0.025, 0), lam(0x7a6a58), [x, 0.05 + k*0.02, z], [k, k*0.7, 0.4], [1, 1.4, 1], g); } }
    for (let k=0;k<12;k++){ const a = k*0.55; M(new THREE.SphereGeometry(0.1 + (k % 3)*0.05, 10, 8), new THREE.MeshLambertMaterial({color:0xe8dcc0, transparent:true, opacity:0.5, depthWrite:false}), [I[0] + Math.cos(a)*0.6, 0.15 + (k % 4)*0.12, I[2] + Math.sin(a)*0.45], [0,0,0], [1,1,1], g); }
  }
  return g;
}

function stelzer(storm = false){
  const g = new THREE.Group(), CY = 2.05;
  for (const [x, y, z, r] of [[0, 0, 0, 0.42], [0.36, 0.04, 0.1, 0.32], [-0.36, 0.02, -0.05, 0.33], [0.1, 0.22, -0.25, 0.3], [-0.15, 0.2, 0.25, 0.28], [0, -0.1, 0.35, 0.3], [0.05, -0.12, -0.36, 0.3], [0.3, 0.2, -0.15, 0.22], [-0.3, 0.22, 0.1, 0.22]]){
    const b = relief(new THREE.SphereGeometry(r, 36, 28), q => Math.pow(noise3(q.x*12 + x*9, q.y*12, q.z*12), 1.5)*0.08*r/0.3 + noise3(q.x*30, q.y*30, q.z*30)*0.02);
    paint(b, (q, n, c) => c.copy(mix(storm ? 0x4a5070 : 0xb8a8d0, storm ? 0x9aa4c8 : 0xfaf6ff, n.y*0.5 + 0.5 + (noise3(q.x*12, q.y*12, q.z*12) - 0.5)*0.6)));
    M(b, storm ? VC({emissive:0x203060, emissiveIntensity:0.3}) : VC(), [x, CY + y, z], [0,0,0], [1,1,1], g); }
  for (let k=0;k<12;k++){ const a = k*2.2, r = 0.2 + (k % 3)*0.12; M(sweep([[Math.cos(a)*r, CY - 0.3, Math.sin(a)*r], [Math.cos(a)*r*1.05, CY - 0.55 - (k % 3)*0.08, Math.sin(a)*r*1.05], [Math.cos(a + 0.3)*r, CY - 0.75 - (k % 4)*0.1, Math.sin(a + 0.3)*r]], t => 0.012*(1 - t*0.7), 12, 5), lam(storm ? 0x8a94b8 : 0xe0d8f0), [0,0,0], [0,0,0], [1,1,1], g); }
  // vier Stelzen mit hochgezogenem Knie
  for (let k=0;k<4;k++){ const a = k/4*TAU + Math.PI/4, C = Math.cos(a), S = Math.sin(a);
    const hip = [C*0.3, CY - 0.2, S*0.3], knee = [C*0.8, CY + 0.25, S*0.8], foot = [C*1.15, 0.03, S*1.15];
    M(sweep([hip, [C*0.55, CY + 0.12, S*0.55], knee], t => 0.05 - t*0.012, 20, 10), lam(0x3a3450), [0,0,0], [0,0,0], [1,1,1], g);
    M(new THREE.SphereGeometry(0.055, 14, 10), lam(0x5a5078), knee, [0,0,0], [1,1,1], g);
    M(sweep([knee, [C*1.0, CY*0.5, S*1.0], foot], t => 0.036 - t*0.02, 30, 10), lam(0x3a3450), [0,0,0], [0,0,0], [1,1,1], g);
    for (let j=1;j<4;j++){ const t = j/4; M(new THREE.TorusGeometry(0.03, 0.008, 6, 14), lam(0x6a6090), [knee[0] + (foot[0] - knee[0])*t, knee[1] + (foot[1] - knee[1])*t, knee[2] + (foot[2] - knee[2])*t], [Math.PI/2, 0, 0], [1,1,1], g); } }
  // Pendelgesicht
  M(sweep([[0, CY - 0.35, 0], [0.02, CY - 0.7, 0.05], [0, CY - 1.0, 0.1]], 0.028, 20, 8), lam(0x5a5078), [0,0,0], [0,0,0], [1,1,1], g);
  const HY = CY - 1.15; M(relief(new THREE.SphereGeometry(0.17, 28, 22), q => (noise3(q.x*20, q.y*20, q.z*20) - 0.5)*0.01), lam(storm ? 0x8a94c8 : 0xd8cce8), [0, HY, 0.1], [0,0,0], [1, 1.2, 1], g);
  eye(g, [0, HY + 0.04, 0.24], 0.085, {iris:storm ? 0x60c0ff : 0x6a4ac8, glow:storm, lid:storm ? 0x8a94c8 : 0xd8cce8, lidAng:-0.45});
  M(new THREE.TorusGeometry(0.03, 0.01, 8, 16), lam(0x3a2a4a), [0, HY - 0.1, 0.25], [0,0,0], [1, 0.7, 1], g);
  for (const sx of [-1, 1]) M(sweep([[sx*0.12, HY - 0.05, 0.12], [sx*0.22, HY - 0.15, 0.16], [sx*0.24, HY - 0.28, 0.12], [sx*0.19, HY - 0.32, 0.1]], t => 0.012*(1 - t*0.6), 16, 6), lam(0x8a7aa8), [0,0,0], [0,0,0], [1,1,1], g);
  if (storm){
    for (let k=0;k<6;k++){ const a = k/6*TAU, b = a + 1.1; bolt(g, [Math.cos(a)*0.4, CY + Math.sin(k*1.7)*0.2, Math.sin(a)*0.4], [Math.cos(b)*0.55, CY + 0.1, Math.sin(b)*0.55], 0x9ac8ff, k + 3); }
    bolt(g, [0.1, CY - 0.3, 0.2], [1.0, 0.02, 1.4], 0x9ac8ff, 11); bolt(g, [-0.2, CY - 0.3, 0.1], [-1.3, 0.02, 0.9], 0x9ac8ff, 17);
    for (const P of [[1.0, 0.02, 1.4], [-1.3, 0.02, 0.9]]) M(new THREE.RingGeometry(0.15, 0.32, 32), ghost(0xcfe4ff, 0.7), P, [-Math.PI/2, 0, 0], [1,1,1], g);
    for (let k=0;k<40;k++){ const a = hash3(k, 1, 1)*TAU, r = hash3(k, 2, 2)*0.6; M(new THREE.CylinderGeometry(0.004, 0.004, 0.22, 4), ghost(0xb8d0ff, 0.6), [Math.cos(a)*r, CY - 0.6 - hash3(k, 3, 3)*1.2, Math.sin(a)*r], [0, 0, 0.1], [1,1,1], g); }
  }
  return g;
}

function orgel(sing = false){
  const g = new THREE.Group();
  const rnd = t => { const u = t*2 - 1; return Math.pow(Math.max(0, 1 - u*u), 0.35); };
  const hide = (q, n, c) => { c.copy(mix(0xb8c0a0, 0x5a6a5a, Math.max(0, n.y)*0.8 + 0.1)); if (Math.sin(q.z*13 + noise3(q.x*3, 0, q.z*3)*2) > 0.55 && n.y > 0.2) c.lerp(new THREE.Color(0x384838), 0.7); if (fbm(q.x*6, q.y*6, q.z*6) > 0.62 && n.y > 0.3) c.lerp(new THREE.Color(0x6a8a3a), 0.7); };
  const plates = (q, n) => Math.max(0, n.y)*Math.abs(Math.sin(q.z*13 + noise3(q.x*3, 0, q.z*3)*2))*0.025 + (noise3(q.x*14, q.y*14, q.z*14) - 0.5)*0.012;
  const body = loft(t => ({c:[0, keys([[0, 1.2], [0.5, 1.14], [1, 1.2]], t), -1.0 + t*2.0], w:0.72*rnd(t), hu:0.34*rnd(t), hd:keys([[0, 0.4], [0.5, 0.55], [1, 0.45]], t)*rnd(t)}), 64, 48);
  relief(body, plates); paint(body, hide); M(body, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  // Klangröhren
  const P = [[-0.38, -0.05, 0.5], [-0.19, 0.1, 0.78], [0, 0.0, 1.05], [0.19, 0.1, 0.78], [0.38, -0.05, 0.5]];
  P.forEach(([x, z, h], i) => {
    const broken = sing && i === 3, H = broken ? h*0.45 : h, y0 = 1.38, tube = new THREE.CylinderGeometry(0.085, 0.12, H, 24, 12, true); tube.translate(0, H/2, 0);
    relief(tube, q => Math.sin(q.y*38)*0.007); paint(tube, (q, n, c) => c.copy(mix(0x8a7a5a, 0xeee2c4, q.y/H)));
    M(tube, VC({side:THREE.DoubleSide}), [x, y0, z], [0,0,0], [1,1,1], g);
    if (!broken){ M(new THREE.TorusGeometry(0.095, 0.022, 8, 24), lam(0xf4ead0), [x, y0 + H, z], [Math.PI/2, 0, 0], [1,1,1], g); M(new THREE.CircleGeometry(0.08, 20), lam(0x1a1410), [x, y0 + H - 0.06, z], [-Math.PI/2, 0, 0], [1,1,1], g); }
    else { for (let k=0;k<5;k++) M(new THREE.ConeGeometry(0.03, 0.12 + (k % 2)*0.08, 4), lam(0xeee2c4), [x + Math.cos(k*1.3)*0.08, y0 + H + 0.04, z + Math.sin(k*1.3)*0.08], [0, 0, 0.2*(k - 2)], [1,1,1], g);
      for (let k=0;k<4;k++) M(new THREE.CylinderGeometry(0.06, 0.07, 0.15, 8, 1, true), lam(0xe0d4b8, {side:THREE.DoubleSide}), [x + 0.6 + k*0.2, 0.05, z + 0.4 - k*0.15], [1.3, k, 0.5], [1,1,1], g); }
    if (sing && !broken) for (let k=0;k<3;k++){ const r = M(new THREE.TorusGeometry(0.15 + k*0.1, 0.013, 6, 32), ghost(0xffffff, 0.75 - k*0.2), [x, y0 + H + 0.2 + k*0.22, z], [Math.PI/2, 0, 0], [1,1,1], g); r.castShadow = false; }
  });
  // breiter Kopf mit vier Augen und Barteln
  const head = loft(t => ({c:[0, keys([[0, 1.08], [1, 0.95]], t), 0.85 + t*0.5], w:keys([[0, 0.44], [0.6, 0.42], [1, 0.32]], t), hu:keys([[0, 0.26], [1, 0.14]], t), hd:keys([[0, 0.26], [1, 0.18]], t)}), 30, 40);
  relief(head, plates); paint(head, hide); M(head, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  M(sweep([[-0.3, 0.9, 1.22], [-0.15, 0.86, 1.33], [0.15, 0.86, 1.33], [0.3, 0.9, 1.22]], 0.035, 24, 10), lam(0x4a2a2a), [0,0,0], [0,0,0], [1,1,1], g);
  if (sing) M(new THREE.SphereGeometry(0.14, 16, 12), lam(0x2a0a10), [0, 0.86, 1.3], [0,0,0], [1.6, 0.6, 0.4], g);
  for (const x of [-0.27, -0.12, 0.12, 0.27]) eye(g, [x, 1.12, 1.16 - Math.abs(x)*0.3], 0.042, {iris:0x40a8a0, lid:0x7a8a70, lidAng:-0.3, rot:[0, x*1.4, 0]});
  for (const sx of [-1, 1]) M(sweep([[sx*0.22, 0.86, 1.25], [sx*0.28, 0.7, 1.32], [sx*0.24, 0.52, 1.3], [sx*0.3, 0.42, 1.36]], t => 0.022*(1 - t*0.7), 20, 8), lam(0x6a7a60), [0,0,0], [0,0,0], [1,1,1], g);
  // Säulenbeine mit Ballen und Krallen
  for (const [x, z] of [[-0.5, 0.6], [0.5, 0.6], [-0.52, -0.62], [0.52, -0.62]]){
    const Lg = sweep([[x, 0.95, z], [x*1.05, 0.5, z], [x*1.05, 0.12, z]], t => keys([[0, 0.2], [0.5, 0.16], [1, 0.17]], t), 16, 14); relief(Lg, plates); paint(Lg, hide); M(Lg, VC(), [0,0,0], [0,0,0], [1,1,1], g);
    M(new THREE.SphereGeometry(0.21, 18, 10), lam(0x4a4a40), [x*1.05, 0.06, z], [0,0,0], [1, 0.35, 1], g);
    for (let k=0;k<3;k++) M(new THREE.SphereGeometry(0.045, 10, 8), lam(0xe8dcc0), [x*1.05 + (k - 1)*0.1, 0.05, z + 0.19], [0,0,0], [1, 0.8, 1.2], g); }
  const tail = M(petalGeo(0.55, 0.32, 0.15, 0.05, 0x6a7a60, 0x4a5a48), VC({side:THREE.DoubleSide}), [0, 1.1, -1.0], [0,0,0], [1,1,1], g); tail.rotation.set(-2.2, 0, 0);
  return g;
}

function rad(roll = false){
  const g = new THREE.Group(), w = new THREE.Group(); w.name = 'spin'; w.position.y = 0.63; w.rotation.y = Math.PI/2; g.add(w); if (roll) w.rotation.z = 0.0;
  const R = 0.45, T = 0.17;
  const ring = new THREE.TorusGeometry(R, T, 32, 96); relief(ring, q => { const a = Math.atan2(q.y, q.x); return Math.pow(Math.abs(Math.sin(a*14)), 0.3)*0.025 - 0.02; });
  paint(ring, (q, n, c) => { const a = Math.atan2(q.y, q.x), rr = Math.hypot(q.x, q.y); c.copy(mix(0x3a2438, 0x7a5a6a, Math.abs(Math.sin(a*14)))).lerp(new THREE.Color(0xc8a0a8), Math.max(0, R - rr)*4); });
  M(ring, VC(), [0,0,0], [0,0,0], [1,1,1], w);
  const sg = spineGeo(0x4a2a40, 0xe8d0c0, 0x2a1020);
  for (let k=0;k<64;k++){ const a = k/64*TAU, d = V3(Math.cos(a), Math.sin(a), 0); spike(w, sg, d.clone().multiplyScalar(R + T*0.8), d, 0.18 + (k % 2)*0.08); }
  for (const sz of [-1, 1]) for (let k=0;k<40;k++){ const a = (k + 0.5)/40*TAU, d = V3(Math.cos(a), Math.sin(a), sz*0.9); spike(w, sg, V3(Math.cos(a)*(R + T*0.3), Math.sin(a)*(R + T*0.3), sz*T*0.8), d, 0.14); }
  // Nabe mit Sehnenspeichen
  M(relief(new THREE.SphereGeometry(0.16, 28, 20), q => (noise3(q.x*20, q.y*20, q.z*20) - 0.5)*0.015), lam(0xd8a0a8), [0,0,0], [0,0,0], [1, 1, 0.8], w);
  for (let k=0;k<5;k++){ const a = k/5*TAU + 0.3; M(sweep([[Math.cos(a)*0.12, Math.sin(a)*0.12, 0], [Math.cos(a + 0.25)*0.22, Math.sin(a + 0.25)*0.22, 0.02], [Math.cos(a + 0.2)*(R - T*0.7), Math.sin(a + 0.2)*(R - T*0.7), 0]], t => 0.03 + Math.abs(t - 0.5)*0.03, 16, 8), lam(0xb87888), [0,0,0], [0,0,0], [1,1,1], w); }
  for (const sz of [-1, 1]){ const e = eye(w, [0, 0.02, sz*0.12], 0.075, {iris:0xe03050, glow:true, slit:true, lid:0xd8a0a8, lidAng:-0.4}); if (sz < 0) e.rotation.y = Math.PI;
    M(sweep([[-0.06, -0.08, sz*0.13], [0, -0.1, sz*0.14], [0.06, -0.08, sz*0.13]], 0.012, 10, 6), lam(0x3a0a18), [0,0,0], [0,0,0], [1,1,1], w); }
  if (!roll){ for (const sx of [-1, 1]) M(sweep([[0, -0.12, 0], [sx*0.18, -0.4, sx*0.15], [sx*0.3, -0.6, sx*0.25]], t => 0.025*(1 - t*0.6), 16, 8), lam(0xb87888), [0,0,0], [0,0,0], [1,1,1], w); }
  else {
    for (let k=0;k<22;k++){ const a = k/22*TAU, e = (k % 3 - 1)*0.4, d = V3(Math.sin(a)*Math.cos(e)*0.6, Math.abs(Math.cos(a))*0.7 + 0.2, Math.sin(e) + Math.cos(a)*0.5).normalize(), P = V3(0, 0.63, 0).add(d.clone().multiplyScalar(1.1 + (k % 4)*0.3));
      spike(g, sg, P, d, 0.26); const tr = M(new THREE.CylinderGeometry(0.004, 0.02, 0.5, 5, 1, true), ghost(0xffffff, 0.35), P.clone().sub(d.clone().multiplyScalar(0.25)).toArray(), [0,0,0], [1,1,1], g); tr.quaternion.setFromUnitVectors(V3(0, 1, 0), d); }
    for (let k=0;k<5;k++) M(new THREE.PlaneGeometry(0.04, 1.5), ghost(0xffffff, 0.35), [-0.25 + k*0.12, 0.25 + (k % 2)*0.6, -1.2], [Math.PI/2, 0, 0], [1,1,1], g);
    for (let k=0;k<6;k++) M(new THREE.SphereGeometry(0.12 + k*0.035, 10, 8), new THREE.MeshLambertMaterial({color:0xc8b090, transparent:true, opacity:0.35, depthWrite:false}), [Math.sin(k*2)*0.15, 0.1, -0.5 - k*0.28], [0,0,0], [1, 0.6, 1], g);
    M(new THREE.PlaneGeometry(0.12, 2.2), ghost(0x3a2a20, 0.4), [0, 0.012, -1.3], [-Math.PI/2, 0, 0], [1,1,1], g);
  }
  return g;
}

function krone(mark = false){
  const g = new THREE.Group();
  const skin = (q, n, c) => { c.copy(mix(0xe4d8f0, 0x8a6aa8, Math.max(0, n.y)*0.8)); if (Math.sin(q.z*24 + q.y*6) > 0.5 && n.y > 0) c.lerp(new THREE.Color(0x5a3a7a), 0.6); };
  const rnd = t => { const u = t*2 - 1; return Math.pow(Math.max(0, 1 - u*u), 0.45); };
  const body = loft(t => ({c:[0, keys([[0, 1.12], [1, 1.2]], t), -0.4 + t*0.8], w:0.25*rnd(t), hu:0.26*rnd(t), hd:0.3*rnd(t)}), 40, 32); relief(body, q => (noise3(q.x*16, q.y*16, q.z*16) - 0.5)*0.012); paint(body, skin); M(body, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  for (const sx of [-1, 1]){
    const Lg = sweep([[sx*0.16, 1.05, 0], [sx*0.22, 0.72, 0.26], [sx*0.2, 0.36, -0.2], [sx*0.19, 0.05, 0.02]], t => keys([[0, 0.12], [0.3, 0.07], [0.55, 0.045], [1, 0.035]], t), 36, 12); paint(Lg, skin); M(Lg, VC(), [0,0,0], [0,0,0], [1,1,1], g);
    for (let k=0;k<3;k++){ const a = (k - 1)*0.5; M(sweep([[sx*0.19, 0.05, 0.02], [sx*0.19 + Math.sin(a)*0.1, 0.03, 0.02 + Math.cos(a)*0.12], [sx*0.19 + Math.sin(a)*0.14, 0.01, 0.02 + Math.cos(a)*0.19]], t => 0.025*(1 - t*0.7), 10, 6), lam(0x3a2a4a), [0,0,0], [0,0,0], [1,1,1], g); }
  }
  const tail = sweep([[0, 1.18, -0.38], [0, 1.0, -0.85], [0, 1.08, -1.35], [0, 1.25, -1.6]], t => 0.07*(1 - t) + 0.012, 30, 10); paint(tail, skin); M(tail, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  for (let k=0;k<5;k++){ const pt = M(petalGeo(0.3, 0.12, 0.25, 0.1, 0xb890d8, 0xf0c0ff), VC({side:THREE.DoubleSide}), [0, 1.25, -1.6], [0,0,0], [1,1,1], g); pt.rotation.set(-0.9 + (k - 2)*0.12, 0, (k - 2)*0.35, 'YXZ'); }
  const neckPts = [[0, 1.32, 0.28], [0, 1.72, 0.42], [0, 2.02, 0.28], [0, 2.25, 0.42]];
  const neck = sweep(neckPts, t => 0.1 - t*0.04, 40, 14); paint(neck, skin); M(neck, VC(), [0,0,0], [0,0,0], [1,1,1], g);
  const nc = new THREE.CatmullRomCurve3(neckPts.map(p => V3(...p)));
  for (let k=0;k<9;k++){ const t = 0.1 + k*0.09, P = nc.getPointAt(t), fr = M(petalGeo(0.2, 0.09, 0.25, 0.15, 0x9a70c0, 0xe0b8ff), VC({side:THREE.DoubleSide}), [P.x, P.y, P.z - 0.06], [0,0,0], [1,1,1], g); fr.rotation.set(-2.3, 0, 0); }
  // Augenkrone
  const top = [0, 2.3, 0.44];
  M(relief(new THREE.SphereGeometry(0.11, 20, 16), q => (noise3(q.x*25, q.y*25, q.z*25) - 0.5)*0.01), lam(0xc8b0e0), top, [0,0,0], [1.2, 0.9, 1.1], g);
  M(sweep([[-0.05, 2.22, 0.54], [0, 2.2, 0.56], [0.05, 2.22, 0.54]], 0.012, 10, 6), lam(0x2a1a3a), [0,0,0], [0,0,0], [1,1,1], g);
  for (const [sx, h, s, iris, gl] of [[-1, 0.2, 0.055, 0xf0c030, false], [0, 0.32, 0.08, 0xff3aa0, true], [1, 0.2, 0.055, 0xf0c030, false]]){
    const end = [sx*0.16, top[1] + h, top[2] + 0.05 + (sx ? 0 : 0.04)];
    M(sweep([[sx*0.04, top[1] + 0.05, top[2]], [sx*0.1, top[1] + h*0.6, top[2] + 0.02], end], t => 0.03 - t*0.01, 14, 8), lam(0xb898d8), [0,0,0], [0,0,0], [1,1,1], g);
    eye(g, [end[0], end[1] + s*0.6, end[2]], s, {iris, glow:gl || mark, slit:true, lid:0xa888c8, lidAng:gl && mark ? -0.15 : -0.5, rot:[sx ? 0 : -0.2, sx*0.5, 0]});
  }
  if (mark){
    const from = V3(0, top[1] + 0.37, top[2] + 0.12), to = V3(0, 0.02, 2.4), d = to.clone().sub(from), len = d.length();
    const beam = M(new THREE.CylinderGeometry(0.03, 0.12, len, 12, 1, true), ghost(0xff60b0, 0.45), from.clone().add(to).multiplyScalar(0.5).toArray(), [0,0,0], [1,1,1], g); beam.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
    for (const [r0, r1, op] of [[0.55, 0.62, 0.8], [0.3, 0.34, 0.6]]) M(new THREE.RingGeometry(r0, r1, 48), ghost(0xff60b0, op), [0, 0.02, 2.4], [-Math.PI/2, 0, 0], [1,1,1], g);
    M(new THREE.CircleGeometry(0.1, 24), ghost(0xff60b0, 0.8), [0, 0.021, 2.4], [-Math.PI/2, 0, 0], [1, 1.6, 1], g);
    const arc = []; for (let k=0;k<=12;k++){ const t = k/12; arc.push([0, 1.2 + Math.sin(t*Math.PI)*1.1, 0.3 + t*2.0]); } M(sweep(arc, 0.012, 30, 5), ghost(0xffffff, 0.5), [0,0,0], [0,0,0], [1,1,1], g);
  }
  return g;
}

// alles zu einem Netz je bewegtem Teil zusammenfassen: main (steht), spin (rollt), flL/flR (Flügel). Leuchtendes und Durchsichtiges je Material ein eigenes Netz
function bake(root){
  root.updateMatrixWorld(true);
  const NAMEN = ['spin', 'flL', 'flR'], sets = {}, nodes = {}, extra = new Map(); for (const k of ['main', ...NAMEN]) sets[k] = {pos:[], nor:[], col:[], sig:[], bw:[]};
  root.traverse(o => { if (NAMEN.includes(o.name)) nodes[o.name] = o; });
  const inv = new _T.Matrix4(), tmpC = new _T.Color();
  root.traverse(m => {
    if (!m.isMesh) return; const mat = m.material;
    let teil = 'main'; for (let p = m.parent; p; p = p.parent) if (NAMEN.includes(p.name)) teil = p.name;
    const glowy = mat.isMeshBasicMaterial || mat.transparent || (mat.emissive && mat.emissiveIntensity > 0.05 && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.15);
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    const M4 = m.matrixWorld.clone(); if (teil !== 'main'){ inv.copy(nodes[teil].matrixWorld).invert(); M4.premultiply(inv); }
    g.applyMatrix4(M4); const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    if (glowy){ if (c && mat.vertexColors){ extra.set(m.uuid, {geo:g, mat, teil}); return; }
      const k = [teil, mat.type, mat.color.getHex(), mat.emissive ? mat.emissive.getHex() : '', mat.emissiveIntensity, mat.opacity, mat.side, mat.shininess].join(), e = extra.get(k) || {pos:[], nor:[], mat, teil}; extra.set(k, e); for (let i=0;i<p.count;i++){ e.pos.push(p.getX(i), p.getY(i), p.getZ(i)); e.nor.push(n.getX(i), n.getY(i), n.getZ(i)); } return; }
    let vol = 0; { const P = p.array, N = n.array; for (let i = 0; i < P.length; i += 9){ const ax = P[i+3]-P[i], ay = P[i+4]-P[i+1], az = P[i+5]-P[i+2], bx = P[i+6]-P[i], by = P[i+7]-P[i+1], bz = P[i+8]-P[i+2], ar = Math.hypot(ay*bz-az*by, az*bx-ax*bz, ax*by-ay*bx); vol += ar*((P[i]-P[0])*N[i] + (P[i+1]-P[1])*N[i+1] + (P[i+2]-P[2])*N[i+2]); } }   // zeigen die Normalen nach außen?
    const S = sets[teil], sg = vol < 0 ? -1 : 1, base = mat.color || new _T.Color(1, 1, 1), bw = m.userData.bw || (() => [0, 0, 0, 0]);
    for (let i=0;i<p.count;i++){ S.pos.push(p.getX(i), p.getY(i), p.getZ(i)); S.nor.push(n.getX(i), n.getY(i), n.getZ(i)); S.sig.push(sg); S.bw.push(...bw(p.getX(i), p.getY(i), p.getZ(i))); if (c && mat.vertexColors) tmpC.setRGB(c.getX(i)*base.r, c.getY(i)*base.g, c.getZ(i)*base.b); else tmpC.copy(base); S.col.push(Math.min(1, tmpC.r), Math.min(1, tmpC.g), Math.min(1, tmpC.b)); }
  });
  const mk = S => { if (!S.pos.length) return null; const g = new _T.BufferGeometry(); g.setAttribute('position', new _T.Float32BufferAttribute(S.pos, 3)); g.setAttribute('normal', new _T.Float32BufferAttribute(S.nor, 3)); if (S.sig) g.userData.sig = S.sig; if (S.bw) g.setAttribute('bw', new _T.BufferAttribute(new Uint8Array(S.bw), 4, true)); if (S.col) g.setAttribute('color', new _T.Float32BufferAttribute(S.col, 3)); g.computeBoundingSphere(); return g; };
  const box = new _T.Box3().setFromObject(root), teile = {}; for (const k of NAMEN) if (nodes[k]) teile[k] = {geo:mk(sets[k]), pos:new _T.Vector3().setFromMatrixPosition(nodes[k].matrixWorld)};
  const ex = [...extra.values()].map(e => ({geo:e.geo || mk(e), mat:e.mat, teil:e.teil}));
  return {main:mk(sets.main), teile, extra:ex, height:box.max.y - Math.max(0, box.min.y), max:box.max.y, tris:(Object.values(sets).reduce((a, S) => a + S.pos.length, 0) + ex.reduce((a, e) => a + e.geo.attributes.position.count*3, 0))/9};
}
const MAP = {slime:() => slime(1), wolf:() => hetzer(false), wicht:() => wicht(false), pilz:() => pilz(false), sonnensau:() => glimm(0), brute:() => brecher(false), schaf:() => stelzer(false), kuh:() => orgel(false), igel:() => rad(false), ziege:() => krone(false)};
const cache = {};
function get(kind){ if (!MAP[kind]) return null; if (!cache[kind]) cache[kind] = kleid ? kleid(kind, MAP[kind]) : bake(MAP[kind]()); return cache[kind]; }
let kleid = null;   // Fell, Federn, Platten und Zähne, siehe mobdetail.js
const EINS = new Set();   // Modelle in echten Spielmetern
function add(k, f){ MAP[k] = f; EINS.add(k); }
return {has:k => !!MAP[k], get, add, bake, roh:k => bake(MAP[k]()), kleiden:f => { kleid = f; }, fertig:k => !!cache[k], eins:k => EINS.has(k), T:{THREE, M, loft, sweep, relief, paint, VC, lam, phong, glow, ghost, mix, eye, petalGeo, noise3, hash3, fbm, keys, V3, TAU}};
})();
window.__MOB = MOBMODEL;
