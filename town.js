// ============================================================ Städte & Dörfer
// Feuerschein am Boden. Ein echtes Punktlicht würde in JEDEM Bildpunkt der ganzen Welt mitgerechnet, auch weit weg
const fireGlow = (() => { let tex; return (x, z, col, r) => { if (!tex){ const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'), gr = k.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = gr; k.fillRect(0, 0, 64, 64); tex = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r*2, r*2), new THREE.MeshBasicMaterial({map:tex, color:col, transparent:true, opacity:0.34, blending:THREE.AdditiveBlending, depthWrite:false})); m.rotation.x = -Math.PI/2; m.position.set(x, 0.09, z); m.renderOrder = 2; return m; }; })();
const npcs = [], houses = [], interact = [], windmills = [], critters = [];
// Tafeln an den Gebäuden: dunkles Grün mit feinem Rand und Zeichen, in den Farben der Oberfläche. Sie hängen über der Tür (siehe tafelnSetzen in game4.js) und blenden mit der Entfernung aus
const ortTafeln = [], TAFEL_ZEICHEN = [['Rathaus', 'hall'], ['Gilde', 'guild'], ['Gasthaus', 'mug'], ['Schlafhalle', 'bed'], ['Labor', 'potion'], ['Alchemie', 'potion'], ['Schmiede', 'hammer'], ['Schneiderei', 'spool'], ['Bogner', 'bow'], ['Händler', 'coin'], ['küche', 'steak'], ['Tempel', 'sun'], ['Bibliothek', 'book'], ['Juwelier', 'gem'], ['Lagerhaus', 'chest'], ['Stall', 'horseshoe'], ['Kaserne', 'swords'], ['Arena', 'swords'], ['Raben', 'mask'], ['verkaufen', 'key'], ['Pferdewagen', 'coach']];
function label(text, color, x, y, z){
  const c = document.createElement('canvas'), ctx = c.getContext('2d'), Z = text.split('\n'), F = i => `${i ? '600 25px' : '700 34px'} Inter, sans-serif`, zk = Z.length < 2 && TAFEL_ZEICHEN.find(q => Z[0].includes(q[0])), im = zk && IC[zk[1]] ? new Image() : null;
  const bw = Math.max(...Z.map((l, i) => { ctx.font = F(i); return ctx.measureText(l).width; })), W = Math.ceil(bw + 44 + (im ? 46 : 0)), Hh = Z.length > 1 ? 92 : 64; c.width = W; c.height = Hh;
  const tex = new THREE.CanvasTexture(c); tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const mal = () => { ctx.clearRect(0, 0, W, Hh); const eck = (a, r) => { ctx.beginPath(); ctx.moveTo(a + r, a); ctx.arcTo(W - a, a, W - a, Hh - a, r); ctx.arcTo(W - a, Hh - a, a, Hh - a, r); ctx.arcTo(a, Hh - a, a, a, r); ctx.arcTo(a, a, W - a, a, r); ctx.closePath(); };
    eck(2, 15); ctx.fillStyle = 'rgba(28,42,38,.9)'; ctx.fill(); ctx.strokeStyle = '#8f9f82'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const mx = W/2 + (im ? 22 : 0); Z.forEach((l, i) => { ctx.font = F(i); ctx.fillStyle = i ? '#b9c0a6' : '#f0e8d2'; ctx.fillText(l, mx, Z.length > 1 ? 30 + i*34 : Hh/2 + 2); });
    if (im && im.complete && im.naturalWidth) ctx.drawImage(im, 15, Hh/2 - 20, 40, 40); tex.needsUpdate = true; };
  if (im){ im.onload = mal; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="64" height="64">${IC[zk[1]](color)}</svg>`); } mal();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map:tex, transparent:true, depthTest:false, depthWrite:false}));
  s.scale.set(W/96, Hh/96, 1); s.position.set(x, y, z); s.renderOrder = 5; s.layers.set(SCHILD); world.add(s); if (Z.length < 2) ortTafeln.push(s); return s;
}
let personN = 0; const FOLK = [];
function person(x, z, bodyC, headC, spec){ const g = new THREE.Group(); g.userData.folk = {k:personN++, c:bodyC, spec:typeof spec === 'string' ? spec : null, ph:Math.random()*6}; g.position.set(x, 0, z); world.add(g); FOLK.push(g); return g; }   // Die Figur dazu entsteht in leben.js, sobald man in der Nähe ist
// ---------- Häuser als Instanzen (Fachwerk-Texturen, Ziegeldächer)
const H = {};
const rotP = (x, z, rot, lx, lz) => [x + lx*Math.cos(rot) + lz*Math.sin(rot), z - lx*Math.sin(rot) + lz*Math.cos(rot)];
const ROOF_OF = c => ({0xa8452f:0, 0x8c2f2f:1, 0x8a3a2a:1, 0x7a3a1e:1, 0x9c4a32:0, 0xb05a2a:3, 0xc0702a:3}[c] ?? (c === 0x3d5a8c || c === 0x4d4d66 || c === 0x3a3a4a || c === 0x3a6a7a || c === 0x3a4a5a ? 2 : Math.abs(c) % 4));
function addHouse(x, z, rot, w, d, h, wallC, roofC, o={}){
  const hs = {x, z, rot, w, d, h, r:Math.max(w,d)/2, parts:[]};
  const cell = '@' + cellOf(x, z), add = (k, px, py, pz, sx, sy, sz, c, rr, rx = 0, rz = 0) => { k += cell; (H[k] = H[k] || []); hs.parts.push([k, H[k].length]); H[k].push({x:px, y:py, z:pz, sx, sy, sz, c:c ?? 0xffffff, rot:rr ?? rot, rx, rz}); };
  const floors = h > 4.2 ? 2 : 1, fv = (o.facade ?? Math.floor(hash(Math.round(x), Math.round(z))*6))*2 + floors - 1, rv = o.roofV ?? (hash(Math.round(z), 7) < 0.25 ? Math.floor(hash(Math.round(x),3)*4) : ROOF_OF(roofC));
  const shade = 0.9 + hash(Math.round(x*3), Math.round(z*3))*0.14, wc = new THREE.Color(1,1,1).multiplyScalar(shade).getHex();
  add('f'+fv, x, h/2, z, w, h, d, wc);
  const rh = o.flat ? 0.6 : Math.max(1.6, w*0.72);
  add('r'+rv, x, h, z, w + 0.9, rh, d + 0.8, wc);
  const [fx, fz] = rotP(x, z, rot, 0, d/2 + 0.03); add('frame', fx, 1.1, fz, 1.55, 2.3, 0.1, 0x3a2414);
  const [dx, dz] = rotP(x, z, rot, 0, d/2 + 0.07); add('door', dx, 1.0, dz, 1.15, 2.0, 0.1, [0x7a4418,0x3a6a3a,0x8a2a1a,0x2a4a7a][Math.floor(hash(Math.round(x),5)*4)]);
  const [kx, kz] = rotP(x, z, rot, 0.38, d/2 + 0.14); add('knob', kx, 1.0, kz, 0.1, 0.1, 0.06, 0xd8b040);
  const [sx2, sz2] = rotP(x, z, rot, 0, d/2 + 0.45); add('step', sx2, 0.1, sz2, 1.8, 0.2, 0.7, 0x8a847a);
  if (o.t && !o.noEnter){ const [ex, ez] = rotP(x, z, rot, 0, d/2 + 1.3); interact.push({type:'enter', kind:'home', t:o.t, x:ex, z:ez, rot, seed:Math.abs(Math.round(x*7 + z*13)), inn:!!o.inn}); }
  if (floors === 2 && w > 5.5 && !o.flat) for (const s of (w > 7 ? [-1, 1] : [1])){
    const [gx, gz] = rotP(x, z, rot, s*w*0.2, 0);
    add('dorm', gx, h + rh*0.32, gz, 1.3, 1.1, 1.1, 0xf0e6d0, rot + Math.PI/2*s);
    const [rx2, rz2] = rotP(x, z, rot, s*w*0.2, 0); add('r'+rv, rx2, h + rh*0.32 + 0.55, rz2, 1.6, 0.7, 1.4, wc, rot + Math.PI/2);
  }
  if (o.chim){ const [cx, cz] = rotP(x, z, rot, w/4, -d/5); add('chim', cx, h + rh*0.55, cz, 0.6, rh*0.6 + 0.8, 0.6, 0x8a6a5e); }
  if (GFX > 1) houseGrammar(add, {x, z, rot, w, d, h, rh, floors, flat:o.flat, seed:Math.round(x*7 + z*13)});
  addBox(x, z, w/2, d/2, rot); houses.push(hs); return hs;
}
const roofGeo = roofGeoUV;
const houseMeshes = {};
// Formengrammatik: aus einem Kasten wird ein Haus. Regeln: Sockel → Eckpfosten → Fensterachsen je Stockwerk (Bank, Sturz, Laden/Vordach/Kasten) → Traufe mit Rinne und Sparren → Dachbahnen → First → Aufbauten
const HOUSE_M = {holz:Object.assign(new THREE.MeshLambertMaterial({color:0xffffff, flatShading:true}), {defines:{HOLZ:1}}), blech:Object.assign(new THREE.MeshLambertMaterial({color:0xffffff, flatShading:true}), {defines:{METALL:1}}), stein:Object.assign(new THREE.MeshLambertMaterial({color:0xffffff, flatShading:true}), {defines:{STEIN:1}}), solar:Object.assign(new THREE.MeshLambertMaterial({color:0xffffff}), {defines:{METALL:1, GLATT:1}})};
function houseGrammar(add, {x, z, rot, w, d, h, rh, floors, flat, seed}){ const r = NRN(seed), P = (lx, lz) => rotP(x, z, rot, lx, lz), wood = [0x5a4030, 0x6e5038, 0x4a3a30, 0x7a6248][Math.floor(r(0, 4))], tin = [0x8f949a, 0x7a8288, 0xa39a88, 0x86786a][Math.floor(r(0, 4))], put = (k, lx, y, lz, sx, sy, sz, c, ry = 0, rx = 0, rz = 0) => { const [px, pz] = P(lx, lz); add(k, px, y, pz, sx, sy, sz, c, rot + ry, rx, rz); }, v = (c, k = 0.12) => new THREE.Color(c).multiplyScalar(1 + r(-k, k)).getHex();
  put('stein', 0, 0.2, 0, w + 0.24, 0.42, d + 0.24, 0x8b867c); for (const a of [-1, 1]) for (const b of [-1, 1]) put(r() < 0.5 ? 'holz' : 'blech', a*w/2, h/2, b*d/2, 0.24, h, 0.24, v(wood)); if (floors > 1) for (const s of [-1, 1]) put('holz', 0, h/2, s*(d/2 + 0.05), w + 0.2, 0.2, 0.12, v(wood));
  const fh = h/floors, style = Math.floor(r(0, 4)), shut = [0x4f6b58, 0x7a4a3a, 0x4a5f74, 0x8a7448][Math.floor(r(0, 4))]; for (let f = 0; f < floors; f++){ const y = h - (f + 0.4)*fh, wh = 0.36*fh; for (const [L0, off, ry, sg] of [[w, d/2, 0, 1], [w, d/2, 0, -1], [d, w/2, Math.PI/2, 1], [d, w/2, Math.PI/2, -1]]) for (const s of [-1, 1]){ if (sg < 0 && ry === 0 && r() < 0.4) continue; const u = s*L0/4, ww = L0*40/256, q = (du, o) => ry ? [sg*(off + o), u + du] : [u + du, sg*(off + o)], B = (k, du, dy, o, sx, sy, sz, c, rx = 0) => { const [lx, lz] = q(du, o); put(k, lx, y + dy, lz, sx, sy, sz, c, ry, rx*sg, 0); };
      B('holz', 0, -wh/2 - 0.06, 0.09, ww + 0.34, 0.09, 0.24, v(wood)); B('holz', 0, wh/2 + 0.06, 0.06, ww + 0.3, 0.11, 0.16, v(wood)); for (const e of [-1, 1]) B('holz', e*(ww/2 + 0.05), 0, 0.05, 0.09, wh, 0.12, v(wood)); const st = (style + (r() < 0.3 ? 1 : 0)) % 4;
      if (st === 0 || st === 3) for (const e of [-1, 1]) if (r() < 0.88) B('holz', e*(ww*0.75 + 0.12), 0, 0.05, ww*0.46, wh + 0.1, 0.06, v(shut)); if (st === 1) B('blech', 0, wh/2 + 0.2, 0.32, ww + 0.5, 0.05, 0.62, v(tin), 0.5); if (st === 2 && (sg > 0 || ry)){ B('holz', 0, -wh/2 - 0.2, 0.2, ww + 0.2, 0.22, 0.26, v(wood)); for (let k = 0; k < 3; k++) B('laub', (k - 1)*ww*0.32, -wh/2 - 0.04, 0.22, 0.17, 0.16, 0.16, [0x6b9450, 0xc46a78, 0xd8b45a, 0x8f7ac0][Math.floor(r(0, 4))]); } if (st === 3) for (let k = -1; k < 2; k++) B('blech', k*ww*0.27, 0, 0.1, 0.035, wh, 0.035, 0x4a4e54); } }
  if (flat) return; const W = w + 0.9, D = d + 0.8, a = Math.atan2(rh, W/2), Ls = Math.hypot(rh, W/2), n = Math.max(3, Math.round(D/1.15)), m = Math.max(2, Math.round(Ls/1.05)), pal = r() < 0.4 ? [0x9a5a44, 0x8a4e3c, 0xa86850] : [0x868b90, 0x767c82, 0x94897a, 0x7f6350], solar = r() < 0.3 ? (r() < 0.5 ? -1 : 1) : 0;   // Dachbahnen, einzeln verlegt
  for (const s of [-1, 1]){ for (let i = 0; i < m; i++) for (let k = 0; k < n; k++){ if (r() < 0.025) continue; const t = (i + 0.5)/m, sol = s === solar && i > 0 && k > 0 && k < n - 1, lz = (k + 0.5)/n*D - D/2 + r(-0.03, 0.03), up = 0.05 + (1 - t)*0.03; put(sol ? 'solar' : 'blech', s*(W/2*(1 - t) + Math.sin(a)*up), h + rh*t + Math.cos(a)*up, lz, Ls/m*1.14, sol ? 0.08 : 0.055, D/n*(sol ? 0.94 : 1.02), sol ? 0x24364e : v(pal[Math.floor(r(0, pal.length))], 0.14), r(-0.015, 0.015), 0, -s*(a - 0.05)); }
    put('blech', s*(W/2 + 0.05), h - 0.02, 0, 0.16, 0.12, D + 0.1, v(tin)); for (let k = 0; k <= n; k++) put('holz', s*(W/2 - 0.2), h - 0.08, k/n*(D - 0.2) - D/2 + 0.1, 0.55, 0.11, 0.1, v(wood)); put('blech', s*(W/2 - 0.12), h/2, d/2 + 0.16, 0.09, h, 0.09, v(tin)); }
  put('blech', 0, h + rh + 0.06, 0, 0.42, 0.1, D + 0.1, v(tin)); for (const s of [-1, 1]) for (const e of [-1, 1]) put('holz', e*W/4, h + rh/2 - 0.02, s*(D/2 + 0.03), Ls + 0.1, 0.17, 0.07, v(wood), 0, 0, -e*a);
  { const nb = Math.round(w/0.5), gc = [0x7a6048, 0x6a5a4a, 0x8a7a62, 0x5f6a62][Math.floor(r(0, 4))]; for (const s of [-1, 1]) for (let i = 0; i < nb; i++){ const u = -w/2 + (i + 0.5)*w/nb, hh = rh*(1 - Math.abs(u)/(W/2)) - 0.12; if (hh > 0.1) put('holz', u, h + hh/2, s*(D/2 + 0.02), w/nb*0.94, hh, 0.07, v(gc, 0.16)); } }   // Giebel mit Brettern
  if (r() < 0.5) put('blech', w*0.22, h + rh*0.75, -d*0.2, 0.2, 1.3, 0.2, v(tin)); if (r() < 0.35){ put('blech', -w*0.15, h + rh + 0.8, d*0.2, 0.05, 1.6, 0.05, 0x5a5e64); for (let k = 0; k < 3; k++) put('blech', -w*0.15, h + rh + 1.0 + k*0.22, d*0.2, 0.7 - k*0.14, 0.03, 0.03, 0x5a5e64); }
  if (r() < 0.55){ const bx = (r() < 0.5 ? -1 : 1)*(w/2 - 0.55); put('fass', bx, 0.55, d/2 + 0.5, 0.7, 1.1, 0.7, v(0x5f6e78)); } }
function buildHouseMeshes(){
  const box1 = new THREE.BoxGeometry(1,1,1), tun = new THREE.CylinderGeometry(0.5, 0.5, 1, 9), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(), rest = new THREE.MeshLambertMaterial({color:0xffffff, flatShading:true});
  for (const kk in H){
    const list = H[kk]; if (!list.length) continue; const k = kk.split('@')[0];
    const material = k === 'fass' ? HOUSE_M.blech : k === 'laub' ? NAT.leaf : k === 'frame' || k === 'door' ? HOUSE_M.holz : k === 'chim' || k === 'step' ? HOUSE_M.stein : HOUSE_M[k] || (/^f\d/.test(k) ? FACADES[+k.slice(1)] : /^r\d/.test(k) ? ROOFS[+k.slice(1)] : rest);
    const m = new THREE.InstancedMesh(/^r\d/.test(k) ? roofGeoUV : k === 'fass' ? tun : k === 'laub' ? NAT.bush[1] : box1, material, list.length);
    list.forEach((p,i) => { e.set(p.rx || 0, p.rot, p.rz || 0, 'YXZ'); q.setFromEuler(e); mx.compose(new THREE.Vector3(p.x,p.y,p.z), q, new THREE.Vector3(p.sx,p.sy,p.sz)); m.setMatrixAt(i,mx); m.setColorAt(i, col.setHex(p.c)); p.m = mx.clone(); });
    m.castShadow = /^[fr]\d/.test(k) || k === 'chim' || k === 'dorm' || k === 'blech'; m.receiveShadow = true; m.frustumCulled = false; const c = +kk.split('@')[1], g = cellGroup((Math.floor(c/4096) + 0.5)*96, ((c % 4096 + 4096) % 4096 > 2048 ? (c % 4096 + 4096) % 4096 - 4096 : (c % 4096 + 4096) % 4096)*96 + 48); g.g.add(m); houseMeshes[kk] = m;
  }
}
// Dach ausblenden, wenn ein Haus die Sicht auf die Figur verdeckt
const ZERO = new THREE.Matrix4().makeScale(0,0,0), tmpM = new THREE.Matrix4(), cutCol = new THREE.Color();
function setCut(hs, cut){
  if (hs.cut === cut) return; hs.cut = cut;
  if (hs.deko){ for (const [m, low] of hs.deko.userData.cuts) if (m.isInstancedMesh) m.count = cut ? low : m.instanceMatrix.count; else m.geometry.setDrawRange(0, cut ? low : Infinity); if (hs.stump) hs.stump.visible = cut; if (hs.deko.userData.top) hs.deko.userData.top.visible = !cut; }
  for (const [kk, i] of hs.parts){
    const k = kk.split('@')[0], m = houseMeshes[kk], p = H[kk][i];
    if (!cut || k === 'door' || k === 'frame' || k === 'step' || k === 'knob') m.setMatrixAt(i, p.m);
    else if (/^f\d/.test(k)){ tmpM.copy(p.m); const e = tmpM.elements; e[4] *= 0.38; e[5] *= 0.38; e[6] *= 0.38; e[13] = p.y*0.38; m.setMatrixAt(i, tmpM); }
    else m.setMatrixAt(i, ZERO);
    if (/^f\d/.test(k)){ m.setColorAt(i, cutCol.setHex(p.c).multiplyScalar(cut ? 0.55 : 1)); m.instanceColor.needsUpdate = true; }
    m.instanceMatrix.needsUpdate = true;
  }
}
// ---------- Seltsame Nutztiere
const HUHN = {col:0xf4f0e6, parts:[['s',[0.28,6,4],'B',[0,0.38,0],null,[0.9,0.9,1.2]],['s',[0.15,6,4],'B',[0,0.62,-0.25]],['b',[0.06,0.12,0.14],0xd83a2a,[0,0.8,-0.25]],['k',[0.05,0.12,4],0xf0a020,[0,0.6,-0.42],[-1.57,0,0]],['s',[0.12,6,4],'L',[0,0.55,0.32]],['c',[0.02,0.02,0.25,4],0xf0a020,[-0.08,0.12,0]],['c',[0.02,0.02,0.25,4],0xf0a020,[0.08,0.12,0]]]};
function creature(def, x, z, sc){
  const g = new THREE.Group(), bodyM = mat(def.col);
  for (const [f, d, c, p, rot, s2] of def.parts){
    const geo = f === 'b' ? box(...d) : f === 's' ? sph(...d) : f === 'c' ? cyl(...d) : f === 'k' ? new THREE.ConeGeometry(...d) : new THREE.IcosahedronGeometry(d[0], 0);
    const m = new THREE.Mesh(geo, c === 'B' ? bodyM : c === 'L' ? new THREE.MeshLambertMaterial({color:0xffd060, emissive:0xffa020}) : mat(c));
    m.castShadow = true; m.position.set(...p); if (rot) m.rotation.set(...rot); if (s2) m.scale.set(...s2); g.add(m);
  }
  g.scale.setScalar(sc); g.position.set(x, 0, z); world.add(g); return g;
}
function pen(cx, cz, rot, kinds){
  const W = 9, D = 7;
  for (const [lx, lz, len, r2] of [[0,-D/2,W,0],[0,D/2,W,0],[-W/2,0,D,Math.PI/2],[W/2,0,D,Math.PI/2]]){ const [x, z] = rotP(cx, cz, rot, lx, lz); deco('fence', x, 0.5, z, len, 0.12, 0.12, 0x8a6a40, rot + r2); deco('fence', x, 0.85, z, len, 0.12, 0.12, 0x8a6a40, rot + r2); }
  for (const [lx, lz] of [[-W/2,-D/2],[W/2,-D/2],[-W/2,D/2],[W/2,D/2]]){ const [x, z] = rotP(cx, cz, rot, lx, lz); deco('lamp', x, 0.55, z, 2, 1.1, 2, 0x6a4426); }
  addBox(cx, cz, W/2 + 0.2, D/2 + 0.2, rot);
  kinds.forEach((k, i) => { const def = k === 'huhn' ? HUHN : MON[k], sc = (k === 'huhn' ? 1 : k === 'sonnensau' ? 0.75 : 0.8) * (0.8 + Math.random()*0.4); const [x, z] = rotP(cx, cz, rot, -3 + i*1.6, (i%2 ? 1.2 : -1.2)); critters.push({g:creature(def, x, z, sc), cx, cz, rot, hw:W/2-1, hd:D/2-1, tx:x, tz:z, w:rand(0,3), sp:k === 'huhn' ? 1.6 : 0.8}); });
}
// ---------- Gut sichtbare Eingänge
function entrance(x, z, rot, faceD){
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot;
  const fr = mesh(box(3.4, 3.6, 0.5), 0x8a847a); fr.position.set(0, 1.8, faceD + 0.1); g.add(fr);
  const arch = mesh(cyl(1.7, 1.7, 0.5, 12, 1), 0x8a847a); arch.rotation.x = Math.PI/2; arch.position.set(0, 3.5, faceD + 0.1); g.add(arch);
  for (const s of [-1,1]){ const dr = mesh(box(1.15, 2.9, 0.14), 0x6a3a1a); dr.position.set(s*0.6, 1.45, faceD + 0.38); g.add(dr); const k = mesh(box(0.12,0.12,0.08), 0xd8b040); k.position.set(s*0.15, 1.4, faceD + 0.48); g.add(k);
    const lamp = new THREE.Mesh(box(0.3, 0.45, 0.3), new THREE.MeshLambertMaterial({color:0xffd27a, emissive:0xffa030})); lamp.position.set(s*2.1, 2.6, faceD + 0.5); g.add(lamp); const br = mesh(box(0.08, 0.08, 0.5), 0x2a2a2a); br.position.set(s*2.1, 2.9, faceD + 0.3); g.add(br); }
  const st = mesh(box(4.2, 0.25, 1.6), 0x9a948a); st.position.set(0, 0.12, faceD + 1.1); g.add(st);
  const mat2 = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.4), new THREE.MeshBasicMaterial({color:0xffd84a, transparent:true, opacity:0.35})); mat2.rotation.x = -Math.PI/2; mat2.position.set(0, 0.26, faceD + 1.2); g.add(mat2);
  world.add(g);
}
// ---------- Rathaus und Gilde (begehbar)
function townHall(t, x, z, rot, big){
  const W = big ? 16 : 11, D = big ? 11 : 8, Hh = big ? 7.5 : 5.5; bauRathaus(x, z, rot, W, D, Hh, Math.round(x + z*3));
  addBox(x, z, W/2, D/2 + 0.2, rot);
  entrance(x, z, rot, D/2);
  const [ex, ez] = rotP(x, z, rot, 0, D/2 + 2.0);
  label('Rathaus', '#7fa0d0', x, Hh + 16, z, 3.8);
  interact.push({type:'enter', kind:'hall', t, x:ex, z:ez, rot});
}
function guildHall(t, x, z, rot, big){
  const W = big ? 15 : 10, D = big ? 11 : 8, Hh = big ? 7 : 5.2;
  addHouse(x, z, rot, W, D, Hh, 0xffffff, 0x8c2f2f, {facade:1, roofV:1, chim:true, noEnter:true});
  entrance(x, z, rot, D/2);
  bauGilde(x, z, rot, W, D, Hh, Math.round(x*2 + z));
  const [ex, ez] = rotP(x, z, rot, 0, D/2 + 2.0);
  label('Gilde', '#c0392b', x, Hh + W*0.72 + 2, z, 5);
  interact.push({type:'enter', kind:'guild', t, x:ex, z:ez, rot});
  GUILD_DOORS.push({x:ex, z:ez, rot, t, v:[]});
}
// ---------- Werkstätten
const STATION_PROPS = {
  smith:(g) => { const base = mesh(box(0.6,0.6,0.5),0x5a4030); base.position.y = 0.3; g.add(base); const an = mesh(box(1.1,0.35,0.5),0x4d4d59); an.position.y = 0.78; g.add(an); const hearth = mesh(box(1.2,0.9,1),0x6e6a66); hearth.position.set(1.4,0.45,-0.9); g.add(hearth); const coal = new THREE.Mesh(box(0.8,0.1,0.6), new THREE.MeshBasicMaterial({color:0xff6a1a})); coal.position.set(1.4,0.92,-0.9); g.add(coal); },
  tailor:(g) => { const fr = mesh(box(1.4,1.4,0.15),0x8a5a33); fr.position.set(0,0.7,-0.6); g.add(fr); const cl = mesh(box(1.2,1.0,0.05),0xc070c0); cl.position.set(0,0.8,-0.5); g.add(cl); const roll = mesh(cyl(0.2,0.2,1,6),0x7090d0); roll.rotation.z = Math.PI/2; roll.position.set(1.2,0.3,0); g.add(roll); },
  bowyer:(g) => { const rack = mesh(box(1.6,1.2,0.12),0x7a5030); rack.position.set(0,0.9,-0.6); g.add(rack); for (const dx of [-0.5,0,0.5]){ const bw = mesh(new THREE.TorusGeometry(0.45,0.04,4,8,Math.PI),0x5a3a1a); bw.rotation.z = -Math.PI/2; bw.position.set(dx,0.9,-0.5); g.add(bw); } const tg = mesh(cyl(0.5,0.5,0.1,10),0xf0e0c0); tg.rotation.x = Math.PI/2; tg.position.set(1.4,0.8,-0.4); g.add(tg); },
  alch:(g) => { const tb = mesh(box(1.4,0.8,0.8),0x6a4a2a); tb.position.y = 0.4; g.add(tb); for (const [dx,c] of [[-0.4,0x5aff8a],[0,0xff5a8a],[0.4,0x5ab0ff]]){ const f = new THREE.Mesh(sph(0.14,6,4), new THREE.MeshLambertMaterial({color:c, emissive:c, emissiveIntensity:0.5})); f.position.set(dx,0.95,0); g.add(f); } const cau = mesh(cyl(0.45,0.35,0.6,8),0x2a2a2a); cau.position.set(1.3,0.3,-0.3); g.add(cau); },
  mage:(g) => { const wood = 0x7a5638, A = (geo, c, x, y, z, rx, rz) => { const m = mesh(geo, c); m.position.set(x, y, z); if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; g.add(m); }; for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) A(cyl(0.13, 0.16, 4.4, 6), wood, i*0.95, 2.2, -1.2 + j*0.95, -j*0.07, i*0.07);
    for (const y of [1.3, 2.9]) for (const s of [-1, 1]){ A(box(2.1, 0.12, 0.1), wood, 0, y, -1.2 + s*0.95); A(box(0.1, 0.12, 2.1), wood, s*0.95, y, -1.2); } A(cyl(1.6, 1.6, 0.16, 14), 0x5a3f28, 0, 4.45, -1.2); A(cyl(1.35, 1.35, 2.3, 14), 0x9a7450, 0, 5.65, -1.2); for (const y of [4.9, 5.7, 6.5]) A(cyl(1.38, 1.38, 0.09, 14), 0x54585c, 0, y, -1.2); A(new THREE.ConeGeometry(1.6, 0.9, 14), 0x6a7076, 0, 7.25, -1.2); A(cyl(0.09, 0.09, 4.3, 6), 0x7a8088, 0, 2.2, -1.2); },
  shop:(g) => { const st = mesh(box(2,0.9,0.8),0x8a5a33); st.position.y = 0.45; g.add(st); for (const [dx,c] of [[-0.6,0xe0c040],[0,0x60b040],[0.6,0xd06030]]){ const cr = mesh(box(0.4,0.3,0.4),c); cr.position.set(dx,1.05,0); g.add(cr); } const br = mesh(cyl(0.3,0.3,0.7,8),0x7a5030); br.position.set(1.4,0.35,-0.5); g.add(br); },
  cook:(g) => { const tb = mesh(box(1.8,0.8,0.9),0x7a5030); tb.position.y = 0.4; g.add(tb); const pot = mesh(cyl(0.45,0.35,0.55,8),0x2a2a2a); pot.position.set(-1.2,0.5,-0.6); g.add(pot); const fire = new THREE.Mesh(new THREE.ConeGeometry(0.35,0.5,5), new THREE.MeshBasicMaterial({color:0xff8a2a})); fire.position.set(-1.2,0.2,-0.6); g.add(fire); const meat = mesh(sph(0.2,6,4),0xb0503a); meat.scale.set(1.4,0.6,1); meat.position.set(0.3,0.88,0); g.add(meat); },
};
// Werkstätten: richtiges Haus hinten, offene Werkstatt mit Vordach vorne
const WSH = {
  smith:{wall:0xd8c8a8, roof:0x4d4d66, porch:0x5a4030, chim:true},
  alch:{wall:0xe8e4da, roof:0x3a6a7a, porch:0x6a5a4a, chim:true},
  tailor:{wall:0xf0e6d4, roof:0x8a3a2a, porch:0x8a5a33},
  bowyer:{wall:0xe8d8b8, roof:0x6a4a3a, porch:0x7a5030},
  cook:{wall:0xe8dcc4, roof:0xa8452f, porch:0x7a5030, chim:true},
  shop:{wall:0xf0e6d4, roof:0x9c4a32, porch:0x8a5a33},
};
const wsSmoke = [];
const WS_IC = {smith:['hammer','#c8ccd4'], tailor:['spool','#e8dfc8'], bowyer:['bow','#c89a5a'], alch:['potion','#5ec45e'], shop:['coin','#ffd84a'], cook:['steak','#d0564a']};
function wsImg(kind){ const k = WS_IC[kind]; if (!k || !IC[k[0]]) return null; const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="128" height="128">${IC[k[0]](k[1])}</svg>`); return im; }
const workerOutfit = kind => kind;
function station(t, x, z, kind, rot){
  rot = rot ?? Math.atan2(t.x-x, t.z-z);
  const S = STATIONS[kind], P = (lx, lz) => rotP(x, z, rot, lx, lz);
  if (kind === 'mage'){ // früher Magierturm, jetzt ein alter Wasserturm (nur Kulisse)
    const g = new THREE.Group(); g.position.set(x,0,z); g.rotation.y = rot; STATION_PROPS.mage(g); world.add(g); addOb(x, z, 1.5);
    return;
  }
  if (kind === 'smith') return smithy(t, x, z, rot, P);
  if (kind === 'alch') return labHouse(t, x, z, rot, P);
  if (kind === 'tailor') return tailorStall(t, x, z, rot, P);
  const W = WSH[kind], [hx, hz] = P(0, -2.7);
  addHouse(hx, hz, rot, 7.6, 5, kind === 'shop' ? 5 : 4.4, W.wall, W.roof, {chim:W.chim, noEnter:true, facade:kind === 'alch' ? 4 : undefined});
  const g = new THREE.Group(); g.position.set(x,0,z); g.rotation.y = rot; world.add(g);
  const A = (geo, c, px, py, pz, rx, ry, rz) => { const m = typeof c === 'number' ? mesh(geo, c) : new THREE.Mesh(geo, c); m.position.set(px, py, pz); if (rx || ry || rz) m.rotation.set(rx||0, ry||0, rz||0); g.add(m); return m; };
  const glow = (c, ei=0.8) => new THREE.MeshLambertMaterial({color:c, emissive:c, emissiveIntensity:ei});
  // Boden, Pfosten, schräges Vordach, Theke
  A(box(7.6,0.14,3.6), 0x8a6a48, 0, 0.07, 1.55);
  for (const s of [-1,1]){ A(cyl(0.13,0.15,3.0,6), W.porch, s*3.55, 1.5, 3.2); addOb(...P(s*3.55, 3.2), 0.25); }
  A(box(8.1,0.14,1.7), kind === 'shop' ? 0xc0392b : W.porch, 0, 3.35, 0.65, 0.3);
  A(box(7.6,0.2,0.25), 0x3a2414, 0, 2.95, 3.25); for (const s2 of [-1,1]) A(box(0.2,0.2,3.3), 0x3a2414, s2*3.55, 2.95, 1.6);
  if (kind === 'shop') for (let i=0;i<8;i++) A(box(1.0,0.4,0.05), i%2 ? 0xf4ecd8 : 0xc0392b, -3.5 + i*1.0, 2.75, 3.4);
  A(box(4.4,1.0,0.6), 0x6a4426, 0.4, 0.55, 2.55); A(box(4.6,0.1,0.75), 0x8a5a33, 0.4, 1.1, 2.55);
  addBox(...P(0.4, 2.55), 2.3, 0.4, rot);
  // Schild mit Symbol
  const sc = document.createElement('canvas'); sc.width = sc.height = 128; const sx = sc.getContext('2d');
  sx.fillStyle = '#6a4426'; sx.fillRect(0,0,128,128); sx.strokeStyle = '#d8b048'; sx.lineWidth = 8; sx.strokeRect(6,6,116,116);
  const stex = new THREE.CanvasTexture(sc); const im = wsImg(kind); const drawI = () => { sx.drawImage(im, 20, 20, 88, 88); stex.needsUpdate = true; };
  if (im){ if (im.complete) drawI(); else im.onload = drawI; }
  const signM = new THREE.MeshLambertMaterial({map:stex});
  A(box(0.08,0.08,1.4), 0x3a2414, -3.4, 2.7, 3.9); const sg = A(box(0.06,0.9,0.9), signM, -3.4, 2.1, 4.35);
  sg.rotation.y = Math.PI/2;
  // Ausstattung je Werkstatt
  if (kind === 'smith'){
    A(box(1.8,1.0,1.4), 0x6a625a, -2.2, 0.5, 0.6); const coals = A(box(1.3,0.15,1.0), glow(0xff6a1a, 1.2), -2.2, 1.05, 0.6); coals.userData.flicker = true;
    A(box(1.0,2.4,0.9), 0x7a6e64, -2.2, 2.2, 0.2); A(box(0.7,1.2,0.6), 0x7a6e64, -2.2, 3.6, 0.0);
    A(box(0.9,0.35,0.5), 0x5a3a1e, -0.9, 1.1, 0.4, 0, 0.3); // Blasebalg
    A(box(0.5,0.55,0.4), 0x5a4030, 1.9, 0.35, 3.9); A(box(1.0,0.3,0.42), 0x4d4d59, 1.9, 0.78, 3.9); A(new THREE.ConeGeometry(0.2,0.45,4), 0x4d4d59, 2.55, 0.8, 3.9, 0, 0, -Math.PI/2);
    addOb(...P(1.9, 3.9), 0.6);
    A(cyl(0.4,0.4,0.8,8), 0x6a4426, 3.1, 0.4, 0.8); A(cyl(0.36,0.36,0.05,8), 0x3a6aa0, 3.1, 0.78, 0.8);
    A(box(2.2,1.6,0.1), 0x5a3a1e, 1.6, 1.6, 0.05); for (let i=0;i<4;i++){ A(box(0.08,1.1,0.03), 0xc8ccd4, 0.9 + i*0.45, 1.6, 0.14); A(box(0.3,0.06,0.04), 0x8a6a2a, 0.9 + i*0.45, 1.05, 0.14); }
    if (t.city || t.id === 'gruenau'){ g.add(fireGlow(-2.2, 1.4, 0xff8c33, 3.4)); }
    wsSmoke.push({x:P(-2.2,-0.1)[0], z:P(-2.2,-0.1)[1], y:4.4, c:0x6a6a6a, t:0});
  }
  if (kind === 'alch'){
    A(box(2.6,1.9,0.4), 0x5a3a1e, -1.9, 1.0, 0.25); for (let r=0;r<3;r++) for (let i=0;i<5;i++){ const c = [0x5aff8a,0xff5a8a,0x5ab0ff,0xffd84a,0xb070ff][(i+r)%5]; A(cyl(0.08,0.1,0.25,6), glow(c, 0.6), -2.9 + i*0.5, 0.45 + r*0.6, 0.35); }
    A(box(2.0,0.9,1.0), 0xe8e4da, 2.1, 0.45, 1.0); A(box(2.1,0.08,1.1), 0x3a3a3a, 2.1, 0.92, 1.0);
    const fl = A(sph(0.3,10,8), new THREE.MeshLambertMaterial({color:0x8affc0, transparent:true, opacity:0.7, emissive:0x2a8a5a}), 1.6, 1.3, 1.0); fl.userData.bubble = true;
    A(cyl(0.04,0.04,1.0,5), 0xd8f0ff, 2.1, 1.6, 1.0, 0, 0, -1.0); A(cyl(0.18,0.12,0.4,8), glow(0xff8a5a,0.5), 2.6, 1.15, 1.0);
    const cau = A(cyl(0.55,0.42,0.7,10), 0x2a2a2a, -0.4, 0.35, 3.9); const brew = A(cyl(0.5,0.5,0.05,10), glow(0x6aff4a, 0.9), -0.4, 0.7, 3.9); brew.userData.bubble = true; addOb(...P(-0.4, 3.9), 0.6);
    A(new THREE.ConeGeometry(0.3,0.4,5), new THREE.MeshBasicMaterial({color:0xff8a2a}), -0.4, 0.05, 3.9);
    for (const s of [-1,1]) A(box(0.06,1.0,1.2), new THREE.MeshLambertMaterial({color:0x6affa0, emissive:0x1a6a3a, transparent:true, opacity:0.8}), s*3.82, 1.8, -2.7);
    wsSmoke.push({x:P(1.9,-3.7)[0], z:P(1.9,-3.7)[1], y:6.4, c:0x7affa0, t:0});
  }
  if (kind === 'tailor'){
    A(box(1.8,1.6,0.15), 0x8a5a33, -2.0, 0.9, 0.5); for (let i=0;i<9;i++) A(box(0.02,1.3,0.02), 0xf0e0c0, -2.8 + i*0.2, 0.95, 0.6); A(box(1.6,0.6,0.04), 0xc070c0, -2.0, 0.6, 0.62);
    [0xc04a4a,0x4a7ac0,0x4aa06a,0xe0c050,0xe8e0d0].forEach((c,i) => A(cyl(0.18,0.18,1.3,8), c, 1.0 + (i%3)*0.42, 0.25 + Math.floor(i/3)*0.36, 0.5, 0, 0, Math.PI/2));
    A(cyl(0.05,0.05,1.2,5), 0x5a3a1e, 3.0, 0.6, 1.4); A(cyl(0.28,0.36,0.9,8), 0x8a3ab0, 3.0, 1.55, 1.4); A(sph(0.15,6,4), 0xe8dcc0, 3.0, 2.15, 1.4);
    A(cyl(0.05,0.05,2.6,5), 0x5a3a1e, 0, 2.6, 0.2, 0, 0, Math.PI/2); for (let i=0;i<4;i++) A(box(0.5,0.9,0.04), [0xc04a4a,0x4a7ac0,0xe0c050,0x4aa06a][i], -1.0 + i*0.65, 2.1, 0.22);
  }
  if (kind === 'bowyer'){
    A(box(2.4,1.8,0.12), 0x7a5030, -1.8, 1.2, 0.1); for (let i=0;i<4;i++){ const bw = A(new THREE.TorusGeometry(0.6,0.04,4,10,Math.PI), 0x5a3a1a, -2.7 + i*0.6, 1.2, 0.2); bw.rotation.z = -Math.PI/2; }
    for (let i=0;i<2;i++){ A(cyl(0.3,0.3,0.7,8), 0x7a5030, 1.8 + i*0.8, 0.35, 0.7); for (let k=0;k<6;k++) A(cyl(0.02,0.02,0.8,3), 0xd8c8a0, 1.8 + i*0.8 + (k%3-1)*0.1, 0.95, 0.7 + (k>2?0.08:-0.08)); }
    const [tx, tz] = P(3.0, 5.5); const tg = mesh(cyl(0.7,0.7,0.12,12), 0xf0e0c0); tg.rotation.x = Math.PI/2 - 0.2; tg.rotation.z = rot; tg.position.set(tx, 1.0, tz); world.add(tg);
    for (const [r,c] of [[0.5,0xc0392b],[0.3,0xf0e0c0],[0.15,0xc0392b]]){ const ring = mesh(cyl(r,r,0.14,12), c); ring.rotation.copy(tg.rotation); ring.position.copy(tg.position); world.add(ring); }
  }
  if (kind === 'cook'){
    A(sph(1.1,10,6,0,Math.PI*2,0,Math.PI/2), 0x9a8a7a, -2.3, 0.3, 0.7); A(box(1.4,0.3,1.4), 0x7a6a5a, -2.3, 0.15, 0.7);
    const fire = A(box(0.6,0.45,0.1), glow(0xff7a2a, 1.3), -2.3, 0.6, 1.75); fire.userData.flicker = true;
    A(cyl(0.45,0.38,0.5,8), 0x2a2a2a, 2.3, 0.9, 1.0); A(box(1.6,0.8,1.0), 0x7a5030, 2.3, 0.4, 1.0);
    for (let i=0;i<4;i++){ A(cyl(0.01,0.01,0.5,3), 0x2a1a10, -0.6 + i*0.5, 2.7, 1.0); A(sph(0.18,6,4), 0xb0503a, -0.6 + i*0.5, 2.35, 1.0).scale.set(1,1.5,1); }
    wsSmoke.push({x:P(1.9,-3.7)[0], z:P(1.9,-3.7)[1], y:6.4, c:0x9a9a9a, t:0});
  }
  if (kind === 'shop'){
    A(box(3.0,2.0,0.4), 0x5a3a1e, -1.6, 1.0, 0.25); for (let r=0;r<3;r++) for (let i=0;i<4;i++) A(box(0.45,0.4,0.3), [0xe0c040,0x60b040,0xd06030,0xe8e0d0,0x8a5a33][(i+r)%5], -2.7 + i*0.7, 0.35 + r*0.65, 0.35);
    for (let i=0;i<3;i++) A(sph(0.38,6,4), 0xd8c8a0, 2.0 + i*0.55, 0.35, 0.8).scale.set(1,1.2,1);
    A(cyl(0.35,0.35,0.8,8), 0x7a5030, 3.2, 0.4, 3.8); addOb(...P(3.2,3.8), 0.4);
    for (const [dx,c] of [[-0.8,0xe0c040],[0.2,0x60b040],[1.2,0xd06030]]) A(box(0.45,0.3,0.4), c, dx, 1.3, 2.55);
  }
  const [vx, vz] = P(0.4, 1.6), v = person(vx, vz, kind === 'smith' ? 0x5a3a2a : kind === 'alch' ? 0xf4f4f0 : kind === 'cook' ? 0xe8e0d0 : kind === 'tailor' ? 0x8a3ab0 : kind === 'bowyer' ? 0x3a6a3a : 0x8a6a3a, null, workerOutfit(kind));
  v.rotation.y = rot; workers.push({g:v, kind, ph:Math.random()*6});
  label(S.n, S.c, ...[P(0, -2.7)[0]], 8.4, P(0, -2.7)[1], 3.4);
  const [ix, iz] = P(0.4, 3.7);
  interact.push({type:'station', st:kind, x:ix, z:iz, t});
  wsGroups.push(g);
}
const workers = [], wsGroups = [];
const glowM = (c, ei=0.9) => new THREE.MeshLambertMaterial({color:c, emissive:c, emissiveIntensity:ei});
// Schmiede im Mittelalter-Stil: Steinhaus mit Tür, davor offene Esse, Lavabecken, Amboss, Schleifstein
function smithy(t, x, z, rot, P){
  const [hx, hz] = P(0, -3.0);
  addHouse(hx, hz, rot, 8, 5.6, 4.8, 0xb8b0a0, 0x4d4d66, {chim:true, noEnter:true, facade:4});
  const [ex, ez] = P(0, -0.2 + 1.1); interact.push({type:'enter', kind:'smithy', st:'smith', t, x:ex, z:ez, rot});
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g); wsGroups.push(g);
  const A = (geo, c, px, py, pz, rx, ry, rz) => { const m = typeof c === 'number' ? mesh(geo, c) : new THREE.Mesh(geo, c); m.position.set(px, py, pz); if (rx || ry || rz) m.rotation.set(rx||0, ry||0, rz||0); g.add(m); return m; };
  A(box(9,0.12,5.2), 0x7a746c, 0, 0.06, 2.4);                                   // gepflasterter Hof
  // Hochofen aus Stein mit glühender Öffnung und Schornstein
  A(box(2.4,2.4,2.2), 0x6a625a, -3.0, 1.2, 1.2); A(box(2.6,0.3,2.4), 0x5a524a, -3.0, 2.5, 1.2); A(box(1.2,2.6,1.2), 0x6a625a, -3.0, 3.9, 1.0); A(box(1.4,0.25,1.4), 0x4a423a, -3.0, 5.25, 1.0);
  const mouth = A(box(1.1,0.9,0.1), glowM(0xff7a1a, 1.4), -3.0, 0.9, 2.32); mouth.userData.flicker = true;
  addBox(...P(-3.0, 1.2), 1.3, 1.2, rot);
  // Lavabecken
  A(box(2.0,0.4,1.6), 0x5a524a, -2.8, 0.2, 3.6); const lava = A(box(1.6,0.06,1.2), glowM(0xff4a0a, 1.5), -2.8, 0.42, 3.6); lava.userData.flicker = true;
  addBox(...P(-2.8, 3.6), 1.0, 0.8, rot);
  for (let i=0;i<5;i++) A(sph(0.25,5,3), 0x1a1a1a, -1.4 + (i%3)*0.3, 0.2, 0.6 + Math.floor(i/3)*0.3);   // Kohlehaufen
  // Amboss auf Baumstumpf
  A(cyl(0.38,0.45,0.6,8), 0x6a4426, 1.0, 0.3, 2.4); A(box(1.0,0.3,0.45), 0x3d3d48, 1.0, 0.78, 2.4); A(new THREE.ConeGeometry(0.2,0.45,4), 0x3d3d48, 1.62, 0.8, 2.4, 0, 0, -Math.PI/2); A(box(0.5,0.25,0.35), 0x3d3d48, 1.0, 0.52, 2.4);
  addOb(...P(1.0, 2.4), 0.6);
  // Schleifstein
  A(box(0.12,0.9,0.12), 0x5a3a1e, 3.0, 0.45, 1.2); A(box(0.12,0.9,0.12), 0x5a3a1e, 3.0, 0.45, 2.0); const wheel = A(cyl(0.55,0.55,0.18,12), 0xa09a90, 3.0, 0.95, 1.6, 0, 0, Math.PI/2); wheel.userData.spin = true;
  addOb(...P(3.0, 1.6), 0.6);
  // Wassertrog, Waffenständer an der Hauswand
  A(box(1.6,0.6,0.7), 0x6a4426, 3.2, 0.3, 3.8); A(box(1.4,0.05,0.5), 0x3a6aa0, 3.2, 0.58, 3.8); addBox(...P(3.2, 3.8), 0.8, 0.35, rot);
  A(box(2.2,1.5,0.1), 0x5a3a1e, 2.2, 1.3, -0.1); for (let i=0;i<4;i++){ A(box(0.07,1.1,0.03), 0xc8ccd4, 1.4 + i*0.5, 1.35, 0.0); A(box(0.3,0.06,0.04), 0x8a6a2a, 1.4 + i*0.5, 0.82, 0.0); }
  // Lehrling hämmert am Amboss
  const [ax, az] = P(1.0, 3.3), ap = person(ax, az, 0x5a3a2a, null, workerOutfit('smith')); ap.rotation.y = rot + Math.PI; workers.push({g:ap, kind:'smith', ph:Math.random()*6});
  if (t.city || t.id === 'gruenau'){ g.add(fireGlow(-2.8, 3.0, 0xff7a2a, 3.8)); }
  wsSmoke.push({x:P(-3.0, 1.0)[0], z:P(-3.0, 1.0)[1], y:5.6, c:0x5a5a5a, t:0});
  label(STATIONS.smith.n, STATIONS.smith.c, ...[P(0, -3.0)[0]], 9, P(0, -3.0)[1], 3.4);
}
// Alchemielabor: Haus mit Tür, Kräutergarten davor
function labHouse(t, x, z, rot, P){
  const [hx, hz] = P(0, -2.6);
  addHouse(hx, hz, rot, 7.6, 5.4, 5.0, 0xe8e4da, 0x3a6a7a, {chim:true, noEnter:true, facade:1});
  const [ex, ez] = P(0, 0.1 + 1.1); interact.push({type:'enter', kind:'lab', st:'alch', t, x:ex, z:ez, rot});
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g); wsGroups.push(g);
  const A = (geo, c, px, py, pz, rx, ry, rz) => { const m = typeof c === 'number' ? mesh(geo, c) : new THREE.Mesh(geo, c); m.position.set(px, py, pz); if (rx || ry || rz) m.rotation.set(rx||0, ry||0, rz||0); g.add(m); return m; };
  for (const s of [-1,1]){ A(box(2.2,0.35,1.2), 0x6a4426, s*2.6, 0.18, 1.6); for (let i=0;i<4;i++) A(new THREE.ConeGeometry(0.16,0.5,5), [0x4aa04a,0x8ac050,0xc070c0,0x3a8a3a][(i+s+2)%4], s*2.6 - 0.75 + i*0.5, 0.6, 1.6); addBox(...P(s*2.6, 1.6), 1.1, 0.6, rot); }
  for (const [px, c] of [[-1.3,0x5aff8a],[-1.0,0xff5a8a],[1.1,0x5ab0ff],[1.4,0xffd84a]]) A(cyl(0.08,0.1,0.28,6), glowM(c, 0.7), px, 1.55, 0.2);
  A(box(4,0.08,0.25), 0x6a4426, 0, 1.4, 0.2);
  const cau = A(cyl(0.5,0.38,0.6,10), 0x2a2a2a, 3.4, 0.3, 3.2); const brew = A(cyl(0.46,0.46,0.05,10), glowM(0x6aff4a, 1.0), 3.4, 0.62, 3.2); brew.userData.bubble = true; addOb(...P(3.4, 3.2), 0.6);
  wsSmoke.push({x:P(1.9,-3.9)[0], z:P(1.9,-3.9)[1], y:6.8, c:0x7affa0, t:0});
  { const [lx, lz] = P(-2.6, 1.6); interact.push({type:'labor', t, x:lx, z:lz, rot}); }
  label('Labor', STATIONS.alch.c, ...[P(0, -2.6)[0]], 9.5, P(0, -2.6)[1], 3.4);
}
// Schneiderei als Marktstand
function tailorStall(t, x, z, rot, P){
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; world.add(g); wsGroups.push(g);
  const A = (geo, c, px, py, pz, rx, ry, rz) => { const m = typeof c === 'number' ? mesh(geo, c) : new THREE.Mesh(geo, c); m.position.set(px, py, pz); if (rx || ry || rz) m.rotation.set(rx||0, ry||0, rz||0); g.add(m); return m; };
  for (const [px, pz] of [[-2.4,-0.6],[2.4,-0.6],[-2.4,1.8],[2.4,1.8]]){ A(cyl(0.09,0.1,2.8,5), 0x5a3a1e, px, 1.4, pz); addOb(...P(px, pz), 0.2); }
  for (let i=0;i<6;i++) A(box(0.85,0.08,2.9), i%2 ? 0xf4ecd8 : 0x8a3ab0, -2.1 + i*0.84, 2.85 - 0, 0.6, 0.18);
  A(box(4.2,0.9,0.7), 0x7a5030, 0, 0.45, 1.8); A(box(4.4,0.08,0.85), 0x8a5a33, 0, 0.92, 1.8); addBox(...P(0, 1.8), 2.2, 0.4, rot);
  [0xc04a4a,0x4a7ac0,0x4aa06a,0xe0c050,0xe8e0d0].forEach((c,i) => A(cyl(0.16,0.16,0.8,8), c, -1.6 + i*0.8, 1.12, 1.8, 0, 0, Math.PI/2));
  A(cyl(0.03,0.03,4.6,4), 0x5a3a1e, 0, 2.3, -0.6, 0, 0, Math.PI/2); for (let i=0;i<5;i++) A(box(0.55,0.9,0.04), [0xc04a4a,0x4a7ac0,0xe0c050,0x4aa06a,0x8a3ab0][i], -1.8 + i*0.9, 1.8, -0.6);
  for (const s of [-1,1]){ A(cyl(0.04,0.04,1.0,5), 0x5a3a1e, s*3.3, 0.5, 1.2); A(cyl(0.25,0.33,0.85,8), s < 0 ? 0xc04a4a : 0x3a5a8a, s*3.3, 1.35, 1.2); A(sph(0.13,6,4), 0xe8dcc0, s*3.3, 1.9, 1.2); addOb(...P(s*3.3, 1.2), 0.35); }
  const [vx, vz] = P(0, 0.9), v = person(vx, vz, 0x8a3ab0, null, workerOutfit('tailor')); v.rotation.y = rot; workers.push({g:v, kind:'tailor', ph:Math.random()*6});
  const [ix, iz] = P(0, 2.9); interact.push({type:'station', st:'tailor', x:ix, z:iz, t});
  label(STATIONS.tailor.n, STATIONS.tailor.c, x, 4.4, z, 3.2);
}
function updateWorkshops(dt){
  const tt = performance.now()*0.001;
  for (const g of wsGroups){ if (Math.abs(g.position.x - player.pos.x) > 70 || Math.abs(g.position.z - player.pos.z) > 70) continue;
    for (const m of g.children){ if (m.userData.flicker) m.material.emissiveIntensity = 1 + Math.sin(tt*9 + m.position.x)*0.25 + Math.sin(tt*23)*0.15; if (m.userData.bubble) m.scale.y = 1 + Math.sin(tt*6 + m.position.z)*0.12; if (m.userData.spin) m.rotation.x += dt*2; } }
  for (const w of workers){ if (Math.abs(w.g.position.x - player.pos.x) > 60 || Math.abs(w.g.position.z - player.pos.z) > 60) continue; w.ph += dt; const k = w.kind === 'smith' ? Math.abs(Math.sin(w.ph*3)) : Math.sin(w.ph*1.3)*0.3; w.g.userData.folk.work = k; }
  for (const s of wsSmoke){ if (Math.abs(s.x - player.pos.x) > 60 || Math.abs(s.z - player.pos.z) > 60) continue; s.t -= dt; if (s.t <= 0){ s.t = 0.7; puffSmoke(s.x, s.y, s.z, s.c); } }
}
const smokePuffs = [];
function puffSmoke(x, y, z, c){
  const m = new THREE.Mesh(sph(0.45,6,4), new THREE.MeshLambertMaterial({color:c, transparent:true, opacity:0.55, depthWrite:false})); m.position.set(x + rand(-0.2,0.2), y, z + rand(-0.2,0.2)); world.add(m); smokePuffs.push({m, t:0});
}
function updateSmoke(dt){ for (let i=smokePuffs.length-1;i>=0;i--){ const p = smokePuffs[i]; p.t += dt; p.m.position.y += dt*1.2; p.m.position.x += dt*0.4; p.m.scale.setScalar(0.6 + p.t*0.35); p.m.material.opacity = Math.max(0, 0.42 - p.t*0.12); if (p.t > 3.4){ world.remove(p.m); p.m.material.dispose(); smokePuffs.splice(i,1); } } }
// ---------- Deko (instanziert)
const DECO = {crate:[], barrel:[], lamp:[], crop:[], fence:[], hay:[], bulb:[], cap:[], merlon:[], wall:[], log:[], rail:[]};
const FENCE_OBS = [];
const deco = (k, x, y, z, sx, sy, sz, c, rot=0) => {
  DECO[k].push({x,y,z,sx,sy,sz,c,rot});
  // Zäune sind fest: Kollision entlang der langen Seite
  if (k === 'fence'){ const L = Math.max(sx, sz); if (L > 1.2){ const ax = sx >= sz ? [Math.cos(rot), -Math.sin(rot)] : [Math.sin(rot), Math.cos(rot)]; for (let d = -L/2 + 0.2; d <= L/2 - 0.2 + 1e-6; d += 0.55){ addOb(x + ax[0]*d, z + ax[1]*d, 0.28); FENCE_OBS.push([x + ax[0]*d, z + ax[1]*d]); } } }
};
const BULB_M = new THREE.MeshLambertMaterial({color:0xffe2b0, emissive:0xffb45a, emissiveIntensity:0.3});   // Papierlaterne: Licht scheint durch
const TOWN_TREES = new Map();
function buildDeco(){
  const geo = {crate:new THREE.BoxGeometry(1,1,1), barrel:cyl(0.5,0.5,1,9), lamp:cyl(0.06,0.06,1,5), bulb:new THREE.SphereGeometry(0.5,9,7), cap:new THREE.ConeGeometry(0.5,1,8), crop:new THREE.BoxGeometry(1,1,1), fence:new THREE.BoxGeometry(1,1,1), hay:cyl(0.5,0.5,1,10), merlon:new THREE.BoxGeometry(1,1,1), wall:new THREE.BoxGeometry(1,1,1), log:new THREE.CylinderGeometry(0.02,0.5,1,6,1), rail:new THREE.BoxGeometry(1,1,1)};
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), up = new THREE.Vector3(0,1,0), MM = {crate:HOUSE_M.holz, barrel:HOUSE_M.holz, log:HOUSE_M.holz, fence:HOUSE_M.holz, rail:HOUSE_M.holz, lamp:HOUSE_M.blech, cap:HOUSE_M.blech, wall:HOUSE_M.stein, merlon:HOUSE_M.stein, bulb:BULB_M}, rest = new THREE.MeshLambertMaterial({color:0xffffff, flatShading:true});
  for (const k in DECO){ const by = new Map(); for (const p of DECO[k]){ const c = cellGroup(p.x, p.z); if (!by.has(c)) by.set(c, []); by.get(c).push(p); }
    for (const [c, list] of by){ const m = new THREE.InstancedMesh(geo[k], MM[k] || rest, list.length);
      list.forEach((p,i) => { q.setFromAxisAngle(up, p.rot); mx.compose(new THREE.Vector3(p.x,p.y,p.z), q, new THREE.Vector3(p.sx,p.sy,p.sz)); m.setMatrixAt(i,mx); m.setColorAt(i, col.setHex(p.c)); });
      m.castShadow = k !== 'crop' && k !== 'bulb'; m.receiveShadow = true; m.frustumCulled = false; c.g.add(m); } }
  for (const [c, l] of TOWN_TREES) plantTrees({group:c.g}, l);
}
function treeAt(x, z, s=1){ const c = cellGroup(x, z); if (!TOWN_TREES.has(c)) TOWN_TREES.set(c, []); TOWN_TREES.get(c).push([x, z, s*0.95, 's', 0]); addOb(x, z, 0.4*s); }
const LAMPS = [], GUILD_DOORS = [], INNS = [];
function lampAt(x, z){ LAMPS.push([x, z]); deco('lamp', x, 1.4, z, 1, 2.8, 1, 0x2a2a2a); deco('bulb', x, 2.88, z, 0.4, 0.5, 0.4, 0xffffff); deco('cap', x, 3.2, z, 0.52, 0.18, 0.52, 0x2e3034); addOb(x, z, 0.2); }
// ---------- Mauern
function cityWall(t){
  const gap = 7/t.r, n = Math.floor(2*Math.PI*t.r/2.6);
  for (let i=0;i<n;i++){
    const a = i/n*Math.PI*2; if (t.gates.some(g => angDiff(a,g) < gap)) continue;
    const x = t.x + Math.cos(a)*t.r, z = t.z + Math.sin(a)*t.r, rot = -a + Math.PI/2;
    deco('wall', x, 3, z, 2.75, 6, 2.6, 0xb8b1a6, rot);
    for (const s of [-1,1]){ const [mx, mz] = rotP(x, z, rot, 0, s*1.05); if (i % 2 === 0) deco('merlon', mx, 6.4, mz, 1.0, 0.8, 0.5, 0xa8a196, rot); }
    addBox(x, z, 1.4, 1.35, rot);
  }
  const tower = (x, z, r, h) => { const tw = mesh(cyl(r, r*1.08, h, 10), 0xa8a196); tw.position.set(x, h/2, z); world.add(tw); const rf = mesh(new THREE.ConeGeometry(r*1.25, r*1.4, 10), t.roof); rf.position.set(x, h + r*0.7, z); world.add(rf); addOb(x, z, r); };
  for (let k=0;k<12;k++){ const a = k/12*Math.PI*2 + Math.PI/12; if (t.gates.some(g => angDiff(a,g) < gap*2)) continue; tower(t.x + Math.cos(a)*t.r, t.z + Math.sin(a)*t.r, 3.4, 9); }
  for (const g of t.gates){
    for (const s of [-1,1]){ const a = g + s*gap; tower(t.x + Math.cos(a)*t.r, t.z + Math.sin(a)*t.r, 3.0, 10.5); }
    const gx = t.x + Math.cos(g)*t.r, gz = t.z + Math.sin(g)*t.r, rot = -g + Math.PI/2;
    deco('wall', gx, 8.2, gz, 2*t.r*gap, 2.6, 2.8, 0xa49d92, rot);
  }
}
function villageWall(t){
  const gap = 4.2/t.r, P = a => { const r = dorfRand(t, a); return [t.x + Math.cos(a)*r, t.z + Math.sin(a)*r]; }, tor = (a, f) => t.gates.some(g => angDiff(a, g) < gap*f);
  let last = P(0), weg = 0, i = 0, wegQ = 0;   // gleichmäßige Abstände entlang der Linie, nicht nach Winkel
  for (let k = 1; k <= 3600; k++){ const a = k/3600*Math.PI*2, p = P(a), l = Math.hypot(p[0]-last[0], p[1]-last[1]), rot = Math.atan2(-(p[1]-last[1]), p[0]-last[0]); weg += l; wegQ += l; last = p;
    if (weg >= 0.62){ weg -= 0.62; i++; if (!tor(a, 1)){ const h = 3.3 + (i%3)*0.25; deco('log', p[0], h/2, p[1], 0.72, h, 0.72, 0x7a5030, i); if (i % 2 === 0) addOb(p[0], p[1], 0.85); } }
    if (wegQ >= 3){ wegQ -= 3; if (!tor(a, 1.4)){ const x = p[0] - Math.cos(a)*0.45, z = p[1] - Math.sin(a)*0.45; for (const y of [1.6, 2.6]) deco('rail', x, y, z, 3.1, 0.3, 0.22, 0x5a3a1e, rot); } } }
  // Wachtürme am Tor
  for (const g of t.gates) for (const s of [-1,1]){
    const a = g + s*gap*1.25, rw = dorfRand(t, a) - 0.6, x = t.x + Math.cos(a)*rw, z = t.z + Math.sin(a)*rw, tg = new THREE.Group(); tg.position.set(x,0,z);
    for (const [dx,dz] of [[-0.8,-0.8],[0.8,-0.8],[-0.8,0.8],[0.8,0.8]]){ const p = mesh(cyl(0.16,0.18,4.6,5),0x6a4426); p.position.set(dx,2.3,dz); tg.add(p); }
    const pl = mesh(box(2.2,0.25,2.2),0x7a5030); pl.position.y = 4.1; tg.add(pl); const rf = mesh(new THREE.ConeGeometry(1.8,1.4,4),0x8a3a2a); rf.position.y = 5.5; rf.rotation.y = Math.PI/4; tg.add(rf);
    world.add(tg); addOb(x, z, 1.2);
  }
}
// ---------- Stadt: Straßenraster mit Vierteln
const STREET = 26;
// ---------- Hilfen für Straßen und Häuserzeilen
// Prüft, ob ein gedrehtes Rechteck (Gebäude) frei von allen Wegpunkten ist
function rectClear(x, z, rot, hw, hd, marks){
  const c = Math.cos(rot), s = Math.sin(rot);
  for (const [mx, mz, r] of marks){ const dx = mx - x, dz = mz - z; if (Math.abs(dx) > hw + hd + r || Math.abs(dz) > hw + hd + r) continue; const lx = dx*c - dz*s, lz = dx*s + dz*c; if (Math.abs(lx) < hw + r && Math.abs(lz) < hd + r) return false; }
  return true;
}
const FOOTS = [];   // alle Grundrisse zur Kontrolle: [town, x, z, rot, hw, hd, name]
const fpCorners = (x, z, rot, hw, hd) => [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([lx, lz]) => rotP(x, z, rot, lx, lz));
function fpSeparated(A, B){ for (const P of [A, B]) for (let i=0;i<4;i++){ const [x1,z1] = P[i], [x2,z2] = P[(i+1)%4], nx = z2-z1, nz = -(x2-x1); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const [x,z] of A){ const v = x*nx + z*nz; a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const [x,z] of B){ const v = x*nx + z*nz; b0 = Math.min(b0, v); b1 = Math.max(b1, v); } if (a1 <= b0 + 1e-3 || b1 <= a0 + 1e-3) return true; } return false; }
// Grundriss frei von allen bisherigen Gebäuden dieses Ortes (m = Mindestabstand)
function fpFree(t, x, z, rot, hw, hd, m){ const A = fpCorners(x, z, rot, hw + m, hd + m), R = Math.hypot(hw + m, hd + m); for (const f of FOOTS){ if (f[0] !== t || Math.hypot(f[1]-x, f[2]-z) > R + Math.hypot(f[4], f[5])) continue; if (!fpSeparated(A, fpCorners(f[1], f[2], f[3], f[4], f[5]))) return false; } return true; }
function bez(p0, p1, p2, n){ const out = []; for (let i=0;i<=n;i++){ const u = i/n, a = (1-u)*(1-u), b = 2*(1-u)*u, c = u*u; out.push([a*p0[0] + b*p1[0] + c*p2[0], a*p0[1] + b*p1[1] + c*p2[1]]); } return out; }
function paintPath(pts, w, col){ for (let i=0;i<pts.length-1;i++) opLine(pts[i][0], pts[i][1], pts[i+1][0], pts[i+1][1], w, col); }
function markPath(list, pts, r){ for (let i=0;i<pts.length-1;i++){ const [ax,az] = pts[i], [bx,bz] = pts[i+1], L = Math.hypot(bx-ax, bz-az); for (let d=0; d<L; d+=2) list.push([ax + (bx-ax)*d/L, az + (bz-az)*d/L, r]); } }
// Häuser entlang eines Weges auf einer Seite, Front zur Straße
function rowAlong(t, pts, side, o){
  let carry = o.start ?? 3; const made = [];
  for (let i=0;i<pts.length-1;i++){
    const [ax,az] = pts[i], [bx,bz] = pts[i+1], L = Math.hypot(bx-ax, bz-az); if (L < 0.5) continue;
    const ux = (bx-ax)/L, uz = (bz-az)/L, nx = -uz*side, nz = ux*side;
    let p = carry;
    while (p < L){
      const w = srand(o.w[0], o.w[1]), d = srand(o.d[0], o.d[1]), h = srand(o.h[0], o.h[1]);
      const along = p + w/2, cx = ax + ux*along + nx*(o.off + d/2), cz = az + uz*along + nz*(o.off + d/2);
      const rot = Math.atan2(-nx, -nz);
      if (o.ok(cx, cz, w, d, rot)){ made.push(o.place(cx, cz, rot, w, d, h)); p += w + srand(o.gap[0], o.gap[1]); }
      else p += 2;
    }
    carry = Math.max(0.5, p - L);
  }
  return made;
}
function burgAt(t, keep){
  { const [x,z] = keep, g = new THREE.Group(); g.position.set(x,0,z);
    const k = new THREE.Mesh(box(14,9,12), oldWallM); k.position.y = 4.5; g.add(k);   // altes Bürogebäude, jetzt Hauptquartier der Roten
    for (const [dx,dz] of [[-7,-6],[7,6]]){ for (const sx of [-1,1]) for (const sz of [-1,1]){ const leg = mesh(box(0.25,14,0.25),0x4a4e54); leg.position.set(dx + sx*1.2,7,dz + sz*1.2); g.add(leg); }
      const cab = mesh(box(3.4,2.2,3.4),0x5a5e66); cab.position.set(dx,15,dz); g.add(cab); const rf = mesh(box(4,0.3,4),0x3a3e44); rf.position.set(dx,16.3,dz); g.add(rf); }
    for (let i=-2;i<=2;i++){ const p = mesh(box(2,0.08,1.2),0x2a3a5a); p.position.set(i*2.4,9.4,-2); p.rotation.x = -0.4; g.add(p); }   // Solarplatten
    const mast = mesh(cyl(0.12,0.18,9,5),0x8a8e94); mast.position.set(4,13.5,0); g.add(mast);
    const door = mesh(box(3,3.6,0.3),0x3a3e44); door.position.set(0,1.8,6.05); g.add(door);
    const flag = mesh(box(1.6,1,0.06), 0xd85a6e); flag.position.set(4.8,17.4,0); g.add(flag);
    world.add(g); addBox(x, z, 8.5, 7.5, 0); label('Hauptquartier', '#e8dcc0', x, 20, z, 3.5); }
}
function cathAt(t, cath){
  { const [x,z] = cath, g = new THREE.Group(); g.position.set(x,0,z); g.rotation.y = -Math.PI/2;
    const nave = new THREE.Mesh(box(9,6,18), FACADES[8]); nave.position.y = 3; g.add(nave);   // Schlafhalle: alte Lagerhalle, darin die Schläfer
    const rf = new THREE.Mesh(new THREE.CylinderGeometry(5.2,5.2,18.6,12,1,false,-Math.PI/2,Math.PI), ROOFS[0]); rf.rotation.x = Math.PI/2; rf.position.y = 6; g.add(rf);
    const tank = mesh(cyl(2,2,4,10), 0x8a8e94); tank.position.set(0,2,11); g.add(tank); const tl = mesh(cyl(2.1,2.1,0.3,10), 0x5a5e66); tl.position.set(0,4.1,11); g.add(tl);
    for (const s of [-1,1]) for (let i=-2;i<=2;i++){ const w = new THREE.Mesh(box(0.1,1.6,1.2), new THREE.MeshLambertMaterial({color:0xff6a7a, emissive:0x8a1a2a})); w.position.set(s*4.55, 3.6, i*3.2); g.add(w); }
    world.add(g); addBox(x, z, 10, 5, -Math.PI/2); addOb(x - 10, z, 3); label('Schlafhalle', '#f09aa8', x, 14, z, 4.5); }
}
function marketRing(t, cx, cz, R, n){
  const stallC = [0xc0392b, 0x2a7ab0, 0xd8a020, 0x3a9a4a, 0x8a3ab0];
  for (let i=0;i<n;i++){
    const a = i/n*Math.PI*2 + 0.31, x = cx + Math.cos(a)*R, z = cz + Math.sin(a)*R, rot = -a;
    deco('crate', x, 0.45, z, 2.2, 0.9, 1.0, 0x8a5a33, rot); deco('crate', x, 2.2, z, 2.6, 0.12, 1.6, stallC[i%5], rot);
    for (const s of [-1,1]){ const [px, pz] = rotP(x, z, rot, s*1.1, 0.6); deco('lamp', px, 1.1, pz, 1.2, 2.2, 1.2, 0x5a3a1a); }
    deco('crate', x + rand(-0.6,0.6), 1.05, z, 0.4, 0.3, 0.4, [0xe0c040,0x60b040,0xd06030,0xe8e0d0][i%4], rot);
    addBox(x, z, 1.2, 0.6, rot);
  }
}
function fountain(x, z, big){
  const r = big ? 3.2 : 1.6;
  const rim = mesh(cyl(r, r + 0.2, 0.7, 14), 0x9c968c); rim.position.set(x, 0.35, z); world.add(rim);
  const wat = new THREE.Mesh(cyl(r - 0.25, r - 0.25, 0.08, 14), new THREE.MeshLambertMaterial({color:0x5a9ad8, emissive:0x10305a})); wat.position.set(x, 0.66, z); world.add(wat);
  const col = mesh(cyl(0.3, 0.45, big ? 2.4 : 1.4, 8), 0xb0aaa0); col.position.set(x, big ? 1.2 : 0.7, z); world.add(col);
  if (big){ const bowl = mesh(cyl(1.1, 0.5, 0.4, 10), 0xb0aaa0); bowl.position.set(x, 2.4, z); world.add(bowl); }
  addOb(x, z, r + 0.2);
}
// ---------- Stadt: Marktplatz, Hauptstraßen zu den Toren, Ringstraße, geschlossene Häuserzeilen, grüne Innenhöfe
function cityLayout(t, ti){
  opCircle(t.x, t.z, t.r + 1, '#9aa478');                          // Gärten / Innenhöfe
  const SQ = 24, ring = t.r*0.55, edge = t.r - 9;
  const streets = [], marks = [], placed = [];
  for (const g of t.gates){ const pts = [[t.x + Math.cos(g)*SQ, t.z + Math.sin(g)*SQ], [t.x + Math.cos(g)*(t.r + 2), t.z + Math.sin(g)*(t.r + 2)]]; streets.push({pts, w:8}); }
  const ringPts = Array.from({length:61}, (_,i) => { const a = i/60*Math.PI*2; return [t.x + Math.cos(a)*ring, t.z + Math.sin(a)*ring]; });
  const lane = Array.from({length:81}, (_,i) => { const a = i/80*Math.PI*2; return [t.x + Math.cos(a)*edge, t.z + Math.sin(a)*edge]; });
  streets.push({pts:ringPts, w:6}, {pts:lane, w:4});
  for (const S of streets){ paintPath(S.pts, S.w, S.w >= 8 ? '#a89c88' : '#a0937e'); markPath(marks, S.pts, S.w/2 + 0.6); }
  opCircle(t.x, t.z, SQ + 2, '#d8cdb4');
  marks.push([t.x, t.z, SQ]); t.marks = marks;
  const blockedBy = (x, z, R) => marks.some(([a,b,c]) => Math.hypot(a-x, b-z) < c + R);
  const freeH = (x, z, r) => placed.every(([a,b,c]) => Math.hypot(a-x, b-z) > c + r);
  // Marktplatz: Brunnen, Stände, Rathaus und Gilde am Rand
  fountain(t.x, t.z, true); marketRing(t, t.x, t.z, 11, 8);
  const gapAngles = t.gates.slice().sort((a,b) => a-b); const mids = gapAngles.map((g,i) => { const n = gapAngles[(i+1) % gapAngles.length] + (i === gapAngles.length-1 ? Math.PI*2 : 0); return (g + n)/2; });
  const land = (a, d) => [t.x + Math.cos(a)*d, t.z + Math.sin(a)*d];
  { const [hx, hz] = land(mids[0], SQ + 7); townHall(t, hx, hz, Math.atan2(t.x-hx, t.z-hz), true); placed.push([hx, hz, 9]); FOOTS.push([t, hx, hz, Math.atan2(t.x-hx, t.z-hz), 8, 5.5, 'Rathaus']); }
  { const [gx, gz] = land(mids[1 % mids.length], SQ + 7); guildHall(t, gx, gz, Math.atan2(t.x-gx, t.z-gz), true); placed.push([gx, gz, 9]); FOOTS.push([t, gx, gz, Math.atan2(t.x-gx, t.z-gz), 7.5, 5.5, 'Gilde']); }
  { const [ix, iz] = land(mids[2 % mids.length], SQ + 7), rot = Math.atan2(t.x-ix, t.z-iz); addHouse(ix, iz, rot, 12, 9, 5.6, 0xe8d8b8, 0x7a3a1e, {chim:true, t, inn:true}); const [dx, dz] = rotP(ix, iz, rot, 0, 5.8); bauSchmuck('inn', houses[houses.length - 1]); INNS.push({t, x:dx, z:dz}); label('Gasthaus »Zum Goldenen Krug«', '#ffe0a0', ix, 11, iz, 6); placed.push([ix, iz, 8]); FOOTS.push([t, ix, iz, rot, 6, 4.5, 'Gasthaus']); }
  if (mids.length > 3){ const [mx, mz] = land(mids[3], SQ + 9); station(t, mx, mz, 'mage', Math.atan2(t.x-mx, t.z-mz)); placed.push([mx, mz, 6]); }
  // Burg und Kathedrale zwischen Ring und Mauer
  { const a = mids[0] + 0.05, keep = land(a, (ring + edge)/2); burgAt(t, keep); placed.push([keep[0], keep[1], 12]); }
  { const a = mids[2 % mids.length] + 0.1, cath = land(a, (ring + edge)/2 - 2); cathAt(t, cath); placed.push([cath[0], cath[1], 12]); }
  // Werkstätten an den Hauptstraßen direkt hinter dem Platz
  const kinds = ['smith','tailor','bowyer','alch','shop','cook'];
  let wi = 0;
  for (const d of [SQ + 12, SQ + 24, SQ + 36, SQ + 18]) for (const g of t.gates) for (const side of [-1, 1]){
    if (wi >= kinds.length) break;
    if (Math.hypot(Math.cos(g)*d, Math.sin(g)*d) > t.r - 12) continue;
    const nx = Math.cos(g + side*Math.PI/2), nz = Math.sin(g + side*Math.PI/2), x = t.x + Math.cos(g)*d + nx*11.2, z = t.z + Math.sin(g)*d + nz*11.2;
    const rot = Math.atan2(-nx, -nz), [fx, fz] = rotP(x, z, rot, 0, -0.75);
    if (!fpFree(t, fx, fz, rot, 4.2, 5.0, 0.5) || !rectClear(fx, fz, rot, 4.6, 5.4, marks)) continue;
    station(t, x, z, kinds[wi++], rot); placed.push([x, z, 6.5]); FOOTS.push([t, fx, fz, rot, 4.2, 5.0, 'Werkstatt']);
  }
  if (wi < kinds.length) (window.__stMiss = window.__stMiss || []).push(t.name + ':' + kinds.slice(wi).join(','));
  // geschlossene Häuserzeilen (Stadthäuser, 2–3 Geschosse)
  const pal = [t.wall, 0xe8d8b8, 0xd8c8a8, 0xf0e6d4, 0xcfc4b0, 0xe0cfa8], rpal = [t.roof, t.roof, 0x8a3a2a, 0x6a4a3a, 0x3a4a5a];
  const okH = (x, z, w, d, rot) => Math.hypot(x-t.x, z-t.z) < t.r - 6 && rectClear(x, z, rot, w/2 + 0.1, d/2 + 0.3, marks) && fpFree(t, x, z, rot, w/2, d/2, 0.05) && freeH(x, z, 1);
  const placeH = (x, z, rot, w, d, h) => { FOOTS.push([t, x, z, rot, w/2, d/2, 'Haus']); addHouse(x, z, rot, w, d, h, pal[Math.floor(srand(0,5.99))], rpal[Math.floor(srand(0,4.99))], {chim:srand(0,1) < 0.4, t}); placed.push([x, z, Math.min(w, d)*0.46]); return [x, z]; };
  const opt = {off:5.4, w:[5.5,8], d:[7,9.5], h:[5.5,8.5], gap:[0,0.4], ok:okH, place:placeH, start:2};
  for (const S of streets.slice(0, t.gates.length)) for (const side of [-1,1]) rowAlong(t, S.pts, side, opt);
  for (const side of [-1,1]) rowAlong(t, ringPts, side, Object.assign({}, opt, {off:4.4}));
  rowAlong(t, lane, 1, Object.assign({}, opt, {off:3.3, d:[6,8], h:[4.5,7]}));
  // Innenhöfe mit Bäumen
  for (let k=0;k<70;k++){ const a = srand(0, Math.PI*2), d = srand(SQ + 8, t.r - 8), x = t.x + Math.cos(a)*d, z = t.z + Math.sin(a)*d; if (!blockedBy(x, z, 2) && freeH(x, z, 3.5)){ treeAt(x, z, srand(0.9,1.3)); placed.push([x, z, 1.5]); } }
  // Laternen an den Hauptstraßen
  for (const g of t.gates) for (let d=SQ + 6; d<t.r - 6; d+=14) for (const s of [-1,1]){ const a = g + s*Math.asin(Math.min(0.9, 4.4/d)); lampAt(t.x + Math.cos(a)*d, t.z + Math.sin(a)*d); }
  t.npcSpots = Array.from({length:6}, (_,i) => land(i*1.05 + 0.3, 17));
  return streets.slice(0, t.gates.length).map(S => [S.pts[0][0], S.pts[0][1], S.pts[1][0], S.pts[1][1]]).concat([[t.x - 16, t.z + 16, t.x + 16, t.z - 16]]);
}
// Schlafhalle von Morgenrot: Tür, Laternen, Bank und Schild an der alten Scheune
function schlafHalle(t, x, z, rot, w, d){
  const [ex, ez] = rotP(x, z, rot, 0, d/2 + 1.3); interact.push({type:'enter', kind:'schlaf', t, x:ex, z:ez, rot});
  const B = bauer(82), F = d/2, wd = 0x4a3324; for (const s of [-1, 1]){ B.box('holz', s*1.15, 2.2, F + 0.35, 0.09, 0.09, 0.6, wd); B.box('blech', s*1.15, 1.95, F + 0.6, 0.24, 0.05, 0.24, 0x34373a); B.ball('licht', s*1.15, 1.75, F + 0.6, 0.11, 0.15, 0.11, 0xffc070); B.box('blech', s*1.15, 1.55, F + 0.6, 0.24, 0.05, 0.24, 0x34373a); }
  B.box('holz', 0, 2.95, F + 0.16, 2.5, 0.62, 0.1, 0x5a4430); B.box('stoff', -0.35, 2.92, F + 0.23, 1.0, 0.16, 0.03, 0xd8d0b9); B.box('holz', -0.82, 2.96, F + 0.23, 0.08, 0.4, 0.04, wd); B.box('stoff', -0.62, 3.05, F + 0.24, 0.3, 0.12, 0.03, 0xf0ead8); B.box('holz', 0.18, 2.9, F + 0.23, 0.08, 0.26, 0.04, wd);   // Schild: ein Bett
  B.frame(-3.0, 0, F + 0.55); B.box('holz', 0, 0.45, 0, 1.7, 0.08, 0.42, 0x7a5638); for (const s of [-1, 1]) B.box('holz', s*0.65, 0.22, 0, 0.1, 0.44, 0.36, wd); B.end(); B.fass(2.6, 0, F + 0.5); for (let i = 0; i < 5; i++) B.leaf(3.3 + (i % 3)*0.22, 0.12 + (i % 2)*0.12, F + 0.45, 0.2, [0x6b8a4a, 0xd8d0b9, 0x87977b][i % 3]);
  B.done(x, z, rot); bauOb(x, z, rot, -3.0, F + 0.55, 0.7); bauOb(x, z, rot, 2.6, F + 0.5, 0.4); label('Schlafhalle', '#d8d0b9', x, 9.6, z, 4);
}
// ---------- Dorf: gerade Hauptstraße von Tor zu Tor, rechteckiger Marktplatz, Querstraße, zwei Nebengassen. Häuser stehen in Reihen mit der Tür zum Weg
// Ortsplan im gedrehten Raster: u läuft entlang der Hauptstraße, v quer dazu. Die Palisade ist ein Rechteck mit runden Ecken
const DORF_A = 44, DORF_B = 38;
function dorfRand(t, a){ const w = a - t.phi, k = Math.pow(Math.pow(Math.abs(Math.cos(w))/DORF_A, 7) + Math.pow(Math.abs(Math.sin(w))/DORF_B, 7), -1/7); return Math.min(t.r, k); }
// Gleicher Zufall wie früher für alles, was nach einem Ort gebaut wird: sonst würden Ruinen und Wälder in alten Spielständen wandern
const ORT_SEED = [192595382,1529076020,493416636,1970173201,148511010,1290560702,976208922,1246060405,1219276607,948534045,178735615,1060721872,774445128,1513781019,1788739836,476753370,537930395,77370816,1100275438,1814773895,2093076576,59890349];
function villageLayout(t, ti){
  const gp = g => [t.x + Math.cos(g)*(t.r + 1), t.z + Math.sin(g)*(t.r + 1)];
  // Hauptstraße: die zwei Tore, die am weitesten auseinander liegen
  let gA = t.gates[0], gB = gA + Math.PI, best = -1;
  for (const a of t.gates) for (const b of t.gates) if (a !== b && angDiff(a,b) > best){ best = angDiff(a,b); gA = a; gB = b; }
  const A = gp(gA), B = gp(gB), L = Math.hypot(B[0]-A[0], B[1]-A[1]), du = [(B[0]-A[0])/L, (B[1]-A[1])/L]; let dv = [-du[1], du[0]]; if (dv[1] > 0) dv = [-dv[0], -dv[1]];   // +v zeigt nach Norden: Häuser dort blicken zur Kamera
  t.phi = Math.atan2(du[1], du[0]);
  const W = (u, v) => [t.x + du[0]*u + dv[0]*v, t.z + du[1]*u + dv[1]*v], U = p => [(p[0]-t.x)*du[0] + (p[1]-t.z)*du[1], (p[0]-t.x)*dv[0] + (p[1]-t.z)*dv[1]];
  const v0 = Math.max(-5, Math.min(5, U(A)[1])), GA = 22, EU = 34.5, PU = 13, PV = 8.5, P0 = W(0, v0), lane = [v0 + GA, v0 - GA];
  { const pts = []; for (let i = 0; i < 40; i++){ const a = i/40*Math.PI*2, r = dorfRand(t, a) - 0.6; pts.push([t.x + Math.cos(a)*r, t.z + Math.sin(a)*r]); } opPoly(pts, '#8fae5c'); }
  const streets = [{pts:Math.abs(U(A)[1] - v0) < 1 ? [A, W(-EU, v0), W(EU, v0), B] : [A, W(-EU + 4, v0), W(EU - 4, v0), B], w:5}, {pts:[W(0, lane[1]), W(0, lane[0])], w:3.8}, ...lane.map(v => ({pts:[W(-EU, v), W(EU, v)], w:3.2, lane:true})), ...[-1, 1].map(s => ({pts:[W(s*EU, lane[1]), W(s*EU, lane[0])], w:2.8, lane:true}))];
  // Alle weiteren Tore: gerades Stück bis zur nächsten Gasse
  for (const g of t.gates){ if (g === gA || g === gB) continue; const G = gp(g), [u, v] = U(G), oben = Math.abs(v - v0) > GA + 2; streets.push({pts:[G, oben ? W(Math.max(-EU, Math.min(EU, u)), v > v0 ? lane[0] : lane[1]) : W(Math.sign(u)*EU, Math.max(lane[1], Math.min(lane[0], v)))], w:4}); }
  const marks = [], placed = [];
  for (const S of streets) paintPath(S.pts, S.w + 0.9, '#a3895a'); for (const S of streets){ paintPath(S.pts, S.w, '#b89a68'); markPath(marks, S.pts, S.w/2 + 0.3); marks.push([...S.pts[S.pts.length - 1], S.w/2 + 0.3]); }
  { const R = (a, b) => [W(-a, v0 - b), W(a, v0 - b), W(a, v0 + b), W(-a, v0 + b)]; opPoly(R(PU + 0.5, PV + 0.5), '#a3895a'); opPoly(R(PU, PV), '#c4b28a'); }
  for (let u = -PU + 2; u <= PU - 1.9; u += 2.25) for (let v = -PV + 2; v <= PV - 1.9; v += 2.25) marks.push([...W(u, v0 + v), 2]); t.marks = marks;
  const inside = (x, z, r) => Math.hypot(x-t.x, z-t.z) < dorfRand(t, Math.atan2(z-t.z, x-t.x)) - 1.6 - r, eckenDrin = (x, z, rot, hw, hd) => fpCorners(x, z, rot, hw, hd).every(([a, b]) => inside(a, b, 0));
  const blockedBy = (x, z, R) => marks.some(([a,b,c]) => Math.hypot(a-x, b-z) < c + R), freeH = (x, z, r) => placed.every(([a,b,c]) => Math.hypot(a-x, b-z) > c + r);
  const passt = (x, z, rot, hw, hd, m = 0.8) => eckenDrin(x, z, rot, hw, hd) && rectClear(x, z, rot, hw + 0.2, hd + 0.2, marks) && fpFree(t, x, z, rot, hw, hd, m);
  const dreh = s => Math.atan2(-dv[0]*s, -dv[1]*s);   // Tür zur Straße: s = Seite, auf der das Haus steht
  fountain(P0[0], P0[1], false);
  // ---------- Marktplatz: Rathaus, Gilde und in Morgenrot die Schlafhalle, alle mit der Tür zum Platz
  const plaetze = [[1, 1], [-1, 1], [1, -1], [-1, -1]], platz = (hw, hd) => { for (let i = 0; i < plaetze.length; i++) for (const ab of [0, 1.2, 2.6]){ const [su, s] = plaetze[i], [x, z] = W(su*(2.6 + hw), v0 + s*(PV + 1.1 + hd + ab)), rot = dreh(s); if (passt(x, z, rot, hw, hd)){ plaetze.splice(i, 1); return [x, z, rot]; } } return null; };
  const scheune = S => { const [x, z, rot] = S, halle = t.id === 'gruenau'; addHouse(x, z, rot, 9, 7, 4.5, 0x9a3a2a, 0x5a3a2a, {noEnter:true}); placed.push([x, z, 5.6]); FOOTS.push([t, x, z, rot, 4.5, 3.5, 'Scheune']);
    if (halle) schlafHalle(t, x, z, rot, 9, 7); else for (let i=0;i<4;i++){ const [hx, hz] = rotP(x, z, rot, -3 + i*2, -4.6); if (rectClear(hx, hz, 0, 0.7, 0.7, marks) && inside(hx, hz, 0.8)) deco('hay', hx, 0.5, hz, 1.2, 1.0, 1.2, 0xd8b850, i); } };
  { const S = platz(5.5, 4); if (S){ townHall(t, S[0], S[1], S[2], false); placed.push([S[0], S[1], 6]); FOOTS.push([t, S[0], S[1], S[2], 5.5, 4, 'Rathaus']); } }
  if (t.id === 'gruenau'){ const S = platz(4.5, 3.5); if (S) scheune(S); }
  { const S = platz(5, 4); if (S){ guildHall(t, S[0], S[1], S[2], false); placed.push([S[0], S[1], 6]); FOOTS.push([t, S[0], S[1], S[2], 5, 4, 'Gilde']); } }
  // ---------- Werkstätten an der Hauptstraße, die nächsten zuerst
  const kinds = (VILLAGE_STATIONS[t.id] || ['shop']).slice();
  const werk = (x, z, rot) => { const [fx, fz] = rotP(x, z, rot, 0, -0.75); if (!passt(fx, fz, rot, 4.2, 5)) return false; station(t, x, z, kinds.shift(), rot); placed.push([fx, fz, 5.6]); FOOTS.push([t, fx, fz, rot, 4.2, 5.0, 'Werkstatt']); return true; };
  for (const u of [18.4, 27.6, 19.6, 28.4, 21, 24]) for (const s of [1, -1]) for (const su of [1, -1]){ if (!kinds.length) break; const [x, z] = W(su*u, v0 + s*7.6); werk(x, z, dreh(s)); }
  for (const v of [0, 1]) for (let u = 4; u < 32 && kinds.length; u += 2) for (const su of [1, -1]) if (kinds.length){ const s = v ? -1 : 1, [x, z] = W(su*u, lane[v] + s*6.8); werk(x, z, dreh(s)); }
  if (kinds.length) (window.__stMiss = window.__stMiss || []).push(t.name + ':' + kinds.join(','));
  // ---------- Wohnhäuser: zuerst am Platz (das Gasthaus), dann in Reihen an Hauptstraße und Gassen
  const pal = [t.wall, 0xe8dcc4, 0xdcccac], rpal = [t.roof, t.roof, 0x6a4a3a]; let innDone = false;
  const haus = (x, z, rot, w, d, h, isInn) => { FOOTS.push([t, x, z, rot, w/2, d/2, 'Haus']); addHouse(x, z, rot, w, d, h, pal[placed.length % 3], rpal[placed.length % 3], {chim:srand(0,1) < 0.6, t, inn:isInn}); placed.push([x, z, Math.max(w, d)*0.5]);
    if (isInn){ innDone = true; const [dx, dz] = rotP(x, z, rot, 0, d/2 + 1.3); bauSchmuck('inn', houses[houses.length - 1]); INNS.push({t, x:dx, z:dz}); label('Gasthaus »Zur Linde«', '#ffe0a0', x, 9, z, 4.5); const [bx2, bz2] = rotP(x, z, rot, w/2 - 0.4, d/2 + 0.6); const sgn = mesh(box(0.9,0.6,0.08), 0xe8b040); sgn.position.set(bx2, 2.6, bz2); sgn.rotation.y = rot; world.add(sgn); }
    else if (srand(0,1) < 0.6){ const [fx, fz] = rotP(x, z, rot, 0, -d/2 - 1.9); if (inside(fx, fz, 1) && !blockedBy(fx, fz, 1.2) && freeH(fx, fz, 0.6)){ deco('fence', fx, 0.45, fz, w + 0.6, 0.8, 0.12, 0x8a6a40, rot); const [tx2, tz2] = rotP(x, z, rot, srand(-w/3, w/3), -d/2 - 1.2); if (srand(0,1) < 0.5) treeAt(tx2, tz2, srand(0.6,0.85)); placed.push([fx, fz, 1]); } }
    return [x, z]; };
  { const S = platz(3.9, 2.9); if (S) haus(S[0], S[1], S[2], 7.6, 5.6, 5.2, true); }
  const gasse = streets.filter(S => S !== streets[1] && S !== streets[0]), reihe = (pts, side, off, start) => rowAlong(t, pts, side, {off, w:[4.8,6.4], d:[4.2,5.2], h:[2.9,5.2], gap:[2.6,4.6], start, ok:(x, z, w, d, rot) => passt(x, z, rot, w/2, d/2), place:(x, z, rot, w, d, h) => haus(x, z, rot, !innDone ? Math.max(w, 6.4) : w, d, innDone ? h : 5.2, !innDone)});
  for (const side of [-1, 1]) reihe([W(-EU + 1.5, v0), W(EU - 1.5, v0)], side, 3.6, 0.5);
  for (const v of lane) for (const side of [-1, 1]) reihe([W(-EU + 2, v), W(EU - 2, v)], side, 3, 0.5);
  for (const S of gasse.slice(2)) for (const side of [-1, 1]) reihe(S.pts, side, 2.6, 2);
  // ---------- Scheune und Gehege hinter der letzten Reihe oder am Ende einer Gasse
  const rest = (hw, hd) => { for (const s of [-1, 1]) for (let u = 30; u >= 0; u -= 1.5) for (const su of [ti % 2 ? 1 : -1, ti % 2 ? -1 : 1]) for (const [v, q] of [[lane[s > 0 ? 0 : 1] + s*(2.6 + hd), s], [lane[s > 0 ? 0 : 1] - s*(2.6 + hd), -s], [v0 + s*(4 + hd), s]]){ const [x, z] = W(su*u, v), rot = dreh(q); if (passt(x, z, rot, hw, hd)) return [x, z, rot]; } return null; };
  if (t.id !== 'gruenau'){ const S = rest(4.5, 3.5); if (S) scheune(S); }
  { const S = rest(4.5, 3.5); if (S){ pen(S[0], S[1], S[2], ['sonnensau','sonnensau','huhn','ziege','huhn']); placed.push([S[0], S[1], 5]); FOOTS.push([t, S[0], S[1], S[2], 4.5, 3.5, 'Gehege']); } }
  // ---------- Beete und Bäume in den Höfen, im selben Raster wie die Häuser
  for (let u = -39; u <= 39; u += 3) for (let v = -34; v <= 34; v += 3){ const [x, z] = W(u, v), rot = dreh(1); if (!passt(x, z, rot, 2.6, 2.2, 0.5) || !freeH(x, z, 1.4)) continue; const q = srand(0, 1);
    if (q < 0.34 && freeH(x, z, 2.6)){ const c = [0x6aa040, 0xd8c050, 0x8a6a3a][Math.floor(q*50) % 3]; for (let r2 = -1; r2 <= 1; r2++){ const [cx, cz] = rotP(x, z, rot, r2*1.3, 0); deco('crop', cx, 0.25, cz, 0.7, 0.4, 3.6, c, rot); } for (const s2 of [-1, 1]){ const [ex, ez] = rotP(x, z, rot, s2*2.3, 0); deco('fence', ex, 0.4, ez, 0.12, 0.7, 4.1, 0x8a6a40, rot); } placed.push([x, z, 2.4]); }
    else if (q < 0.62){ treeAt(x, z, srand(0.75, 1.1)); placed.push([x, z, 2]); } }
  { let a = ti*2.1 + 2.6; for (let k=0; k<24 && t.gates.some(g => angDiff(a,g) < 0.6); k++) a += 0.3;   // begrenzt: bei vielen Toren nicht endlos suchen
    const x = t.x + Math.cos(a)*(t.r + 14), z = t.z + Math.sin(a)*(t.r + 14), g = new THREE.Group(); g.position.set(x,0,z);
    const tw = mesh(cyl(0.35,0.6,14,8),0xe8e8e4); tw.position.y = 7; g.add(tw); const nac = mesh(box(0.9,0.9,2.2),0xdcdcd8); nac.position.set(0,14.2,0.3); g.add(nac);
    const hub = new THREE.Group(); hub.position.set(0,14.2,1.5); g.add(hub);
    for (let i=0;i<3;i++){ const bl = mesh(box(0.5,6.5,0.08),0xf0f0ec); bl.position.y = 3.3; const arm = new THREE.Group(); arm.rotation.z = i*Math.PI*2/3; arm.add(bl); hub.add(arm); }
    world.add(g); addOb(x, z, 2.4); windmills.push(hub);
    // Felder neben der Mühle
    const fa = Math.atan2(z - t.z, x - t.x) + 0.35;
    for (let fr=0; fr<2; fr++){
      const fx = t.x + Math.cos(fa + fr*0.32)*(t.r + 16), fz = t.z + Math.sin(fa + fr*0.32)*(t.r + 16), rot = -fa;
      const c = fr ? 0xd8c050 : 0x6aa040;
      if (nearRoad(fx, fz, 12)) continue;
      for (let r=-4;r<=4;r++){ const [cx, cz] = rotP(fx, fz, rot, r*1.4, 0); deco('crop', cx, 0.3, cz, 0.7, 0.45, 10, c, rot); }
      for (const s of [-1,1]){ const [ex, ez] = rotP(fx, fz, rot, s*7, 0); deco('fence', ex, 0.5, ez, 0.12, 0.9, 11, 0x7a5030, rot); }
    }
  }
  t.npcSpots = Array.from({length:4}, (_,i) => [P0[0] + Math.cos(i*1.6 + 0.4)*6.2, P0[1] + Math.sin(i*1.6 + 0.4)*6.2]);
  t.plaza = P0;
  // Laufwege der Bewohner: Hauptstraße und Querstraße enden am Platz, damit niemand durch den Brunnen geht
  return [[W(-EU, v0), W(-5, v0)], [W(5, v0), W(EU, v0)], [W(0, lane[0]), W(0, v0 + 5)], [W(0, v0 - 5), W(0, lane[1])], ...streets.slice(2).map(S => [S.pts[0], S.pts[S.pts.length-1]])].map(([a, b]) => [...a, ...b]);
}
// ---------- Quest-Geber, Bewohner
const QUEST_NPCS = {
  gruenau:[['Dorfälteste Mira', 0x7a4a8a]], eisenfurt:[['Gildenmeister Brannoc', 0xa03a2a], ['Hauptmann Vela', 0x4a5a7a], ['Wirt Bertram', 0x8a6a3a]],
  sonnenhall:[['Gildenmeisterin Sora', 0xc08a2a], ['Gelehrter Ilian', 0x3a6a9a], ['Händlerin Yara', 0x9a3a6a]], nebelwacht:[['Gildenmeister Kaelen', 0x5a5a7a], ['Kräuterfrau Ondra', 0x3a7a4a], ['Wächterin Runa', 0x5a6a7a]],
};
const VILLAGE_STATIONS = {gruenau:['smith','alch','shop','cook'], kleeheim:['tailor','shop','cook'], birkenfeld:['bowyer','shop'], fuchsau:['tailor','alch','cook'], steinbach:['smith','shop'], moorhain:['alch','shop','cook'], seewinkel:['bowyer','alch','cook'], dornhag:['smith','tailor'], eichtal:['shop','bowyer','cook'], rabenstein:['smith','mage']};
const VILLAGER_NAMES = ['Bauer Tomas','Jägerin Lysa','Fischer Ewald','Holzfäller Bren','Hirtin Maren','Müller Gerd','Wirtin Hanne','Schäfer Odo','Försterin Ilka','Bote Jannik'];
const STORY_SPEC = {'Dorfälteste Mira':'mira', 'Müller Gerd':'gerd', 'Försterin Ilka':'ilka'};
function questMark(x, z){
  const mc = document.createElement('canvas'); mc.width = mc.height = 128; const c = mc.getContext('2d');
  c.fillStyle = '#ffd84a'; c.strokeStyle = '#3a2a00'; c.lineWidth = 8; c.beginPath(); c.arc(64,64,52,0,Math.PI*2); c.fill(); c.stroke();
  c.fillStyle = '#3a2a00'; c.font = '900 84px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', 64, 68);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(mc), depthTest:false})); s.scale.set(0.9,0.9,1); s.position.set(x, 2.3, z); s.renderOrder = 6; s.layers.set(SCHILD); world.add(s); return s;
}
{
  TOWNS.forEach((t, ti) => {
    seed = ORT_SEED[ti*2]; const paths = t.city ? cityLayout(t, ti) : villageLayout(t, ti); seed = ORT_SEED[ti*2 + 1];
    t.city ? cityWall(t) : villageWall(t);   // Mauer erst nach dem Ortsplan: jede Gasse nach draußen bekommt ihre Pforte
    const qn = QUEST_NPCS[t.id] || [[VILLAGER_NAMES[ti % VILLAGER_NAMES.length], 0x6a5a3a]];
    qn.forEach(([name, c], i) => {
      const [x, z] = t.npcSpots[(i + ti) % t.npcSpots.length];
      const g = person(x, z, c, null, STORY_SPEC[name] || 'quest');
      g.rotation.y = Math.atan2(t.x-x, t.z-z) + Math.PI;
      interact.push({type:'npc', id:`${t.id}_${i}`, name, x, z, t, mark:questMark(x, z)});
    });
    const cols = [0x8c3a3a,0x3a6a8c,0x6a8c3a,0x8c6a3a,0x6a3a8c,0xb08a3a];
    for (let k=0;k<(t.city ? 36 : 7);k++){
      const seg = paths[k % paths.length], f = srand(0,1), g = person(seg[0] + (seg[2]-seg[0])*f + srand(-1.5,1.5), seg[1] + (seg[3]-seg[1])*f + srand(-1.5,1.5), cols[k%6]);
      g.userData.folk.walk = true; npcs.push({g, t, seg, w:0, tx:g.position.x, tz:g.position.z});
    }
    if (t.city) for (const gA of t.gates) for (const s of [-1,1]){
      const a = gA + s*0.045, x = t.x + Math.cos(a)*(t.r+3.5), z = t.z + Math.sin(a)*(t.r+3.5);
      const g = person(x, z, 0x5b6270, null, 'wache');
      g.rotation.y = Math.atan2(Math.cos(gA), Math.sin(gA));
    }
  });
  buildHouseMeshes(); buildDeco();
  // Kontrolle: steht irgendein Gebäude auf einem Weg?
  const corners = ([, x, z, rot, hw, hd]) => [[-hw,-hd],[hw,-hd],[hw,hd],[-hw,hd]].map(([lx, lz]) => rotP(x, z, rot, lx, lz));
  const sepAxis = (A, B) => { for (const P of [A, B]) for (let i=0;i<4;i++){ const [x1,z1] = P[i], [x2,z2] = P[(i+1)%4], nx = z2-z1, nz = -(x2-x1); const pa = A.map(([x,z]) => x*nx + z*nz), pb = B.map(([x,z]) => x*nx + z*nz); if (Math.max(...pa) <= Math.min(...pb) + 1e-3 || Math.max(...pb) <= Math.min(...pa) + 1e-3) return true; } return false; };
  const overl = [];
  for (let i=0;i<FOOTS.length;i++) for (let j=i+1;j<FOOTS.length;j++){ const a = FOOTS[i], b = FOOTS[j]; if (a[0] !== b[0] || Math.hypot(a[1]-b[1], a[2]-b[2]) > Math.hypot(a[4],a[5]) + Math.hypot(b[4],b[5])) continue; if (!sepAxis(corners(a), corners(b))) overl.push(a[0].name + ': ' + a[6] + '/' + b[6]); }
  window.__townOverlap = overl; if (overl.length) console.warn('Überlappende Gebäude:', overl);
  window.__townCheck = FOOTS.filter(([t, x, z, rot, hw, hd]) => t.marks && !rectClear(x, z, rot, hw, hd, t.marks.filter(m => m[2] < 10).map(m => [m[0], m[1], m[2] - 0.1]))).map(f => f[0].name + ': ' + f[6]);
  if (window.__townCheck.length) console.warn('Gebäude auf Wegen:', window.__townCheck);
}
for (const cv of CAVES) { const [x, z] = vorCave(cv, cv.art === 'ubahn' ? 3.6 : 1.5); interact.push({type:'cave', cave:cv, x, z}); }
paintOverview();
