// ============================================================ Filme: Opening „Somnis“, spätere Szenen, Filmarchiv
// Jeder Film nutzt eigene kleine Bühnen (billig, auch am Tablet) oder zeigt die echte Welt. Die Welt steht währenddessen still, der Spieler ist unverwundbar.
const CUT = {on:false, t:0, last:0, scene:null, saved:null, at:null, clock:undefined, stage:null};   // at = Ort, um den die Welt geladen wird; clock = Uhrzeit nur fürs Bild
const csm = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3 - 2*x);          // weich ein/aus
const cseg = (t, a, b) => Math.max(0, Math.min(1, (t - a)/(b - a)));  // 0..1 innerhalb [a,b]
const filmZahl = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function csEl(){ let el = $('cut'); if (!el){ el = document.createElement('div'); el.id = 'cut';
  el.innerHTML = '<div class="cb top"></div><div class="cb bot"></div><div class="fdate" id="fDate"><b></b><span></span><i><u></u></i></div><div class="fnum" id="fNum"><small></small><b></b><em></em></div><div class="fnews" id="fNews"><b>Eilmeldung</b><span></span></div><div class="ctitle" id="csTitle"></div><div class="csub" id="csSub"></div><div class="cfade" id="csFade"></div><button class="cskip" id="csSkipB">Überspringen</button>';
  document.body.appendChild(el); $('csSkipB').onclick = e => { e.stopPropagation(); csSkip(); }; } return el; }
function csSub(s){ const el = $('csSub'); if (el.dataset.s !== s){ el.dataset.s = s; if (s) el.textContent = s; el.style.opacity = s ? 1 : 0; } }
const csText = (t, L) => { const h = L.find(q => t >= q[0] && t < q[1]); csSub(h ? h[2] : ''); if (CUT.on) erzaehle(CUT.scene, t, L); };

// ---------- Weltkarte: Land, Lichter der Städte und wann Somnis wo ankommt
// Soltara ist erfunden und liegt als Insel im Nordatlantik, damit kein echtes Land der Ursprung ist
const SOLTARA = [-41, 37];
const FILM_ORTE = [[-9,38.7],[-3.7,40.4],[2.3,48.9],[-0.1,51.5],[13.4,52.5],[12.5,41.9],[28.9,41],[37.6,55.8],[31.2,30],[3.4,6.5],[36.8,-1.3],[28,-26.2],[18.4,-33.9],[-17.4,14.7],[-7.6,33.6],[46.7,24.7],[51.4,35.7],[55.3,25.3],[72.9,19],[77.2,28.6],[88.4,22.6],[100.5,13.7],[103.8,1.3],[106.8,-6.2],[121,14.6],[114.2,22.3],[121.5,31.2],[116.4,39.9],[127,37.6],[139.7,35.7],[151.2,-33.9],[145,-37.8],[115.9,-32],[174.8,-36.8],[-74,40.7],[-79.4,43.7],[-87.6,41.9],[-80.2,25.8],[-95.4,29.8],[-118.2,34],[-122.4,37.8],[-123.1,49.3],[-99.1,19.4],[-74.1,4.7],[-77,-12],[-70.7,-33.4],[-58.4,-34.6],[-46.6,-23.5],[-38.5,-12.9],[82.9,55],[60.6,56.8],[131.9,43.1],[-149.9,61.2],[-51.7,64.2],[69.2,41.3]];
const filmDir = (lo, la) => { const a = lo*Math.PI/180, b = la*Math.PI/180; return new THREE.Vector3(Math.cos(a)*Math.cos(b), Math.sin(b), -Math.sin(a)*Math.cos(b)); };
function filmRng(s){ return (a = 0, b = 1) => { s = (s*16807) % 2147483647; return a + (b - a)*(s/2147483647); }; }
function globusTexturen(){
  const W = 1024, H = 512, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), k = W/1440, N = KARTE_A.length, h2 = N >> 1, ix = {}; [...KARTE_A].forEach((q, i) => ix[q] = i);
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#f00'; c.beginPath();
  for (const r of KARTE.split(' ')){ let x = ix[r[0]]*N + ix[r[1]], y = ix[r[2]]*N + ix[r[3]]; c.moveTo(x*k, y*k); for (let i = 4; i < r.length; i += 2){ x += ix[r[i]] - h2; y += ix[r[i + 1]] - h2; c.lineTo(x*k, y*k); } c.closePath(); }
  c.fill('evenodd');
  { const r = filmRng(77); c.beginPath(); for (let i = 0; i <= 26; i++){ const a = i/26*Math.PI*2, R = (4.2 + Math.sin(a*2 + 1)*1.1 + Math.sin(a*5)*0.55 + r(-0.35, 0.35)); c.lineTo((SOLTARA[0] + 180 + Math.cos(a)*R*1.35)*4*k, (90 - SOLTARA[1] - Math.sin(a)*R)*4*k); } c.fill(); }
  const land = c.getImageData(0, 0, W, H).data, isL = (x, y) => land[(Math.floor(y)*W + Math.floor(x))*4] > 100, r = filmRng(4711), P = [SOLTARA, ...FILM_ORTE];
  c.globalCompositeOperation = 'lighter';
  const dot = (x, y, R, v) => { const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(0,0,255,${v})`); g.addColorStop(1, 'rgba(0,0,255,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R*2, R*2); };
  for (const [lo, la] of P){ const x = (lo + 180)*4*k, y = (90 - la)*4*k; dot(x, y, 3.4, 1); for (let i = 0; i < 26; i++){ const a = r(0, 6.28), d = r()*r()*34 + 1.5, X = x + Math.cos(a)*d*1.2, Y = y + Math.sin(a)*d; if (X > 0 && X < W && Y > 0 && Y < H && isL(X, Y)) dot(X, Y, r(1, 1.9), r(0.45, 1)); } }
  const tW = new THREE.CanvasTexture(cv); tW.generateMipmaps = false; tW.minFilter = THREE.LinearFilter; tW.wrapS = THREE.RepeatWrapping;
  // Ankunftszeit: von Soltara aus, mit Flugzeugen springt es in ferne Städte und wächst dort weiter
  const s0 = filmDir(...SOLTARA), Q = [{d:s0, t:0, v:0.62}, ...FILM_ORTE.map(o => { const d = filmDir(...o); return {d, o, t:0.2 + s0.angleTo(d)/Math.PI*0.34 + r(0, 0.24), v:r(0.8, 1.25)}; })];
  const w = 256, h = 128, A = new Float32Array(w*h), G2 = filmRng(99), g = Array.from({length:3}, (_, o) => { const n = 16 << o; return {n, m:n/2, v:Array.from({length:n*(n/2 + 1)}, () => G2(-1, 1))}; }); let mx = 0;
  const ns = (u, v) => { let s = 0, a = 1; for (const {n, m, v:V} of g){ const x = u*n, y = v*m, i = Math.floor(x), j = Math.min(m - 1, Math.floor(y)), fx = csm(x - i), fy = csm(y - j), q = (p, o) => V[o*n + p % n]; s += a*((q(i, j)*(1 - fx) + q(i + 1, j)*fx)*(1 - fy) + (q(i, j + 1)*(1 - fx) + q(i + 1, j + 1)*fx)*fy); a *= 0.6; } return s; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){ const p = filmDir((i + 0.5)/w*360 - 180, 90 - (j + 0.5)/h*180), f = 1 + 0.34*ns((i + 0.5)/w, (j + 0.5)/h); let b = 9; for (const q of Q){ const t = q.t + Math.acos(Math.max(-1, Math.min(1, p.dot(q.d))))*f/q.v*0.62; if (t < b) b = t; } A[j*w + i] = b; if (b > mx) mx = b; }
  const D = new Uint8Array(w*h*4); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){ const o = ((h - 1 - j)*w + i)*4; D[o] = D[o + 1] = D[o + 2] = A[j*w + i]/mx*255; D[o + 3] = 255; }
  const tA = new THREE.DataTexture(D, w, h); tA.magFilter = tA.minFilter = THREE.LinearFilter; tA.wrapS = THREE.RepeatWrapping; tA.needsUpdate = true;
  return {tW, tA, seeds:Q.slice(1).map(q => ({d:q.d, t:q.t/mx})), s0};
}
function buildGlobus(){
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, innerWidth/innerHeight, 0.1, 100), T = globusTexturen(), U = {tW:{value:T.tW}, tA:{value:T.tA}, uK:{value:0}, uT:{value:0}, uR:{value:0}}; sc.background = new THREE.Color(0x05080b);
  const vs = 'varying vec2 vU; varying vec3 vN; varying vec3 vP; void main(){ vU = uv; vN = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix*p; }';
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 72, 48), new THREE.ShaderMaterial({uniforms:U, vertexShader:vs, fragmentShader:`precision highp float; varying vec2 vU; varying vec3 vN; varying vec3 vP; uniform sampler2D tW, tA; uniform float uK, uT;
    void main(){ vec4 w = texture2D(tW, vU); float land = smoothstep(0.35, 0.65, w.r), a = texture2D(tA, vU).r, d = uK*1.04 - a, hit = smoothstep(0.0, 0.03, d), front = hit*exp(-max(d, 0.0)*22.0)*(1.0 - step(0.999, uK)*0.6);
      vec3 n = normalize(vN); float li = 0.34 + 0.8*max(0.0, dot(n, normalize(vec3(-0.55, 0.5, 0.75)))), rim = pow(1.0 - max(0.0, dot(n, normalize(-vP))), 3.0);
      float edge = smoothstep(0.1, 0.5, w.r)*(1.0 - smoothstep(0.5, 0.9, w.r));
      vec3 sea = vec3(0.035, 0.085, 0.105), ld = vec3(0.20, 0.31, 0.26); vec3 c = mix(sea, ld, land)*li + edge*0.05;
      vec3 r = mix(vec3(0.13, 0.022, 0.026), vec3(0.62, 0.075, 0.06), land)*(0.45 + li*0.75) + edge*vec3(0.18, 0.03, 0.02);
      c = mix(c, r, hit); c += vec3(1.0, 0.28, 0.12)*front*(0.25 + 0.75*land);
      c += vec3(1.0, 0.78, 0.45)*w.b*(1.0 - hit)*(0.95 + 0.1*sin(uT*3.0 + vU.x*90.0));
      c += mix(vec3(0.16, 0.34, 0.36), vec3(0.55, 0.10, 0.08), smoothstep(0.25, 0.95, uK))*rim*0.9;
      gl_FragColor = vec4(c, 1.0); }`}));
  const air = new THREE.Mesh(new THREE.SphereGeometry(1.13, 48, 32), new THREE.ShaderMaterial({uniforms:U, transparent:true, depthWrite:false, side:THREE.BackSide, blending:THREE.AdditiveBlending, vertexShader:vs, fragmentShader:`precision highp float; varying vec3 vN; varying vec3 vP; uniform float uK; void main(){ float f = pow(max(0.0, dot(normalize(vN), normalize(vP))), 2.6); gl_FragColor = vec4(mix(vec3(0.22, 0.46, 0.48), vec3(0.70, 0.13, 0.09), smoothstep(0.25, 0.95, uK))*f*1.5, 1.0); }`}));
  const g = new THREE.Group(); g.add(ball); sc.add(g, air);
  const st = new Float32Array(900*3), r = filmRng(31); for (let i = 0; i < 900; i++){ const v = new THREE.Vector3(r(-1, 1), r(-1, 1), r(-1, 1)).normalize().multiplyScalar(40); st.set([v.x, v.y, v.z], i*3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(st, 3)); sc.add(new THREE.Points(sg, new THREE.PointsMaterial({color:0x9fb4b4, size:1.6, sizeAttenuation:false, transparent:true, opacity:0.7})));
  // Flugrouten, auf denen die Krankheit reist
  const lm = new THREE.LineBasicMaterial({color:0xff7a4a, transparent:true, opacity:0.75}), arcs = T.seeds.map(s => { const P = [], n = 40, an = T.s0.angleTo(s.d), up = 0.03 + an*0.05; for (let i = 0; i <= n; i++){ const u = i/n, v = T.s0.clone().multiplyScalar(Math.sin((1 - u)*an)/Math.sin(an)).addScaledVector(s.d, Math.sin(u*an)/Math.sin(an)); v.normalize().multiplyScalar(1.004 + Math.sin(u*Math.PI)*up); P.push(v); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P), lm); l.geometry.setDrawRange(0, 0); g.add(l); return {l, t:s.t, n:n + 1}; });
  return {scene:sc, cam, set(t, k, back){ U.uK.value = k; U.uT.value = t; const lo = SOLTARA[0] + 3 + csm(t/8)*t*4.3; g.rotation.y = -(lo + 90)*Math.PI/180; g.rotation.x = 0.42 - csm(t/16)*0.22; for (const a of arcs){ const e = cseg(k, a.t - 0.15, a.t), s = cseg(k, a.t + 0.02, a.t + 0.2), i0 = Math.floor(s*a.n), i1 = Math.floor(e*a.n); a.l.visible = i1 > i0; a.l.geometry.setDrawRange(i0, Math.max(0, i1 - i0)); }
    const asp = innerWidth/innerHeight, d = (3.5 + csm(t/9)*0.75 + back*0.7)*(asp < 1 ? 0.55 + 0.5/asp : 1); cam.position.set(0, 0, d); cam.lookAt(0, 0.12, 0); }};
}

// ---------- Straße: am Abend belebt, dann 80 Jahre später überwachsen
const FILM_LOOK = o => Object.assign({}, LOOK_DEFAULT, {hair:'kurz', beard:'kein', skin:'#e6b896', hairC:'#3a2a20', eyes:'#5a4a3a'}, o);
const filmFigur = (o, S) => { const p = makeCharacter(Object.assign(FILM_LOOK(o), {biegHals:1}), {}); p.settle && p.settle(20); S.figs.push(p.root); return p; };
// Kopf um den Hals neigen (der Nullpunkt der Kopfgruppe liegt nicht am Hals)
const filmNicken = (p, x, z = 0) => { const h = p.head, u = h.userData; if (!u.p0){ u.p0 = h.position.clone(); u.hals = new THREE.Vector3(0, 1.4*h.scale.y, 0); } h.rotation.set(x, 0, z); h.position.copy(u.p0).add(u.hals).sub(u.hals.clone().applyEuler(h.rotation)); halsBiegen(p, x, z); };
// Der Hals geht mit: unten fest am Rumpf, oben folgt er dem Kopf
const halsV = new THREE.Vector3(), halsP = new THREE.Vector3(), halsE = new THREE.Euler();
function halsBiegen(p, x, z){ const m = p.hals; if (!m || m.userData.x === x && m.userData.z === z) return; m.userData.x = x; m.userData.z = z; const a = m.geometry.attributes.position, b = m.userData.b = m.userData.b || a.array.slice(), u = p.head.userData, [y0, y1] = p.halsY, P = m.parent; P.updateMatrix(); halsP.copy(u.p0).add(u.hals); halsP.applyMatrix4(P.matrix.clone().invert());
  for (let i = 0; i < a.count; i++){ halsV.set(b[i*3], b[i*3 + 1], b[i*3 + 2]); const w = csm(cseg(halsV.y, y0, y1)); halsE.set(x*w, 0, z*w); halsV.sub(halsP).applyEuler(halsE).add(halsP); a.setXYZ(i, halsV.x, halsV.y, halsV.z); } a.needsUpdate = true; m.geometry.computeVertexNormals(); }
// Hände auf die Oberschenkel legen, wenn eine sitzende Figur nichts hält
function handRuhe(p, L = [0, 1]){ if (!p.ruhe){ p.root.updateWorldMatrix(true, true); p.ruhe = [0, 1].map(i => griffZu(p, i, null, 0, p.legs[i].localToWorld(new THREE.Vector3(0, -0.31, -0.115)).toArray())); } for (const i of L){ const [a, s, e] = p.ruhe[i]; p.arms[i].rotation.set(a, 0, s); p.elbows[i].rotation.x = e; } }
const filmGehen = (p, ph) => { p.legs.forEach((l, i) => { const s = Math.sin(ph + i*Math.PI); l.rotation.x = s*0.5; p.knees[i].rotation.x = -Math.max(0, Math.cos(ph + i*Math.PI))*0.7; }); p.arms.forEach((a, i) => { a.rotation.x = -Math.sin(ph + i*Math.PI)*0.4; }); };
function filmFassade(seed, lit){ const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const c = cv.getContext('2d'), r = filmRng(seed), q = filmRng(seed*7 + 3), wall = ['#8d8578', '#7d8580', '#9a8a76', '#80766e'][seed % 4]; c.fillStyle = wall; c.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++){ c.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,250,235'},${r(0.01, 0.05)})`; c.fillRect(r(0, 256), r(0, 256), r(10, 70), r(2, 20)); }
  for (let y = 0; y < 4; y++){ c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(0, y*64 + 60, 256, 4); for (let x = 0; x < 4; x++){ const X = x*64 + 16, Y = y*64 + 12, on = q() < 0.62; c.fillStyle = '#4c4a45'; c.fillRect(X - 3, Y - 3, 38, 44); c.fillStyle = lit && on ? ['#ffd890', '#ffc670', '#f4dcae'][Math.floor(q(0, 3))] : lit ? '#26313a' : '#1b2225'; c.fillRect(X, Y, 32, 38); if (lit && on){ c.fillStyle = 'rgba(120,70,30,.35)'; c.fillRect(X, Y, q(4, 12), 38); } c.fillStyle = '#4c4a45'; c.fillRect(X + 15, Y, 2, 38); } }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function buildStrasse(){
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, innerWidth/innerHeight, 0.1, 220), S = {figs:[]}, r = filmRng(2050), box = (w, h, d, m, x, y, z, par = sc) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); par.add(o); return o; }, L = c => new THREE.MeshLambertMaterial({color:c});
  sc.background = new THREE.Color(); sc.fog = new THREE.Fog(0, 12, 95); const hemi = new THREE.HemisphereLight(0xffffff, 0x40382e, 0.6), dir = new THREE.DirectionalLight(0xffffff, 0.6); sc.add(hemi, dir);
  const road = L(0x3b3d3f), walk = L(0x77736a), mark = L(0xc9c6ba); box(9, 0.1, 150, road, 0, -0.05, -50); for (const s of [-1, 1]){ box(4.4, 0.22, 150, walk, s*6.7, 0.0, -50); box(0.2, 0.26, 150, L(0x918d83), s*4.55, 0.0, -50); } for (let i = 0; i < 20; i++) box(0.16, 0.02, 2.4, mark, 0, 0.01, 12 - i*6);
  // Häuser: je Haus eine Fassade in hell und dunkel
  const houses = []; for (const s of [-1, 1]) for (let i = 0; i < 6; i++){ const w = 17.5, h = [13.5, 17, 20.5, 24][Math.floor(r(0, 4))], z = 6 - i*17.5, sd = i + (s > 0 ? 7 : 0) + 1, m = [1, 0].map(l => { const t = filmFassade(sd, l); t.repeat.set(1.25, h/14); return l ? new THREE.MeshLambertMaterial({map:t, emissive:0x8a7448, emissiveMap:(() => { const e = t.image, cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); c.drawImage(e, 0, 0); const d = c.getImageData(0, 0, 256, 256), a = d.data; for (let p = 0; p < a.length; p += 4) if (a[p] < 200) a[p] = a[p+1] = a[p+2] = 0; c.putImageData(d, 0, 0); const n = new THREE.CanvasTexture(cv); n.wrapS = n.wrapT = THREE.RepeatWrapping; n.repeat.copy(t.repeat); return n; })()}) : new THREE.MeshLambertMaterial({map:t}); }); const o = box(9, h, w, m[0], s*13.4, h/2, z); houses.push({o, m, w, h, z, s}); box(9.5, 0.5, w, L(0x57524b), s*13.4, h + 0.2, z);
    const shop = L([0x5a4a3c, 0x3f5a52, 0x6a4038, 0x4a4f5c][Math.floor(r(0, 4))]); box(0.3, 0.7, w*0.8, shop, s*8.75, 3.35, z); }
  const lampM = new THREE.MeshBasicMaterial({color:0xffdf9a}), pole = L(0x3c4144); for (let i = 0; i < 7; i++) for (const s of [-1, 1]){ const z = -5 - i*14 + (s > 0 ? 9 : 0); box(0.12, 5, 0.12, pole, s*5, 2.5, z); box(1.1, 0.1, 0.14, pole, s*4.5, 5, z); box(0.6, 0.08, 0.24, lampM, s*4.2, 4.92, z); }
  // Autos wie in der Spielwelt
  const cars = [[3.3, 3], [3.3, -9], [-3.3, -5], [3.3, -26], [-3.3, -21], [-3.3, -40], [3.3, -47]].map(([x, z], i) => { const a = {x, z, rot:Math.PI/2, k:['kompakt', 'suv', 'kombi', 'limo', 'klein', 'bulli', 'kombi'][i]}; a.hl = CAR_T[a.k].L/2; a.hw = CAR_T[a.k].W/2; return a; }); { const m = carMesh(cars); sc.add(m); }
  // Bank mit der Person, die einschläft; daneben die erste Blüte
  const bench = new THREE.Group(), wood = L(0x7a5638); for (let i = 0; i < 3; i++) box(0.13, 0.05, 1.9, wood, -0.17 + i*0.16, 0.46, 0, bench); for (let i = 0; i < 2; i++) box(0.05, 0.13, 1.9, wood, -0.3, 0.66 + i*0.2, 0, bench); for (const z of [-0.8, 0.8]){ box(0.45, 0.06, 0.06, pole, 0, 0.42, z, bench); box(0.06, 0.45, 0.06, pole, 0.18, 0.22, z, bench); box(0.06, 0.9, 0.06, pole, -0.3, 0.45, z, bench); } bench.position.set(-6.6, 0.11, 0); sc.add(bench);
  const sl = filmFigur({sex:'w', top:'#8a5a4a', bottom:'#3a4250', hair:'lang', hairC:'#5a3a24'}, S); sl.root.position.set(-6.55, 0.11, 0.1); sl.root.rotation.y = -Math.PI/2; sc.add(sl.root); const seat = 0.11 + 0.56 - sl.hipY*sl.root.scale.y; sl.root.position.y = seat; sl.legs.forEach(l => { l.rotation.x = Math.PI/2 - 0.08; }); sl.knees.forEach(k => k.rotation.x = -Math.PI/2 + 0.08); sl.arms.forEach((a, i) => { a.rotation.set(0.55, 0, i ? 0.12 : -0.12); sl.elbows[i].rotation.x = 0.7; });
  // Oberkörper an der Hüfte drehbar; vier Köpfe: wach, schwere Lider, fast zu, schlafend
  const ober = new THREE.Group(), innen = new THREE.Group(), kopf = [sl.head]; ober.position.y = sl.hipY; innen.position.y = -sl.hipY; ober.add(innen); for (const o of [sl.root.children[0], sl.head, ...sl.arms]) innen.add(o); sl.root.add(ober);
  for (const q of [{lid:0.38}, {lid:0.66}, {zu:1}]){ const p = filmFigur(Object.assign({sex:'w', top:'#8a5a4a', bottom:'#3a4250', hair:'lang', hairC:'#5a3a24'}, q), S); kopf.push(p.head); innen.add(p.head); }
  const flower = filmBluete(5); flower.position.set(-5.5, 0.11, 0.95); sc.add(flower);
  const wk = [[{sex:'m', top:'#3f5866', bottom:'#2c2f36'}, 6.4, 1, 1.15], [{sex:'w', top:'#6a7a52', bottom:'#403a38', hair:'zopf', hairC:'#1f1712'}, 6.9, -1, 1.05], [{sex:'m', top:'#7a6a5a', bottom:'#34302c', hairC:'#8a8a88', beard:'voll'}, -7.6, -1, 0.95]].map(([o, x, d, v], i) => { const p = filmFigur(o, S); p.root.rotation.y = d > 0 ? Math.PI : 0; sc.add(p.root); return {p, x, d, v, z:[-20, 5, -4][i]}; });
  const dust = (() => { const n = 90, a = new Float32Array(n*3), q = filmRng(8); for (let i = 0; i < n; i++) a.set([q(-8, -3), q(0.2, 3.4), q(-2.5, 3)], i*3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({color:0xb7a4dc, size:0.05, transparent:true, opacity:0, depthWrite:false, map:RDUST.material.map})); sc.add(m); return m; })();
  // 80 Jahre später: Bäume, Gras, Efeu und Blüten
  const wild = new THREE.Group(); sc.add(wild); { const T = []; for (let i = 0; i < 15; i++){ const s = i % 2 ? 1 : -1; T.push([s*r(5.3, 8.2), 2 - i*5.6 - r(0, 3), r(0.95, 1.9), 's', 0]); } T.push([1.9, -30, 1.7, 's', 0], [-1.6, -56, 2, 's', 0]); plantTrees({group:wild}, T.filter(a => !(a[0] < 0 && Math.abs(a[1]) < 3)));
    const inst = (geo, m, L2, col) => { const im = new THREE.InstancedMesh(geo, m, L2.length), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), cc = new THREE.Color(); L2.forEach(([x, y, z, sx, sy, sz, ry], i) => { q.setFromEuler(e.set(0, ry, 0)); mx.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz)); im.setMatrixAt(i, mx); im.setColorAt(i, cc.setHex(col[i % col.length])); }); im.frustumCulled = false; wild.add(im); };
    const iv = []; for (const h of houses) for (let k = 0; k < 6; k++){ const u = r(-0.46, 0.46)*h.w, H2 = r(0.3, 0.9)*h.h; for (let y = 0.3; y < H2; y += 0.62) for (let n = 0; n < (y < H2*0.55 ? 3 : 2); n++){ const q = r(0.24, 0.5)*(1.25 - y/H2*0.6); iv.push([h.s*8.9 + r(-0.08, 0.08), y + r(-0.3, 0.3), h.z + u + Math.sin(y*0.6 + k)*0.6 + r(-1, 1)*(1.15 - y/H2*0.8), 0.2, q, q*1.15, r(-0.4, 0.4)]); } } inst(OLDV.leaf, VEG.white, iv, [0x3f6340, 0x4d7348, 0x36573a, 0x5d8052]);
    const gr = []; for (let i = 0; i < 1900; i++){ const c = r() < 0.6, x = c ? (r() < 0.5 ? -1 : 1)*r(4.2, 8.7) : r(-4.2, 4.2), z = 9 - r()*r()*66; if (cars.some(a => Math.abs(a.x - x) < 1.2 && Math.abs(a.z - z) < 2.6) || Math.abs(x + 6.4) < 0.8 && Math.abs(z) < 1.3) continue; gr.push([x, 0.1, z, r(0.22, 0.5), r(0.2, 0.62), r(0.22, 0.5), r(0, 6)]); } const tg = (() => { const P = [], q = filmRng(12); for (let k = 0; k < 9; k++){ const a = k*0.7 + q(0, 0.5), R = q(0, 0.5), x = Math.cos(a)*R, z = Math.sin(a)*R, h = q(0.55, 1.15), u = -Math.sin(a*1.7)*0.09, v = Math.cos(a*1.7)*0.09; P.push(x - u, 0, z - v, x + u, 0, z + v, x + Math.cos(a)*0.3, h, z + Math.sin(a)*0.3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, n) => n % 3 === 1 ? 1 : 0), 3)); return g; })();
    inst(tg, new THREE.MeshLambertMaterial({color:0xffffff, side:THREE.DoubleSide}), gr, [0x5a7a48, 0x6a8650, 0x4d6e42, 0x7a8f58]);
    for (let i = 0; i < 16; i++){ const f = filmBluete(20 + i); f.scale.setScalar(r(0.9, 1.7)); f.position.set((r() < 0.5 ? -1 : 1)*r(4.7, 7.8), 0.1, 3 - i*2.1); wild.add(f); } }
  const LOOK = {abend:[0x3a4656, 0x2f3a48, 0.62, 0xffd9b0, 0x3a3230, 0.4, 0xffb878, 14, 100], frueh:[0xc3cdb9, 0xb9c4ae, 0.72, 0xf2f0dc, 0x4a5a3a, 0.62, 0xffe6b4, 14, 100]};
  S.scene = sc; S.cam = cam; S.wild = wild; S.mode = m => { if (S.m === m) return; S.m = m; const q = LOOK[m]; sc.background.setHex(q[0]); sc.fog.color.setHex(q[1]); hemi.intensity = q[2]; hemi.color.setHex(q[3]); hemi.groundColor.setHex(q[4]); dir.intensity = q[5]; dir.color.setHex(q[6]); sc.fog.near = q[7]; sc.fog.far = q[8]; dir.position.set(m === 'frueh' ? 6 : -4, 9, 4); const ev = m === 'abend'; for (const h of houses) h.o.material = h.m[ev ? 0 : 1]; lampM.color.setHex(ev ? 0xffdf9a : 0x4a4c4a); wild.visible = m === 'frueh'; sl.root.visible = ev; for (const w of wk) w.p.root.visible = ev; };
  S.abend = (t, dt) => { S.mode('abend'); for (const w of wk){ const z = w.z + t*w.v*w.d; w.p.root.position.set(w.x, 0.11, z); filmGehen(w.p, t*w.v*4.6); w.p.tick && w.p.tick(dt, 0, w.v, 0); }
    // Einschlafen: Lider werden schwer, sie lehnt sich zurück und entspannt sich, die Augen fallen zu, dann sinkt sie sanft zur Seite
    const ruhe = csm(cseg(t, 1.8, 5)), weg = csm(cseg(t, 5.6, 9.2)), bz = t > 1.5 && t < 1.75 || t > 4.1 && t < 4.5 ? 3 : t < 2.6 ? 0 : t < 4.1 ? 1 : t < 5.6 ? 2 : 3, at = Math.sin(t*1.5)*0.012;
    kopf.forEach((h, i) => { h.visible = i === bz; filmNicken({head:h}, 0.02 + ruhe*0.16 - weg*0.3, -weg*0.34); }); ober.rotation.set(ruhe*0.2 + at - weg*0.04, 0, -weg*0.5);
    sl.arms.forEach((a, i) => { a.rotation.set(0.55 - ruhe*0.2 - weg*(i ? 0.02 : 0.1), 0, (i ? 0.12 : -0.12) + weg*(i ? 0.1 : 0.3)); sl.elbows[i].rotation.x = 0.7 - ruhe*0.22 - weg*0.12; }); sl.legs.forEach((l, i) => { l.rotation.z = (i ? 1 : -1)*0.045 + (i ? 1 : -1)*ruhe*0.07; });
    flower.scale.setScalar(0.35 + csm(cseg(t, 0.5, 5))*1.0); dust.material.opacity = csm(cseg(t, 2.5, 6))*0.9; dust.position.set(Math.sin(t*0.3)*0.3, (t*0.05) % 1, 0);
    const k = csm(cseg(t, 0, 4.6)), w = csm(cseg(t, 5.4, 11)); cam.position.set(-1.2 - k*2.85 + w*0.35, 2.7 - k*1.2 - w*0.05, 9.8 - k*8.0 + w*0.5); cam.lookAt(-4.4 - k*2.05 + w*0.1, 1.7 - k*0.5 - w*0.22, -9 + k*9.15 + w*0.12); };
  S.spaeter = t => { S.mode('frueh'); dust.material.opacity = 0.75; dust.position.y = (t*0.05) % 1; flower.scale.setScalar(1.5); const k = csm(cseg(t, 0, 8)); cam.position.set(-2.4 + k*2.2, 1.7 + k*2.6, 6.2 - k*2.4); cam.lookAt(-2.6 + k*2.2, 1.9 + k*1.4, -14); };
  return S;
}
// Kleine violette Blütenpflanze (Somnis)
function filmBluete(seed){ const g = new THREE.Group(), r = filmRng(seed*131 + 7), P = [], St = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (let i = 0; i < 5; i++){ const a = i*1.3 + r(0, 0.6), R = i ? r(0.05, 0.13) : 0, h = r(0.16, 0.34), x = Math.cos(a)*R, z = Math.sin(a)*R; St.push(0, 0, 0, x - 0.008, h, z, x + 0.008, h, z); for (let k = 0; k < 6; k++){ const b = k/6*6.283, o = V(Math.cos(b), 0.35, Math.sin(b)).multiplyScalar(0.062), q = V(-Math.sin(b), 0, Math.cos(b)).multiplyScalar(0.022); P.push(x, h, z, x + o.x*0.6 + q.x, h + o.y*0.7, z + o.z*0.6 + q.z, x + o.x, h + o.y, z + o.z, x, h, z, x + o.x, h + o.y, z + o.z, x + o.x*0.6 - q.x, h + o.y*0.7, z + o.z*0.6 - q.z); } }
  const mk = (p, c) => { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.computeVertexNormals(); g.add(new THREE.Mesh(b, new THREE.MeshBasicMaterial({color:c, side:THREE.DoubleSide}))); }; mk(P, 0xa98fd8); mk(St, 0x4d6e42); return g; }

// ---------- Nachrichtenstudio: Der Sprecher schläft mitten in der Eilmeldung ein, deshalb wird niemand gewarnt
const NEWS_TXT = 'Immer mehr Menschen wachen nicht mehr auf. Bitte gehen Sie sofort';
function buildStudioNews(){
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(34, innerWidth/innerHeight, 0.05, 40), S = {figs:[]}, L = c => new THREE.MeshLambertMaterial({color:c}), box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); sc.add(o); return o; };
  sc.background = new THREE.Color(0x0d1416); const hemi = new THREE.HemisphereLight(0xdfe8ea, 0x2a3032, 0.62), d = new THREE.DirectionalLight(0xfff2de, 0.55); d.position.set(-2, 4, 5); sc.add(hemi, d);
  box(12, 0.1, 8, L(0x2b3335), 0, -0.05, 0); box(12, 5, 0.2, L(0x263d3f), 0, 2.5, -2.4); for (let i = -5; i <= 5; i++) box(0.05, 5, 0.06, L(0x35504f), i*1.1, 2.5, -2.27);
  // Bildwand: Weltkarte mit roten Flecken
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d'), N = KARTE_A.length, h2 = N >> 1, k = 512/1440, ix = {}; [...KARTE_A].forEach((q, i) => ix[q] = i); c.fillStyle = '#12262b'; c.fillRect(0, 0, 512, 256); c.fillStyle = '#4d6e68'; c.beginPath(); for (const r of KARTE.split(' ')){ let x = ix[r[0]]*N + ix[r[1]], y = ix[r[2]]*N + ix[r[3]]; c.moveTo(x*k, y*k); for (let i = 4; i < r.length; i += 2){ x += ix[r[i]] - h2; y += ix[r[i + 1]] - h2; c.lineTo(x*k, y*k); } c.closePath(); } c.fill('evenodd');
  for (const [i, [lo, la]] of [SOLTARA, ...FILM_ORTE.filter((_, i) => i % 4 === 0)].entries()){ const x = (lo + 180)*4*k, y = (90 - la)*4*k, R = i ? 9 : 24, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, 'rgba(226,60,44,.95)'); g.addColorStop(1, 'rgba(226,60,44,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R*2, R*2); }
  const wall = new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv)}), pl = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.75), wall); pl.position.set(0.95, 1.85, -2.2); sc.add(pl); box(3.66, 1.9, 0.08, L(0x11181a), 0.95, 1.85, -2.26);
  box(2.9, 0.07, 0.85, L(0xb9ad94), 0, 0.98, 0.35); box(2.7, 0.94, 0.1, L(0x3a5450), 0, 0.48, 0.66); box(2.7, 0.05, 0.03, L(0xa65f50), 0, 0.78, 0.72); for (let i = 0; i < 3; i++) box(0.21, 0.004, 0.3, L(0xf0ead8), -0.42 + i*0.1, 1.02 + i*0.003, 0.36).rotation.y = i*0.35; const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 12), L(0xd8d0b9)); cup.position.set(0.62, 1.065, 0.4); sc.add(cup);
  const p = filmFigur({sex:'m', top:'#2f3f4a', bottom:'#23282c', hair:'seite', hairC:'#4a3426'}, S), s = p.root.scale.y; p.root.rotation.y = Math.PI; sc.add(p.root); p.legs.forEach(l => l.rotation.x = Math.PI/2); p.knees.forEach(q => q.rotation.x = -Math.PI/2); const y0 = 0.72 - p.hipY*s;
  S.scene = sc; S.cam = cam; S.set = t => { const n = csm(cseg(t, 1.9, 4.2)), z = csm(cseg(t, 5.1, 5.6)); p.root.position.set(-0.45, y0, -0.18 + n*0.04); p.root.rotation.x = n*0.2; filmNicken(p, -n*0.55 + Math.sin(t*5)*0.03*(1 - n), n*0.16); p.arms.forEach((a, i) => { a.rotation.set(0.62 + n*0.22, 0, i ? -0.18 : 0.18); p.elbows[i].rotation.x = 0.95 - n*0.1; });
    const fl = z > 0 ? (z < 1 && Math.sin(t*60) > 0 ? 0.6 : 0.16) : 1; wall.color.setScalar(fl); hemi.intensity = 0.62*(0.35 + 0.65*fl); d.intensity = 0.55*(0.3 + 0.7*fl); const k2 = csm(cseg(t, 0, 7)); const hoch = innerWidth < innerHeight ? -0.45 : 0; cam.position.set(0.25 - k2*0.35 + hoch, 1.62, 4.3 - k2*0.9); cam.lookAt(0.12 - k2*0.2 + hoch, 1.36, 0); };
  return S;
}
function newsText(t){ const el = $('fNews'), n = Math.floor(cseg(t, 0.4, 3.9)*NEWS_TXT.length); el.style.opacity = t > 0 && t < 7 ? csm(cseg(t, 0.2, 0.7)) - csm(cseg(t, 6.1, 6.7)) : 0; if (el.dataset.n !== String(n)){ el.dataset.n = n; el.children[1].textContent = NEWS_TXT.slice(0, n) + (n === NEWS_TXT.length ? ' …' : ''); } }

// ---------- Bett mit Decke und eine schlafende Figur (für die Filme und die begehbare Schlafhalle)
function schlafBett(par, x, z, bl, leer){ const L = c => new THREE.MeshLambertMaterial({color:c}), wood = L(0x6a4a30), dark = L(0x4a3626), box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); };
  box(1.04, 0.12, 2.1, wood, x, 0.36, z); for (const a of [-0.46, 0.46]) for (const b of [-0.98, 0.98]) box(0.08, b < 0 ? 0.95 : 0.6, 0.08, dark, x + a, b < 0 ? 0.47 : 0.3, z + b); box(1.0, 0.42, 0.05, wood, x, 0.68, z - 1.0); box(0.94, 0.14, 1.98, L(0xd8d0b9), x, 0.48, z); box(0.62, 0.12, 0.36, L(0xe6dfcc), x, 0.59, z - 0.74);
  const g = new THREE.CylinderGeometry(0.5, 0.5, 1.32, 18, 14, true, -Math.PI/2, Math.PI), p = g.attributes.position, r = filmRng(Math.floor(Math.abs(x*17 + z*31)) + 5); for (let i = 0; i < p.count; i++){ p.setX(i, p.getX(i) + r(-0.012, 0.012)); const y = p.getY(i), h = p.getZ(i), fu = Math.sqrt(Math.max(0, 1 - Math.pow(cseg(-y, 0.5, 0.66), 2))); p.setZ(i, leer ? (h > 0.12 ? 0.045 : -0.06) + r(-0.006, 0.006) : h*0.52*(fu*0.97 + 0.03)*(1 + 0.08*Math.max(0, Math.cos((y - 0.5)*3))) + r(-0.01, 0.01)); } g.computeVertexNormals(); const m = new THREE.Mesh(g, bl.clone()); m.material.side = THREE.DoubleSide; m.rotation.x = -Math.PI/2; m.position.set(x, 0.55, z + 0.32); par.add(m); return m; }
// Jonas roter Schal, über das Fußende gelegt
function schalLegen(par, x, z){ const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({color:0x9a3a2e, side:THREE.DoubleSide}), r = filmRng(19), teil = (len, a0, b, rz) => { const c = new THREE.CylinderGeometry(0.525, 0.525, b, 20, 3, true, a0, len), p = c.attributes.position; for (let i = 0; i < p.count; i++){ p.setY(i, p.getY(i) + r(-0.012, 0.012)); p.setZ(i, p.getZ(i)*0.53 + r(-0.004, 0.012)); } c.computeVertexNormals(); const o = new THREE.Mesh(c, m); o.rotation.set(-Math.PI/2, 0, 0); o.rotation.z = rz; o.castShadow = true; g.add(o); }; teil(Math.PI*0.96, -Math.PI/2, 0.2, 0.05); teil(Math.PI*0.42, 0.12, 0.17, -0.3); g.position.set(x, 0.562, z); par.add(g); return g; }
function schlafLieg(par, figs, x, z, o, kopf){ const p = filmFigur(Object.assign({zu:1}, o), {figs}), g = new THREE.Group(); p.root.rotation.y = Math.PI; g.add(p.root); g.rotation.x = -Math.PI/2; const s = p.root.scale.y; g.position.set(x, 0.66, z - 0.72 + 1.55*s); par.add(g); filmNicken(p, -0.1, kopf); p.legs.forEach(l => l.visible = false); p.arms.forEach((a, i) => { a.rotation.set(-0.12, 0, i ? 0.03 : -0.03); p.elbows[i].rotation.x = 0; }); return p; }
// Jona wird von Akt zu Akt blasser und schmaler
const jonaLook = n => ({sex:'w', top:'#d8d0b9', bottom:'#6a6256', hair:'zopf', hairC:'#6a4226', skin:['#e8c6a8', '#e4c8b0', '#dfc8b6', '#dac8ba'][Math.min(4, n) - 1], size:'klein', bw:[1, 0.96, 0.92, 0.88][Math.min(4, n) - 1]});
const NELE_LOOK = {sex:'w', top:'#c8a45a', bottom:'#5a6a72', hair:'wellig', hairC:'#9a5a32', skin:'#f0c8a4'};
const SCHLAEFER = [{sex:'w', top:'#c8c0aa', bottom:'#6a6256', hair:'lang', hairC:'#a89a88', skin:'#d8b090'}, {sex:'m', top:'#b8b49c', bottom:'#6a6256', hair:'kurz', hairC:'#3a2a20', skin:'#b98560', beard:'voll'}, {sex:'w', top:'#d8d0b9', bottom:'#6a6256', hair:'zopf', hairC:'#7a4a2a', skin:'#f0ccb0'}, {sex:'m', top:'#c8c0aa', bottom:'#6a6256', hair:'zurueck', hairC:'#8f8a84', skin:'#e2bc98', beard:'schnauz'}, {sex:'w', top:'#c8c0aa', bottom:'#6a6256', hair:'bob', hairC:'#2a2320', skin:'#8a5a3c'}];
// Figur auf einem Hocker, Blick nach rot; hy = Sitzhöhe
const filmSitz = (p, x, z, rot, hy = 0.5) => { p.root.rotation.y = rot; p.root.position.set(x, hy + 0.1 - p.hipY*p.root.scale.y, z); p.legs.forEach(l => { l.rotation.x = Math.PI/2 - 0.08; }); p.knees.forEach(k => k.rotation.x = -Math.PI/2 + 0.08); };

// ---------- Schlafhalle: Jona im Bett, eine Kerze, Morgenlicht. o.besuch: Pflegerin, Mira und du sind am Bett
function buildHalle(o = {}){
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, innerWidth/innerHeight, 0.05, 60), S = {figs:[]}, L = c => new THREE.MeshLambertMaterial({color:c}), box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); sc.add(o); return o; };
  sc.background = new THREE.Color(0x0f1312); sc.fog = new THREE.Fog(0x0f1312, 5, 17); S.hemi = new THREE.HemisphereLight(0x9fb0b4, 0x2a221a, 0.5); sc.add(S.hemi); const d = S.sonne = new THREE.DirectionalLight(0xffc890, 0.5); d.position.set(4, 4, 1.5); sc.add(d); const cl = new THREE.PointLight(0xffa64a, 0.9, 5); cl.position.set(1.0, 1.25, -0.75); sc.add(cl);
  const wood = L(0x6a4a30), dark = L(0x4a3626), linen = L(0xd8d0b9), wool = L(0x526b52), wool2 = L(0x6d6256); for (let i = 0; i < 16; i++) box(0.62, 0.06, 18, L([0x4c3a2a, 0x54402e, 0x46352a][i % 3]), -5 + i*0.64, -0.03, -4); box(12, 4, 0.2, L(0x6f6a5c), 0, 2, -11); box(0.2, 4, 18, L(0x6a6557), 4.9, 2, -4);
  const win = S.win = new THREE.MeshBasicMaterial({color:0xe8c08a}); S.wacht = o.wacht; for (let i = 0; i < 4; i++){ box(0.06, 1.3, 0.9, win, 4.78, 2.1, 0.4 - i*2.9); box(0.08, 1.3, 0.05, dark, 4.74, 2.1, 0.4 - i*2.9); box(0.08, 0.05, 0.9, dark, 4.74, 2.15, 0.4 - i*2.9); }
  const bett = (x, z, bl, leer) => schlafBett(sc, x, z, bl, leer), lieg = (x, z, o) => schlafLieg(sc, S.figs, x, z, o, x ? -0.1 : 0.28);
  S.decke = bett(0, 0, wool); S.jonaA = o.jonaAuf ? [1, 0.66, 0.36, 0.1].map((l, i) => lieg(0, 0, Object.assign(jonaLook(4), i ? {zu:0, lid:l} : {}))) : null; S.jona = S.jonaA ? S.jonaA[0] : lieg(0, 0, jonaLook(1));
  bett(-2.1, -0.4, wool2); S.nele = o.nele ? [1, 0.66, 0.36, 0.1].map((l, i) => lieg(-2.1, -0.4, Object.assign({}, NELE_LOOK, i ? {zu:0, lid:l} : {}))) : null; if (!o.nele) lieg(-2.1, -0.4, SCHLAEFER[0]); bett(0, -4, wool2, !o.besuch); if (o.besuch){ lieg(0, -4, SCHLAEFER[1]); lieg(-2.1, -4.4, SCHLAEFER[2]); } bett(-2.1, -4.4, wool, !o.besuch); bett(2.6, -4.2, wool, 1); bett(0, -7.4, wool, 1);   // leere Betten: Decke liegt flach
  box(0.42, 0.62, 0.42, wood, 1.0, 0.31, -0.75); const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.16, 10), new THREE.MeshLambertMaterial({color:0xefe4c4, emissive:0x6a5230})); wax.position.set(1.0, 0.7, -0.75); sc.add(wax); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), new THREE.MeshBasicMaterial({color:0xffd27a})); fl.scale.y = 1.9; fl.position.set(1.0, 0.83, -0.75); sc.add(fl); S.schal = schalLegen(sc, 0, 0.7); S.schal.visible = false;   // Kerze; Jonas roter Schal kommt erst mit dir
  const licht = t => { const f = 1 + Math.sin(t*9)*0.05 + Math.sin(t*23)*0.03; cl.intensity = 0.9*f; fl.scale.set(1, 1.9*f, 1); };
  if (o.besuch) halleBesuch(S, sc, L, box, licht);
  S.scene = sc; S.cam = cam; S.set = t => { const f = 1 + Math.sin(t*9)*0.05 + Math.sin(t*23)*0.03; cl.intensity = 0.9*f; fl.scale.set(1, 1.9*f, 1); S.decke.scale.z = 1 + Math.sin(t*1.5)*0.028; const k = csm(cseg(t, 0, 8)); cam.position.set(1.75 - k*0.55, 1.75 + k*0.1, 1.7 - k*1.15); cam.lookAt(0.05, 0.62, -0.4 - k*0.25); };
  return S;
}

// ---------- Filmmusik: tiefer Ton, Herzschlag, Stille, warmer Schluss
function filmTon(){ if (!AC) return null; const bus = AC.createGain(); bus.gain.value = settings.music === false ? 0 : 0.9*(settings.mv ?? 1); bus.connect(master); const t0 = AC.currentTime + 0.05, N = [], Hz = m => 440*Math.pow(2, (m - 69)/12);
  const voice = (type, m, at, dur, vol, a = 0.5, cut = 900, rel = 1.2) => { const o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(), T = t0 + at; o.type = type; o.frequency.value = Hz(m); o.detune.value = (N.length % 5 - 2)*3; f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(vol, T + a); g.gain.setValueAtTime(vol, T + Math.max(a, dur)); g.gain.exponentialRampToValueAtTime(0.0001, T + Math.max(a, dur) + rel); o.connect(f); f.connect(g); g.connect(bus); if (musBus && musBus.reverb) g.connect(musBus.reverb); o.start(T); o.stop(T + Math.max(a, dur) + rel + 0.1); N.push(o); };
  const bell = (m, at, v) => { voice('sine', m, at, 0.03, v, 0.006, 6000, 1.9); voice('sine', m + 12, at, 0.02, v*0.3, 0.006, 6000, 0.8); };
  const drum = (at, v) => { const o = AC.createOscillator(), g = AC.createGain(), T = t0 + at; o.frequency.setValueAtTime(92, T); o.frequency.exponentialRampToValueAtTime(38, T + 0.22); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(v, T + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, T + 0.5); o.connect(g); g.connect(bus); o.start(T); o.stop(T + 0.6); N.push(o); };
  const noise = (at, dur, vol, f0, f1) => { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(), T = t0 + at; s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.setValueAtTime(f0, T); f.frequency.linearRampToValueAtTime(f1, T + dur); g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(vol, T + dur*0.45); g.gain.linearRampToValueAtTime(0.0001, T + dur); s.connect(f); f.connect(g); g.connect(bus); s.start(T); s.stop(T + dur + 0.1); N.push(s); };
  return {bus, laut:bus.gain.value, nodes:N, voice, bell, drum, noise}; }
function openingMusik(){ const M = filmTon(); if (!M) return null; const nach = at => at >= 48 ? at + FILM_AUGL : at, voice = (y, m, at, ...a) => M.voice(y, m, nach(at), ...a), bell = (m, at, v) => M.bell(m, nach(at), v), drum = M.drum, noise = (at, ...a) => M.noise(nach(at), ...a);
  for (const [m, a] of [[45, 47.9], [57, 48.8], [64, 50.4], [69, 52.4]]) M.voice('triangle', m, a, 58.6 - a, 0.03, 2, 900, 1.6); [[64, 50.6], [69, 51.8], [72, 53.2], [71, 55.2], [76, 56.6], [72, 58]].forEach(([m, a]) => M.bell(m, a, 0.045));   // Augen-Szene
  noise(0, 11, 0.05, 420, 260); for (const [m, a] of [[57, 0], [60, 0.4], [64, 0.8]]) voice('triangle', m, a, 9, 0.028, 2); [[76, 1], [72, 3], [69, 5], [64, 7.6]].forEach(([m, a]) => bell(m, a, 0.05));
  voice('sawtooth', 33, 10.5, 28, 0.06, 3, 170, 2); voice('sine', 45, 12, 26, 0.05, 4);
  for (let at = 12, iv = 1.5; at < 37.6; at += iv, iv = Math.max(0.42, iv*0.965)){ drum(at, 0.2 + (at - 12)*0.009); drum(at + 0.17, 0.1 + (at - 12)*0.006); }
  [[57, 13], [60, 19], [63, 27.4], [66, 32]].forEach(([m, a]) => { voice('sawtooth', m, a, 37.6 - a, 0.012, 2.5, 700, 1); voice('sawtooth', m - 12, a, 37.6 - a, 0.012, 2.5, 500, 1); }); noise(31, 7, 0.1, 300, 2600);
  drum(38, 0.75); voice('sine', 28, 38, 3, 0.12, 0.02, 400, 3); for (let i = 0; i < 24; i++) bell(84 - Math.floor(i/3)*2, 40.4 + i*0.235, 0.018); voice('triangle', 45, 40, 6, 0.04, 2, 500, 1.5); drum(46.3, 0.5);
  noise(48, 10, 0.05, 700, 480); [[69, 50.4], [72, 52], [76, 53.6], [74, 55.2]].forEach(([m, a]) => bell(m, a, 0.04));
  for (const [ms, a, d] of [[[45, 57, 64, 69], 56.5, 3.6], [[41, 53, 60, 69], 60.4, 3.8], [[48, 55, 64, 67], 64.6, 4], [[43, 55, 62, 71], 68.8, 1.8], [[45, 57, 61, 64, 69], 70.8, 2.2]]) for (const m of ms){ voice('triangle', m, a, d, 0.032, 1.1, 1500, 1.2); voice('sawtooth', m, a, d, 0.007, 1.4, 700, 1.2); }
  [[69, 57.5], [72, 58.6], [76, 59.7], [77, 61], [76, 62.4], [72, 65], [74, 66.6], [76, 68], [81, 71]].forEach(([m, a]) => bell(m, a, 0.045)); return M; }

// ---------- Die Überlebenden: drei Augen, drei Farben, in allen derselbe rote Rand
function buildAuge(){
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, innerWidth/innerHeight, 0.05, 20); cam.position.z = 3; sc.background = new THREE.Color(0x0c0a09);
  const m = new THREE.ShaderMaterial({uniforms:{uT:{value:0}, uA:{value:0}, uR:{value:0}, uI:{value:new THREE.Color()}, uH:{value:new THREE.Color()}}, vertexShader:'varying vec2 vU; void main(){ vU = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.0); }',
    fragmentShader:`varying vec2 vU; uniform float uT, uA, uR; uniform vec3 uI, uH;
    float h1(float n){ return fract(sin(n*91.7)*4375.5); } float n1(float x){ float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f*f*(3.0 - 2.0*f)); }
    void main(){ vec2 p = vU; float x = p.x/1.12, b = max(0.0, 1.0 - x*x), up = 0.37*uA*pow(b, 0.66) - 0.06*(1.0 - uA)*b, lo = -0.27*uA*pow(b, 0.9) - 0.06*(1.0 - uA)*b;
      float d = min(up - p.y, p.y - lo), in1 = smoothstep(-0.004, 0.01, d)*step(abs(x), 1.0)*smoothstep(0.0, 0.03, uA);
      vec3 skin = uH*(0.62 + 0.3*smoothstep(-1.3, 0.9, p.y) - 0.16*smoothstep(0.5, 1.6, abs(p.x)));
      skin *= 1.0 - 0.42*exp(-pow((p.y - up - 0.16)*13.0, 2.0))*b - 0.25*exp(-pow((p.y - lo + 0.1)*11.0, 2.0))*b;
      float ln = p.y - up; skin = mix(skin, vec3(0.05, 0.035, 0.03), smoothstep(0.045, 0.01, abs(ln - 0.012))*step(abs(x), 1.0)*smoothstep(1.0, 0.86, abs(x))*0.95);
      float by = 0.92 - 0.22*p.x*p.x, br = smoothstep(0.1, 0.03, abs(p.y - by)*(1.0 + abs(p.x)*0.5))*smoothstep(1.25, 0.95, abs(p.x)); skin = mix(skin, vec3(0.09, 0.065, 0.05), br*(0.6 + 0.4*n1(p.x*46.0 + p.y*30.0)));
      vec2 q = p - vec2(sin(uT*0.7)*0.02, 0.04); float r = length(q), a = atan(q.y, q.x), R = 0.36;
      vec3 e = vec3(0.86, 0.82, 0.76)*(1.0 - 0.45*pow(abs(x), 3.0));
      float fib = 0.62 + 0.5*n1(a*22.0 + 70.0)*n1(a*9.0 + r*14.0 + 40.0) + 0.25*smoothstep(0.3, 0.12, r); vec3 ir = uI*fib*(1.0 - 0.55*smoothstep(0.27, R, r));
      float ring = exp(-pow((r - 0.325)*29.0, 2.0)); ir = mix(ir, vec3(0.74, 0.2, 0.13)*(0.75 + 0.35*n1(a*26.0 + 60.0)), ring*uR*0.8);
      e = mix(e, ir, smoothstep(R + 0.008, R - 0.012, r)); e += vec3(0.75, 0.14, 0.06)*uR*0.08*exp(-pow((r - 0.35)*9.0, 2.0));
      float pu = 0.135 + 0.008*sin(uT*2.1); e = mix(e, vec3(0.015), smoothstep(pu + 0.012, pu - 0.008, r));
      e += vec3(1.0, 0.86, 0.66)*(smoothstep(0.052, 0.036, length(q - vec2(-0.12, 0.13))) + 0.35*smoothstep(0.03, 0.016, length(q - vec2(0.12, -0.12))));
      e *= 0.55 + 0.45*smoothstep(0.0, 0.17, up - p.y); vec3 c = mix(skin, e, in1); c *= 1.0 - 0.55*smoothstep(0.7, 2.3, length(p*vec2(0.8, 1.1))); gl_FragColor = vec4(c, 1.0); }`});
  sc.add(new THREE.Mesh(new THREE.PlaneGeometry(14, 9), m)); const W = [[0x7a4a24, 0xc08a64], [0x55794a, 0x7c4e34], [0x4f7f9c, 0xe0b090]], S = {scene:sc, cam};
  S.set = t => { const i = t < 3.7 ? 0 : t < 7.4 ? 1 : 2, u = t - i*3.7, U = m.uniforms; U.uT.value = t; U.uI.value.setHex(W[i][0]); U.uH.value.setHex(W[i][1]); U.uA.value = i ? csm(cseg(u, 0.02, 0.35)) : csm(cseg(t, 0.6, 1.8)); if (i < 2) U.uA.value *= 1 - csm(cseg(u, 3.4, 3.68)); U.uR.value = i ? 1 : csm(cseg(t, 2.0, 3.2)); cam.position.z = 3.1 - t*0.05; };
  S.set(0); return S;
}

// ---------- Film 1: Opening. Zahlen: UN-Prognose für 2050 (World Population Prospects 2024), rund 9,66 Milliarden Menschen
// FILM_TAGE = Tage nach dem ersten: Tag 1 ist der 14. März, Tag 78 der 30. Mai
const FILM_START = [2050, 2, 14], FILM_TAGE = 77, FILM_MENSCH = 9660e6, FILM_TOT = 0.91, FILM_MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const OPEN_TXT = [[0.9, 6, 'März 2050. Ein ganz normaler Abend.'], [6.4, 10.3, 'Zuerst dachten alle, sie seien nur müde.'], [12, 14.3, 'Es begann in Soltara.'], [14.9, 20.8, 'Sie nannten es Somnis. Wer einschlief, wachte nicht mehr auf.'], [23.1, 27, 'Wer es bemerkte, schlief ein, bevor er andere warnen konnte.'], [27.9, 31.2, 'Dann schwiegen auch die Nachrichten.'], [31.8, 36.4, 'Und die Ärzte. Niemand blieb, um zu helfen.'], [40.4, 45.9, 'Wer schlief, konnte nicht essen und nicht trinken. Milliarden starben.'], [46.4, 49.2, 'Nur jeder Elfte überlebte.'], [50.2, 54.8, 'Die Überlebenden trugen ein seltenes Gen. Es hielt sie wach.'], [55.4, 60, 'Man erkennt sie am roten Schimmer in den Augen.'], [61.2, 63.6, '80 Jahre später.'], [64.2, 68, 'Ihre Nachkommen nennt man die Roten.'], [69, 75, 'In kleinen Dörfern fangen sie neu an.'], [76.8, 81, 'Doch nicht jedes ihrer Kinder erbt das Gen.']];
const FILM_D0 = 11.8, FILM_D1 = 37, FILM_AUGE = 49.4, FILM_AUGL = 11;   // so lange läuft das Datum
// ---------- Erzähler (Robert Ranger, ElevenLabs v4): eine Aufnahme, je Film eine Datei, je Untertitel ein Ausschnitt [Anfang, Länge] in Sekunden. Nele, Dr. Brandt und Jona haben eigene Stimmen, sie stehen in derselben Datei. Startet mit dem Untertitel, bleibt also auch bei Rucklern am Bild
const STIMME = {somnis:{f:'15-erzaehler-opening', teile:[[0.25, 4.11], [4.76, 3.0], [8.16, 1.94], [10.5, 5.75], [16.65, 3.97], [21.02, 2.17], [23.59, 4.37], [28.36, 5.38], [34.14, 2.18], [36.72, 3.97], [41.09, 2.71], [44.2, 1.62], [46.22, 2.58], [49.2, 2.38], [51.98, 2.83]]},
  ankunft:{f:'26-erzaehler-ankunft', teile:[[0.25, 4.88], [5.53, 2.42]]},
  schlafhalle:{f:'27-erzaehler-schlafhalle', teile:[[0.25, 4.83], [5.48, 2.89], [8.77, 2.18], [11.35, 3.59]]},
  somniden:{f:'25-erzaehler-somniden', teile:[[0.25, 2.15], [2.8, 1.76], [4.96, 3.52], [8.88, 1.28], [10.56, 2.75], [13.71, 3.99], [18.1, 2.14], [20.64, 2.4], [23.44, 2.1]]},
  atemzug:{f:'28-erzaehler-atemzug', teile:[[0.25, 1.76], [2.41, 3.07], [5.88, 3.2], [9.48, 3.39], [13.27, 3.44]]},
  schlafzone:{f:'20-erzaehler-schlafzone', teile:[[0.25, 3.89], [4.54, 4.12]]},
  erwachen:{f:'21-erzaehler-erwachen', teile:[[0.25, 3.11], [3.76, 1.14], [5.3, 1.71], [7.41, 3.78], [11.59, 1.91]]},
  funker:{f:'29-erzaehler-funker', teile:[[0.25, 5.61], [6.26, 3.84], [10.5, 2.78], [13.68, 3.18], [17.26, 2.12]]},
  funkspruch:{f:'30-erzaehler-funkspruch', teile:[[0.25, 2.79], [3.44, 2.23], [6.07, 4.1], [10.57, 2.31], [13.28, 2.71], [16.39, 3.28]]},
  morgen:{f:'24-erzaehler-morgen', teile:[[0.25, 3.23], [3.88, 2.33], [6.61, 1.07], [8.08, 1.0], [9.48, 1.8], [11.68, 1.64], [13.72, 1.52], [15.64, 2.63], [18.67, 2.98], [22.05, 3.92], [26.37, 1.91], [28.68, 2.42]]}};
const stimmeAn = id => AC && STIMME[id] && (settings.ev ?? 1) > 0 && !(settings.music === false && settings.sfx === false);
function ladeStimme(id){ const q = {buf:null, fertig:false, n:-1, teile:(STIMME[id] || {}).teile}; if (!stimmeAn(id)){ q.fertig = true; return q; } fetch('music/' + STIMME[id].f + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => { const p = AC.decodeAudioData(b, ok, no); if (p && p.then) p.then(ok, no); })).then(b => { q.buf = b; }).catch(() => {}).then(() => { q.fertig = true; }); return q; }
function stimmeStop(q, fade = 0.15){ if (!q || !q.src) return; const t = AC.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0.0001, t, fade/3); try { q.src.stop(t + fade + 0.1); } catch (e){} q.src = null; }
function erzaehle(S, t, L){ const q = S.stimme; if (!q || !q.buf || AC.state !== 'running') return; let n = -1; L.forEach((o, i) => { if (t >= o[0]) n = i; }); if (n === q.n || n < 0) return; q.n = n; const bis = (L[n + 1] || [S.len])[0]; if (t - L[n][0] > 0.7 && t + q.teile[n][1] > bis - 0.1) return;   // zu spät geladen: nur sprechen, wenn der Satz noch vor den nächsten passt
  stimmeStop(q); const [ab, len] = q.teile[n], T = AC.currentTime + 0.02, s = AC.createBufferSource(), g = AC.createGain(), v = 1.15*(settings.ev ?? 1); s.buffer = q.buf; g.gain.setValueAtTime(0.0001, T); g.gain.linearRampToValueAtTime(v, T + 0.03); g.gain.setValueAtTime(v, T + len - 0.06); g.gain.linearRampToValueAtTime(0.0001, T + len); s.connect(g); g.connect(master); s.start(T, ab, len); q.src = s; q.g = g; q.bis = L[n][1]; q.tempo = Math.min(1, (L[n][1] - L[n][0])/(len + 0.15));   // langer Satz: die Szene läuft so lange etwas langsamer
  if (CUT.score){ const m = CUT.score.bus.gain, b = CUT.score.laut; m.cancelScheduledValues(T); m.setTargetAtTime(b*0.5, T, 0.12); m.setTargetAtTime(b, T + len, 0.45); } }   // Musik tritt zurück, solange jemand spricht
function buildOpening(){
  const S = {len:74.5 + FILM_AUGL}, parts = {}, get = (k, f) => parts[k] || (parts[k] = f());
  get('str', buildStrasse); const T = TOWNS[0], cuts = [11, 20, 27.2, 49.4, 60.4, 68.3, 76.2]; S.parts = parts; S.warm = [[4, 'glo', buildGlobus], [10.9, 'new', buildStudioNews], [40, 'aug', buildAuge], [60.3, 'hal', () => buildHalle()]];
  S.at = {x:T.x, z:T.z}; S.clock = DAYLEN*0.12; S.score = openingMusik;
  S.update = (z, dt) => { csText(z, OPEN_TXT); const auge = z >= FILM_AUGE && z < FILM_AUGE + FILM_AUGL, t = z < FILM_AUGE ? z : Math.max(FILM_AUGE, z - FILM_AUGL); let st = null; const glob = t >= 11 && t < 49.4;
    if (glob) openingZahlen(t); else { $('fDate').style.opacity = 0; $('fNum').style.opacity = 0; } newsText(t - 20);
    if (auge){ const q = get('aug', buildAuge); q.set(z - FILM_AUGE); st = q; }
    else if (t < 11){ const q = parts.str; q.abend(t, dt); st = q; }
    else if (t >= 20 && t < 27.2){ const q = get('new', buildStudioNews); q.set(t - 20); st = q; }
    else if (glob){ const q = get('glo', buildGlobus); q.set((t < 20 ? t : t - 5) - 11, Math.pow(cseg(t, FILM_D0, FILM_D1), 1.3), csm(cseg(t, 37, 40))); st = q; }
    else if (t < 57.3){ const q = parts.str; q.spaeter(t - 49.4); st = q; }
    else if (t < 65.2){ const u = t - 57, k = csm(u/9), a = 2.2 + u*0.045, R = 66 - k*20, y = terrH(T.x, T.z); camera.position.set(T.x + Math.cos(a)*R, y + 30 - k*13, T.z + Math.sin(a)*R); camera.lookAt(T.x, y + 2, T.z); }
    else { const q = get('hal', () => buildHalle()); q.set(t - 65.2); st = q; }
    const tl = $('csTitle'); if (!S.tt){ S.tt = true; tl.textContent = 'SOMNIS'; } tl.style.opacity = csm(cseg(t, 70.2, 71.6)) - csm(cseg(t, 73.3, 74.2));
    let f = Math.max(1 - csm(cseg(t, 0, 1.2)), csm(cseg(t, 73, 74.3)), csm(cseg(t, 69.8, 71.2))*0.45); for (const c of cuts) f = Math.max(f, 1 - csm(Math.abs(z - c)/0.7)); $('csFade').style.opacity = f; return st; };
  return S;
}
function openingZahlen(t){
  const D = $('fDate'), Z = $('fNum'), day = Math.round(cseg(t, FILM_D0, FILM_D1)*FILM_TAGE), d = new Date(Date.UTC(FILM_START[0], FILM_START[1], FILM_START[2] + day));
  D.style.opacity = csm(cseg(t, 11.6, 12.6)); D.children[0].textContent = `${d.getUTCDate()}. ${FILM_MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; D.children[1].textContent = `Tag ${day + 1}`; D.children[2].firstChild.style.width = day/FILM_TAGE*100 + '%';
  const f = csm(cseg(t, 40, 46)), n = FILM_MENSCH*(1 - FILM_TOT*f), end = f >= 1; Z.style.opacity = csm(cseg(t, 37.8, 38.8)); Z.className = 'fnum' + (f > 0 && !end ? ' rot' : end ? ' rest' : ''); Z.children[0].textContent = end ? 'Überlebende' : 'Menschen auf der Welt'; Z.children[1].textContent = filmZahl(n); Z.children[2].textContent = f > 0 ? `−${Math.round(f*FILM_TOT*100)} %` : '';
}
// ---------- Film 5: die erste alte Stadt
function buildSchlafzone(){ let P = player.pos, fern = null; if (redZone(P.x, P.z) < 0.1){   // aus dem Archiv heraus: eine Straße in der nächsten alten Stadt
    const C = OLDC.slice().sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]; fern = {x:C.x, z:C.z}; for (let i = 0; i < 400; i++){ const d = Math.sqrt(i)*C.r*0.03, x = C.x + Math.cos(i*2.4)*d, z = C.z + Math.sin(i*2.4)*d; if (C.roadD && C.roadD(x, z, -1) < 0 && !oldSolidAt(x, z)){ fern = {x, z}; break; } } P = fern; }
  // Blickrichtung suchen, bei der kein Haus im Weg steht
  const bahn = (a0, k) => { const a = a0 + k*0.35, R = 9 + k*13; return [P.x + Math.cos(a)*R, 5 + k*17, P.z + Math.sin(a)*R]; }, p0 = Math.atan2(camera.position.z - player.pos.z, camera.position.x - player.pos.x); let a0 = p0, best = 1e9;
  for (let i = 0; i < 32; i++){ const w = p0 + (i % 2 ? 1 : -1)*Math.ceil(i/2)*Math.PI/16; let n = i*0.03; for (let u = 0; u <= 1; u += 0.125){ const c = bahn(w, u); for (let q = 0; q < 1; q += 0.12) if (oldSolidAt(c[0] + (P.x - c[0])*q, c[2] + (P.z - c[2])*q)) n += q ? 1 : 4; } if (n < best){ best = n; a0 = w; } }
  return {len:12, at:fern, score(){ const M = filmTon(); if (!M) return null; M.voice('sawtooth', 33, 0, 9, 0.05, 2, 170, 2); M.noise(0, 11.5, 0.06, 600, 380); [[69, 1], [72, 3.4], [68, 6], [64, 8.4]].forEach(([m, a]) => M.bell(m, a, 0.045)); return M; },
  update(t){ csText(t, [[0.8, 5.4, 'Niemand hat hier aufgeräumt. Es war niemand mehr da.'], [6, 11, 'Der Blütenstaub ist hier am dichtesten. Bleib nicht zu lange.']]); const k = csm(cseg(t, 0, 11)), c = bahn(a0, k), y = terrH(P.x, P.z); camera.position.set(c[0], y + c[1], c[2]); if (fern) camera.lookAt(P.x*2.2 - c[0]*1.2, y + 4 + k*5, P.z*2.2 - c[2]*1.2); else camera.lookAt(P.x, y + 1.5 + k*2, P.z); $('csFade').style.opacity = Math.max(1 - csm(cseg(t, 0, 0.8)), csm(cseg(t, 11.2, 12))); return null; }}; }

// ---------- Filme 3 und 4: Pflegerin, Mira und du am Bett von Jona
function halleBesuch(S, sc, L, box, licht){
  const pf = filmFigur(S.wacht ? NELE_LOOK : {sex:'w', top:'#87977b', bottom:'#6a6256', hair:'knoten', hairC:'#4a3426'}, S), mi = filmFigur({sex:'w', style:'tunika', top:'#7a4a6a', jacket:'mantel', jackC:'#5a4a5e', pstyle:'rock', bottom:'#4a3e4a', hair:'knoten', hairC:'#b8b2aa', skin:'#e2bc98'}, S), du = makeCharacter(Object.assign({}, G.look, {biegHals:1}), {}); du.settle && du.settle(20); S.figs.push(du.root);
  for (const p of [pf, mi, du]) sc.add(p.root); const hock = (x, z) => { const T = [], b0 = box; { const box = (...a) => { const o = b0(...a); T.push(o); return o; }; box(0.42, 0.06, 0.42, L(0x7a5638), x, 0.47, z); for (const a of [-0.15, 0.15]) for (const b of [-0.15, 0.15]) box(0.05, 0.45, 0.05, L(0x4a3626), x + a, 0.23, z + b); } return T; };
  hock(-1.02, -0.3); const hd2 = hock(1.05, 0.28); filmSitz(pf, -1.02, -0.3, -Math.PI/2 + 0.16); filmSitz(du, 1.05, 0.28, Math.PI/2 + 0.35); mi.root.rotation.y = Math.PI - 0.2; mi.root.position.set(0.5, 0, -1.6); filmNicken(mi, -0.28); mi.arms.forEach((a, i) => { a.rotation.set(0.45, 0, i ? -0.3 : 0.3); mi.elbows[i].rotation.x = 1.25; });
  const cy = (R, r2, h, c) => new THREE.Mesh(new THREE.CylinderGeometry(R, r2, h, 14), L(c)), bowl = cy(0.105, 0.06, 0.08, 0x8a5a33), sup = cy(0.092, 0.092, 0.012, 0xc89a4a), spoon = new THREE.Group(), st = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.2, 6), L(0xb9a888)), hd = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), L(0xb9a888)); hd.scale.set(1.3, 0.45, 1); hd.position.x = 0.115; st.rotation.z = Math.PI/2; spoon.add(st, hd); sc.add(bowl, sup, spoon);
  const fla = new THREE.Group(), glas = cy(0.034, 0.038, 0.1, 0xb8d8a8), kork = cy(0.016, 0.016, 0.03, 0x7a5638); glas.material.emissive.setHex(0x2a3a20); kork.position.y = 0.065; fla.add(glas, kork); fla.scale.setScalar(0.72); sc.add(fla);
  const hand = (p, i, v) => p.elbows[i].localToWorld(v.set(0, -0.3, -0.02)), v = new THREE.Vector3();
  // Arme der Pflegerin: links die Schale, rechts der Löffel; k = 0 über der Schale, 1 am Mund
  S.fuettern = k => { pf.arms[0].rotation.set(0.62, 0, 0.05); pf.elbows[0].rotation.x = 1.0; pf.arms[1].rotation.set(0.72 + k*0.26, 0, -0.1 + k*0.1); pf.elbows[1].rotation.x = 1.05 - k*0.55; filmNicken(pf, -0.32 - k*0.1); pf.root.updateWorldMatrix(true, true); hand(pf, 0, v); bowl.position.copy(v); bowl.position.y += 0.03; sup.position.copy(bowl.position); sup.position.y += 0.036; hand(pf, 1, v); spoon.position.set(v.x + 0.1, v.y + 0.01, v.z); spoon.rotation.set(0, 0.25, -0.12 + k*0.1); };
  S.du = k => { du.arms[0].rotation.set(0.8 + k*0.25, 0, -0.05); du.elbows[0].rotation.x = 0.55 - k*0.42; handRuhe(du, [1]); filmNicken(du, -0.3 - k*0.12); };
  S.atem = (t, tief) => { S.decke.scale.z = 1 + (tief ? Math.sin(t*1.25)*0.05 : Math.sin(t*3.6)*0.014 + Math.sin(t*5.3)*0.006); S.jona.root.position.y = 0; };
  S.setzen = (x, z, rot) => { for (const o of hd2){ o.position.x += x - 1.05; o.position.z += z - 0.28; } filmSitz(du, x, z, rot); };
  S.licht = licht; S.flasche = (an, k = 0) => { fla.visible = an; du.root.updateWorldMatrix(true, true); hand(du, 0, v); fla.position.copy(v); fla.position.y += 0.05; fla.rotation.z = k*1.75; };
  S.hoch = 1.8; S.sicht = (a, b, k) => { const L3 = i => a[i] + (b[i] - a[i])*k; S.cam.position.set(L3(0), L3(1), L3(2)); S.cam.lookAt(L3(3), L3(4), L3(5)); };
  S.schale = an => { bowl.visible = sup.visible = spoon.visible = an; if (!an) handRuhe(pf); }; S.pf = pf; S.mi = mi; S.duF = du; S.flasche(false); S.fuettern(0); S.du(0);
}
const filmFade = (t, len, cuts) => { let f = Math.max(1 - csm(cseg(t, 0, 0.8)), csm(cseg(t, len - 0.9, len - 0.1))); for (const c of cuts) f = Math.max(f, 1 - csm(Math.abs(t - c)/0.55)); $('csFade').style.opacity = f; };
const leiseMusik = (toene, len) => () => { const M = filmTon(); if (!M) return null; M.noise(0, len - 0.5, 0.03, 480, 320); for (const m of [45, 57]) M.voice('triangle', m, 0.2, len - 3, 0.026, 2.5, 900, 2); toene.forEach(([m, a]) => M.bell(m, a, 0.042)); return M; };
// ---------- Film 2: Ankunft in Morgenrot (echte Welt)
function buildAnkunft(){ const T = TOWNS[0], P = T.plaza, p0 = Math.atan2(player.pos.z - P[1], player.pos.x - P[0]), weg = (a0, u) => { const k = csm(u), a = a0 + 0.25 - k*0.5, R = 54 - k*33; return [P[0] + Math.cos(a)*R, 30 - k*17, P[1] + Math.sin(a)*R]; };
  // Blickrichtung ohne Dach im Bild: Sichtlinie zum Brunnen gegen alle Hausgrundrisse prüfen
  const F = FOOTS.filter(f => f[0] === T), zu = a0 => { let n = 0; for (const u of [0.35, 0.55, 0.75, 1]) for (let q = 0; q < 14; q++){ const c = weg(a0, u), v = q/14, x = c[0] + (P[0] - c[0])*v, y = c[1]*(1 - v) + 1.5*v, z = c[2] + (P[1] - c[2])*v; for (const [, fx, fz, rot, hw, hd, art] of F){ const dx = x - fx, dz = z - fz, lx = dx*Math.cos(rot) - dz*Math.sin(rot), lz = dx*Math.sin(rot) + dz*Math.cos(rot); if (Math.abs(lx) < hw + 1.2 && Math.abs(lz) < hd + 1.2 && y < (art === 'Haus' || art === 'Werkstatt' ? 9 : 15)) n += q ? 1 : 4; } } return n; };
  let a0 = p0, best = 1e9; for (let i = 0; i < 24; i++){ const a = p0 + (i % 2 ? 1 : -1)*Math.ceil(i/2)*Math.PI/12, n = zu(a) + i*0.04; if (n < best){ best = n; a0 = a; } }
  return {len:10, at:{x:T.x, z:T.z}, clock:DAYLEN*0.12, score:leiseMusik([[69, 1], [72, 2.2], [76, 3.4], [74, 5], [72, 6.2], [76, 7.6]], 10),
  update(t){ csText(t, [[0.8, 5.8, 'Morgenrot. Dreißig Häuser und Menschen, die neu anfangen.'], [6.2, 9.2, 'Dorfälteste Mira wartet am Brunnen.']]); const y = terrH(P[0], P[1]), c = weg(a0, cseg(t, 0, 9.5)); camera.position.set(c[0], y + c[1], c[2]); camera.lookAt(P[0], y + 1.6, P[1]); filmFade(t, 10, []); return null; }}; }
// ---------- Film 3: die Schlafhalle
function buildFilmHalle(){ const h = buildHalle({besuch:1}); return {len:20, parts:{h}, score:leiseMusik([[69, 1.2], [64, 3.4], [67, 6], [65, 8.8], [64, 11.4], [69, 14], [72, 15.4], [71, 17]], 20),
  update(t){ csText(t, [[0.8, 5.8, 'Die Schlafhalle von Morgenrot. Wer hier liegt, wacht nicht mehr auf.'], [6.8, 10.6, 'Löffelweise Brühe, Tag und Nacht.'], [12.6, 15, 'Jona. Seit drei Wochen.'], [15.5, 19.3, 'Ihr wusstet beide, dass es passieren kann. Nur nicht, wann.']]);
    h.licht(t); h.atem(t, false); h.schal.visible = t > 12.2; h.duF.root.visible = h.mi.root.visible = t > 12.2; h.flasche(false); const w = (t*0.42) % 1, k = csm(cseg(w, 0.12, 0.42)) - csm(cseg(w, 0.62, 0.9)); h.fuettern(k); h.du(csm(cseg(t, 13, 15)));
    if (t < 6.2) h.sicht([3.9, 2.5, 3.6, -0.9, 0.7, -2.6], [2.6, 1.9, 2.6, -0.6, 0.65, -1.2], csm(cseg(t, 0, 6.6))); else if (t < 12.2) h.sicht([1.0, 1.7, 1.5, -0.5, 0.98, -0.4], [0.75, 1.55, 1.15, -0.42, 0.95, -0.44], csm(cseg(t, 5.8, 12.4))); else h.sicht([-1.75, 1.95, 3.1, 0.25, 0.98, -0.3], [-1.4, 1.75, 2.45, 0.22, 0.98, -0.4], csm(cseg(t, 12, 20)));
    filmFade(t, 20, [6.2, 12.2]); return h; }}; }
// Armstellung suchen, bei der die Hand am Ziel liegt (Hals der Figur z oder fester Punkt P): [Schulter vor, Schulter seitlich, Ellbogen]
function griffZu(p, i, z, dy, P){ const T = new THREE.Vector3(), v = new THREE.Vector3(); if (z){ z.root.updateWorldMatrix(true, true); z.head.localToWorld(T.set(0.06, 1.42, -0.08)); T.y += dy; } else T.set(...P); let b = null, bd = 1e9; p.root.updateWorldMatrix(true, true);
  for (let a = 0; a <= 1.7; a += 0.1) for (let s = -0.7; s <= 0.7; s += 0.1) for (let e = 0; e <= 1.4; e += 0.1){ p.arms[i].rotation.set(a, 0, s); p.elbows[i].rotation.x = e; p.arms[i].updateWorldMatrix(false, true); p.elbows[i].localToWorld(v.set(0, -0.32, -0.02)); const d = v.distanceTo(T); if (d < bd){ bd = d; b = [a, s, e]; } } b.push(bd); return b; }
// ---------- Film 4: der erste ruhige Atemzug
function buildFilmAtem(){ const h = buildHalle({besuch:1}); h.schal.visible = true; h.setzen(0.8, -0.1, 1.2); h.schale(false); h.mi.root.visible = false; const T1 = 5.6, T2 = 17.4; let griff = null; return {len:27, parts:{h}, score:leiseMusik([[64, 0.8], [65, 2.4], [64, 4.2], [57, 6.6], [60, 8.6], [64, 10.6], [65, 12.6], [69, 14.4], [69, 18.4], [72, 19.8], [76, 21.2], [77, 22.8], [76, 24.4]], 27),
  update(t){ csText(t, [[0.8, 4.6, 'Drei Tropfen Linderung.'], [6.6, 10.6, 'Pflegerin Adda kennt jeden Puls in dieser Halle.'], [11.8, 16.2, 'Sie zählt noch einmal. „Jona geht es besser.“'], [18, 21.4, 'Zum ersten Mal seit Wochen atmet Jona ruhig.'], [22, 26.2, 'Es ist kein Erwachen. Aber es ist Zeit.']]);
    h.licht(t); h.atem(t, t > 5); const k = csm(cseg(t, 1.2, 2.6)) - csm(cseg(t, 4.4, 5.4)); h.du(k); h.flasche(t < T1, k); filmNicken(h.jona, -0.1, 0.28 - csm(cseg(t, 13, 16))*0.16);
    // Untersuchung: zwei Finger am Hals, die andere Hand auf der Decke; am Ende blickt Adda auf und nickt dir zu
    h.fuettern(0); h.schale(false); const auf = csm(cseg(t, 13.6, 14.6)), nick = Math.max(0, Math.sin(cseg(t, 14.7, 16.3)*Math.PI*2))*0.13; if (t > T1){ const R = h.pf.root; R.rotation.order = 'YXZ'; R.position.x = -0.8; R.rotation.x = -0.3; if (!griff){ griff = [griffZu(h.pf, 1, h.jona, 0.02)]; h.pf.ruhe = null; handRuhe(h.pf); } handRuhe(h.pf, [0]); const an = csm(cseg(t, 6, 7.8)); griff.forEach((g, i) => { const a = i ? 0 : 1, u = i ? 1 : an; h.pf.arms[a].rotation.set(g[0]*u + 0.7*(1 - u), 0, g[1]*u); h.pf.elbows[a].rotation.x = g[2]*u + 1.05*(1 - u); }); filmNicken(h.pf, -0.3 + auf*0.42 - nick, 0); }
    if (t < T1) h.sicht([-0.75, 1.5, 0.85, 0.3, 0.98, -0.35], [-0.6, 1.4, 0.6, 0.24, 0.96, -0.4], csm(cseg(t, 0, 5.8))); else if (t < T2) h.sicht([1.55, 1.75, 0.75, -0.45, 0.98, -0.42], [1.15, 1.62, 0.5, -0.5, 1.02, -0.4], csm(cseg(t, 5.4, 16))); else h.sicht([1.15, 1.62, 1.0, 0, 0.66, -0.35], [0.8, 1.85, 0.75, 0, 0.62, -0.42], csm(cseg(t, 17.2, 27)));
    h.duF.root.visible = t < T1; h.pf.root.visible = t > T1 && t < T2; filmFade(t, 27, [T1, T2]); return h; }}; }
// ---------- Film 6: das erste Erwachen. Bei Jona wirkt das Mittel nicht mehr, bei Nele schon
function buildFilmErwachen(){ const h = buildHalle({besuch:1, nele:1}); h.schal.visible = true; h.setzen(0.8, -0.1, 1.2); h.schale(false); h.mi.root.position.set(-0.2, 0, -2.0); let beiNele = false; return {len:27, parts:{h}, score:leiseMusik([[64, 0.8], [65, 2.6], [64, 4.6], [60, 7.2], [57, 9.6], [64, 13], [67, 15.2], [69, 17.6], [72, 20.4], [76, 21.6], [79, 22.8], [81, 24.2]], 27),
  update(t){ csText(t, [[0.8, 4.6, 'Fünf Tropfen, so steht es bei Dr. Brandt.'], [5.8, 8.6, 'Nichts geschieht.'], [9.2, 12.4, 'Jona schläft schon zu lange.'], [13.4, 17.4, 'Ein Rest ist übrig. Nele ist erst gestern eingeschlafen.'], [23, 26.2, 'Nele: „… Habe ich etwas verpasst?“']]);
    if (t > 12.8 && !beiNele){ beiNele = true; h.setzen(-1.08, 0.2, Math.PI/2 - 0.25); h.pf.root.visible = false; }
    h.licht(t); h.atem(t, true); const k = t < 12.8 ? csm(cseg(t, 1.2, 2.6)) - csm(cseg(t, 4.2, 5.2)) : csm(cseg(t, 14, 15.4)) - csm(cseg(t, 17, 18)); h.du(k); h.flasche(t < 5.4 || t > 12.8 && t < 18.2, k); if (t > 8.8 && t < 12.8) filmNicken(h.duF, -0.3 - csm(cseg(t, 8.8, 10.4))*0.28);
    const auf = t < 20.2 ? 0 : t < 20.6 ? 1 : t < 21 ? 0 : t < 21.5 ? 1 : t < 22.1 ? 2 : t < 22.3 ? 1 : t < 22.8 ? 2 : (t % 3.1) < 0.12 ? 0 : 3; h.nele.forEach((p, i) => { p.root.visible = i === auf; filmNicken(p, -0.1, -0.1 - csm(cseg(t, 21.4, 23))*0.3); });
    if (t < 5.4) h.sicht([-0.75, 1.5, 0.85, 0.3, 0.98, -0.35], [-0.6, 1.4, 0.6, 0.24, 0.96, -0.4], csm(cseg(t, 0, 5.6))); else if (t < 8.8) h.sicht([1.05, 1.6, 0.7, 0, 0.66, -0.4], [0.85, 1.7, 0.6, 0, 0.64, -0.42], csm(cseg(t, 5.2, 9))); else if (t < 12.8) h.sicht([-1.75, 1.95, 3.1, 0.25, 0.98, -0.3], [-1.5, 1.8, 2.7, 0.25, 0.98, -0.4], csm(cseg(t, 8.6, 13)));
    else if (t < 18.6) h.sicht([-3.4, 1.75, 1.35, -1.6, 0.95, -0.4], [-3.1, 1.6, 1.0, -1.7, 0.9, -0.5], csm(cseg(t, 12.6, 18.8))); else h.sicht([-1.15, 1.65, 0.3, -2.1, 0.72, -0.85], [-1.45, 1.4, -0.1, -2.1, 0.74, -0.95], csm(cseg(t, 18.4, 25)));
    h.duF.root.visible = t < 5.4 || t > 8.8 && t < 18.6; h.pf.root.visible = t > 8.8 && t < 12.8; h.mi.root.visible = t > 8.8 && t < 12.8; filmFade(t, 27, [5.4, 8.8, 12.8, 18.6]); return h; }}; }

const FILME_AKT1 = [
  {id:'ankunft', n:'Ankunft in Morgenrot', d:'Das erste Dorf', wann:'wenn du Morgenrot zum ersten Mal betrittst', build:buildAnkunft, when:() => Math.hypot(player.pos.x - TOWNS[0].x, player.pos.z - TOWNS[0].z) < TOWNS[0].r - 3},
  {id:'schlafhalle', n:'Die Schlafhalle', d:'Bei Jona am Bett', wann:'Akt 1, Aufgabe 2: in der Schlafhalle zu Jona setzen', build:buildFilmHalle, innen:1},
  {id:'somniden', n:'Die Somniden', d:'Was aus Tieren und Pflanzen wurde', wann:'Akt 1, Aufgabe 3: wenn drei Proben untersucht sind', build:() => buildFilmSomniden(), innen:1, when:() => G.akt && (G.akt.n > 1 || G.akt.schritt > 2)},
  {id:'atemzug', n:'Der erste Atemzug', d:'Die Linderung wirkt, Adda untersucht Jona', wann:'Akt 1, Aufgabe 4: Jona die Linderung bringen', build:buildFilmAtem, innen:1},
];
const FILME_AKT3 = [{id:'funker', n:'Erinnerung des Funkers', d:'Ein Junge am Funkgerät', wann:'Akt 3, Aufgabe 1: mit Funker Emil in Stillwasser reden', build:() => buildFilmFunker(), innen:1}, {id:'funkspruch', n:'Der Funkspruch', d:'Die Stimme von Dr. Brandt', wann:'Akt 3, Aufgabe 4: oben im Fernsehturm das Antennenkabel anschließen', build:() => buildFilmFunkspruch(), innen:1}];
const FILME_AKT4 = [{id:'morgen', n:'Der Morgen', d:'Das Heilmittel', wann:'Akt 4, Aufgabe 5: Jona das Heilmittel bringen', build:() => buildFilmMorgen(), innen:1}];
const FILME_AKT2 = [{id:'erwachen', n:'Das erste Erwachen', d:'Das Weckmittel', wann:'Akt 2, Aufgabe 5: Jona das Weckmittel bringen', build:buildFilmErwachen, innen:1}];
// Alle Filme in der Reihenfolge der Geschichte. innen = eigene Bühne, läuft auch in Gebäuden. when = startet von selbst, sobald es zutrifft (einmal)
const FILME = [
  {id:'somnis', n:'Somnis', d:'Wie die Welt einschlief', wann:'neues Spiel, direkt nach der Charaktererstellung', build:buildOpening},
  ...FILME_AKT1,
  {id:'schlafzone', n:'Die Schlafzone', d:'Die erste alte Stadt', wann:'wenn du zum ersten Mal tief in eine alte Stadt gehst', build:buildSchlafzone, when:() => redZone(player.pos.x, player.pos.z) > 0.3},
  ...FILME_AKT2, ...FILME_AKT3, ...FILME_AKT4,
];
const filmSeen = id => !!(G.film && G.film[id]);
function playFilm(id, after){
  const F = FILME.find(f => f.id === id); if (!F || CUT.on || !(mode === 'over' || F.innen)){ if (after) after(); return; }
  closeOverlay(); audioInit(); csEl(); CUT.saved = {music:musicMode, pos:camera.position.clone()};
  let S; try { S = F.build(); } catch (e){ console.error(e); if (after) after(); return; }   // lieber ohne Film weiterspielen als hängen bleiben
  S.id = id; S.stimme = STIMME[id] ? ladeStimme(id) : null; S.after = after; CUT.scene = S; CUT.t = 0; CUT.last = performance.now(); CUT.at = S.at || null; CUT.clock = S.clock; CUT.on = true; overlay = 'cut'; attackHeld = false;
  $('csTitle').textContent = 'SOMNIS'; $('cut').style.display = 'block'; document.body.classList.add('cutting'); for (const k of ['csTitle', 'fDate', 'fNum', 'fNews']) $(k).style.opacity = 0; $('csFade').style.opacity = 1; csSub('');
  if (AC && musBus){ musicHold = true; musicHoldMode = musicMode; pendingTheme = null; musBus.gain.cancelScheduledValues(AC.currentTime); musBus.gain.setTargetAtTime(0.0001, AC.currentTime, 0.25); } CUT.score = null; CUT.warte = performance.now() + (S.stimme ? 6000 : 0); camera.layers.disable(SCHILD);
}
function updateCutscene(){   // echte Zeit statt Spielzeit, damit Bild und Musik auch bei wenigen Bildern zusammenbleiben
  if (!CUT.on) return; const S = CUT.scene, now = performance.now(); if (CUT.warte){ if (S.stimme && !S.stimme.fertig && now < CUT.warte) return; CUT.warte = 0; CUT.last = now; CUT.score = S.score ? S.score() : null; }   // kurz schwarz, bis die Stimme geladen ist
  const q = S.stimme, dt = Math.min(0.5, (now - CUT.last)/1000)*(q && q.src && CUT.t < q.bis ? q.tempo : 1); CUT.last = now; CUT.t += dt;
  if (S.warm && S.warm.length && CUT.t > S.warm[0][0]){ const [, k, f] = S.warm.shift(); if (!S.parts[k]){ S.parts[k] = f(); renderer.compile(S.parts[k].scene, S.parts[k].cam); } CUT.last = performance.now(); }   // nächste Bühne vorbereiten, ohne dass die Zeit weiterläuft
  try { CUT.stage = S.update(CUT.t, dt); } catch (e){ console.error(e); csEnd(); return; }
  if (CUT.t >= S.len) csEnd(); }
function drawFilm(){ const q = CUT.stage; if (!q) return false; const a = innerWidth/innerHeight; if (q.asp !== a){ q.asp = q.cam.aspect = a; q.cam.fov = q.fov = (q.fov0 = q.fov0 || q.cam.fov)*(a < 1 ? q.hoch || 1.3 : 1); } q.cam.updateProjectionMatrix(); renderer.setRenderTarget(null); renderer.render(q.scene, q.cam); return true; }
function csSkip(){ if (CUT.on && CUT.t > 0.4) csEnd(); }
function csEnd(){
  const S = CUT.scene; stimmeStop(S.stimme, 0.4); camera.layers.enable(SCHILD); CUT.on = false; CUT.stage = null; CUT.at = null; CUT.clock = undefined; CUT.scene = null;
  for (const k in S.parts || {}){ const q = S.parts[k], own = new Set([OLDV.leaf, ...NAT.T.flatMap(t => [...t.wood, ...t.leaf])]), keep = new Set([VEG.white, NAT.wood, NAT.leaf, NAT.leafB, CAR_M]); for (const f of q.figs || []){ f.parent && f.parent.remove(f); freeFig(f); }
    q.scene.traverse(o => { if (o.geometry && !own.has(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); for (const m of [].concat(o.material || [])) if (!keep.has(m)){ for (const u of ['map', 'emissiveMap']) if (m[u] && m[u] !== RDUST.material.map) m[u].dispose(); if (m.uniforms) for (const u in m.uniforms) if (m.uniforms[u].value && m.uniforms[u].value.isTexture) m.uniforms[u].value.dispose(); m.dispose(); } }); }
  if (CUT.score){ const sc = CUT.score; CUT.score = null; sc.bus.gain.cancelScheduledValues(AC.currentTime); sc.bus.gain.setTargetAtTime(0.0001, AC.currentTime, 0.25); setTimeout(() => { for (const n of sc.nodes) try { n.stop(); } catch (e){} sc.bus.disconnect(); }, 1500); }
  if (musBus && AC){ const back = musicHoldMode || CUT.saved.music || 'over'; musicHold = false; theme = null; musicMode = null; setVolumes(); setTimeout(() => { if (!CUT.on) playMusic(mode === 'over' || mode === 'int' ? back : mode === 'dun' ? 'dun' : musicMode || 'over'); }, 900); }
  $('cut').style.display = 'none'; document.body.classList.remove('cutting'); overlay = null; camSnap = true; if (S.at) streamChunks(99);
  const neu = !filmSeen(S.id); G.film = G.film || {}; G.film[S.id] = 1; if (S.after) S.after(); else if (neu) message('Neu im Filmarchiv (Menü)', '#d8d0b9'); saveGame(false);
}
document.addEventListener('keydown', e => { if (CUT.on && (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter')){ e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) csSkip(); } }, true);

// ---------- Wächter: startet Filme an ihrer Stelle, nie im Kampf, beim Reisen oder in einem Fenster
let filmT = 0, filmRuhe = 0;
function filmTick(dt){ filmT -= dt; if (filmT > 0) return; filmT = 0.5; if (!started || CUT.on || overlay || mode !== 'over' || player.dead || riding || player.inCoach || !G.film){ filmRuhe = 0; return; }
  const F = FILME.find(f => f.when && !filmSeen(f.id) && f.when()); if (!F || enemies.some(e => !e.dead && e.state !== 'idle' && e.state !== 'dying' && Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 25)){ filmRuhe = 0; return; }
  filmRuhe += 0.5; if (filmRuhe >= 1.5){ filmRuhe = 0; playFilm(F.id); } }
// Vorübergehend zum Prüfen: true zeigt alle Filme in der Reihenfolge der Geschichte. Für das fertige Spiel auf false, dann stehen nur gesehene darin
const ARCHIV_OFFEN = true, FILM_FOLGE = ['somnis', 'ankunft', 'schlafhalle', 'somniden', 'atemzug', 'schlafzone', 'erwachen', 'funker', 'funkspruch', 'morgen'];
function openFilmarchiv(){ openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc; const L = FILM_FOLGE.map(id => FILME.find(f => f.id === id)).filter(f => ARCHIV_OFFEN || filmSeen(f.id));
  talkEl.innerHTML = `<div class="who">🎬 Filmarchiv</div><p>${ARCHIV_OFFEN ? 'Zum Testen sind alle Filme offen. In der Geschichte kommen sie trotzdem noch an ihrer Stelle.' : (L.length ? 'Hier kannst du gesehene Szenen noch einmal ansehen.' : 'Noch keine Szenen gesehen.') + ' Weitere kommen mit der Geschichte dazu.'}</p><div class="menu" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">${L.map((f, i) => `<button class="btn" data-film="${f.id}">${ARCHIV_OFFEN ? i + 1 + '. ' : ''}${f.n}<br><small>${f.d}</small></button>`).join('')}<button class="btn ghost" data-bye>Schließen</button></div>`;
  talkEl.querySelectorAll('[data-film]').forEach(b => b.onclick = e => { e.stopPropagation(); const F = FILME.find(f => f.id === b.dataset.film); if (!(mode === 'over' || F.innen) || riding || player.inCoach) return message('Diesen Film kannst du nur draußen und zu Fuß ansehen.', '#ffd84d'); const alt = filmSeen(F.id); playFilm(F.id, () => { if (!alt && G.film) delete G.film[F.id]; openFilmarchiv(); }); }); }
