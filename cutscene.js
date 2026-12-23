// ============================================================ Zwischensequenzen (Werkzeugkiste + Szene „Fragment steigt auf“)
const CUT = {on:false, t:0, scene:null, saved:null, objs:[], shake:0};
const csm = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3 - 2*x);          // weich ein/aus
const cseg = (t, a, b) => Math.max(0, Math.min(1, (t - a)/(b - a)));  // 0..1 innerhalb [a,b]
function csEl(){ let el = $('cut'); if (!el){ el = document.createElement('div'); el.id = 'cut'; el.innerHTML = '<div class="cb top"></div><div class="cb bot"></div><div class="csub" id="csSub"></div><div class="ctitle" id="csTitle"></div><div class="cflash" id="csFlash"></div><div class="cskip">Tippen oder Leertaste: überspringen</div>'; document.body.appendChild(el); el.addEventListener('pointerdown', e => { e.preventDefault(); csSkip(); }); } return el; }
// Tiefes Grollen (Rauschen durch Tiefpass), Lautstärke steuerbar
let csRumble = null;
function rumbleStart(){
  if (!AC || csRumble) return;
  const len = AC.sampleRate*2, buf = AC.createBuffer(1, len, AC.sampleRate), d = buf.getChannelData(0); let v = 0; for (let i=0;i<len;i++){ v = v*0.985 + (Math.random()*2-1)*0.06; d[i] = v; }
  const src = AC.createBufferSource(); src.buffer = buf; src.loop = true; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 140; const g = AC.createGain(); g.gain.value = 0;
  src.connect(lp); lp.connect(g); g.connect(sfxBus); src.start(); csRumble = {src, g};
}
function rumbleVol(v){ if (csRumble) csRumble.g.gain.setTargetAtTime(v, AC.currentTime, 0.15); }
function rumbleStop(){ if (csRumble){ const r = csRumble; r.g.gain.setTargetAtTime(0, AC.currentTime, 0.3); setTimeout(() => { try { r.src.stop(); } catch (e){} }, 1500); csRumble = null; } }
function boom(){ if (!AC) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.4); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6); o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 1.7); }

// ---------- Siegel-Textur: Runenkreise und Sonnenstrahlen
function sealTexture(rays){
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), C = 256;
  g.translate(C, C);
  if (rays){ for (let i=0;i<32;i++){ g.rotate(Math.PI*2/32); const L = i % 2 ? 250 : 200, gr = g.createLinearGradient(0, 0, 0, -L); gr.addColorStop(0, 'rgba(255,230,160,1)'); gr.addColorStop(1, 'rgba(255,180,80,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(-7, 0); g.lineTo(0, -L); g.lineTo(7, 0); g.fill(); } return new THREE.CanvasTexture(c); }
  g.strokeStyle = '#ffd890'; g.fillStyle = '#ffd890'; g.lineWidth = 6;
  for (const r of [236, 214, 150, 128, 60]){ g.beginPath(); g.arc(0, 0, r, 0, Math.PI*2); g.stroke(); }
  g.font = 'bold 26px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const R = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';
  for (let i=0;i<24;i++){ g.save(); g.rotate(i/24*Math.PI*2); g.fillText(R[i], 0, -225); g.restore(); }
  for (let i=0;i<16;i++){ g.save(); g.rotate(i/16*Math.PI*2); g.fillText(R[(i*5) % 24], 0, -139); g.restore(); }
  g.lineWidth = 5; for (let k=0;k<2;k++){ g.beginPath(); for (let i=0;i<=3;i++){ const a = i/3*Math.PI*2 + k*Math.PI/3 - Math.PI/2; const px = Math.cos(a)*128, pz = Math.sin(a)*128; i ? g.lineTo(px, pz) : g.moveTo(px, pz); } g.stroke(); }
  for (let i=0;i<8;i++){ g.save(); g.rotate(i/8*Math.PI*2); g.beginPath(); g.moveTo(0, -60); g.lineTo(0, -128); g.stroke(); g.restore(); }
  return new THREE.CanvasTexture(c);
}
// Scheibe, die sich dem Gelände anschmiegt (für das Siegel)
function groundDisc(x, z, r, mat, th0 = 0, thL = Math.PI*2, lift = 0.15){
  // Ring mit vielen Radialstufen, damit sich das Siegel auch auf schiefem Boden anschmiegt
  const g = new THREE.RingGeometry(0.01, r, Math.max(8, Math.round(64*thL/(Math.PI*2))), 24, th0, thL); g.rotateX(-Math.PI/2); const p = g.attributes.position;
  for (let i=0;i<p.count;i++) p.setY(i, terrH(x + p.getX(i), z + p.getZ(i)) + lift);
  const m = new THREE.Mesh(g, mat); m.position.set(x, 0, z); return m;
}
// Ferne Welt für Zwischensequenzen: ein grobes Abbild der ganzen Landschaft (eine einzige Fläche), damit der Horizont nie leer ist
let farWorld = null;
function getFarWorld(){
  if (farWorld) return farWorld;
  const N = 220, g = new THREE.PlaneGeometry(HALF*2, HALF*2, N, N); g.rotateX(-Math.PI/2);
  const p = g.attributes.position, col = new Float32Array(p.count*3), c = new THREE.Color();
  for (let i=0;i<p.count;i++){
    const x = p.getX(i), z = p.getZ(i), h = terrH(x, z), f = HALF - Math.max(Math.abs(x), Math.abs(z)) < 75 ? 0 : forest(x, z)[0];   // Felsrand am Kartenrand nicht grau malen
    p.setY(i, h - 1.5);
    if (inLake(x, z)) c.setHex(0x3f7fb8); else if (h > 46) c.setHex(0xeef2f6); else if (h > 24) c.setHex(0x8a8a88); else if (h > 12) c.setHex(0x7a7058); else if (f === 2) c.setHex(0x8a8a88); else if (f === 1) c.setHex(0x2f5a2a); else c.setHex(0x5f9a44);
    c.offsetHSL(0, 0, (Math.random() - 0.5)*0.04); col[i*3] = c.r; col[i*3+1] = c.g; col[i*3+2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  g.userData.baseY = Float32Array.from(p.array.filter((v, k) => k % 3 === 1)); g.userData.baseC = col.slice();
  farWorld = new THREE.Mesh(g, new THREE.MeshLambertMaterial({vertexColors:true, flatShading:true})); farWorld.visible = false; scene.add(farWorld);
  return farWorld;
}
// ---------- Szene: Das Siegel bricht, die Erde wächst als Turm in den Himmel
const TOWER_H = 170, TOWER_SEG = 14;
function buildRiseScene(cave){
  const x = cave.x, z = cave.z - 2, gy = terrH(cave.x, cave.z), S = {cave, x, z, gy};
  // Turm aus übereinandergeschichteten Felsringen; jede Schicht = eine Ebene (Runenband + Fensterschlitze)
  const tower = new THREE.Group(); tower.position.set(x, gy - TOWER_H - 2, z); scene.add(tower); S.tower = tower;
  const rk = [0x8a8076, 0x988c80, 0x786e66].map(c => new THREE.MeshLambertMaterial({color:c, emissive:0x2a2420, flatShading:true})), earthM = new THREE.MeshLambertMaterial({color:0x6b4a2e, flatShading:true});
  const runeM = new THREE.MeshBasicMaterial({color:0xc890ff}), winM = new THREE.MeshBasicMaterial({color:0xffc070});
  const segH = TOWER_H/TOWER_SEG;
  for (let i=0;i<TOWER_SEG;i++){
    const f0 = i/TOWER_SEG, f1 = (i+1)/TOWER_SEG, r0 = 23 - f0*8, r1 = 23 - f1*8;
    const g = new THREE.CylinderGeometry(r1, r0, segH, 18, 2), p = g.attributes.position;
    for (let k=0;k<p.count;k++){ const j = 0.88 + Math.random()*0.22; p.setX(k, p.getX(k)*j); p.setZ(k, p.getZ(k)*j); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, i < 2 ? earthM : rk[i % 3]); m.position.y = (i + 0.5)*segH; tower.add(m);
    const band = new THREE.Mesh(new THREE.TorusGeometry(r1*0.97, 0.3, 4, 32), runeM); band.rotation.x = Math.PI/2; band.position.y = (i + 1)*segH - 0.3; tower.add(band);
    for (let w=0;w<6;w++){ const a = w/6*Math.PI*2 + i*0.7, rr = (r0 + r1)/2*0.93; const win = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.4, 0.3), winM); win.position.set(Math.cos(a)*rr, (i + 0.5)*segH, Math.sin(a)*rr); win.rotation.y = -a + Math.PI/2; tower.add(win); }
    for (let b=0;b<4;b++){ const a = Math.random()*Math.PI*2, rr = (r0 + r1)/2; const sp = new THREE.Mesh(new THREE.ConeGeometry(1.2 + Math.random()*1.2, 4 + Math.random()*4, 5), rk[(i + b) % 3]); sp.position.set(Math.cos(a)*rr, i*segH + Math.random()*segH, Math.sin(a)*rr); sp.rotation.set(Math.sin(a)*1.1, 0, -Math.cos(a)*1.1); tower.add(sp); }
  }
  // Oben: Grasdecke mit der echten Höhle darauf
  const cap = S.cap = new THREE.Mesh(new THREE.CylinderGeometry(15.3, 15.3, 1.2, 18), new THREE.MeshLambertMaterial({color:0x5f8f3e, flatShading:true})); cap.position.y = TOWER_H + 0.1; tower.add(cap);
  const top = new THREE.Group(); top.position.y = TOWER_H; tower.add(top); S.moved = []; S.top = top; cap.visible = false;
  S.attach = () => { cap.visible = true; for (const o of [...world.children]){
    if (!o.position || o.isSprite) continue; const dx = o.position.x - cave.x, dz = o.position.z - cave.z;
    if (Math.hypot(dx, dz + 3) < 10.5 && (!o.geometry || !o.geometry.boundingSphere || o.geometry.boundingSphere.radius < 9)){ S.moved.push([o, o.position.clone(), o.scale.clone()]); top.add(o); o.position.set(dx*1.15, o.position.y - gy, (dz + 2)*1.15); o.scale.multiplyScalar(1.15); }
  } };
  // Siegel am Boden: Runenkreis (in 8 Teile zerlegt, damit er aufbrechen kann) und Sonnenstrahlen
  const tex = sealTexture(false), rtex = sealTexture(true); tex.center.set(0.5, 0.5); rtex.center.set(0.5, 0.5); rtex.wrapS = rtex.wrapT = THREE.ClampToEdgeWrapping; S.sealTex = tex; S.rayTex = rtex;
  S.sealMat = new THREE.MeshBasicMaterial({map:tex, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, color:0xe8b870});
  S.rayMat = new THREE.MeshBasicMaterial({map:rtex, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false});
  S.wedges = []; for (let i=0;i<8;i++){ const w = groundDisc(x, z, 19, S.sealMat, i/8*Math.PI*2, Math.PI/4, 0.2); w.userData.a = (i + 0.5)/8*Math.PI*2; scene.add(w); S.wedges.push(w); }
  S.rays = groundDisc(x, z, 40, S.rayMat, 0, Math.PI*2, 0.12); scene.add(S.rays);
  // Lichtsäule
  const beamMat = new THREE.MeshBasicMaterial({color:0xffd8a0, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false});
  S.beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 500, 18, 1, true), beamMat); S.beam.position.set(x, gy + 250, z); scene.add(S.beam);
  S.light = new THREE.PointLight(0xffc890, 0, 90); S.light.position.set(x, gy + 8, z); scene.add(S.light);
  // Aufgeworfene Erdschollen rund um den Turmfuß
  S.slabs = []; const slM = new THREE.MeshLambertMaterial({color:0x6b5a3e, flatShading:true});
  for (let i=0;i<18;i++){ const a = i/18*Math.PI*2 + Math.random()*0.2, r = 24.5 + Math.random()*4, sl = new THREE.Mesh(new THREE.BoxGeometry(3 + Math.random()*2, 0.8, 2.2 + Math.random()), slM); sl.position.set(x + Math.cos(a)*r, terrH(x + Math.cos(a)*r, z + Math.sin(a)*r) - 1.5, z + Math.sin(a)*r); sl.rotation.y = -a; sl.userData = {a, base:sl.position.y}; scene.add(sl); S.slabs.push(sl); }
  // Staub und Brocken
  S.parts = []; const pm = new THREE.MeshLambertMaterial({color:0x7a6450, flatShading:true});
  for (let i=0;i<90;i++){ const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), pm); m.visible = false; scene.add(m); S.parts.push({m, live:0}); }
  S.objs = [tower, S.beam, S.light, S.rays, ...S.wedges, ...S.slabs, ...S.parts.map(p => p.m)];
  return S;
}
function spawnPart(S, x, y, z, vy, size, spread = 6){ const p = S.parts.find(q => q.live <= 0); if (!p) return; p.live = 2 + Math.random()*1.5; p.v = [(Math.random()-0.5)*spread, vy, (Math.random()-0.5)*spread]; p.m.position.set(x, y, z); p.m.scale.setScalar(size); p.m.rotation.set(Math.random()*3, Math.random()*3, 0); p.m.visible = true; }
const RISE_LEN = 27;
function updateRise(S, t, dt){
  const {x, z, gy} = S;
  // Turm wächst aus der Erde: langsam anlaufend, dann immer schneller, oben abbremsend
  const g = cseg(t, 10.6, 20.5), grow = g < 0.85 ? Math.pow(g/0.85, 1.7)*0.96 : 0.96 + csm((g - 0.85)/0.15)*0.04, th = grow*TOWER_H;
  if (t >= 10.6 && !S.attached){ S.attached = true; S.attach(); }
  S.tower.position.y = S.attached ? gy - TOWER_H + th : gy - TOWER_H - 2; S.tower.rotation.y = grow*0.25;
  // Kamera: Drohnenflug → Kreisen über dem Siegel → mit der Spitze nach oben → Weitwinkel auf den ganzen Turm
  const ang = S.a0 + t*0.06, k = csm(cseg(t, 0, 3.6)), wide = csm(cseg(t, 19.5, 23.5));
  const R = 58 + wide*235, cy = 22 + th*0.92 + 8 - wide*(th*0.5);
  const tx = x + Math.cos(ang)*R, tz = z + Math.sin(ang)*R;
  camera.position.set(S.c0.x + (tx - S.c0.x)*k, S.c0.y + (gy + cy - S.c0.y)*k, S.c0.z + (tz - S.c0.z)*k);
  const look = new THREE.Vector3(x, gy + 2 + th*(1 - wide*0.5), z).lerp(S.l0, 1 - k);
  CUT.shake = Math.max(0, csm(cseg(t, 5, 10.5))*0.7 + (t > 10.5 && t < 19 ? 0.55 : 0) - csm(cseg(t, 18, 20.5))*1.3);
  if (CUT.shake > 0.01){ camera.position.x += (Math.random()-0.5)*CUT.shake; camera.position.y += (Math.random()-0.5)*CUT.shake*0.6; }
  camera.lookAt(look);
  // Siegel: erscheint, dreht sich, glüht auf, bricht in Teile auf
  const sIn = csm(cseg(t, 1.8, 4)), open = csm(cseg(t, 9.2, 11.5));
  S.sealMat.opacity = sIn*(0.75 + Math.sin(t*9)*0.12 + csm(cseg(t, 6, 9))*0.25) * (1 - csm(cseg(t, 11, 13.5)));
  S.sealTex.rotation = t*0.35*(1 - open) + (S.sealRot0 || 0); S.wedges.forEach((w, i) => { const a = w.userData.a; w.position.set(x + Math.cos(a)*open*16, open*(3 + (i % 3)), z + Math.sin(-a)*open*16); });
  S.rayMat.opacity = csm(cseg(t, 4.5, 8.5))*0.55*(1 - csm(cseg(t, 12, 15))); S.rayTex.rotation = -t*0.12; S.rayTex.repeat.setScalar(1/(0.4 + csm(cseg(t, 4.5, 10))*0.8));
  // Lichtsäule beim Aufbrechen
  const bo = csm(cseg(t, 9.2, 10)) - csm(cseg(t, 13, 17)), bw = 2 + csm(cseg(t, 9.2, 11))*9;
  S.beam.scale.set(bw, 1, bw); S.beam.material.opacity = Math.max(0, bo)*0.32; S.light.intensity = Math.max(0, bo)*6 + S.sealMat.opacity*2;
  // Erdschollen kippen hoch, wenn der Turm durchbricht
  const up = csm(cseg(t, 10.6, 12.5)); S.slabs.forEach(sl => { sl.position.y = sl.userData.base + up*2.2; sl.rotation.z = up*0.7; });
  if (t > 5 && t < 10.5 && Math.random() < CUT.shake){ const a = Math.random()*Math.PI*2, r = 5 + Math.random()*14; spawnPart(S, x + Math.cos(a)*r, terrH(x + Math.cos(a)*r, z + Math.sin(a)*r) + 0.2, z + Math.sin(a)*r, 3 + Math.random()*4, 0.15 + Math.random()*0.25); }
  if (t > 10.6 && t < 20){ for (let n=0;n<2;n++){ const a = Math.random()*Math.PI*2; spawnPart(S, x + Math.cos(a)*21, gy + Math.random()*th*0.9, z + Math.sin(a)*11, 2 + Math.random()*3, 0.4 + Math.random()*1.1, 10); } }
  for (const p of S.parts){ if (p.live <= 0) continue; p.live -= dt; p.v[1] -= 18*dt; p.m.position.x += p.v[0]*dt; p.m.position.y += p.v[1]*dt; p.m.position.z += p.v[2]*dt; p.m.rotation.x += dt*3; if (p.m.position.y < terrH(p.m.position.x, p.m.position.z) - 0.3 || p.live <= 0){ p.live = 0; p.m.visible = false; } }
  if (!S.r1 && t > 5){ S.r1 = true; rumbleStart(); }
  rumbleVol(CUT.shake*0.6);
  // Texte
  csSub(t > 1.2 && t < 5.5 ? '„Spürst du das? Das Siegel antwortet dir …“' : t > 6 && t < 9.6 ? '„Es zerbricht! Was unter der Erde schlief, kehrt in den Himmel zurück!“' : t > 13 && t < 18.5 ? '„Hundert Ebenen … ein ganzer Turm aus der Tiefe.“' : '');
  const fl = Math.max(0, 1 - Math.abs(t - 20.5)/0.8); $('csFlash').style.opacity = fl*0.85;
  const ti = csm(cseg(t, 21, 22.2)) - csm(cseg(t, 25, 26)); const tl = $('csTitle'); tl.style.opacity = ti; if (!S.tt){ S.tt = true; tl.innerHTML = `<small>${esc(S.cave.name)}</small>Der erste Turm erhebt sich`; }
  $('cut').style.background = `rgba(0,0,0,${csm(cseg(t, 25.4, RISE_LEN))})`;
}
// ---------- Filmmusik „Das Erwachen des Turms“ (eigenes Thema)
// Das Forgebound-Motiv: D – F – A | G – F – E | F – D – C | D  (Moll), am Höhepunkt in Dur
const MOTIF = [[0,1],[3,1],[7,1.5],[5,0.5],[3,1],[2,1],[3,1],[0,1],[-2,1],[0,3]];
function csScore(){
  if (!AC) return null;
  const bus = AC.createGain(); bus.gain.value = settings.music === false ? 0.35 : 0.95*(settings.mv ?? 1); bus.connect(master); const t0 = AC.currentTime + 0.05, N = [];
  const Hz = m => 440*Math.pow(2, (m - 69)/12), rev = n => { if (musBus && musBus.reverb) n.connect(musBus.reverb); };
  const env = (g, at, a, dur, vol, rel = 0.5) => { g.gain.setValueAtTime(0.0001, t0 + at); g.gain.linearRampToValueAtTime(vol, t0 + at + a); g.gain.setValueAtTime(vol, t0 + at + Math.max(a, dur)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + Math.max(a, dur) + rel); };
  const voice = (type, f, at, dur, vol, a, flt, det = 0, glide) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0 + at); if (glide) o.frequency.exponentialRampToValueAtTime(glide, t0 + at + dur); o.detune.value = det; let n = o; if (flt){ const lp = AC.createBiquadFilter(); lp.type = flt[2] || 'lowpass'; lp.Q.value = flt[3] || 0.7; lp.frequency.setValueAtTime(flt[0], t0 + at); if (flt[1]) lp.frequency.exponentialRampToValueAtTime(flt[1], t0 + at + dur); o.connect(lp); n = lp; } env(g, at, a, dur, vol); n.connect(g); g.connect(bus); rev(g); o.start(t0 + at); o.stop(t0 + at + dur + 1); N.push(o); };
  const horn = (m, at, dur, vol) => { for (const d of [-7, 6]) voice('sawtooth', Hz(m), at, dur, vol*0.5, 0.12, [900, 1800], d); voice('triangle', Hz(m - 12), at, dur, vol*0.3, 0.15); };
  const choir = (m, at, dur, vol) => { for (const [d, f] of [[-8, 720], [8, 1150]]) voice('sawtooth', Hz(m), at, dur, vol, 0.7, [f, 0, 'bandpass', 3.5], d); };
  const pluck = (m, at, vol) => { const o = AC.createOscillator(), g = AC.createGain(), lp = AC.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = Hz(m); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t0 + at); lp.frequency.exponentialRampToValueAtTime(300, t0 + at + 0.18); g.gain.setValueAtTime(0.0001, t0 + at); g.gain.linearRampToValueAtTime(vol, t0 + at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.22); o.connect(lp); lp.connect(g); g.connect(bus); o.start(t0 + at); o.stop(t0 + at + 0.3); N.push(o); };
  const bell = (m, at, vol) => { voice('sine', Hz(m), at, 0.05, vol, 0.004); voice('sine', Hz(m)*2.76, at, 0.02, vol*0.25, 0.004); };
  const drum = (at, v, f = 62) => { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(f*1.8, t0 + at); o.frequency.exponentialRampToValueAtTime(f*0.6, t0 + at + 0.35); g.gain.setValueAtTime(0.0001, t0 + at); g.gain.linearRampToValueAtTime(v, t0 + at + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.7); o.connect(g); g.connect(bus); rev(g); o.start(t0 + at); o.stop(t0 + at + 0.8); N.push(o); };
  const noise = (at, dur, vol, f0, f1, type = 'bandpass', swellIn = true) => { const src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true; const bp = AC.createBiquadFilter(); bp.type = type; bp.Q.value = 0.8; bp.frequency.setValueAtTime(f0, t0 + at); bp.frequency.exponentialRampToValueAtTime(f1, t0 + at + dur); const g = AC.createGain(); g.gain.setValueAtTime(swellIn ? 0.0001 : vol, t0 + at); if (swellIn) g.gain.exponentialRampToValueAtTime(vol, t0 + at + dur); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur + (swellIn ? 0.4 : 0.01) + 1.5); src.connect(bp); bp.connect(g); g.connect(bus); src.start(t0 + at); src.stop(t0 + at + dur + 2); N.push(src); };
  const motif = (base, at, beat, fn, major) => { let tt = at; for (const [d, l] of MOTIF){ const dd = major && (d === 3 || d === -2) ? d + 1 : d; fn(base + dd, tt, l*beat*0.95); tt += l*beat; } return tt; };
  // I. Erwachen (0–5 s): tiefer Liegeton, ferne Glocken spielen das Motiv langsam
  voice('sawtooth', Hz(26), 0, 10, 0.08, 2.5, [150]); voice('sine', Hz(38), 0.4, 9.6, 0.06, 3);
  motif(74, 0.6, 0.45, (m, at) => bell(m, at, 0.05));
  // II. Das Siegel (3–9 s): Streicher-Ostinato in Achteln, Chor in Moll, Herzschlag
  for (let at = 3, k = 0; at < 9.15; at += 0.25, k++) pluck([50, 57, 62, 57, 53, 57, 62, 65][k % 8], at, 0.025 + (at - 3)*0.006);
  choir(62, 3.5, 5.6, 0.018); choir(65, 3.5, 5.6, 0.014); choir(69, 5, 4.1, 0.012);
  for (let at = 3, iv = 1.0; at < 9.2; at += iv, iv = Math.max(0.4, iv*0.86)) drum(at, 0.3 + (at - 3)*0.05);
  // III. Bruch (9.2 s): Schlag, Chor-Aufschrei, Becken
  drum(9.2, 0.95, 42); choir(74, 9.2, 1.3, 0.04); choir(77, 9.2, 1.3, 0.03); noise(9.2, 0.01, 0.2, 6000, 9000, 'highpass', false);
  // IV. Aufstieg (10.6–20.5 s): Hörner spielen das Motiv in Sequenz, jedes Mal höher; Ostinato in Sechzehnteln; Riser
  let tt = 10.6; for (const [b, beat] of [[50, 0.32], [53, 0.28], [57, 0.26]]) tt = motif(b, tt, beat, (m, at, d) => horn(m, at, d, 0.05 + (b - 50)*0.004));
  for (let at = 10.6, k = 0; at < 20.4; at += 0.125, k++){ const lift = Math.floor((at - 10.6)/3.3)*5; pluck([38, 45, 50, 45][k % 4] + lift + 12, at, 0.02 + (at - 10.6)*0.003); }
  for (const [m, v] of [[38, 0.04], [50, 0.035], [57, 0.03]]) voice('sawtooth', Hz(m), 10.6, 9.9, v, 1.5, [500, 4500], 0, Hz(m + 12));
  for (let at = 10.6, iv = 0.6; at < 20.35; at += iv, iv = Math.max(0.12, iv*0.92)) drum(at, 0.28 + (at - 10.6)*0.045, 56);
  noise(14, 6.4, 0.22, 400, 7000);
  // V. Höhepunkt (20.5 s): das Motiv in Dur, volle Hörner + Chor, großer Schlag
  drum(20.5, 1, 38); noise(20.5, 0.01, 0.25, 5000, 9000, 'highpass', false);
  motif(62, 20.55, 0.36, (m, at, d) => { horn(m, at, d, 0.07); choir(m + 12, at, d, 0.012); }, true);
  for (const m of [38, 50, 57, 62, 66, 69]) voice('sawtooth', Hz(m), 20.5, 5.4, 0.026, 0.3, [2200, 900]);
  // VI. Ausklang: Harfe in D-Dur
  for (let k=0;k<8;k++) bell([62, 66, 69, 74, 78, 81, 86, 90][k], 24.4 + k*0.11, 0.03);
  return {bus, nodes:N};
}
function csSub(s){ const el = $('csSub'); if (el.dataset.s !== s){ el.dataset.s = s; el.textContent = s; el.style.opacity = s ? 1 : 0; } }
// ---------- Start / Ende
function playRiseCutscene(cave){
  if (CUT.on || mode !== 'over') return;
  cave = cave || CAVES.reduce((b, c) => Math.hypot(c.x-player.pos.x, c.z-player.pos.z) < Math.hypot(b.x-player.pos.x, b.z-player.pos.z) ? c : b, CAVES[0]);
  closeOverlay(); audioInit();
  CUT.saved = {pos:player.pos.clone(), far:camera.far, fn:scene.fog.near, ff:scene.fog.far, music:musicMode};
  const away = Math.hypot(cave.x - player.pos.x, cave.z - player.pos.z) > 60;
  if (away){ player.pos.set(cave.x + 30, 0, cave.z + 30); camSnap = true; }
  streamChunks(99);
  const S = buildRiseScene(cave);
  S.c0 = camera.position.clone(); S.l0 = new THREE.Vector3(player.pos.x, player.pos.y + 1, player.pos.z); S.a0 = Math.atan2(camera.position.z - cave.z, camera.position.x - cave.x);
  if (away){ S.c0.set(player.pos.x + 14, terrH(player.pos.x, player.pos.z) + 14, player.pos.z + 14); }
  camera.far = 2000; camera.updateProjectionMatrix(); scene.fog.near = 120; scene.fog.far = 700;
  { // Fernsicht nur dort, wo keine echten Geländestücke geladen sind (sonst würde sie durchscheinen)
    const fw = getFarWorld(), p = fw.geometry.attributes.position, base = fw.geometry.userData.baseY;
    for (let i=0;i<p.count;i++){ const ci = Math.floor((p.getX(i) + HALF)/CH), cj = Math.floor((p.getZ(i) + HALF)/CH); p.setY(i, chunks.has(ci*1000 + cj) ? base[i] - 60 : base[i]); }
    p.needsUpdate = true; fw.visible = true; getFarRing().visible = true; }
  CUT.scene = S; CUT.t = 0; CUT.on = true; overlay = 'cut'; csEl().style.display = 'block'; document.body.classList.add('cutting');
  $('cut').style.background = 'rgba(0,0,0,0)'; $('csTitle').style.opacity = 0; $('csFlash').style.opacity = 0; csSub('');
  if (AC && musBus){ musicHold = true; musicHoldMode = musicMode; pendingTheme = null; musBus.gain.cancelScheduledValues(AC.currentTime); musBus.gain.setTargetAtTime(0.0001, AC.currentTime, 0.25); }
  CUT.score = csScore();
}
function updateCutscene(dt){
  if (!CUT.on) return;
  CUT.t += dt; const S = CUT.scene;
  if (S.update) S.update(S, CUT.t, dt); else updateRise(S, CUT.t, dt);
  if (S.mem) memOverlay(S, CUT.t);
  if (CUT.t >= (S.len || RISE_LEN)) csEnd();
}
function csSkip(){ if (CUT.on) csEnd(); }
function csEnd(){
  const S = CUT.scene; CUT.on = false; rumbleStop();
  // Prototyp: alles zurück an seinen Platz (später bleibt hier ein Krater)
  for (const [o, p, sc] of (S.moved || [])){ world.add(o); o.position.copy(p); o.scale.copy(sc); }
  for (const o of S.objs) scene.remove(o);
  if (S.cleanup) S.cleanup();
  if (farWorld) farWorld.visible = false; if (farRing) farRing.visible = false;
  if (CUT.score){ const sc = CUT.score; sc.bus.gain.setTargetAtTime(0.0001, AC.currentTime, 0.25); setTimeout(() => { for (const n of sc.nodes) try { n.stop(); } catch (e){} sc.bus.disconnect(); }, 1500); CUT.score = null; }
  if (musBus && AC){ musicHold = false; const back = musicHoldMode || CUT.saved.music || 'over'; theme = null; musicMode = null; setTimeout(() => playMusic(back), 900); }   // Musik beginnt nach der Szene neu
  player.pos.copy(CUT.saved.pos); camera.far = CUT.saved.far; camera.updateProjectionMatrix(); scene.fog.near = CUT.saved.fn; scene.fog.far = CUT.saved.ff; camSnap = true;
  $('cut').style.display = 'none'; document.body.classList.remove('cutting'); overlay = null;
  if (S.after) setTimeout(S.after, 50);

}
document.addEventListener('keydown', e => { if (CUT.on && (e.code === 'Space' || e.code === 'Escape' || e.code === 'Enter')){ e.preventDefault(); e.stopImmediatePropagation(); csSkip(); } }, true);

// ============================================================ Intro: Der Fall der Himmelsstadt (nur beim ersten neuen Spiel)
// Die Himmelsstadt ist ein Archipel aus riesigen schwebenden Inseln, verbunden durch Brücken. Jede Insel liegt über einem heutigen Dungeon.
const INTRO_LEN = 79, CITY_Y = 1300;
const GODS = [ // Aussehen der elf Götter (+ der vergessene zwölfte)
  {n:'Orm', sex:'m', top:'#8a7a6a', bottom:'#5a4a3a', hairC:'#8a8a90', beard:'voll', cls:'priester', skin:'#c68a5a', pose:'arms'},
  {n:'Sylvara', sex:'w', top:'#5a9a4a', bottom:'#3a6a2a', hairC:'#3a5a2a', hair:'lang', cls:'magier', pose:'chin'},
  {n:'Kaar', sex:'m', top:'#c84a2a', bottom:'#5a2a1a', hairC:'#b03a1a', hair:'wild', beard:'kinn', cls:'krieger', pose:'fist'},
  {n:'Brontes', sex:'m', top:'#8a6a4a', bottom:'#4a3a2a', hairC:'#1a1412', hair:'glatze', beard:'voll', build:'kraeftig', size:'gross', pose:'arms'},
  {n:'Isra', sex:'w', top:'#9ad8ff', bottom:'#5a8ab0', hairC:'#f0f0f0', hair:'zopf', cls:'priester', skin:'#fbe0c8', pose:'still'},
  {n:'Velun', sex:'m', top:'#a0a0c0', bottom:'#6a6a8a', hairC:'#e8d8a8', hair:'lang', cls:'magier', pose:'chin'},
  {n:'Gorrath', sex:'m', top:'#a83a2a', bottom:'#3a2a2a', hairC:'#3a2416', hair:'kurz', beard:'voll', build:'kraeftig', cls:'krieger', pose:'fist'},
  {n:'Lumen', sex:'w', top:'#fff6e0', bottom:'#e8d8a8', hairC:'#d8a850', hair:'knoten', cls:'priester', pose:'still'},
  {n:'Asterion', sex:'m', top:'#3a4a9a', bottom:'#2a2a5a', hairC:'#f0f0f0', beard:'kinn', cls:'magier', pose:'arms'},
  {n:'Nyx', sex:'w', top:'#3a2a5a', bottom:'#1a1a2a', hairC:'#1a1412', hair:'lang', cls:'schurke', skin:'#e0a878', pose:'chin'},
  {n:'Vaelor', sex:'m', top:'#d8b048', bottom:'#8a6a2a', hairC:'#d8a850', hair:'seite', beard:'voll', cls:'priester', size:'gross', pose:'still', king:true},
  {n:'Der Vergessene', sex:'m', top:'#f4f0e8', bottom:'#d8d0c0', hairC:'#e8d8a8', hair:'kurz', cls:'priester', pose:'still'},
];
function makeGod(def){
  const L = Object.assign({}, LOOK_DEFAULT, {hair:'kurz', beard:'kein', build:'normal', size:'mittel', ears:'rund', eyes:'#d8b048', skin:'#f2c79e'}, def);
  const p = makeCharacter(L, {}); const g = new THREE.Group(); g.add(p.root);
  p.legs.forEach(l => l.rotation.x = Math.PI/2); p.knees.forEach(k => k.rotation.x = -Math.PI/2); p.settle(40); p.root.position.y = 0.46 - p.hipY*p.root.scale.y + 0.06;   // sitzen
  const [aL, aR] = p.arms;
  if (def.pose === 'arms'){ aL.rotation.set(1.2, 0, -0.5); aR.rotation.set(1.2, 0, 0.5); }
  else if (def.pose === 'chin'){ aR.rotation.set(2.4, 0, 0.3); aL.rotation.set(0.9, 0, -0.2); }
  else if (def.pose === 'fist'){ aL.rotation.set(1.4, 0, 0); aR.rotation.set(1.0, 0, 0.1); }
  else { aL.rotation.set(0.8, 0, -0.1); aR.rotation.set(0.8, 0, 0.1); }
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(def.king ? 0.3 : 0.27, 0.27, def.king ? 0.22 : 0.08, 10, 1, true), new THREE.MeshLambertMaterial({color:0xe8c050, side:THREE.DoubleSide})); crown.position.y = 1.72; p.root.add(crown);
  if (def.king) for (let k=0;k<6;k++){ const sp = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 4), crown.material); sp.position.set(Math.cos(k*1.05)*0.29, 1.85, Math.sin(k*1.05)*0.29); p.root.add(sp); }
  g.scale.setScalar(3.2); g.userData.parts = p;
  return g;
}
// ---------- gemeinsame Bauteile (einmal erzeugt)
let IG = null;
function introGeos(){
  if (IG) return IG;
  const prism = new THREE.BufferGeometry(), P = [[-.5,0,-.5],[-.5,0,.5],[-.5,1,0],[.5,0,-.5],[.5,0,.5],[.5,1,0]], v = [];
  for (const f of [[0,1,2],[3,5,4],[0,3,4],[0,4,1],[1,4,5],[1,5,2],[2,5,3],[2,3,0]]) for (const i of f) v.push(...P[i]);
  prism.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); prism.computeVertexNormals();
  const arch = new THREE.TorusGeometry(1, 0.08, 4, 14, Math.PI); arch.rotateX(Math.PI);
  // Wasserfall-Textur: helle Streifen, nach unten gekachelt
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const x = cv.getContext('2d');
  x.fillStyle = 'rgba(190,225,250,0.75)'; x.fillRect(0, 0, 64, 256);
  for (let i=0;i<70;i++){ x.fillStyle = `rgba(255,255,255,${0.25 + Math.random()*0.6})`; x.fillRect(Math.random()*64, Math.random()*256, 1 + Math.random()*3, 20 + Math.random()*70); }
  const wfTex = new THREE.CanvasTexture(cv); wfTex.wrapS = wfTex.wrapT = THREE.RepeatWrapping; wfTex.repeat.set(2, 3);
  IG = {box:new THREE.BoxGeometry(1, 1, 1), col:new THREE.CylinderGeometry(0.5, 0.5, 1, 8), cyl:new THREE.CylinderGeometry(0.5, 0.5, 1, 18), dome:new THREE.SphereGeometry(1, 14, 7, 0, Math.PI*2, 0, Math.PI/2), sph:new THREE.SphereGeometry(1, 12, 8),
    cone:new THREE.ConeGeometry(0.5, 1, 8), pyr:new THREE.ConeGeometry(0.5, 1, 4), rock:new THREE.ConeGeometry(0.5, 1, 6), plat:new THREE.CylinderGeometry(0.45, 0.5, 1, 7), tree:new THREE.IcosahedronGeometry(1, 0), cyp:new THREE.ConeGeometry(0.5, 1, 6),
    puff:new THREE.IcosahedronGeometry(1, 1), chunk:new THREE.DodecahedronGeometry(1, 0), prism, arch, wfTex};
  return IG;
}
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
// Instanzen sammeln und am Ende als InstancedMesh je Bauteil+Material anlegen
function instancer(parent){
  const map = new Map(), d = new THREE.Object3D();
  const add = (geo, mat, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) => { const key = geo.uuid + mat.uuid; let a = map.get(key); if (!a){ a = {geo, mat, m:[]}; map.set(key, a); } d.position.set(x, y, z); d.rotation.set(rx, ry, rz); d.scale.set(sx, sy, sz); d.updateMatrix(); a.m.push(d.matrix.clone()); };
  add.done = () => { for (const a of map.values()){ const im = new THREE.InstancedMesh(a.geo, a.mat, a.m.length); a.m.forEach((mx, i) => im.setMatrixAt(i, mx)); im.frustumCulled = false; parent.add(im); } map.clear(); };
  return add;
}
// Schwebende Insel: Graskante oben, zerklüfteter Fels nach unten bis zur Spitze. cuts = Bruchkanten (Segmentnummern) → mehrere Stücke
function islandGeo(r, depth, rnd, cuts){
  const NS = 24, L = 7, raw = [];
  for (let s=0;s<NS;s++) raw.push(0.8 + 0.32*rnd());
  const rim = raw.map((v, s) => r*(raw[(s + NS - 1) % NS] + 2*v + raw[(s + 1) % NS])/4);
  const V = [], AX = [];
  for (let k=0;k<=L;k++){
    let y, sc, jit;
    if (k === 0){ y = 0; sc = 1; jit = 0; } else if (k === 1){ y = -6; sc = 1; jit = 0.03; } else if (k === 2){ y = -16; sc = 0.96; jit = 0.05; }
    else { const f = (k - 2)/(L - 1); y = -16 - (depth - 16)*Math.pow(f, 1.1); sc = 0.9*Math.pow(1 - f, 1.25) + 0.07; jit = 0.2; }
    const row = [];
    for (let s=0;s<NS;s++){ const a = (s + (k > 1 ? (rnd() - 0.5)*0.5 : 0))/NS*Math.PI*2, rr = rim[s]*sc*(1 + (rnd() - 0.5)*jit); row.push([Math.cos(a)*rr, y + (k > 2 ? (rnd() - 0.5)*depth*0.07 : 0), Math.sin(a)*rr]); }
    V.push(row); AX.push([0, y, 0]);
  }
  const T = [(rnd() - 0.5)*r*0.15, -depth*1.06, (rnd() - 0.5)*r*0.15];
  const band = k => k === 0 ? 0x5a9440 : k === 1 ? 0x8a6a48 : new THREE.Color(0xc8bea8).lerp(new THREE.Color(0x5c6482), (k - 1)/(L - 1)).getHex();
  const secs = cuts.length ? cuts.map((c, i) => [c, i === cuts.length - 1 ? cuts[0] + NS : cuts[i + 1]]) : [[0, NS]];
  const geos = secs.map(([s0, s1]) => {
    const pos = [], col = [], c = new THREE.Color();
    const tri = (a, b, d, hex, vr = 0.05) => { c.setHex(hex); c.offsetHSL(0, 0, (rnd() - 0.5)*vr); pos.push(...a, ...b, ...d); for (let q=0;q<3;q++) col.push(c.r, c.g, c.b); };
    for (let si = s0; si < s1; si++){
      const s = si % NS, s2 = (si + 1) % NS;
      tri([0, 0, 0], V[0][s2], V[0][s], 0x67a24a, 0.06);
      for (let k=0;k<L;k++){ const h = band(k) + 0; tri(V[k][s], V[k][s2], V[k + 1][s2], h, k > 1 ? 0.09 : 0.04); tri(V[k][s], V[k + 1][s2], V[k + 1][s], h, k > 1 ? 0.09 : 0.04); }
      tri(V[L][s], V[L][s2], T, 0x56607c);
    }
    if (cuts.length) for (const b of [s0 % NS, s1 % NS]){   // Bruchflächen
      for (let k=0;k<L;k++){ tri(AX[k], AX[k + 1], V[k + 1][b], 0x6a5a4c, 0.08); tri(AX[k], V[k + 1][b], V[k][b], 0x6a5a4c, 0.08); }
      tri(AX[L], T, V[L][b], 0x5a4c40);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); g.userData.own = true;
    return {g, mid:((s0 + s1)/2)/NS*Math.PI*2};
  });
  const rimAt = a => { const f = (((a/(Math.PI*2))*NS) % NS + NS) % NS, i = Math.floor(f), u = f - i; return rim[i]*(1 - u) + rim[(i + 1) % NS]*u; };
  const sectorAt = a => { const seg = Math.floor((((a/(Math.PI*2))*NS) % NS + NS) % NS); const i = secs.findIndex(([s0, s1]) => ((seg - s0 + NS) % NS) < s1 - s0); return Math.max(0, i); };
  return {geos, rimAt, sectorAt};
}
// ---------- Weltrand: die Landschaft geht über den Kartenrand hinaus weiter (Hügel, Wälder, Gebirge, Seen) und verliert sich im Dunst
let farRing = null;
function getFarRing(){
  if (farRing) return farRing;
  const E = HALF*4, N = 170, g = new THREE.PlaneGeometry(E*2, E*2, N, N); g.rotateX(-Math.PI/2);
  const p = g.attributes.position, col = new Float32Array(p.count*3), c = new THREE.Color(), cl = v => Math.max(-HALF + 1, Math.min(HALF - 1, v));
  for (let i=0;i<p.count;i++){
    const x = p.getX(i), z = p.getZ(i), out = Math.max(Math.abs(x), Math.abs(z)) - HALF, h0 = terrH(cl(x), cl(z));
    let h = h0 - 30; c.setHex(0x5f9a44);
    if (out <= 0){   // Randstreifen: liegt knapp über der groben Welt und hat dieselben Farben → keine Kante sichtbar
      const cx = cl(x), cz = cl(z), f = HALF - Math.max(Math.abs(cx), Math.abs(cz)) < 75 ? 0 : forest(cx, cz)[0]; h = h0 + 0.8;
      if (inLake(cx, cz)) c.setHex(0x3f7fb8); else if (h0 > 46) c.setHex(0xeef2f6); else if (h0 > 24) c.setHex(0x8a8a88); else if (h0 > 12) c.setHex(0x7a7058); else if (f === 2) c.setHex(0x8a8a88); else if (f === 1) c.setHex(0x2f5a2a); else c.setHex(0x5f9a44);
    } else if (out > 0){
      const n = vnoise(x, z, 2600)*0.5 + vnoise(x + 91, z - 37, 900)*0.3 + vnoise(x - 13, z + 71, 300)*0.2, ridge = 1 - Math.abs(2*vnoise(x + 500, z - 300, 1500) - 1);
      let hn = 6 + n*50 + Math.pow(ridge, 3)*70*Math.max(0, n - 0.35)*2.2, b = Math.min(1, Math.max(0, out)/800);
      const water = n < 0.33 && b > 0.6; if (water) hn = -3;
      h = h0*(1 - b) + hn*b;
      if (water) c.setHex(0x3f7fb8); else if (h > 300) c.setHex(0xeef2f6); else if (h > 150) c.setHex(0x8a8a88); else if (vnoise(x, z, 420) > 0.56) c.setHex(0x2f5a2a); else if (h > 60) c.setHex(0x7a8a50); else c.setHex(0x5f9a44);
    }
    p.setY(i, h - 1.5); c.offsetHSL(0, 0, (Math.random() - 0.5)*0.04); col[i*3] = c.r; col[i*3 + 1] = c.g; col[i*3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  { const idx = g.index.array, keep = [], outOf = i => Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))) - HALF;   // Innenteil herausschneiden: nur ein schmaler Streifen überlappt die grobe Welt
    for (let k=0;k<idx.length;k+=3){ if (outOf(idx[k]) < -260 && outOf(idx[k+1]) < -260 && outOf(idx[k+2]) < -260) continue; keep.push(idx[k], idx[k+1], idx[k+2]); } g.setIndex(keep); }
  g.computeVertexNormals();
  farRing = new THREE.Mesh(g, new THREE.MeshLambertMaterial({vertexColors:true, flatShading:true})); farRing.visible = false; scene.add(farRing);
  return farRing;
}
function buildIntroScene(){
  const G = introGeos(), rnd = seeded(4711);
  const C = new THREE.Vector3(0, CITY_Y, 0); let R = 0; for (const c of CAVES) R = Math.max(R, Math.hypot(c.x, c.z)); R += 420;
  const S = {C, R, len:INTRO_LEN, objs:[], sky:new THREE.Color(0x9ec8ef), fog:[3200, 11500]};
  const lam = (color, o = {}) => new THREE.MeshLambertMaterial(Object.assign({color, flatShading:true}, o));
  const M = {porc:lam(0xf4f0e8), marble:lam(0xe2dccf), gold:lam(0xdcb44c), green:lam(0x7fb8a0), stone:lam(0xa49c8c), snow:lam(0xf4f6fa), leaf:lam(0x4f8a3a), cyp:lam(0x2f5a2a), trunk:lam(0x6a4a30), water:lam(0x6ab0e0),
    rock:new THREE.MeshLambertMaterial({vertexColors:true, flatShading:true, side:THREE.DoubleSide}), lamp:new THREE.MeshBasicMaterial({color:0xffe9a8}), mist:new THREE.MeshLambertMaterial({color:0xffffff, transparent:true, opacity:0.75, emissive:0x404048}),
    fall:new THREE.MeshBasicMaterial({map:G.wfTex, transparent:true, opacity:0.9, depthWrite:false, side:THREE.DoubleSide})};
  S.mats = [M.porc, M.marble, M.rock, M.stone]; S.matBase = S.mats.map(m => m.color.clone());
  // ---------- Inseln: eine je Dungeon + die Mitte mit dem Göttersaal
  const nodes = [{x:0, z:0, cv:null}].concat(CAVES.map(cv => ({x:cv.x, z:cv.z, cv})));
  for (const n of nodes){ let nn = 1e9; for (const m of nodes) if (m !== n) nn = Math.min(nn, Math.hypot(m.x - n.x, m.z - n.z)); n.r = n.cv ? Math.max(170, Math.min(480, nn*0.36)) : Math.max(240, Math.min(300, nn*0.36)); }
  S.isl = [];
  const makeIsland = (n, idx) => {
    const grp = new THREE.Group(); grp.position.set(n.x, CITY_Y, n.z); scene.add(grp); S.objs.push(grp);
    const depth = n.cv ? n.r*(0.75 + 0.35*rnd()) : 230, nC = n.cv ? (n.r > 300 ? 3 : 2) : 4, cuts = [];
    let c0 = Math.floor(rnd()*24); for (let i=0;i<nC;i++) cuts.push((c0 + Math.round(i*24/nC + (rnd() - 0.5)*2)) % 24); cuts.sort((a, b) => a - b);
    const ig = islandGeo(n.r, depth, rnd, cuts);
    const shards = ig.geos.map(({g, mid}) => { const sg = new THREE.Group(); grp.add(sg); sg.add(new THREE.Mesh(g, M.rock)); return {g:sg, mid, I:instancer(sg)}; });
    const isl = {n, grp, r:n.r, depth, rimAt:ig.rimAt, sectorAt:ig.sectorAt, shards, idx, chunks:[], tilt:[(rnd() - 0.5)*0.24, (rnd() - 0.5)*0.24]};
    // hängende Felsspitzen unter der Insel
    for (let k=0;k<7;k++){ const a = rnd()*Math.PI*2, d = n.r*(0.25 + rnd()*0.4), len = depth*(0.3 + rnd()*0.4), x = Math.cos(a)*d, z = Math.sin(a)*d; shards[ig.sectorAt(a)].I(G.rock, M.stone, x, -20 - depth*0.25 - len/2, z, n.r*0.12, len, n.r*0.12, rnd()*3, Math.PI); }
    // Felsbrocken am Rand, die beim Zerbröckeln zuerst abbrechen
    for (let k=0;k<9;k++){ const a = rnd()*Math.PI*2, rr = ig.rimAt(a)*0.92, s = 14 + rnd()*26, m = new THREE.Mesh(G.chunk, M.stone); m.position.set(Math.cos(a)*rr, -10 - rnd()*30, Math.sin(a)*rr); m.scale.set(s, s*0.8, s); m.rotation.set(rnd()*3, rnd()*3, 0); grp.add(m); isl.chunks.push({m, base:m.position.clone(), rot:m.rotation.clone(), dir:[Math.cos(a), Math.sin(a)], at:0.4 + rnd()*6.5, spin:(rnd() - 0.5)*3}); }
    S.isl.push(isl); return isl;
  };
  nodes.forEach((n, i) => makeIsland(n, i));
  // ---------- Bauwerke
  const furnish = isl => {
    const r = isl.r, at = (x, z) => isl.shards[isl.sectorAt(Math.atan2(z, x))].I, occ = [];
    const inside = (x, z, pad) => Math.hypot(x, z) + pad < isl.rimAt(Math.atan2(z, x))*0.84;
    const free = (x, z, rad) => inside(x, z, rad) && occ.every(o => Math.hypot(o[0] - x, o[1] - z) > o[2] + rad + 5);
    const dm = () => rnd() < 0.7 ? M.gold : M.green;
    const K = {
      temple(x, y0, z, w, d, h, ry){ const I = at(x, z), c = Math.cos(ry), s = Math.sin(ry), o = (dx, dz) => [x + dx*c + dz*s, z - dx*s + dz*c];
        for (let k=0;k<3;k++) I(G.box, M.marble, x, y0 + 0.8 + k*1.6, z, w + 6 - k*3, 1.6, d + 6 - k*3, ry);
        const yb = y0 + 4.8, nx = Math.max(4, Math.round(w/6.5)), nz = Math.max(3, Math.round(d/6.5));
        for (let i=0;i<nx;i++) for (const sd of [-1, 1]){ const [px, pz] = o(-w/2 + 1.5 + i*(w - 3)/(nx - 1), sd*(d/2 - 1.5)); I(G.col, M.porc, px, yb + h/2, pz, 2.2, h, 2.2); }
        for (let j=1;j<nz-1;j++) for (const sd of [-1, 1]){ const [px, pz] = o(sd*(w/2 - 1.5), -d/2 + 1.5 + j*(d - 3)/(nz - 1)); I(G.col, M.porc, px, yb + h/2, pz, 2.2, h, 2.2); }
        I(G.box, M.porc, x, yb + h*0.45, z, w*0.62, h*0.9, d*0.55, ry);
        I(G.box, M.porc, x, yb + h + 1.4, z, w + 1, 2.8, d + 1, ry); I(G.box, M.gold, x, yb + h + 3, z, w + 1.4, 0.6, d + 1.4, ry);
        const rh = Math.max(4, d*0.2); I(G.prism, M.porc, x, yb + h + 3.3, z, w + 2, rh, d + 2, ry);
        for (const sd of [-1, 1]){ const [px, pz] = o(sd*(w/2 + 1), 0); I(G.cone, M.gold, px, yb + h + 3.3 + rh + 1.2, pz, 2, 3, 2); } },
      rotunda(x, y0, z, rr, h, mat){ const I = at(x, z);
        I(G.cyl, M.marble, x, y0 + 1, z, rr*2 + 6, 2, rr*2 + 6); I(G.cyl, M.marble, x, y0 + 2.6, z, rr*2 + 3, 1.2, rr*2 + 3);
        const n = Math.max(8, Math.round(rr*1.1)), yb = y0 + 3.2;
        for (let k=0;k<n;k++){ const a = k/n*Math.PI*2; I(G.col, M.porc, x + Math.cos(a)*rr, yb + h/2, z + Math.sin(a)*rr, 1.8, h, 1.8); }
        I(G.cyl, M.porc, x, yb + h*0.45, z, rr*1.3, h*0.9, rr*1.3); I(G.cyl, M.porc, x, yb + h + 1.2, z, rr*2 + 2, 2.4, rr*2 + 2); I(G.cyl, M.gold, x, yb + h + 2.6, z, rr*2 + 2.4, 0.5, rr*2 + 2.4);
        I(G.dome, mat, x, yb + h + 2.6, z, rr*1.05, rr*0.85, rr*1.05); I(G.cone, M.gold, x, yb + h + 2.6 + rr*0.85 + 1.5, z, 1.6, 3.5, 1.6); },
      tower(x, y0, z, rr, h, mat){ const I = at(x, z);
        I(G.cyl, M.marble, x, y0 + 1.5, z, rr*2 + 6, 3, rr*2 + 6); I(G.cyl, M.porc, x, y0 + 3 + h/2, z, rr*2, h, rr*2);
        for (let k=1;k<=Math.floor(h/28);k++) I(G.cyl, M.gold, x, y0 + 3 + k*28 - 2, z, rr*2 + 0.8, 1, rr*2 + 0.8);
        const yt = y0 + 3 + h; I(G.cyl, M.marble, x, yt + 0.8, z, rr*2 + 5, 1.6, rr*2 + 5); I(G.cyl, M.porc, x, yt + 1.6 + rr*0.7, z, rr*1.5, rr*1.4, rr*1.5);
        I(G.sph, mat, x, yt + 1.6 + rr*1.4 + rr*0.55, z, rr*0.95, rr*1.2, rr*0.95); I(G.cone, M.gold, x, yt + 1.6 + rr*1.4 + rr*1.7 + 2, z, rr*0.5, rr*1.2 + 3, rr*0.5); },
      palace(x, y0, z, w, d, ry, mat){ const I = at(x, z), c = Math.cos(ry), s = Math.sin(ry), o = (dx, dz) => [x + dx*c + dz*s, z - dx*s + dz*c];
        I(G.box, M.marble, x, y0 + 2, z, w + 16, 4, d + 16, ry); I(G.box, M.marble, x, y0 + 5, z, w + 7, 2, d + 7, ry);
        const h = 16 + w*0.12, yb = y0 + 6; I(G.box, M.porc, x, yb + h/2, z, w, h, d, ry); I(G.box, M.gold, x, yb + h + 0.4, z, w + 1, 0.8, d + 1, ry);
        const n = Math.round(w/7); for (let i=0;i<n;i++){ const [px, pz] = o(-w/2 + 3 + i*(w - 6)/(n - 1), d/2 + 3.5); I(G.col, M.porc, px, yb + h*0.4, pz, 2, h*0.8, 2); }
        { const [px, pz] = o(0, d/2 + 3.5); I(G.box, M.porc, px, yb + h*0.8 + 1, pz, w - 2, 2, 7, ry); }
        const R0 = Math.min(w, d)*0.27; I(G.cyl, M.porc, x, yb + h + R0*0.4, z, R0*2, R0*0.8, R0*2); I(G.dome, mat, x, yb + h + R0*0.8, z, R0, R0*0.95, R0); I(G.cone, M.gold, x, yb + h + R0*1.75 + 2, z, 2, 5, 2);
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]){ const [px, pz] = o(sx*w/2, sz*d/2); K.tower(px, yb - 3, pz, 3.5, h + 14, mat); } },
      house(x, y0, z, w, d, h, ry){ const I = at(x, z), c = Math.cos(ry), s = Math.sin(ry);
        I(G.box, M.porc, x, y0 + h/2, z, w, h, d, ry); I(G.box, M.marble, x, y0 + h + 0.5, z, w + 1, 1, d + 1, ry);
        if (rnd() < 0.6){ const ox = w*0.2*c, oz = -w*0.2*s, h2 = h*0.6; I(G.box, M.porc, x + ox, y0 + h + 1 + h2/2, z + oz, w*0.5, h2, d*0.6, ry); I(G.box, M.marble, x + ox, y0 + h + 1.5 + h2, z + oz, w*0.5 + 1, 1, d*0.6 + 1, ry); }
        else if (rnd() < 0.5) I(G.dome, dm(), x, y0 + h + 1, z, Math.min(w, d)*0.3, Math.min(w, d)*0.3, Math.min(w, d)*0.3); },
      stoa(x, y0, z, len, ry){ const I = at(x, z), c = Math.cos(ry), s = Math.sin(ry), o = (dx, dz) => [x + dx*c + dz*s, z - dx*s + dz*c];
        I(G.box, M.marble, x, y0 + 0.8, z, len + 4, 1.6, 15, ry); const n = Math.max(4, Math.round(len/6));
        for (let i=0;i<n;i++) for (const sd of [-5, 5]){ const [px, pz] = o(-len/2 + 1 + i*(len - 2)/(n - 1), sd); I(G.col, M.porc, px, y0 + 7.6, pz, 1.8, 12, 1.8); }
        I(G.box, M.porc, x, y0 + 14.5, z, len + 2, 2, 14, ry); I(G.prism, M.porc, x, y0 + 15.5, z, len + 2, 3, 14, ry); },
      obelisk(x, y0, z){ const I = at(x, z); I(G.box, M.marble, x, y0 + 1.5, z, 6, 3, 6); I(G.box, M.porc, x, y0 + 17, z, 2.4, 28, 2.4); I(G.pyr, M.gold, x, y0 + 33, z, 3.4, 4, 3.4, Math.PI/4); },
      statue(x, y0, z){ const I = at(x, z); I(G.box, M.marble, x, y0 + 3, z, 5, 6, 5); I(G.col, M.gold, x, y0 + 9, z, 2.6, 6, 2.6); I(G.sph, M.gold, x, y0 + 13, z, 1.3, 1.3, 1.3); },
      tree(x, z, y0 = 0){ const I = at(x, z); if (rnd() < 0.5) I(G.cyp, M.cyp, x, y0 + 9, z, 3.4, 18 + rnd()*8, 3.4); else { I(G.col, M.trunk, x, y0 + 3, z, 1.3, 6, 1.3); const s = 6 + rnd()*3; I(G.tree, M.leaf, x, y0 + 7 + s*0.6, z, s, s*0.85, s, rnd()*3); } },
      tiles(x1, z1, x2, z2, w, mat = M.marble, y = 0.45){ const L = Math.hypot(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(L/12)), ry = Math.atan2(-(z2 - z1), x2 - x1);
        for (let i=0;i<n;i++){ const f = (i + 0.5)/n, x = x1 + (x2 - x1)*f, z = z1 + (z2 - z1)*f; at(x, z)(G.box, mat, x, y, z, L/n + 0.4, 0.9, w, ry); } },
      plaza(px, pz, pr, skip = 0){ for (let x = -pr; x <= pr; x += 13) for (let z = -pr; z <= pr; z += 13){ const d = Math.hypot(x, z); if (d > pr || d < skip) continue; at(px + x, pz + z)(G.box, (Math.round(x/13) + Math.round(z/13)) % 2 ? M.marble : M.porc, px + x, 0.5, pz + z, 13.2, 1, 13.2); } },
      mountain(x, z, rad, h){ const I = at(x, z); for (let k=0;k<4;k++){ const a = rnd()*Math.PI*2, d = k ? rad*(0.4 + rnd()*0.5) : 0, hh = h*(k ? 0.45 + rnd()*0.4 : 1), rr = rad*(k ? 0.6 + rnd()*0.3 : 1), mx = x + Math.cos(a)*d, mz = z + Math.sin(a)*d, ry = rnd()*3;
          I(G.rock, M.stone, mx, hh/2 - 2, mz, rr*2, hh, rr*2, ry); if (hh > 120) I(G.rock, M.snow, mx, hh*0.65 + hh*0.175 - 1.6, mz, rr*0.7 + 0.8, hh*0.35, rr*0.7 + 0.8, ry); } },
      waterfall(a, sh = null){ const rw = isl.rimAt(a), wx = Math.cos(a), wz = Math.sin(a), len = Math.min(isl.depth*1.1, 360), w = 14 + rnd()*10;
        const pond = [wx*rw*0.7, wz*rw*0.7]; at(...pond)(G.cyl, M.water, pond[0], 0.5, pond[1], 36, 1, 36); occ.push([pond[0], pond[1], 22]);
        K.tiles(pond[0], pond[1], wx*(rw + 1), wz*(rw + 1), 8, M.water, 0.6);
        const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len), M.fall); m.geometry.userData.own = true; m.position.set(wx*(rw + 2), -len/2 + 0.6, wz*(rw + 2)); m.rotation.y = Math.atan2(wx, wz);
        isl.shards[isl.sectorAt(a)].g.add(m); at(wx*rw, wz*rw)(G.puff, M.mist, wx*(rw + 4), -len, wz*(rw + 4), w*1.6, w, w*1.6); },
    };
    if (!isl.n.cv){   // ---------- Mitte: Göttersaal, umgeben von Türmen, Tempeln, Gärten
      K.plaza(0, 0, 128, 70);
      for (let k=0;k<4;k++){ const a = Math.PI/4 + k*Math.PI/2; K.tower(Math.cos(a)*165, 0, Math.sin(a)*165, 9, 120, M.gold); occ.push([Math.cos(a)*165, Math.sin(a)*165, 16]); }
      for (let k=0;k<4;k++){ const a = k*Math.PI/2, x = Math.cos(a)*185, z = Math.sin(a)*185; if (!inside(x, z, 20)) continue; K.temple(x, 0, z, 48, 28, 17, Math.atan2(z, -x)); K.tiles(Math.cos(a)*128, Math.sin(a)*128, x, z, 10); occ.push([x, z, 34]); }
      for (let k=0;k<8;k++){ const a = k/8*Math.PI*2 + Math.PI/8; K.obelisk(Math.cos(a)*112, 0, Math.sin(a)*112); }
      for (let k=0;k<16;k++){ const a = k/16*Math.PI*2 + 0.1; K.statue(Math.cos(a)*84, 0, Math.sin(a)*84); }
      K.waterfall(Math.PI*0.62); K.waterfall(Math.PI*1.71);
      for (let i=0;i<220;i++){ const a = rnd()*Math.PI*2, d = 135 + rnd()*120, x = Math.cos(a)*d, z = Math.sin(a)*d; if (free(x, z, 4)) K.tree(x, z); }
    } else {
      const px = (rnd() - 0.5)*r*0.2, pz = (rnd() - 0.5)*r*0.2, pr = r*0.22;
      K.plaza(px, pz, pr); occ.push([px, pz, pr]);
      const kind = isl.idx % 4;
      if (kind === 1) K.palace(px, 0, pz, 50 + r*0.05, 34 + r*0.03, rnd()*3, dm());
      else if (kind === 2){ K.temple(px, 0, pz, 56 + r*0.05, 32, 20, rnd()*3); for (const s of [-1, 1]) K.obelisk(px + s*pr*0.7, 0, pz); }
      else if (kind === 3){ K.rotunda(px, 0, pz, 18, 22, M.gold); for (let k=0;k<3;k++){ const a = k*2.1, d = pr*0.75; K.tower(px + Math.cos(a)*d, 0, pz + Math.sin(a)*d, 6, 60 + rnd()*40, dm()); } }
      else { K.tower(px, 0, pz, 10, 120 + rnd()*50, M.gold); for (let k=0;k<6;k++){ const a = k/6*Math.PI*2; K.statue(px + Math.cos(a)*pr*0.6, 0, pz + Math.sin(a)*pr*0.6); } }
      // Gebirge am Rand
      const am = rnd()*Math.PI*2;
      if (rnd() < 0.85){ const d = isl.rimAt(am)*0.55, rad = r*(0.13 + rnd()*0.06), mx = Math.cos(am)*d, mz = Math.sin(am)*d; K.mountain(mx, mz, rad, r*(0.3 + rnd()*0.35)); occ.push([mx, mz, rad*1.6]); }
      // Wasserfall
      if (rnd() < 0.9) K.waterfall(am + 0.7 + rnd()*0.6);
      // Terrasse mit Tempel und Treppe zum Platz
      if (rnd() < 0.75){ const ap = am + Math.PI + (rnd() - 0.5)*1.4, d = r*0.48, rad = r*0.12 + 12, x = Math.cos(ap)*d, z = Math.sin(ap)*d;
        if (free(x, z, rad)){ const h = 16 + rnd()*16, I = at(x, z); I(G.plat, M.stone, x, h/2, z, rad*2, h, rad*2, rnd()*3); I(G.plat, M.leaf, x, h + 0.3, z, rad*1.82, 0.6, rad*1.82);
          K.temple(x, h, z, rad*1.0, rad*0.62, 13, Math.atan2(-(pz - z), px - x)); occ.push([x, z, rad + 4]);
          const dx = px - x, dz = pz - z, dl = Math.hypot(dx, dz), ux = dx/dl, uz = dz/dl, ry = Math.atan2(-uz, ux), n = Math.ceil(h/2.4);
          for (let s=0;s<n;s++){ const sx = x + ux*(rad*0.9 + s*3), sz = z + uz*(rad*0.9 + s*3); at(sx, sz)(G.box, M.marble, sx, (h - s*2.4)/2, sz, 3.2, h - s*2.4, 14, ry); } } }
      // Weitere Gebäude rund um den Platz
      const want = Math.round(r/12); let placed = 0;
      for (let tr=0; tr<260 && placed<want; tr++){
        const a = rnd()*Math.PI*2, d = Math.sqrt(rnd())*r*0.8, x = px + Math.cos(a)*d, z = pz + Math.sin(a)*d, q = rnd(), face = Math.atan2(-(pz - z), px - x);
        let rad, f;
        if (q < 0.34){ const w = 14 + rnd()*14, dd = 12 + rnd()*10, h = 9 + rnd()*12; rad = Math.hypot(w, dd)/2 + 2; f = () => K.house(x, 0, z, w, dd, h, face); }
        else if (q < 0.54){ const w = 26 + rnd()*18, dd = 16 + rnd()*10, h = 12 + rnd()*6; rad = Math.hypot(w + 6, dd + 6)/2; f = () => { K.temple(x, 0, z, w, dd, h, face); K.tiles(px, pz, x, z, 7); }; }
        else if (q < 0.66){ const rr = 7 + rnd()*5, h = 12 + rnd()*6; rad = rr + 5; f = () => { K.rotunda(x, 0, z, rr, h, dm()); K.tiles(px, pz, x, z, 6); }; }
        else if (q < 0.82){ const rr = 5 + rnd()*3, h = 40 + rnd()*70; rad = rr + 4; f = () => K.tower(x, 0, z, rr, h, dm()); }
        else if (q < 0.92){ const len = 30 + rnd()*30; rad = len/2 + 5; f = () => K.stoa(x, 0, z, len, face + Math.PI/2); }
        else { rad = 4; f = () => rnd() < 0.5 ? K.obelisk(x, 0, z) : K.statue(x, 0, z); }
        if (!free(x, z, rad)) continue; f(); occ.push([x, z, rad]); placed++;
      }
      // Bäume in Gruppen
      for (let g = 0; g < Math.round(r/22); g++){ const a = rnd()*Math.PI*2, d = Math.sqrt(rnd())*r*0.8, cx = Math.cos(a)*d, cz = Math.sin(a)*d;
        for (let k=0;k<6;k++){ const x = cx + (rnd() - 0.5)*36, z = cz + (rnd() - 0.5)*36; if (free(x, z, 4)) K.tree(x, z); } }
      // Laternen um den Platz
      for (let k=0;k<8;k++){ const a = k/8*Math.PI*2, x = px + Math.cos(a)*(pr + 4), z = pz + Math.sin(a)*(pr + 4); if (!inside(x, z, 2)) continue; at(x, z)(G.col, M.gold, x, 4, z, 0.8, 8, 0.8); at(x, z)(G.sph, M.lamp, x, 8.6, z, 1.2, 1.2, 1.2); }
    }
    // kleine Trabanten-Inseln rundherum
    const nSat = isl.n.cv ? 2 + Math.floor(rnd()*2) : 3;
    for (let k=0;k<nSat;k++){
      const a = rnd()*Math.PI*2, rs = 22 + rnd()*30, d = isl.rimAt(a) + rs + 25 + rnd()*40, sx = Math.cos(a)*d, sz = Math.sin(a)*d, sy = -30 + rnd()*80;
      const sh = isl.shards[isl.sectorAt(a)], sg = islandGeo(rs, rs*1.6, rnd, []), m = new THREE.Mesh(sg.geos[0].g, M.rock); m.position.set(sx, sy, sz); sh.g.add(m);
      const I = sh.I, q = rnd();
      if (q < 0.4){ I(G.cyl, M.marble, sx, sy + 1, sz, rs*1.2, 2, rs*1.2); const rr = rs*0.28; for (let j=0;j<8;j++){ const b = j/8*Math.PI*2; I(G.col, M.porc, sx + Math.cos(b)*rr, sy + 7, sz + Math.sin(b)*rr, 1.4, 11, 1.4); } I(G.dome, M.gold, sx, sy + 12.5, sz, rr + 1, rr*0.8, rr + 1); }
      else if (q < 0.7){ I(G.cyl, M.porc, sx, sy + 20, sz, 8, 40, 8); I(G.sph, dm(), sx, sy + 43, sz, 4.5, 6, 4.5); I(G.cone, M.gold, sx, sy + 51, sz, 2, 6, 2); }
      else for (let j=0;j<4;j++){ const x = sx + (rnd() - 0.5)*rs, z = sz + (rnd() - 0.5)*rs; I(G.cyp, M.cyp, x, sy + 9, z, 3.4, 18, 3.4); }
    }
  };
  // ---------- Göttersaal in der Mitte (gehört zur mittleren Insel)
  const hall = new THREE.Group(); hall.position.set(0, 7, 0); S.isl[0].grp.add(hall); S.hall = hall;
  const porcelain = M.porc, gold = M.gold, marble = M.marble;
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(70, 74, 4, 40), marble); floor.position.y = 2; hall.add(floor);
  const floor2 = new THREE.Mesh(new THREE.CylinderGeometry(76, 80, 7, 40), marble); floor2.position.y = -3.5; hall.add(floor2);
  for (let k=0;k<20;k++){ const a = k/20*Math.PI*2, c = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.1, 46, 10), porcelain); c.position.set(Math.cos(a)*62, 27, Math.sin(a)*62); hall.add(c); const cap = new THREE.Mesh(new THREE.BoxGeometry(5, 2, 5), gold); cap.position.set(c.position.x, 51, c.position.z); hall.add(cap); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(62, 3, 6, 40), gold); ring.rotation.x = Math.PI/2; ring.position.y = 53; hall.add(ring);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(64, 32, 12, 0, Math.PI*2, 0, Math.PI/2), new THREE.MeshLambertMaterial({color:0xf4f0e8, transparent:true, opacity:0.35, side:THREE.DoubleSide, depthWrite:false})); dome.position.y = 53; hall.add(dome); S.dome = dome;
  const table = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 1.4, 40), new THREE.MeshLambertMaterial({color:0xa89c86})); table.position.y = 6.0; hall.add(table);
  const tableRim = new THREE.Mesh(new THREE.TorusGeometry(15, 0.5, 6, 40), gold); tableRim.rotation.x = Math.PI/2; tableRim.position.y = 6.7; hall.add(tableRim);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(3, 5, 6, 16), gold); foot.position.y = 3; foot.scale.y = 0.92; hall.add(foot);
  S.gods = []; S.jars = []; S.turn = []; S.soulGeo = new THREE.SphereGeometry(1, 6, 5);
  // Wie viele Seelen jeder Gott an sich bindet (verschieden); die Gierigsten reißen später am meisten an sich
  S.jw = [1.0, 0.35, 0.7, 0.18, 0.9, 0.5, 0.25, 0.8, 0.45, 0.6, 0.3, 0.12]; S.greedy = [0, 4, 7];
  const fa = 11/12*Math.PI*2, fx = Math.cos(fa)*20, fz = Math.sin(fa)*20;
  hall.updateWorldMatrix(true, true);
  GODS.forEach((def, i) => {
    const a = i/12*Math.PI*2, cx = Math.cos(a)*20, cz = Math.sin(a)*20, face = Math.atan2(-cx, -cz);
    const chair = new THREE.Group(); chair.position.set(cx, 4, cz); chair.rotation.y = face; hall.add(chair); chair.updateMatrixWorld(true);
    const sg = GODS2.seatGod(i, chair);   // neuer Gott auf eigenem Thron, mit individueller Sitzhaltung
    S.gods.push(sg.fig); S.heads = S.heads || []; S.heads.push(sg.head);
    // Kopfdrehung zum vergessenen Gott (für die Reaktion der anderen)
    const loc = sg.fig.worldToLocal(hall.localToWorld(new THREE.Vector3(fx, 4 + 4, fz))).sub(sg.head.position); let yaw = Math.atan2(loc.x, loc.z); S.turn.push(i === 11 ? 0 : Math.max(-1.0, Math.min(1.0, yaw))*0.8);
    // Seelenbündel: viele kleine Lichter, die um einen schwachen Kern kreisen – jeder Gott hat unterschiedlich viele
    const jm = new THREE.MeshBasicMaterial({color:0xcfe8ff, transparent:true, opacity:0.8, blending:THREE.AdditiveBlending, depthWrite:false});
    const jar = new THREE.Group(); jar.material = jm; jar.position.set(0, 9.6*(def.king ? 1.1 : 1), -1.0); chair.add(jar); S.jars.push(jar);
    const core = new THREE.Mesh(S.soulGeo, new THREE.MeshBasicMaterial({color:0xcfe8ff, transparent:true, opacity:0.22, blending:THREE.AdditiveBlending, depthWrite:false})); core.scale.setScalar(0.75); jar.add(core); jar.userData.core = core;
    jar.userData.dots = []; for (let k=0;k<70;k++){ const d = new THREE.Mesh(S.soulGeo, jm), u = Math.random()*2 - 1, ph = Math.random()*Math.PI*2; d.userData = {r:(0.35 + Math.pow(Math.random(), 0.7)*1.1)*0.6, u, ph, sp:(0.6 + Math.random()*1.4)*(Math.random() < 0.5 ? -1 : 1), s:(0.07 + Math.random()*0.1)*0.7}; jar.add(d); jar.userData.dots.push(d); }
  });
  S.forgotten = S.gods[11];
  S.clip = new THREE.Plane(new THREE.Vector3(0, 1, 0), 1e9);
  S.fMats = []; S.forgotten.traverse(o => { if (o.material){ o.material = o.material.clone(); o.material.transparent = true; o.material.clippingPlanes = [S.clip]; S.fMats.push({m:o.material, c:o.material.color.clone()}); } });
  S.fLight = new THREE.PointLight(0xcfe0ff, 0, 40); S.forgotten.add(S.fLight); S.fLight.position.set(0, 1.2, 0.5);
  const motM = new THREE.MeshBasicMaterial({color:0xfff2d0, transparent:true, opacity:0.95, blending:THREE.AdditiveBlending, depthWrite:false});
  S.motes = []; for (let i=0;i<110;i++){ const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), motM); m.visible = false; scene.add(m); S.objs.push(m); S.motes.push({m, life:0, max:1, v:new THREE.Vector3()}); }
  S.fSoul = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), motM); S.fSoul.visible = false; scene.add(S.fSoul); S.objs.push(S.fSoul);
  // ---------- Inseln einrichten
  S.isl.forEach(furnish);
  for (const isl of S.isl) for (const sh of isl.shards) sh.I.done();
  // ---------- Brücken: Minimal-Spannbaum über alle Inseln, lange Strecken mit kleinen Zwischeninseln
  S.bridges = [];
  const gap = (a, b) => Math.hypot(a.n.x - b.n.x, a.n.z - b.n.z) - a.r - b.r;
  const edges = [], inT = new Set([0]);
  while (inT.size < S.isl.length){ let best = null; for (const i of inT) S.isl.forEach((b, j) => { if (inT.has(j)) return; const g = gap(S.isl[i], b); if (!best || g < best[2]) best = [i, j, g]; }); edges.push(best); inT.add(best[1]); }
  S.isl.forEach((a, i) => S.isl.forEach((b, j) => { if (j > i && gap(a, b) < 300 && !edges.some(e => (e[0] === i && e[1] === j) || (e[0] === j && e[1] === i))) edges.push([i, j, gap(a, b)]); }));
  const halfBridge = (owner, ax, az, dx, dz, len) => {
    const g = new THREE.Group(); g.position.set(ax, 0, az); g.rotation.set(0, Math.atan2(-dz, dx), 0); owner.grp.add(g);
    const I = instancer(g);
    I(G.box, M.marble, len/2, -2, 0, len + 1, 4, 16); for (const sd of [-1, 1]) I(G.box, M.porc, len/2, 1.4, sd*7.4, len, 2.8, 1.2);
    const n = Math.max(1, Math.round(len/44)), sp = len/n;
    for (let i=0;i<n;i++){ I(G.arch, M.porc, sp*(i + 0.5), -4, 0, sp/2, sp*0.4, 90); I(G.cone, M.stone, sp*i, -4 - sp*0.22, 0, 4, sp*0.45, 4, 0, Math.PI); }
    for (let x = 12; x < len; x += 24) for (const sd of [-1, 1]){ I(G.col, M.gold, x, 3.5, sd*7.4, 0.8, 4, 0.8); I(G.sph, M.lamp, x, 6, sd*7.4, 1, 1, 1); }
    I.done(); return g;
  };
  for (const [i, j] of edges){
    const A = S.isl[i], B = S.isl[j], dx = B.n.x - A.n.x, dz = B.n.z - A.n.z, D = Math.hypot(dx, dz), ux = dx/D, uz = dz/D;
    const rA = A.rimAt(Math.atan2(uz, ux))*0.95, rB = B.rimAt(Math.atan2(-uz, -ux))*0.95, L = D - rA - rB;
    if (L < 20) continue;
    // Knotenpunkte: Insel A, Zwischeninseln, Insel B (Weltkoordinaten der Brückenenden)
    const pts = [{owner:A, x:A.n.x + ux*rA, z:A.n.z + uz*rA}], nSeg = Math.ceil(L/420);
    for (let s=1;s<nSeg;s++){
      const f = s/nSeg, cx = A.n.x + ux*(rA + L*f), cz = A.n.z + uz*(rA + L*f), rr = 45 + rnd()*20, owner = f < 0.5 ? A : B;
      const ig = islandGeo(rr, rr*1.7, rnd, []), m = new THREE.Mesh(ig.geos[0].g, M.rock); m.position.set(cx - owner.n.x, 0, cz - owner.n.z); owner.grp.add(m);
      const I = instancer(m); if (rnd() < 0.5){ I(G.cyl, M.marble, 0, 1, 0, rr*1.1, 2, rr*1.1); for (let k=0;k<10;k++){ const b = k/10*Math.PI*2; I(G.col, M.porc, Math.cos(b)*rr*0.4, 9, Math.sin(b)*rr*0.4, 1.8, 15, 1.8); } I(G.dome, M.gold, 0, 16.5, 0, rr*0.44, rr*0.36, rr*0.44); }
      else { I(G.cyl, M.porc, 0, 30, 0, 12, 60, 12); I(G.sph, M.gold, 0, 64, 0, 7, 9, 7); I(G.cone, M.gold, 0, 76, 0, 3, 8, 3); } for (let k=0;k<5;k++){ const b = rnd()*6.3; I(G.cyp, M.cyp, Math.cos(b)*rr*0.7, 9, Math.sin(b)*rr*0.7, 3.4, 18, 3.4); } I.done();
      pts.push({owner, x:cx - ux*rr*0.85, z:cz - uz*rr*0.85, end:true}); pts.push({owner, x:cx + ux*rr*0.85, z:cz + uz*rr*0.85});
    }
    pts.push({owner:B, x:B.n.x - ux*rB, z:B.n.z - uz*rB, end:true});
    for (let s=0;s<pts.length;s+=2){
      const p = pts[s], q = pts[s + 1], half = Math.hypot(q.x - p.x, q.z - p.z)/2, tb = Math.min(A.s0 || 0, B.s0 || 0);
      const g1 = halfBridge(p.owner, p.x - p.owner.n.x, p.z - p.owner.n.z, ux, uz, half), g2 = halfBridge(q.owner, q.x - q.owner.n.x, q.z - q.owner.n.z, -ux, -uz, half);
      S.bridges.push({g:g1, A, B, j:rnd()*0.6}, {g:g2, A, B, j:rnd()*0.6});
    }
  }
  // ---------- Zeitplan des Zerbröckelns: von der Mitte nach außen
  for (const isl of S.isl){
    const d = Math.hypot(isl.n.x, isl.n.z); isl.s = isl.n.cv ? 48.2 + (d/R)*2.6 + rnd()*0.5 : 47.8;
    isl.gy = isl.n.cv ? terrH(isl.n.x, isl.n.z) : terrH(0, 0);
    for (let tau = 0; tau < 30; tau += 0.02){ if (CITY_Y - introDrop(tau) - isl.depth*1.06 <= isl.gy){ isl.hitTau = tau; break; } }
  }
  for (const b of S.bridges) b.tb = Math.min(b.A.s, b.B.s) + 0.35 + b.j;
  // Schwebekristall unter der Mitte (trägt die Stadt)
  S.crystal = new THREE.Mesh(new THREE.OctahedronGeometry(80, 0), new THREE.MeshBasicMaterial({color:0xbfe8ff, transparent:true, opacity:0.85})); S.crystal.scale.y = 1.8; S.crystal.position.set(0, CITY_Y - 230*1.06 - 170, 0); scene.add(S.crystal); S.objs.push(S.crystal);
  S.shards = []; for (let k=0;k<16;k++){ const m = new THREE.Mesh(new THREE.OctahedronGeometry(10 + Math.random()*16, 0), S.crystal.material); m.visible = false; scene.add(m); S.objs.push(m); const a = Math.random()*Math.PI*2, e = (Math.random() - 0.3)*1.2; S.shards.push({m, v:new THREE.Vector3(Math.cos(a)*Math.cos(e), Math.sin(e), Math.sin(a)*Math.cos(e)).multiplyScalar(90 + Math.random()*120)}); }
  S.core = new THREE.PointLight(0xfff0c0, 0.7, 900); S.core.position.set(0, CITY_Y + 120, 0); scene.add(S.core); S.objs.push(S.core);
  // ---------- Wolken: verstreute Haufenwolken unter und zwischen den Inseln
  const cuM = new THREE.MeshLambertMaterial({color:0xffffff, emissive:0x3c3c46, transparent:true, opacity:1}); S.cuM = cuM;
  { const list = []; const d = new THREE.Object3D();
    for (let c=0;c<120;c++){ const a = rnd()*Math.PI*2, rr = Math.sqrt(rnd())*R*1.5, cx = Math.cos(a)*rr, cz = Math.sin(a)*rr, cy = c < 85 ? 420 + rnd()*520 : CITY_Y - 220 + rnd()*170, s = 45 + rnd()*80;
      for (let k=0;k<6;k++){ d.position.set(cx + (rnd() - 0.5)*s*2.4, cy + (rnd() - 0.3)*s*0.5, cz + (rnd() - 0.5)*s*1.6); const q = s*(0.6 + rnd()*0.6); d.scale.set(q, q*0.62, q); d.rotation.set(0, rnd()*3, 0); d.updateMatrix(); list.push(d.matrix.clone()); } }
    const im = new THREE.InstancedMesh(G.puff, cuM, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; scene.add(im); S.objs.push(im); }
  // ---------- Schleierwolken: halbdurchsichtig zwischen und über den Inseln – verdecken etwa ein Drittel, man sieht hindurch
  { const hzM = new THREE.MeshLambertMaterial({color:0xffffff, emissive:0x4a4a54, transparent:true, opacity:0.3, depthWrite:false}); S.hzM = hzM;
    const list = [], d = new THREE.Object3D();
    for (let c=0;c<130;c++){ const a = rnd()*Math.PI*2, rr = 170 + Math.sqrt(rnd())*R*1.25, cx = Math.cos(a)*rr, cz = Math.sin(a)*rr, cy = CITY_Y - 80 + rnd()*170, s = 70 + rnd()*120;
      for (let k=0;k<7;k++){ d.position.set(cx + (rnd() - 0.5)*s*2.8, cy + (rnd() - 0.4)*s*0.3, cz + (rnd() - 0.5)*s*1.8); const q = s*(0.55 + rnd()*0.6); d.scale.set(q*1.35, q*0.42, q); d.rotation.set(0, rnd()*3, 0); d.updateMatrix(); list.push(d.matrix.clone()); } }
    const im = new THREE.InstancedMesh(G.puff, hzM, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.frustumCulled = false; im.renderOrder = 2; scene.add(im); S.objs.push(im); S.haze = im; }
  // ---------- Wolkenmeer, das sich beim Einsturz von der Mitte aus über alles legt
  { const N = 1500, seaM = new THREE.MeshLambertMaterial({color:0xffffff, emissive:0x2a2832}); S.seaM = seaM;
    const im = new THREE.InstancedMesh(G.puff, seaM, N); im.frustumCulled = false; im.visible = false; scene.add(im); S.objs.push(im);
    S.sea = {im, p:[]}; for (let i=0;i<N;i++){ const a = rnd()*Math.PI*2, rr = Math.sqrt(rnd())*R*1.75, s = 150 + rnd()*130; S.sea.p.push([Math.cos(a)*rr, CITY_Y - 300 + rnd()*70, Math.sin(a)*rr, rr, s, rnd()*6]); } }
  // Seelen-Lichter, die von der Welt zur Stadt aufsteigen
  const soulM = new THREE.MeshBasicMaterial({color:0xffffff, transparent:true, opacity:0.95, blending:THREE.AdditiveBlending, depthWrite:false}); S.soulM = soulM;
  S.soulIM = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), soulM, 260*4); S.soulIM.frustumCulled = false; S.soulIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(260*4*3), 3); scene.add(S.soulIM); S.objs.push(S.soulIM);
  S.pickJar = (greed) => { let sum = 0; const w = S.jw.slice(0, 11).map((v, i) => { const q = v*(S.greedy.includes(i) ? 1 + greed*5 : 1 - greed*0.6); sum += q; return q; }); let r = Math.random()*sum; for (let i=0;i<11;i++){ r -= w[i]; if (r <= 0) return i; } return 0; };
  S.souls = []; for (let i=0;i<260;i++) S.souls.push({t:Math.random(), x:(Math.random()-0.5)*2*R*0.7, z:(Math.random()-0.5)*2*R*0.7, g:S.pickJar(0), ph:Math.random()*6.3, sw:0.6 + Math.random()*1.4, from:-1});
  // Gier: dunkelrote Ranken, mit denen die gierigsten Götter Seelen an sich reißen
  S.tendrils = []; { const tm = new THREE.MeshBasicMaterial({color:0x7a0a16, transparent:true, opacity:0.9, depthWrite:false}); S.tenM = tm;
    for (const gi of [0, 4, 7]) for (let k=0;k<5;k++){ const beads = []; for (let b=0;b<28;b++){ const m = new THREE.Mesh(S.soulGeo, tm); m.visible = false; scene.add(m); S.objs.push(m); beads.push(m); } S.tendrils.push({gi, beads, a:k/5*Math.PI*2 + Math.random()*0.5, ph:Math.random()*6}); } }
  // Staub beim Aufprall (jede Insel), violette Säulen über den Dungeons
  S.dust = S.isl.map(isl => { const mat = new THREE.MeshLambertMaterial({color:0xa39a8c, transparent:true, opacity:0, depthWrite:false}), d = new THREE.Group(); for (let k=0;k<16;k++){ const m = new THREE.Mesh(G.puff, mat); d.add(m); } d.position.set(isl.n.x, isl.gy, isl.n.z); d.visible = false; d.userData.mat = mat; { const rg = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 48), new THREE.MeshBasicMaterial({color:0xd8ccb4, transparent:true, opacity:0, depthWrite:false, side:THREE.DoubleSide})); rg.rotation.x = -Math.PI/2; rg.position.y = 3; d.add(rg); d.userData.ring = rg; } scene.add(d); S.objs.push(d); return d; });
  S.beams = S.isl.map(isl => { if (!isl.n.cv) return null; const b = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 1400, 10, 1, true), new THREE.MeshBasicMaterial({color:0xa060ff, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false})); b.position.set(isl.n.x, isl.gy + 700, isl.n.z); scene.add(b); S.objs.push(b); return b; });
  // Kameraflug hinein: aus großer Höhe über die Inseln bis in den Saal
  S.path = new THREE.CatmullRomCurve3([new THREE.Vector3(-R*0.95, CITY_Y + 950, R*0.9), new THREE.Vector3(-R*0.62, CITY_Y + 520, R*0.5), new THREE.Vector3(-R*0.3, CITY_Y + 210, R*0.2), new THREE.Vector3(-430, CITY_Y + 95, 250), new THREE.Vector3(-110, CITY_Y + 45, 80), new THREE.Vector3(Math.cos(2.1)*9, CITY_Y + 17.5, Math.sin(2.1)*9)]);
  S.update = updateIntro;
  S.cleanup = () => { if (S.mtn){ const g = S.mtn.fw.geometry; g.attributes.color.array.set(g.userData.baseC); g.attributes.color.needsUpdate = true; const p = g.attributes.position, b = g.userData.baseY; for (let i=0;i<p.count;i++) p.setY(i, b[i]); p.needsUpdate = true; }
    const so = $('csSoul'); if (so) so.style.opacity = 0;
    world.visible = true; body.rotation.x = 0; body.position.y = 0; camSnap = true; renderer.localClippingEnabled = false; if (farRing) farRing.visible = false; $('csFlash').style.opacity = 0;
    for (const o of S.objs) o.traverse(q => { if (q.isInstancedMesh) q.dispose(); else if (q.geometry && q.geometry.userData.own) q.geometry.dispose(); }); };
  return S;
}
function updateMountains(S, t){
  const M = S.mtn; if (!M) return; let dirty = false;
  const f = M.caves.map((is, k) => { const hit = is.hitTau != null ? is.s + is.hitTau : 60, v = csm(cseg(t, hit + 0.3, hit + 3)); if (v !== M.last[k]){ dirty = true; M.last[k] = v; } return v; });
  if (!dirty) return;
  const g = M.fw.geometry, p = g.attributes.position, col = g.attributes.color, b = g.userData.baseY, bc = g.userData.baseC;
  for (let n=0;n<M.idx.length;n++){ const i = M.idx[n], v = f[M.own[n]]; p.setY(i, -1.2 + (b[i] + 1.2)*v); col.array[i*3] = 0.37 + (bc[i*3] - 0.37)*v; col.array[i*3 + 1] = 0.6 + (bc[i*3 + 1] - 0.6)*v; col.array[i*3 + 2] = 0.27 + (bc[i*3 + 2] - 0.27)*v; }
  p.needsUpdate = true; col.needsUpdate = true;
}
// Absinken einer Insel: erst langsam, dann immer schneller
function introDrop(tau){ return tau <= 0 ? 0 : 25*csm(cseg(tau, 0, 2)) + 7*Math.pow(Math.max(0, tau - 1.5), 2); }
const IN_TXT = [
  [2, 10, 'Einst schwebte über der Welt eine Stadt, so groß wie ein ganzes Land.'],
  [11, 19, 'Dort lebten die Götter – zwölf an der Zahl.'],
  [21, 29, 'Ein Gott lebt nur, solange Seelen an ihn gebunden sind.'],
  [30, 37, 'Eines Tages verblasste der erste Gott … und die anderen bekamen Angst.'],
  [38, 46, 'Aus Angst wurde Gier. Sie horteten Seelen – mehr und immer mehr.'],
  [47, 55, 'Die Stadt wurde zu schwer. Sie zerbrach, und ihre Trümmer stürzten in die Welt.'],
  [56, 63, 'Tief in der Erde warten die gefallenen Götter bis heute. Ihre Gier wurde zu Fleisch.'],
  [68.5, 72.5, 'Doch eine Seele ist zurückgekehrt. Ohne Erinnerung. Ohne Namen.'],
  [73, 78.5, 'Finde die gefallenen Götter. Befreie die Seelen. Und entscheide, wer du wirklich bist.'],
];
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _d = new THREE.Object3D();
function updateIntro(S, t, dt){
  const R = S.R, P = player.pos, cam = camera.position, look = new THREE.Vector3();
  const below = new THREE.Vector3(-500, 650, -700), lookBelow = tt => { const psi = -0.38 + Math.max(0, tt - 58)*0.035; return new THREE.Vector3(Math.sin(psi)*2000, -470, Math.cos(psi)*2000); };
  // ---------- Kamera
  if (t < 21){ cam.copy(S.path.getPointAt(csm(cseg(t, 0, 21)))); look.set(0, CITY_Y - 120 + 140*csm(cseg(t, 2, 17)), 0); const w = csm(cseg(t, 19, 21)), a = 2.1; look.lerp(_v1.set(-Math.cos(a)*20, CITY_Y + 14.5, -Math.sin(a)*20), w); }
  else if (t < 46){ const a = 2.1 + (t - 21)*0.05, out = csm(cseg(t, 40, 46)), Rr = 9 + out*38; cam.set(Math.cos(a)*Rr, CITY_Y + 17.5 + out*32, Math.sin(a)*Rr); look.set(-Math.cos(a)*20*(1 - out), CITY_Y + 14.5 - out*4, -Math.sin(a)*20*(1 - out));
    // Großaufnahme des vergessenen Gottes über den Tisch hinweg
    const k = csm(cseg(t, 30, 31.5)) - csm(cseg(t, 36.5, 38));
    if (k > 0){ const f = S.forgotten.getWorldPosition(_v1), dx = f.x, dz = f.z, dl = Math.hypot(dx, dz); cam.lerp(_v2.set(dx/dl*9.5, CITY_Y + 18, dz/dl*9.5), k); look.lerp(_v2.set(f.x, CITY_Y + 14.8, f.z), k); } }
  else if (t < 55.5){ const a0 = 3.35, p46 = _v1.set(Math.cos(a0)*47, CITY_Y + 49.5, Math.sin(a0)*47), W = _v2.set(Math.cos(3.0)*R*0.85, CITY_Y + R*0.42, Math.sin(3.0)*R*0.85), k = csm(cseg(t, 46.3, 51));
    cam.copy(p46).lerp(W, k); if (t > 51){ const k2 = csm(cseg(t, 51, 55.5)); cam.lerp(new THREE.Vector3(Math.cos(3.3)*R*0.5, CITY_Y - 70, Math.sin(3.3)*R*0.5), k2); }
    look.set(0, CITY_Y + 14 - 280*csm(cseg(t, 46.5, 51)) - 120*csm(cseg(t, 51, 55.5)), 0); }
  else if (t < 64){ const k = csm(cseg(t, 55.5, 58)), D = new THREE.Vector3(Math.cos(3.3)*R*0.5, CITY_Y - 70, Math.sin(3.3)*R*0.5), E = below.clone().add(_v1.set(10, -8, 25).multiplyScalar(Math.max(0, t - 58)));
    cam.copy(D).lerp(E, k); look.set(0, CITY_Y - 400, 0).lerp(E.clone().add(lookBelow(t)), k); }
  else { const E = below.clone().add(_v1.set(10, -8, 25).multiplyScalar(Math.min(t, 67) - 58)); cam.copy(E); look.copy(E).add(lookBelow(Math.min(t, 67))); }   // Kamera endet unter den Wolken, kein Flug zum Charakter
  CUT.shake = t > 44 && t < 52 ? (csm(cseg(t, 44, 47)) - csm(cseg(t, 50, 52)))*(t < 47 ? 0.5 : 4) : 0;
  if (S.impT && t >= S.impT) CUT.shake = Math.max(CUT.shake, 9*S.impK*Math.exp(-(t - S.impT)*2.6));
  if (CUT.shake > 0.01){ cam.x += (Math.random()-0.5)*CUT.shake; cam.y += (Math.random()-0.5)*CUT.shake; }
  camera.lookAt(look);
  // ---------- Himmel, Nebel und Licht: Gier verdunkelt, Sturm, unter den Wolken grau, dann klar
  S.sky.setHex(0x9ec8ef).lerp(new THREE.Color(0x3a2a4a), csm(cseg(t, 38, 46))*0.85).lerp(new THREE.Color(0x56506a), csm(cseg(t, 47, 50))*0.6).lerp(new THREE.Color(0x8e8a9c), csm(cseg(t, 55.5, 58))).lerp(new THREE.Color(0x9ec8ef), csm(cseg(t, 63, 69)));
  const bl = csm(cseg(t, 55.5, 58)) - csm(cseg(t, 62, 66));
  S.fog[0] = 3200 - bl*2500; S.fog[1] = 11500 - bl*6300;
  S.mats.forEach((m, i) => m.color.copy(S.matBase[i]).lerp(new THREE.Color(0x5a4a64), csm(cseg(t, 38, 46))*0.5));
  S.core.intensity = 0.7*(1 - csm(cseg(t, 44, 49)));
  IG.wfTex.offset.y = (t*0.9) % 1;
  // ---------- Schwebekristall: flackert, erlischt, zerspringt
  S.crystal.rotation.y += dt*0.2; S.crystal.material.color.setHex(0xbfe8ff).lerp(new THREE.Color(0xff5a3a), csm(cseg(t, 40, 46))); S.crystal.visible = t < 47;
  S.shards.forEach(sh => { const e = t - 47; sh.m.visible = e > 0 && e < 5; if (sh.m.visible){ sh.m.position.copy(S.crystal.position).addScaledVector(sh.v, e); sh.m.position.y -= 30*e*e; sh.m.rotation.set(e*2, e*3, 0); } });
  const flash = Math.max(Math.max(0, 1 - Math.abs(t - 47.1)/0.5)*0.85, (csm(cseg(t, 56.4, 57)) - csm(cseg(t, 57.1, 57.8)))*0.75);
  $('csFlash').style.background = t < 50 ? '#fff' : '#e6e3ec'; $('csFlash').style.opacity = flash;
  // ---------- Seelen steigen als kleine Lichter aus der Welt auf und schweben zu ihren Göttern (mit Schweif)
  const greed = csm(cseg(t, 37, 45)), soulsOn = t > 8 && t < 47, rate = 0.07 + greed*0.3, IM = S.soulIM;
  let n = 0;
  if (soulsOn){
    const near = t > 21 && t < 46, col = new THREE.Color();
    for (const s2 of S.souls){
      s2.t += dt*rate*s2.sw; if (s2.t > 1){ s2.t -= 1; s2.g = S.pickJar(greed); s2.from = greed > 0.2 && Math.random() < greed*0.45 && !S.greedy.includes(s2.g) ? -1 : (greed > 0.2 && S.greedy.includes(s2.g) && Math.random() < greed*0.5 ? [1, 3, 5, 6, 8, 10][Math.floor(Math.random()*6)] : -1); }
      const tgt = S.jars[s2.g].getWorldPosition(_v1);
      let sx, sy, sz;
      if (s2.from >= 0 && near){ const fp = S.jars[s2.from].getWorldPosition(_v2); sx = fp.x; sy = fp.y; sz = fp.z; }   // gestohlene Seele: von einem schwächeren Gott herübergerissen
      else if (near){ const ang = Math.atan2(s2.z, s2.x), rr = 68 + (Math.hypot(s2.x, s2.z)/R)*110; sx = Math.cos(ang)*rr; sz = Math.sin(ang)*rr; sy = CITY_Y - 45; }   // steigen außen am Saal aus der Tiefe auf
      else { sx = s2.x; sz = s2.z; sy = terrH(s2.x, s2.z); }
      const sc = near ? 0.3 + 0.08*Math.sin(t*6 + s2.ph) : 6, stolen = s2.from >= 0 && near;
      if (stolen) col.setHex(0xff7a5a); else col.setHex(0xd8ecff).lerp(new THREE.Color(0xffb08a), greed*0.5);
      for (let k=0;k<4;k++){   // Kopf + drei verblassende Schweifpunkte
        const f = Math.max(0, s2.t - k*0.012*(near ? 1 : 0.6)), ease = near ? Math.pow(f, 2.5) : f*f, sw = (1 - f)*(near ? 3 : 40);
        _d.position.set(sx + (tgt.x - sx)*ease + Math.sin(f*9 + s2.ph)*sw, sy + (tgt.y - sy)*f, sz + (tgt.z - sz)*ease + Math.cos(f*7 + s2.ph)*sw);
        _d.rotation.set(0, 0, 0); _d.scale.setScalar(sc*(1 - k*0.24)*(f > 0.96 ? (1 - f)*25 : 1)); _d.updateMatrix(); IM.setMatrixAt(n, _d.matrix); IM.setColorAt(n, col.clone().multiplyScalar(1 - k*0.25)); n++;
      }
    }
  }
  IM.count = n; IM.instanceMatrix.needsUpdate = true; if (IM.instanceColor) IM.instanceColor.needsUpdate = true;
  // Seelenbündel: Lichter kreisen; Anzahl je nach Gott, die Gierigen wachsen, die Schwachen werden geplündert
  S.jars.forEach((j, i) => { if (!j.visible) return; const greedy = S.greedy.includes(i), w = S.jw[i]*(i === 11 ? 1 : greedy ? 1 + greed*1.6 : 1 - greed*0.55), cnt = Math.round(8 + w*55);
    const jitter = greedy ? greed*0.5 : 0;
    j.userData.dots.forEach((d, k) => { d.visible = k < cnt; if (!d.visible) return; const u = d.userData, a = u.ph + t*u.sp, rr = u.r*(1 + 0.08*Math.sin(t*3 + k)) + (Math.random() - 0.5)*jitter*0.3, ring = Math.sqrt(1 - u.u*u.u);
      d.position.set(Math.cos(a)*rr*ring, u.u*rr*0.8, Math.sin(a)*rr*ring); d.scale.setScalar(u.s*(1 + greed*(greedy ? 0.6 : 0))); });
    j.userData.core.scale.setScalar((0.35 + w*0.5)*0.6); j.userData.core.material.color.copy(j.material.color); });
  // Gier-Ranken: wachsen aus den Bündeln der Gierigsten nach unten und zucken
  const tl = csm(cseg(t, 38.5, 44.5)), tOn = tl > 0.01 && t < 46.8;
  S.tenM.opacity = 0.85*tl*(1 - csm(cseg(t, 46, 46.8)));
  for (const T of S.tendrils){ const o = S.jars[T.gi].getWorldPosition(_v2);
    T.beads.forEach((m, b) => { const f = b/27, show = tOn && f <= tl; m.visible = show; if (!show) return;
      const a = T.a + Math.sin(t*1.7 + T.ph + f*4)*0.6, rr = 1 + f*16, wob = Math.sin(t*6 + b*0.9 + T.ph)*0.8*f;
      m.position.set(o.x + Math.cos(a)*rr + wob, o.y - f*f*22 + Math.sin(t*4 + b)*0.4, o.z + Math.sin(a)*rr - wob); m.scale.setScalar(0.55*(1 - f*0.7)*(1 + 0.2*Math.sin(t*9 + b))); }); }
  // ---------- Der vergessene Gott verblasst: wird bleich, flackert, löst sich von unten in Licht auf; die anderen wenden sich ihm zu
  const pale = csm(cseg(t, 31, 33)), flick = t > 32 && t < 34.5 ? 0.5 + 0.5*Math.sin(t*31)*Math.sin(t*7.3) : 0;
  for (const {m, c} of S.fMats){ m.color.copy(c).lerp(new THREE.Color(0xe4ecff), pale*0.8); if (m.emissive) m.emissive.setHex(0x8090b0).multiplyScalar(pale*0.7); m.opacity = 1 - pale*0.25 - flick*0.45*pale; }
  S.fLight.intensity = 2.2*pale*(1 - csm(cseg(t, 36, 37.5)));
  if (t > 31 && !S.fBox) S.fBox = new THREE.Box3().setFromObject(S.forgotten);
  const dis = csm(cseg(t, 33.2, 36.3)), B = S.fBox;
  if (B){ const yc = B.min.y - 0.3 + (B.max.y - B.min.y + 0.8)*dis; S.clip.constant = dis > 0 ? -yc : 1e9; S.forgotten.visible = dis < 0.999;
    for (const p of S.motes){
      if (p.life > 0){ p.life -= dt; p.m.position.addScaledVector(p.v, dt); p.m.scale.setScalar(Math.max(0.01, p.life/p.max)); if (p.life <= 0) p.m.visible = false; }
      else if (t > 31.8 && t < 36.6 && Math.random() < dt*(dis > 0 ? 30 : 6)){ p.max = p.life = 1.4 + Math.random()*1.2; p.m.visible = true; p.m.position.set(B.min.x + Math.random()*(B.max.x - B.min.x), dis > 0 ? yc + (Math.random() - 0.5)*0.6 : B.min.y + Math.random()*(B.max.y - B.min.y), B.min.z + Math.random()*(B.max.z - B.min.z)); p.v.set((Math.random() - 0.5)*0.8, 1.6 + Math.random()*2.2, (Math.random() - 0.5)*0.8); }
    }
    const so = t - 35.8; S.fSoul.visible = so > 0 && so < 3; if (S.fSoul.visible){ S.fSoul.position.set((B.min.x + B.max.x)/2, B.max.y - 1.5 + so*so*6 + so*3, (B.min.z + B.max.z)/2); S.fSoul.scale.setScalar(1 - so/3.2); } }
  const jf = S.jars[11]; jf.visible = t < 33.2; jf.scale.setScalar(t < 31 ? 1 : Math.max(0.05, 1 - csm(cseg(t, 32, 33.2))) * (0.75 + 0.25*Math.abs(Math.sin(t*19)))); jf.material.opacity = 0.8;
  const react = csm(cseg(t, 31.2, 33)) - csm(cseg(t, 38, 40));
  S.heads.forEach((h, i) => { if (i < 11){ h.quaternion.copy(h.userData.baseQ); h.rotateY(S.turn[i]*react); } });
  // ---------- Gier: Gefäße wachsen und färben sich rot
  S.jars.forEach((j, i) => { if (i === 11) return; const gr = S.greedy.includes(i); if (gr){ const dark = greed > 0.35; if (j.material.blending !== (dark ? THREE.NormalBlending : THREE.AdditiveBlending)){ j.material.blending = dark ? THREE.NormalBlending : THREE.AdditiveBlending; j.material.needsUpdate = true; } j.material.opacity = dark ? 0.95 : 0.8; } j.scale.setScalar(1 + greed*(gr ? 1.5 : 0.1) + (gr ? Math.sin(t*7 + i)*0.12*greed : 0)); j.material.color.setHex(0xcfe8ff).lerp(new THREE.Color(gr ? (greed > 0.35 ? 0x9a0c1c : 0xff3a2a) : 0xb0a8c8), greed > 0.35 && gr ? 1 : greed*(gr ? 0.85 : 0.5)); });
  // ---------- Wolkenmeer breitet sich von der Mitte aus
  { const sea = S.sea, on = t > 47.2 && t < 69; sea.im.visible = on;
    if (on){ const front = R*1.85*Math.pow(cseg(t, 47.2, 54.5), 0.85), clr = csm(cseg(t, 62.5, 68.5));
      S.seaM.color.setHex(0xffffff).lerp(new THREE.Color(0x9890a8), 0.55*(1 - csm(cseg(t, 55, 60))));
      sea.p.forEach(([x, y, z, rr, s, ph], i) => { const a = csm((front - rr)/500), q = a*(1 - clr)*(0.55 + 0.45*a); _d.position.set(x, y - (1 - a)*80 + Math.sin(t*0.4 + ph)*6, z); _d.rotation.set(0, ph, 0); _d.scale.set(s*1.25*q + 0.001, s*0.3*q + 0.001, s*q*1.05 + 0.001); _d.updateMatrix(); sea.im.setMatrixAt(i, _d.matrix); });
      sea.im.instanceMatrix.needsUpdate = true; } }
  S.cuM.opacity = 1 - csm(cseg(t, 55, 57));
  S.haze.position.x = t*6; S.hzM.opacity = 0.3*(1 - csm(cseg(t, 48.5, 53.5))); S.haze.visible = t < 54;
  // ---------- Einsturz: Brücken reißen, Inseln brechen in Stücke, zerbröckeln und sinken durch die Wolken
  for (const b of S.bridges){ const e = t - b.tb; b.g.rotation.z = e > 0 ? -Math.min(1.3, 1.1*e*e) : 0; b.g.position.y = e > 1 ? -Math.pow(e - 1, 2)*70 : 0; b.g.visible = e < 4.5; }
  updateMountains(S, t);
  let impacts = 0;
  S.isl.forEach((isl, i) => {
    const tau = t - isl.s, g = isl.grp;
    if (tau > 0 && tau < 1 && !isl.crk){ isl.crk = true; const far = Math.min(1, camera.position.distanceTo(g.position)/4000); sfxCrack(0.32*(1 - far*0.6)); sfxCrumble(2.4, 0.09*(1 - far*0.6)); }
    if (tau > 3 && tau < 4 && !isl.crk2){ isl.crk2 = true; if (Math.random() < 0.6) sfxCrumble(1.6, 0.06); }
    let y = CITY_Y - introDrop(tau), e = isl.hitTau != null ? tau - isl.hitTau : -1;
    if (e > 0) y = CITY_Y - introDrop(isl.hitTau) - 150*e + 40*e*e;
    g.position.y = y; g.visible = e < 0.95;
    const tl = csm(cseg(tau, 0.5, 8)); g.rotation.set(isl.tilt[0]*tl, 0, isl.tilt[1]*tl);
    const sep = tau > 0 ? csm(cseg(tau, 0.6, 7))*isl.r*0.14 + Math.max(0, tau - 7)*isl.r*0.04 : 0, th = csm(cseg(tau, 0.6, 8))*0.22;
    isl.shards.forEach((sh, k) => { sh.g.position.set(Math.cos(sh.mid)*sep, -sep*0.25*(k % 2), Math.sin(sh.mid)*sep); sh.g.rotation.set(Math.sin(sh.mid)*th, 0, -Math.cos(sh.mid)*th); });
    for (const c of isl.chunks){ const ce = tau - c.at; c.m.visible = ce < 5; if (ce > 0){ c.m.position.set(c.base.x + c.dir[0]*ce*10, c.base.y - 18*ce*ce, c.base.z + c.dir[1]*ce*10); c.m.rotation.set(c.rot.x + ce*c.spin, c.rot.y + ce, c.rot.z); } else { c.m.position.copy(c.base); c.m.rotation.copy(c.rot); } }
    // Aufprall: dichte Staubwolke verschluckt das Bruchstück
    const d = S.dust[i], mat = d.userData.mat; d.visible = e > 0 && e < 12;
    if (d.visible){ if (!isl.boomed){ isl.boomed = true; impacts++; const k = 1 - Math.min(1, camera.position.distanceTo(d.position)/3500)*0.65; if (!S.impT || t - S.impT > 0.25 || k > S.impK){ S.impT = t; S.impK = Math.max(0.35, k); } }
      const grow = csm(cseg(e, 0, 0.8)), r0 = isl.r; d.userData.ring.scale.setScalar(r0*(0.4 + e*1.8)); d.userData.ring.material.opacity = Math.max(0, 0.7*(1 - e/1.6));
      d.children.forEach((m, k) => { if (m === d.userData.ring) return; const a = k/16*Math.PI*2 + k*0.37, rr = r0*(0.15 + 0.75*grow)*(0.5 + (k % 4)*0.17), s = r0*(0.3 + 0.5*grow)*(0.7 + (k % 3)*0.15) + e*10; m.position.set(Math.cos(a)*rr, s*0.3 + (k % 2)*r0*0.25*grow, Math.sin(a)*rr); m.scale.set(s, s*0.62, s); });
      mat.opacity = Math.min(0.9, e*5)*(1 - csm(cseg(e, 1.4, 3.8))); }
    const bm = S.beams[i]; if (bm) bm.material.opacity = e > 2 ? Math.min(0.45, (e - 2)*0.2)*(1 - csm(cseg(t, 67, 71))) : 0;
  });
  if (impacts && (!S.lastBoom || t - S.lastBoom > 0.3)){ S.lastBoom = t; sfxImpact(0.55*S.impK); sfxCrumble(2.2, 0.1); }
  if (!S.bm && t > 47){ S.bm = true; boom(); }
  if (!S.r1 && t > 44){ S.r1 = true; rumbleStart(); } rumbleVol(t > 44 && t < 64 ? 0.5 : 0);
  { let so = $('csSoul'); if (!so){ so = document.createElement('div'); so.id = 'csSoul'; so.style.cssText = 'position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;pointer-events:none;opacity:0;background:radial-gradient(circle,#fff 0%,#dff0ff 35%,rgba(160,210,255,0) 72%);box-shadow:0 0 22px 8px rgba(170,215,255,0.55);z-index:5'; csEl().appendChild(so); }
    const on = csm(cseg(t, 68.3, 70)), off = csm(cseg(t, 75.8, 78.4)), sc = on*(1 - off)*(1 + 0.15*Math.sin(t*4.2));   // Seele baumelt, wird kleiner und erlischt
    so.style.left = (50 + Math.sin(t*0.9)*7 + Math.sin(t*2.3)*1.6) + '%'; so.style.top = (42 + Math.cos(t*1.25)*5 + Math.sin(t*3.1)*1.2 - off*4) + '%';
    so.style.transform = `scale(${Math.max(0.001, sc)})`; so.style.opacity = Math.min(1, on*1.2)*(1 - off*off); }
  const L = IN_TXT.find(([a, b]) => t >= a && t < b); csSub(L ? L[2] : '');
  $('csTitle').style.opacity = 0;
  $('cut').style.background = `rgba(0,0,0,${Math.max(1 - csm(cseg(t, 0, 2.5)), csm(cseg(t, 66.5, 68.5)))})`;   // nach dem Sturz: Abblende, letzte Sätze auf Schwarz
}
// ---------- Geräusche beim Einsturz: Knacken, Bröckeln, Brücken reißen, Aufprall (bewusst zurückhaltend)
function csNoise(at, dur, vol, type, f, q = 0.8, dest){ if (!AC || !noiseBuf) return; const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); s.connect(fl); fl.connect(g); g.connect(dest || sfxBus); s.start(at, Math.random()*0.9); s.stop(at + dur + 0.05); return s; }
function csThump(at, vol, f0 = 90, f1 = 38, dur = 0.5, dest){ if (!AC) return; const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur*0.8); g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g); g.connect(dest || sfxBus); o.start(at); o.stop(at + dur + 0.05); return o; }
function csGrowl(at, dur, vol, f, atk = 0.15){ if (!AC || !noiseBuf) return; const s = AC.createBufferSource(), fl = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; s.loop = true; fl.type = 'lowpass'; fl.frequency.value = f; fl.Q.value = 0.5; g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(vol, at + atk); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); s.connect(fl); fl.connect(g); g.connect(sfxBus); s.start(at, Math.random()*0.9); s.stop(at + dur + 0.05); }
// Alle Einsturz-Geräusche ohne harten, hellen Anschlag – nur dumpfes Grollen (kein Klacken)
function sfxCrack(vol = 0.3){ if (!AC) return; const t = AC.currentTime; csThump(t, vol*0.8, 70, 30, 1.3); csGrowl(t, 1.4, vol*0.55, 320, 0.12); }
function sfxCrumble(dur = 2.2, vol = 0.1){ if (!AC) return; const t = AC.currentTime; csGrowl(t, dur, vol, 260, 0.4); for (let k=0;k<Math.round(dur*2);k++) csGrowl(t + Math.random()*dur, 0.6 + Math.random()*0.5, vol*0.5, 220 + Math.random()*200, 0.2); }
function sfxSnap(){ }
function sfxImpact(vol = 0.45){ if (!AC) return; const t = AC.currentTime; csThump(t, vol*1.3, 62, 22, 2.6); csThump(t, vol*0.7, 110, 45, 0.7); csGrowl(t, 3.0, vol*0.6, 220, 0.05); csGrowl(t, 1.2, vol*0.3, 600, 0.08); }
// Filmmusik des Prologs – auf einem festen Takt (98 BPM, 4/4). Der Einsturz (47 s) fällt genau auf den Beginn von Takt 19.
function introScore(mode, len){
  if (!AC) return null;
  const bus = AC.createGain(); bus.gain.value = settings.music === false ? 0.35 : 0.95*(settings.mv ?? 1); bus.connect(master); const t0 = AC.currentTime + 0.05, N = [];
  const Hz = m => 440*Math.pow(2, (m - 69)/12), rev = musBus && musBus.reverb;
  const OFF = 0.5, BAR = 46.5/19, BEAT = BAR/4, at = (bar, beat = 0) => OFF + bar*BAR + beat*BEAT;   // Zeit eines Schlags
  const tone = (type, m, t, dur, vol, a = 0.01, rel = 0.25, flt) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = Hz(m); let n = o; if (flt){ const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = flt; o.connect(f); n = f; } g.gain.setValueAtTime(0.0001, t0 + t); g.gain.linearRampToValueAtTime(vol, t0 + t + a); g.gain.setValueAtTime(vol, t0 + t + Math.max(a, dur - rel*0.5)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + t + dur + rel); n.connect(g); g.connect(bus); if (rev) g.connect(rev); o.start(t0 + t); o.stop(t0 + t + dur + rel + 0.1); N.push(o); };
  const pad = (ch, t, dur, vol) => { for (const m of ch) tone('triangle', m, t, dur, vol, 0.6, 0.8); };
  const choir = (m, t, dur, vol) => { for (const d of [-0.07, 0.07]){ const o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = Hz(m + d); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 2.5; g.gain.setValueAtTime(0.0001, t0 + t); g.gain.linearRampToValueAtTime(vol, t0 + t + 0.25); g.gain.setValueAtTime(vol, t0 + t + dur - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t0 + t + dur + 0.6); o.connect(f); f.connect(g); g.connect(bus); if (rev) g.connect(rev); o.start(t0 + t); o.stop(t0 + t + dur + 0.7); N.push(o); } };
  const harp = (m, t, vol) => tone('triangle', m, t, 0.05, vol, 0.004, 0.8);
  const bell = (m, t, vol) => { tone('sine', m, t, 0.05, vol, 0.004, 1.2); tone('sine', m + 19, t, 0.02, vol*0.2, 0.004, 0.6); };
  const bass = (m, t, dur, vol) => tone('sawtooth', m, t, dur, vol, 0.01, 0.12, 420);
  const lead = (m, t, dur, vol) => { tone('sawtooth', m, t, dur, vol, 0.04, 0.2, 1400); tone('sawtooth', m + 12, t, dur, vol*0.4, 0.04, 0.2, 1800); };
  const kick = (t, vol) => N.push(csThump(t0 + t, vol, 100, 42, 0.4, bus));
  const tom = (t, vol, f = 130) => N.push(csThump(t0 + t, vol, f, f*0.6, 0.3, bus));
  const snare = (t, vol) => { N.push(csNoise(t0 + t, 0.16, vol, 'bandpass', 1900, 0.9, bus)); N.push(csThump(t0 + t, vol*0.45, 210, 160, 0.1, bus)); };
  const hat = (t, vol) => N.push(csNoise(t0 + t, 0.045, vol, 'highpass', 7000, 0.7, bus));
  // Akkorde (MIDI): D, Bm, G, A | Dm, Bb, C, A | Dm, Bb, Gm, A
  const C = {D:[50, 57, 62, 66], Bm:[47, 54, 59, 62], G:[43, 55, 59, 62], A:[45, 57, 61, 64], Dm:[50, 57, 62, 65], Bb:[46, 53, 58, 62], Cc:[48, 55, 60, 64], Gm:[43, 55, 58, 62]};
  const root = {D:38, Bm:35, G:31, A:33, Dm:38, Bb:34, Cc:36, Gm:31};
  const arp = (ch, bar, vol) => { const n = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12, ch[2] + 12, ch[1] + 12, ch[2] + 12, ch[3] + 12]; for (let k=0;k<8;k++) harp(n[k], at(bar, k*0.5), vol); };
  const MEL = (base, bar, notes, fn) => { let b = 0; for (const [d, l] of notes){ if (d !== null) fn(base + d, at(bar, b), l*BEAT*0.95); b += l; } };
  const motifMaj = [[0, 1], [4, 1], [7, 1.5], [5, 0.5], [4, 1], [2, 1], [4, 1], [0, 1], [-1, 1], [0, 3], [null, 4]], motifMin = [[0, 1], [3, 1], [7, 1.5], [5, 0.5], [3, 1], [2, 1], [3, 1], [0, 1], [-2, 1], [0, 3], [null, 4]];
  if (mode && mode.startsWith('mem')){   // Erinnerungen: eigene, kurze Musik je nach Stimmung
    const n = +mode[3], bars = Math.ceil(len/BAR) + 1, end = len - 1.2;
    const P = n === 1 ? ['D', 'Bm', 'G', 'A'] : n === 2 ? ['Bm', 'G', 'D', 'A'] : ['Dm', 'Bb', 'Gm', 'A'];
    for (let b = 0; b < bars && at(b) < end; b++){ const ch = P[b % 4], dur = Math.min(BAR, end - at(b)); pad(C[ch], at(b), dur, n >= 3 ? 0.014 : 0.011);
      if (n === 1) arp(C[ch], b, 0.012); if (n === 2 && b % 2 === 0) bell(C[ch][3] + 12, at(b, 2), 0.03);
      if (n >= 3) tone('sawtooth', root[ch], at(b), dur*0.95, 0.03, 0.3, 0.5, 300);
      if (n === 3 && b > 0) for (let k=0;k<4;k++) tom(at(b, k), 0.05 + b*0.008, 110);
      if (n === 4){ kick(at(b), 0.16); tom(at(b, 2), 0.1, 90); if (b > 2) snare(at(b, 3.5), 0.07); } }
    if (n === 1) MEL(74, 1, motifMaj, (m, t, d) => bell(m, t, 0.035));
    if (n === 2) MEL(71, 0, motifMin, (m, t, d) => choir(m, t, d, 0.01));
    if (n >= 3) MEL(62, 1, motifMin, (m, t, d) => lead(m, t, d, n === 4 ? 0.02 : 0.014));
    return {bus, nodes:N.filter(Boolean)}; }
  if (mode === 'prolog'){   // friedlich: Flächen, Harfe, Glocken-Melodie, Chor in der Stadt – keine Trommeln
    const P = ['D', 'Bm', 'G', 'A'];
    for (let b = 0; b < 18; b++){ const ch = P[b % 4]; pad(C[ch], at(b), BAR, b < 9 || b > 13 ? 0.011 : 0.014); arp(C[ch], b, b < 3 ? 0.008 : 0.015); if (b >= 4 && b < 16) tone('triangle', root[ch], at(b), BAR*0.95, 0.02, 0.3, 0.6, 500); }
    MEL(74, 2, motifMaj, (m, t, d) => bell(m, t, 0.04)); MEL(69, 9, motifMaj, (m, t, d) => choir(m, t, d, 0.012)); MEL(74, 13, motifMaj, (m, t, d) => bell(m, t, 0.035));
    for (const [m, b] of [[62, 9], [66, 9], [69, 11], [62, 11]]) choir(m, at(b), BAR*2, 0.008);
    bell(86, at(18.6), 0.05); bell(81, at(18.9), 0.035); pad([50, 57, 62, 66], at(18.6), BAR*1.4, 0.008);
    return {bus, nodes:N.filter(Boolean)}; }
  // ---- Takte 0–8: Anflug. D–Bm–G–A, Harfen-Achtel, ab Takt 2 Puls, ab Takt 4 Bass und Hi-Hat
  const prog1 = ['D', 'Bm', 'G', 'A'];
  for (let b = 0; b < 12; b++){ const ch = prog1[b % 4]; pad(C[ch], at(b), BAR, 0.012); arp(C[ch], b, b < 8 ? 0.02 : 0.014);
    if (b >= 2){ kick(at(b, 0), 0.2); kick(at(b, 2), 0.14); }
    if (b >= 4){ for (let q=0;q<4;q++) bass(root[ch] + (q === 3 ? 7 : 0), at(b, q), BEAT*0.9, 0.035); for (let e=0;e<8;e++) hat(at(b, e*0.5 + 0.5), e % 2 ? 0.012 : 0.007); }
    if (b >= 8) snare(at(b, 3), 0.035); }
  MEL(74, 2, motifMaj, (m, t, d) => bell(m, t, 0.05));
  MEL(62, 8, motifMaj, (m, t, d) => choir(m, t, d, 0.014));
  // ---- Takte 12–15: Aurion verblasst. Kein Groove mehr, nur Herzschlag und Moll-Fläche
  for (let b = 12; b < 15; b++){ pad(C.Dm, at(b), BAR, 0.012); kick(at(b, 0), 0.22); kick(at(b, 0.4), 0.13); kick(at(b, 2), 0.18); kick(at(b, 2.4), 0.1); }
  bell(81, at(12, 1), 0.03); bell(77, at(13, 1), 0.025); bell(74, at(14, 1), 0.02);
  // ---- Takte 15–19: Gier. Bedrohlich statt traurig: tiefes Pochen auf D mit Es-Reibung (phrygisch), schwere Trommeln nur auf 1 und 3, Chor auf leeren Quinten, aufsteigendes Rauschen
  const drone = (m, t, dur, vol, f = 500) => tone('sawtooth', m, t, dur, vol, 1.2, 1.5, f);
  for (let b = 15; b < 19; b++){ const cr = (b - 15)/4;
    drone(26, at(b), BAR, 0.035 + cr*0.02, 260); drone(38, at(b), BAR, 0.018 + cr*0.01, 400);
    for (let e=0;e<8;e++) bass(e % 4 === 3 ? 39 : 38, at(b, e*0.5), BEAT*0.42, 0.045 + cr*0.025);   // D-D-D-Es …
    kick(at(b, 0), 0.38 + cr*0.25); tom(at(b, 2), 0.28 + cr*0.2, 85); if (b >= 17) kick(at(b, 3.5), 0.25 + cr*0.15);
    if (b === 17) tone('sawtooth', 51, at(b), BAR, 0.012, 0.8, 1, 900); }   // Es darüber: Reibung
  choir(50, at(15), BAR*2, 0.012); choir(57, at(15), BAR*2, 0.01); choir(51, at(17), BAR*2, 0.012); choir(57, at(17), BAR*2, 0.01);
  for (let k=0;k<16;k++) N.push(csNoise(t0 + at(17, k*0.5), 0.5, 0.004 + k*0.0016, 'bandpass', 500 + k*220, 3, bus));   // Rauschen steigt an
  for (let k=0;k<8;k++) tom(at(18, 2 + k*0.25), 0.18 + k*0.04, 95 - k*4);
  // ---- Takte 19–23: Einsturz. Gewaltiger Schlag, dann absteigende Blech-Cluster (D, C, B, A) mit Tritonus, Pauken, tiefer Bordun – keine Melodie
  kick(at(19), 1.0); tom(at(19), 0.6, 60); drone(26, at(19), BAR*4, 0.05, 220);
  const roots = [38, 36, 34, 33];
  for (let b = 19; b < 23; b++){ const r = roots[b - 19];
    for (const d of [0, 1, 6, 12]) tone('sawtooth', r + d, at(b), BAR*0.7, 0.024, 0.02, 0.9, 700);   // Cluster: Grundton, kleine Sekunde, Tritonus
    kick(at(b, 0), 0.6); tom(at(b, 1.5), 0.3, 70); tom(at(b, 2), 0.42, 75); kick(at(b, 3), 0.35); tom(at(b, 3.5), 0.3, 80);
    choir(r + 12, at(b), BAR*0.95, 0.01); choir(r + 19, at(b), BAR*0.95, 0.008); }
  for (let k=0;k<12;k++) tom(at(22, 2 + k*0.166), 0.2 + k*0.03, 70);   // Paukenwirbel
  // ---- Takte 23–26: Unter den Wolken. Nur noch Bordun, ferne Einschläge, ein hoher, kalter Ton
  for (let b = 23; b < 26; b++){ drone(26, at(b), BAR, 0.04, 200); drone(33, at(b), BAR, 0.02, 300); kick(at(b, 0), 0.32 - (b - 23)*0.07); tom(at(b, 2.5), 0.14, 55); }
  tone('sine', 86, at(23), BAR*3, 0.006, 2, 1.5); tone('sine', 81, at(24), BAR*2, 0.005, 2, 1.5);
  // ---- Takte 26–31: Schwarz, nur die Seele. Leise offene Quinte, vereinzelte gläserne Glocken, kein Rhythmus
  tone('triangle', 50, at(26), BAR*5, 0.012, 2, 2); tone('triangle', 57, at(26), BAR*5, 0.01, 2, 2); tone('sine', 74, at(27), BAR*3.5, 0.005, 2, 2);
  for (const [b, m] of [[26.5, 81], [27.25, 78], [28, 74], [28.75, 81], [29.5, 76], [30.25, 74]]) bell(m, at(b), 0.035);
  return {bus, nodes:N.filter(Boolean)};
}
function playIntro(after, prolog, mem){
  if (CUT.on) return;
  closeOverlay(); audioInit();
  CUT.saved = {pos:player.pos.clone(), far:camera.far, fn:scene.fog.near, ff:scene.fog.far, music:musicMode};
  const S = buildIntroScene(); S.after = after;
  camera.far = 16000; camera.updateProjectionMatrix(); renderer.localClippingEnabled = true; getFarRing().visible = true;
  { const fw = getFarWorld(), p = fw.geometry.attributes.position, base = fw.geometry.userData.baseY;   // ganze Welt gleichmäßig grob: kein geladenes Viereck um den Charakter
    for (let i=0;i<p.count;i++) p.setY(i, base[i]); p.needsUpdate = true; fw.visible = true; world.visible = false;
    // Berge sind vor dem Sturz flach und grün; jede herabstürzende Insel lässt die Berge um ihren Dungeon aufsteigen
    const caves = S.isl.filter(is => is.n.cv), idx = [], own = [];
    for (let i=0;i<p.count;i++){ if (base[i] < 2) continue; const x = p.getX(i), z = p.getZ(i); let bk = 0, bd = 1e9; caves.forEach((is, k) => { const dd = Math.hypot(is.n.x - x, is.n.z - z); if (dd < bd){ bd = dd; bk = k; } }); idx.push(i); own.push(bk); }
    S.mtn = {idx, own, caves, last:caves.map(() => -1), fw}; updateMountains(S, 0); }
  if (prolog){ buildVillage(S); S.len = PROLOG_LEN; S.update = updatePrologue; S.prolog = true; }
  if (mem){ S.mem = mem; S.len = mem.to; }
  CUT.scene = S; CUT.t = mem ? mem.from : 0; CUT.on = true; overlay = 'cut'; csEl().style.display = 'block'; document.body.classList.add('cutting');
  $('cut').style.background = 'rgba(0,0,0,1)'; $('csTitle').style.opacity = 0; $('csFlash').style.opacity = 0; csSub('');
  if (AC && musBus){ musicHold = true; musicHoldMode = musicMode; pendingTheme = null; musBus.gain.cancelScheduledValues(AC.currentTime); musBus.gain.setTargetAtTime(0.0001, AC.currentTime, 0.25); }
  CUT.score = introScore(prolog ? 'prolog' : mem ? 'mem' + mem.n : null, mem ? mem.to - mem.from : 0);
}
// ---------- Szenen-Galerie (zum Testen, später wieder entfernbar)
function openSceneGallery(){
  openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc;
  talkEl.innerHTML = `<div class="who">🎬 Szenen-Galerie <span class="dim">· nur zum Testen</span></div>
    <p>Alle Zwischensequenzen zum Ansehen. Tippen oder Leertaste überspringt eine Szene.</p>
    <div class="menu row" style="flex-wrap:wrap"><button class="btn" data-scene="prolog">Prolog: Der Kreislauf</button>${MEMS.map(m => storyState().seen.includes(m.n) ? `<button class="btn" data-scene="mem${m.n}">Erinnerung ${m.n}: ${m.title}</button>` : `<button class="btn ghost" disabled title="${m.hint}">Erinnerung ${m.n}: ???</button>`).join('')}<button class="btn ghost" data-scene="intro">Alter Intro-Film (ganz)</button><button class="btn" data-scene="rise">Ein Turm erhebt sich</button><button class="btn ghost" data-bye>Schließen</button></div>`;
  talkEl.querySelectorAll('[data-scene]').forEach(b => b.onclick = e => { e.stopPropagation(); if (mode !== 'over'){ message('Die Szenen spielen draußen – verlasse erst Dungeon oder Gebäude.', '#ffd84d'); return; } closeOverlay(); b.dataset.scene.startsWith('mem') ? playMemory(+b.dataset.scene[3], true) : b.dataset.scene === 'prolog' ? playPrologue() : b.dataset.scene === 'intro' ? playIntro() : playRiseCutscene(); });
}

// ============================================================ Prolog: Der Kreislauf (friedlich, beim neuen Spiel)
// Eine alte Frau schläft im Dorf ein, ihre Seele steigt zur Himmelsstadt, ein Gott nimmt sie auf – und eine andere Seele kehrt als Blüte ins Leben zurück.
const PROLOG_LEN = 49;
const PRO_TXT = [
  [2, 7.5, 'Es gab eine Zeit, in der die Welt im Gleichgewicht war.'],
  [8, 12.5, 'Endete ein Leben, so ging es nicht verloren.'],
  [14, 21.5, 'Die Seele stieg auf – durch die Wolken, hinauf zur Stadt der Götter.'],
  [24, 30.3, 'Dort nahmen die Götter sie auf und wachten über sie.'],
  [31, 38, 'Und wenn ihre Zeit gekommen war, kehrten sie zurück ins Leben.'],
  [39, 44, 'So ging es, Zeitalter um Zeitalter.'],
  [45.8, 48.8, '„Wach auf … Du bist zurück.“'],
];
function buildVillage(S){
  // Platz für das Dorf: weit weg von den Dungeons, damit dort später keine Berge aufsteigen
  const cands = [[-520, -700], [420, -620], [-640, 320], [330, 520], [-300, 650], [700, 100]];
  let V = cands[0], best = -1; for (const [x, z] of cands){ let d = 1e9; for (const c of CAVES) d = Math.min(d, Math.hypot(c.x - x, c.z - z)); if (d > best){ best = d; V = [x, z]; } }
  const fw = getFarWorld(); fw.updateMatrixWorld(true); fw.geometry.computeBoundingSphere(); fw.geometry.computeBoundingBox();
  const rc = new THREE.Raycaster(), hy = (x, z) => { rc.set(new THREE.Vector3(x, 5000, z), new THREE.Vector3(0, -1, 0)); const h = rc.intersectObject(fw)[0]; return h ? h.point.y : terrH(x, z); };
  let gy = -1e9; for (let a=0;a<16;a++) for (const r of [0, 25, 50, 75]) gy = Math.max(gy, hy(V[0] + Math.cos(a/16*6.283)*r, V[1] + Math.sin(a/16*6.283)*r));
  const VG = new THREE.Group(); VG.position.set(V[0], gy + 0.25, V[1]); scene.add(VG); S.objs.push(VG); S.vg = VG;
  let seed = 7; const rnd = () => (seed = (seed*16807) % 2147483647)/2147483647;
  const lam = c => new THREE.MeshLambertMaterial({color:c, flatShading:true}), add = (geo, m, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, par = VG) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.scale.set(sx, sy, sz); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  const box = new THREE.BoxGeometry(1, 1, 1), cyl = new THREE.CylinderGeometry(1, 1, 1, 10), ico = new THREE.IcosahedronGeometry(1, 0);
  const gable = new THREE.CylinderGeometry(1, 1, 1, 3); gable.rotateZ(Math.PI/2); gable.rotateX(-Math.PI/2);   // Satteldach: Dreiecksprisma, Spitze oben
  // Wiese, Straße, Platz
  { const g = new THREE.CircleGeometry(80, 48); g.rotateX(-Math.PI/2); const m = new THREE.Mesh(g, lam(0x6aa04a)); m.receiveShadow = true; VG.add(m);
    const road = lam(0xb89a6a), p = new THREE.PlaneGeometry(4.2, 40); p.rotateX(-Math.PI/2); const pm = new THREE.Mesh(p, road); pm.position.set(3.5, 0.03, 12); pm.receiveShadow = true; VG.add(pm);
    const sq = new THREE.CircleGeometry(11, 28); sq.rotateX(-Math.PI/2); const sm = new THREE.Mesh(sq, lam(0xc2a678)); sm.position.set(3.5, 0.04, -16); sm.receiveShadow = true; VG.add(sm); }
  // Häuser: Straße links und rechts, dann ein Ring um den Marktplatz und ein äußerer Ring
  const walls = [0xe8dcc0, 0xe2d2b0, 0xd8cdb8, 0xeee4d0, 0xd6c0a0], roofs = [0xa4503a, 0x8a4232, 0x6a7a8a, 0x7a5a3a, 0xb4643e], wood = lam(0x6a4630), beam = lam(0x5a3a26), win = new THREE.MeshBasicMaterial({color:0xffd890}), stone = lam(0x8a8478);
  const wallM = walls.map(lam), roofM = roofs.map(lam);
  const house = (x, z, ry, big) => { const w = 4 + rnd()*2.2 + (big ? 1.5 : 0), d = 3.8 + rnd()*1.4, h = big ? 5.6 : 3 + rnd()*0.8, rh = 1.8 + rnd()*0.8;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; VG.add(g);
    add(box, wallM[Math.floor(rnd()*5)], 0, h/2, 0, 0, w, h, d, g); add(gable, roofM[Math.floor(rnd()*5)], 0, h + rh*0.5, 0, 0, w + 0.5, rh, (d + 0.7)/1.73, g);
    add(box, wood, 0, 1.0, d/2 + 0.03, 0, 1.0, 2.0, 0.08, g);
    for (const s of [-1, 1]){ add(box, win, s*w*0.3, 2.0, d/2 + 0.04, 0, 0.8, 0.7, 0.06, g); if (big) add(box, win, s*w*0.28, 4.2, d/2 + 0.04, 0, 0.8, 0.7, 0.06, g); add(box, beam, s*(w/2 - 0.05), h/2, d/2 + 0.03, 0, 0.16, h, 0.06, g); }
    if (big) add(box, beam, 0, 3.1, d/2 + 0.03, 0, w, 0.16, 0.06, g);
    if (rnd() < 0.6) add(box, stone, w*0.28, h + rh*0.9, -d*0.15, 0, 0.5, 1.6, 0.5, g); };
  for (const z of [6, 14, 22, 30]){ house(-4.8, z, Math.PI/2, z === 14); house(11.8, z - 2, -Math.PI/2, z === 22); }
  const C = [3.5, -16];
  for (const [r, n, big] of [[17, 11, 0.35], [29, 16, 0.2]]) for (let k=0;k<n;k++){ const a = k/n*Math.PI*2 + (r > 20 ? 0.2 : 0); if (Math.abs(Math.atan2(Math.sin(a - Math.PI/2), Math.cos(a - Math.PI/2))) < (r > 20 ? 0.5 : 0.62)) continue;
    const x = C[0] + Math.cos(a)*r + (rnd() - 0.5)*2, z = C[1] + Math.sin(a)*r + (rnd() - 0.5)*2; house(x, z, Math.atan2(C[0] - x, C[1] - z), rnd() < big); }
  // Brunnen, Marktstände, Dorfbaum
  add(cyl, stone, C[0], 0.45, C[1], 0, 1.3, 0.9, 1.3); add(new THREE.CylinderGeometry(1, 1, 1, 10), new THREE.MeshLambertMaterial({color:0x3a6a9a}), C[0], 0.85, C[1], 0, 1.05, 0.1, 1.05);
  for (const s of [-1, 1]) add(box, wood, C[0] + s*1.1, 1.6, C[1], 0, 0.14, 2.4, 0.14); add(gable, roofM[0], C[0], 3.1, C[1], 0, 2.8, 0.9, 1.1);
  const cloth = [0xc8503a, 0x3a7ab0, 0xd8b040].map(lam), crate = lam(0x9a7a4a), fruit = [0xd84a3a, 0xe8b03a, 0x6ab04a].map(lam);
  S.stalls = []; for (const [k, a] of [[0, 3.6], [1, 4.4], [2, 5.4]].map(([k, a]) => [k, a])){ const x = C[0] + Math.cos(a)*6.5, z = C[1] + Math.sin(a)*6.5, ry = Math.atan2(C[0] - x, C[1] - z); const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; VG.add(g);
    add(box, crate, 0, 0.5, 0, 0, 2.4, 1.0, 1.1, g); for (const s of [-1, 1]) for (const q of [-1, 1]) add(box, wood, s*1.1, 1.2, q*0.5, 0, 0.1, 2.4, 0.1, g); add(box, cloth[k], 0, 2.45, 0.1, 0, 2.7, 0.08, 1.6, g).rotation.x = 0.18;
    for (let f=0;f<6;f++) add(ico, fruit[(f + k) % 3], -0.9 + f*0.36, 1.08, 0.15 + (f % 2)*0.2, 0, 0.13, 0.13, 0.13, g); S.stalls.push(g); }
  const leaf = lam(0x4f8a3a), leaf2 = lam(0x6aa04a);
  const tree = (x, z, s) => { add(cyl, wood, x, 1.6*s, z, 0, 0.32*s, 3.2*s, 0.32*s); for (const [dx, y, dz, r, m] of [[0, 4.2, 0, 2.2, leaf], [1.2, 3.6, 0.6, 1.5, leaf2], [-1.1, 3.7, -0.5, 1.6, leaf2], [0.2, 5.4, -0.2, 1.4, leaf]]) add(ico, m, x + dx*s, y*s, z + dz*s, 0, r*s, r*0.9*s, r*s); };
  tree(-2.8, -3.2, 0.85); tree(C[0] + 7.5, C[1] - 4, 1.3); tree(-12, 20, 1.1); tree(19, 10, 1.2); tree(-14, -30, 1.4); tree(24, -24, 1.3);
  for (const [x, z, s] of [[1.6, -2.6, 0.6], [-2.2, 3, 0.7], [7, 3, 0.6], [-8, -8, 0.9], [14, -6, 0.9]]) add(ico, leaf, x, s*0.6, z, 0, s, s*0.8, s);
  // Laternen
  S.vLamps = []; const lampM = new THREE.MeshBasicMaterial({color:0xffcf7a});
  for (const [x, z, li] of [[1.3, 9, 1], [5.9, 4, 0], [1.3, 19, 0], [5.9, 24, 1], [C[0] - 3, C[1] + 4, 1], [C[0] + 3, C[1] - 4, 0], [-1.8, -1.2, 1]]){ add(cyl, wood, x, 1.1, z, 0, 0.07, 2.2, 0.07); add(box, lampM, x, 2.3, z, 0, 0.3, 0.38, 0.3); if (li){ const pl = new THREE.PointLight(0xffb060, 1.1, 14); pl.position.set(x, 2.4, z); VG.add(pl); S.vLamps.push(pl); } }
  // Bank am Straßenrand und die alte Frau – allein, während das Dorf um sie herum lebt
  add(box, wood, 0, 0.45, 0, 0, 1.9, 0.1, 0.55); add(box, wood, 0, 0.85, -0.27, 0, 1.9, 0.5, 0.08); for (const s of [-0.8, 0.8]) add(box, wood, s, 0.22, 0, 0, 0.1, 0.45, 0.5);
  const L = Object.assign({}, LOOK_DEFAULT, {sex:'w', hair:'knoten', hairC:'#d6d2cc', skin:'#e6b896', top:'#6e5a8a', bottom:'#4a3e5a', build:'normal', size:'klein', eyes:'#5a7a9a', cls:'dorf'});
  const p = makeCharacter(L, {}); p.legs.forEach(l => l.rotation.x = Math.PI/2); p.knees.forEach(k => k.rotation.x = -Math.PI/2); p.arms[0].rotation.set(0.5, 0, 0.12); p.arms[1].rotation.set(0.5, 0, -0.12); p.elbows.forEach(e => e.rotation.x = 0.8); p.settle(40); p.root.position.y = 0.56 - p.hipY*p.root.scale.y;
  const wo = new THREE.Group(); wo.add(p.root); wo.position.set(0, 0, 0.02); wo.rotation.y = Math.PI; VG.add(wo); S.woman = wo; S.wParts = p;
  { VG.updateMatrixWorld(true); S.wBox = new THREE.Box3().setFromObject(p.root); }
  // Dorfbewohner: Spaziergänger auf der Straße, ein Paar um den Platz, spielende Kinder, Leute am Marktstand
  const tops = ['#3a6a9a', '#9a4a3a', '#4a7a4a', '#8a6a3a', '#5a4a7a', '#a08040', '#3a5a5a', '#7a3a5a'], bots = ['#4a3a2e', '#3a3a4a', '#5a4a3a', '#2e3a2e'], hairs = ['kurz', 'lang', 'zopf', 'seite', 'wild', 'knoten'], skins = ['#f2c79e', '#e6b48a', '#c89268', '#a87048', '#f6d6b8'];
  const person = (kid, sex) => { const L2 = Object.assign({}, LOOK_DEFAULT, {sex, hair:hairs[Math.floor(rnd()*6)], style:['hemd', 'traeger', 'weste', 'pulli', 'poncho', 'tunika'][Math.floor(rnd()*6)], top2:'#cbbf9f', hairC:HAIRS[Math.floor(rnd()*8)], skin:skins[Math.floor(rnd()*5)], top:tops[Math.floor(rnd()*8)], bottom:bots[Math.floor(rnd()*4)], size:kid ? 'klein' : ['klein', 'mittel', 'gross'][Math.floor(rnd()*3)], beard:sex === 'm' && rnd() < 0.3 ? 'voll' : 'kein', cls:'dorf'});
    const q = makeCharacter(L2, {}), g = new THREE.Group(); g.add(q.root); if (kid) g.scale.setScalar(0.62); VG.add(g); return {g, q}; };
  S.folk = [];
  const walk = (kid, sex, fn) => { const o = person(kid, sex); o.fn = fn; S.folk.push(o); };
  walk(0, 'm', t => { const z = 30 - ((t*1.25) % 44); return [2.6, z, Math.PI, 1]; });            // Straße hinunter
  walk(0, 'w', t => { const z = 30 - ((t*1.1 + 20) % 44); return [2.9, z, Math.PI, 1]; });
  walk(0, 'w', t => { const z = -14 + ((t*1.2 + 8) % 44); return [4.4, z, 0, 1]; });            // Straße hinauf
  walk(0, 'm', t => { const z = -14 + ((t*1.0 + 30) % 44); return [4.2, z, 0, 1]; });
  for (const [o, sx] of [[0, 'm'], [0.25, 'w']]) walk(0, sx, t => { const a = t*0.16 + o; return [C[0] + Math.cos(a)*8.6, C[1] + Math.sin(a)*8.6, Math.atan2(-Math.sin(a), Math.cos(a)), 1]; });   // Paar um den Platz
  for (const o of [0, 2.1, 4.2]) walk(1, rnd() < 0.5 ? 'm' : 'w', t => { const a = t*1.6 + o; return [C[0] + 3 + Math.cos(a)*2.4, C[1] + 5 + Math.sin(a)*2.4, Math.atan2(-Math.sin(a), Math.cos(a)), 1.8]; });   // Kinder fangen
  { const st = S.stalls[1], P0 = st.position, ry = st.rotation.y, fx = Math.sin(ry), fz = Math.cos(ry);
    walk(0, 'm', () => [P0.x - fx*0.9, P0.z - fz*0.9, ry, 0]);   // Händler hinter dem Stand
    for (const [dx, sx] of [[-0.8, 'w'], [0.7, 'w'], [0, 'm']]) walk(0, sx, () => [P0.x + fx*(1.6 + (sx === 'm' ? 0.7 : 0)) + Math.cos(ry)*dx, P0.z + fz*(1.6 + (sx === 'm' ? 0.7 : 0)) - Math.sin(ry)*dx, ry + Math.PI, 0]); }
  walk(0, 'm', () => [C[0] + 1.6, C[1] + 0.4, -Math.PI/2, 0]); walk(0, 'w', () => [C[0] - 0.5, C[1] + 1.7, Math.PI, 0]);   // Plausch am Brunnen
  // Blume, die am Ende aufblüht
  const fl = new THREE.Group(); fl.position.set(1.0, 0, 0.9); VG.add(fl); S.flower = fl;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 5), lam(0x4f8a3a)); stem.position.y = 0.25; fl.add(stem);
  S.petals = []; const petM = new THREE.MeshLambertMaterial({color:0xe8e0ff, emissive:0x50468a});
  for (let k=0;k<6;k++){ const pt = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), petM); pt.scale.set(1, 0.25, 0.55); const g = new THREE.Group(); g.position.y = 0.52; g.rotation.y = k/6*Math.PI*2; pt.position.x = 0.15; g.add(pt); fl.add(g); S.petals.push(g); }
  S.flCore = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({color:0xfff2b0})); S.flCore.position.y = 0.53; fl.add(S.flCore);
  // Glühwürmchen
  S.flies = []; const flyM = new THREE.MeshBasicMaterial({color:0xfff0a0}); for (let k=0;k<30;k++){ const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 5, 4), flyM); VG.add(m); S.flies.push({m, x:(Math.random() - 0.5)*14 - 2, z:(Math.random() - 0.5)*14, y:0.5 + Math.random()*2.2, ph:Math.random()*6}); }
  // Die wandernde Seele: heller Kern, weicher Schein, Licht und Schweif
  const so = new THREE.Group(); scene.add(so); S.objs.push(so); S.pSoul = so; so.visible = false;
  const add2 = (r, op) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({color:0xe6f2ff, transparent:true, opacity:op, blending:THREE.AdditiveBlending, depthWrite:false})); so.add(m); return m; };
  add2(0.16, 1); add2(0.34, 0.35); add2(0.7, 0.12); const sl = new THREE.PointLight(0xcfe4ff, 1.4, 10); so.add(sl);
  S.trail = []; const trM = new THREE.MeshBasicMaterial({color:0xcfe4ff, transparent:true, opacity:0.5, blending:THREE.AdditiveBlending, depthWrite:false}); for (let k=0;k<10;k++){ const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 5), trM); m.visible = false; scene.add(m); S.objs.push(m); S.trail.push(m); } S.hist = [];
  S.soul2 = so.clone(); S.soul2.visible = false; scene.add(S.soul2); S.objs.push(S.soul2);
  S.tgtGod = 10; S.receive = -1;
}
function updateFolk(S, t){
  for (const o of S.folk){ const [x, z, ry, mv] = o.fn(t); o.g.position.set(x, 0, z); o.g.rotation.y = ry + Math.PI; const ph = t*(mv > 1 ? 11 : 6.5) + x;
    if (mv){ const s = Math.sin(ph)*0.55; o.q.legs[0].rotation.x = s; o.q.legs[1].rotation.x = -s; const kc = Math.cos(ph); o.q.knees[0].rotation.x = -Math.max(0, 0.2 - kc*0.8); o.q.knees[1].rotation.x = -Math.max(0, 0.2 + kc*0.8); o.q.arms[0].rotation.x = -s*0.8; o.q.arms[1].rotation.x = s*0.8; o.g.position.y = Math.abs(Math.cos(ph))*0.05*(mv > 1 ? 0.6 : 1); o.q.tick(1/60, 0, -mv*2.2, 0); }
    else { o.q.arms[0].rotation.set(0.25 + Math.sin(t*2.2 + x*3)*0.3*(Math.sin(t*0.7 + z) > 0.3 ? 1 : 0), 0, -0.1); o.q.root.rotation.z = Math.sin(t*0.8 + x)*0.03; } }
}
function prologSoulAt(S, t){   // Weg der Seele der alten Frau
  const V = S.vg.position, B = S.wBox, chest = new THREE.Vector3(V.x + (B.min.x + B.max.x)/2 - V.x, B.min.y + (B.max.y - B.min.y)*0.6, V.z + (B.min.z + B.max.z)/2 - V.z + 0.15);
  const jar = S.jars[S.tgtGod].getWorldPosition(new THREE.Vector3()), th = Math.atan2(jar.z, jar.x);
  const edge = new THREE.Vector3(Math.cos(th)*400, CITY_Y + 45, Math.sin(th)*400);
  if (t < 13){ const k = csm(cseg(t, 10.6, 13)); return chest.clone().add(new THREE.Vector3(Math.sin(t*1.3)*0.25*k, k*2.4, Math.cos(t*1.1)*0.2*k)); }
  if (t < 20){ const f = cseg(t, 13, 19.8), st = chest.clone().add(new THREE.Vector3(Math.sin(13*1.3)*0.25, 2.4, Math.cos(13*1.1)*0.2));
    return st.clone().add(new THREE.Vector3(Math.sin(f*7)*3*f, Math.pow(f, 1.6)*700, Math.cos(f*5)*3*f)); }
  if (t < 23){ const f = csm(cseg(t, 20, 23)); return new THREE.Vector3(Math.cos(th)*74, CITY_Y - 150 + 120*f, Math.sin(th)*74); }
  const f = csm(cseg(t, 23, 27.6)), a = new THREE.Vector3(Math.cos(th)*74, CITY_Y - 30, Math.sin(th)*74), b = new THREE.Vector3(Math.cos(th)*46, CITY_Y + 26, Math.sin(th)*46);
  const q = a.clone().multiplyScalar((1 - f)*(1 - f)).add(b.multiplyScalar(2*f*(1 - f))).add(jar.clone().multiplyScalar(f*f)); return q;
}
function updatePrologue(S, t, dt){
  const V = S.vg.position, cam = camera.position, look = new THREE.Vector3(), _a = new THREE.Vector3();
  const morning = t >= 35;
  // ---------- Himmel: Abendrot im Dorf, hell oben, Morgen beim Wiederkehren
  const up = t < 23 ? csm(cseg(t, 15, 22)) : 1;
  if (!morning) S.sky.setHex(0xe9a27e).lerp(new THREE.Color(0x9ec8ef), up); else S.sky.setHex(0xd8e8f6).lerp(new THREE.Color(0xfff0d8), 0.35);
  S.fog[0] = t < 23 && t > 13 ? 3200 : 700; S.fog[1] = t < 23 && t > 13 ? 11500 : (morning ? 5200 : 3800);
  if (t >= 23 && t < 35){ S.fog[0] = 3200; S.fog[1] = 11500; }
  S.vLamps.forEach(l => l.intensity = morning ? 0 : 1.2 + Math.sin(t*3 + l.position.x)*0.1);
  for (const f of S.flies){ f.m.visible = !morning && t < 23; f.m.position.set(f.x + Math.sin(t*0.7 + f.ph)*0.8, f.y + Math.sin(t*1.3 + f.ph)*0.3, f.z + Math.cos(t*0.6 + f.ph)*0.8); }
  updateFolk(S, t);
  // ---------- die alte Frau: atmet, schläft friedlich ein; am Morgen ist die Bank leer
  { const sl = csm(cseg(t, 8.4, 11)), br = 1 + Math.sin(t*1.6)*0.012*(1 - sl); S.woman.visible = !morning; S.woman.rotation.x = sl*0.2; S.woman.scale.set(1, br, 1); S.wParts.arms.forEach((a, i) => a.rotation.set(0.5 - sl*0.3, 0, (i ? -0.12 : 0.12)*(1 - sl))); }
  // ---------- Seelenbündel kreisen ruhig; das Ziel-Bündel leuchtet auf, als die Seele ankommt
  const pulse = csm(cseg(t, 27.4, 28)) - csm(cseg(t, 28.2, 30));
  S.jars.forEach((j, i) => { const w = S.jw[i] + (i === S.tgtGod && t > 27.6 ? 0.05 : 0), cnt = Math.round(8 + w*55);
    j.scale.setScalar(1 + (i === S.tgtGod ? pulse*0.6 : 0)); j.material.color.setHex(0xcfe8ff);
    j.userData.dots.forEach((d, k) => { d.visible = k < cnt; if (!d.visible) return; const u = d.userData, a = u.ph + t*u.sp*0.7, rr = u.r*(1 + 0.08*Math.sin(t*2 + k)), ring = Math.sqrt(1 - u.u*u.u); d.position.set(Math.cos(a)*rr*ring, u.u*rr*0.8, Math.sin(a)*rr*ring); d.scale.setScalar(u.s); });
    j.userData.core.scale.setScalar((0.35 + w*0.5)*0.6*(1 + (i === S.tgtGod ? pulse : 0))); j.userData.core.material.color.copy(j.material.color); });
  for (const T of S.tendrils) T.beads.forEach(m => m.visible = false);
  // ---------- viele kleine Seelen steigen ruhig aus der Welt auf (nur in der Stadt sichtbar)
  { const IM = S.soulIM, col = new THREE.Color(0xd8ecff); let n = 0; const near = t >= 23 && t < 34.5, far = t >= 13 && t < 23;
    if (near || far) for (let i=0;i<120;i++){ const s2 = S.souls[i]; s2.t += dt*0.06*s2.sw; if (s2.t > 1){ s2.t -= 1; s2.g = S.pickJar(0); }
      const tgt = S.jars[s2.g].getWorldPosition(_a); let sx, sy, sz;
      if (near){ const ang = Math.atan2(s2.z, s2.x), rr = 68 + (Math.hypot(s2.x, s2.z)/S.R)*110; sx = Math.cos(ang)*rr; sz = Math.sin(ang)*rr; sy = CITY_Y - 45; } else { sx = s2.x; sz = s2.z; sy = terrH(s2.x, s2.z); }
      for (let k=0;k<3;k++){ const f = Math.max(0, s2.t - k*0.012), ease = near ? Math.pow(f, 2.5) : f*f, sw = (1 - f)*(near ? 3 : 40);
        _d.position.set(sx + (tgt.x - sx)*ease + Math.sin(f*9 + s2.ph)*sw, sy + (tgt.y - sy)*f, sz + (tgt.z - sz)*ease + Math.cos(f*7 + s2.ph)*sw); _d.rotation.set(0, 0, 0); _d.scale.setScalar((near ? 0.26 : 5)*(1 - k*0.28)*(f > 0.96 ? (1 - f)*25 : 1)); _d.updateMatrix(); IM.setMatrixAt(n, _d.matrix); IM.setColorAt(n, col); n++; } }
    IM.count = n; IM.instanceMatrix.needsUpdate = true; if (IM.instanceColor) IM.instanceColor.needsUpdate = true; }
  // ---------- die Seele der alten Frau
  const sOn = t > 10.6 && t < 27.8; S.pSoul.visible = sOn;
  if (sOn){ const p = prologSoulAt(S, t); S.pSoul.position.copy(p); const dist = cam.distanceTo(p), fadeIn = csm(cseg(t, 10.6, 11.8));
    S.pSoul.scale.setScalar(fadeIn*Math.max(1, dist/(t > 23 ? 45 : 16))*(t > 27 ? Math.max(0.05, (27.8 - t)/0.8) : 1)); }
  S.hist.unshift(S.pSoul.position.clone()); if (S.hist.length > 40) S.hist.pop();
  S.trail.forEach((m, k) => { const h = S.hist[(k + 1)*3]; m.visible = sOn && !!h && t > 11.5; if (m.visible){ m.position.copy(h); m.scale.setScalar(S.pSoul.scale.x*(1 - k/11)*1.1); } });
  // ---------- eine andere Seele kehrt zurück: verlässt das Bündel, sinkt hinab und wird zur Blüte
  const s2on = (t > 31.2 && t < 34.6) || (t > 35 && t < 40.2); S.soul2.visible = s2on;
  if (s2on){ let p;
    if (t < 34.6){ const jar = S.jars[2].getWorldPosition(_a), th = Math.atan2(jar.z, jar.x), f = csm(cseg(t, 31.2, 34.4)); p = jar.clone().lerp(new THREE.Vector3(Math.cos(th)*80, CITY_Y - 40, Math.sin(th)*80), f); p.y = jar.y + 2.5*Math.sin(f*Math.PI) + (CITY_Y - 40 - jar.y)*f*f; }
    else { const f = csm(cseg(t, 35, 39.6)), fp = S.flower.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.55, 0)); p = fp.clone().add(new THREE.Vector3(Math.sin(t*1.4)*1.2*(1 - f), 22*(1 - f), Math.cos(t*1.1)*1.2*(1 - f))); }
    S.soul2.position.copy(p); S.soul2.scale.setScalar(Math.max(1, cam.distanceTo(p)/(t < 34.6 ? 45 : 16))*(t > 39.6 ? Math.max(0.05, (40.2 - t)/0.6) : 1)*csm(cseg(t, 31.2, 32))); }
  { const b = csm(cseg(t, 39.2, 41.5)); S.flower.visible = morning; S.flower.scale.setScalar(0.4 + b*0.9); S.petals.forEach((g, k) => { g.children[0].rotation.z = (1 - b)*1.2; g.children[0].position.x = 0.05 + b*0.12; }); S.flCore.scale.setScalar(0.5 + b*(1 + 0.3*Math.sin(t*4))); }
  // ---------- Kamera
  const W = S.woman.getWorldPosition(_a).clone().add(new THREE.Vector3(0, 1.0, 0));
  if (t < 13){ const k = csm(cseg(t, 0, 12.5)); cam.copy(V).add(new THREE.Vector3(5.5 - 3.9*k, 10 - 8.0*k, 40 - 35.2*k)); look.copy(W).lerp(S.pSoul.position, csm(cseg(t, 11, 13))*0.4); }
  else if (t < 20){ const p = S.pSoul.position, f = cseg(t, 13, 19.8); const off = new THREE.Vector3(3 + f*10, -2.5 - f*24, 6 + f*22); cam.copy(p).add(off); look.copy(p).add(new THREE.Vector3(0, off.length()*0.12, 0)); }
  else if (t < 23){ const k = csm(cseg(t, 20, 23)); cam.copy(S.path.getPointAt(0.8 + 0.2*k)); const a = 2.1; look.set(0, CITY_Y - 20, 0).lerp(_a.set(-Math.cos(a)*20, CITY_Y + 14.5, -Math.sin(a)*20), csm(cseg(t, 21, 23))); }
  else if (t < 35){ const ah = 2.1, swing = csm(cseg(t, 28.2, 31.2)), a = ah + (4.19 - ah)*swing + Math.max(0, t - 31.2)*0.02;
    const hc = _v1.set(Math.cos(a)*9, CITY_Y + 17.5, Math.sin(a)*9), hl = _v2.set(-Math.cos(a)*20, CITY_Y + 14.5, -Math.sin(a)*20);
    const b = 2.1 + (t - 23)*0.08, oc = new THREE.Vector3(Math.cos(b)*14, CITY_Y + 88, Math.sin(b)*14), ol = new THREE.Vector3(0, CITY_Y + 6, 0), k = csm(cseg(t, 24.6, 27.2));
    cam.copy(oc).lerp(hc, k); look.copy(ol).lerp(hl, k); }
  else { const fp = S.flower.getWorldPosition(new THREE.Vector3()), k = csm(cseg(t, 35, 41)), r = csm(cseg(t, 41, 46));
    cam.copy(fp).add(new THREE.Vector3(3.2 - k*1.6, 2.2 - k*1.1 + r*14, 5.5 - k*2.6 + r*10)); look.copy(fp).add(new THREE.Vector3(0, 0.6 + r*3, 0)); }
  camera.lookAt(look);
  // ---------- Überblendungen: weiß beim Wechsel in die Stadt und zurück; am Ende weiß, dann schwarz mit der Stimme
  const wf = Math.max(1 - Math.abs(t - 19.9)/0.6, 1 - Math.abs(t - 34.8)/0.6, csm(cseg(t, 43.2, 45.2))*(t < 45.6 ? 1 : 0));
  $('csFlash').style.background = '#fff'; $('csFlash').style.opacity = Math.max(0, wf);
  $('cut').style.background = `rgba(0,0,0,${Math.max(1 - csm(cseg(t, 0, 2.5)), t >= 45.6 ? 1 : 0)})`;
  const L = PRO_TXT.find(([a, b]) => t >= a && t < b); csSub(L ? L[2] : '');
  $('csTitle').style.opacity = 0;
  // Größe der Seelen erst nach der Kamera bestimmen (sonst springt sie bei Schnitten)
  if (S.pSoul.visible){ const d = cam.distanceTo(S.pSoul.position); S.pSoul.scale.setScalar(csm(cseg(t, 10.6, 11.8))*Math.min(6, Math.max(1, d/(t > 23 ? 45 : 16)))*(t > 27 ? Math.max(0.05, (27.8 - t)/0.8) : 1)); }
  if (S.soul2.visible){ const d = cam.distanceTo(S.soul2.position); S.soul2.scale.setScalar(Math.min(6, Math.max(1, d/(t < 34.6 ? 45 : 16)))*(t > 39.6 ? Math.max(0.05, (40.2 - t)/0.6) : 1)*csm(cseg(t, 31.2, 32))); }
  S.trail.forEach((m, k) => { if (m.visible) m.scale.setScalar(S.pSoul.scale.x*(1 - k/11)*1.1); });
  if (S.mtn) updateMountains(S, 0);
}
function playPrologue(after){ playIntro(after, true); }

// ============================================================ Erinnerungen: Stücke des alten Intro-Films, ausgelöst durch Fortschritt im Spiel
// Feste Reihenfolge: der nächste erfüllte Auslöser zeigt immer die nächste noch nicht gesehene Erinnerung.
const MEMS = [
  {n:1, title:'Die Stadt der Götter', from:0, to:29.6, cond:() => storyState().ruins.length >= 1, hint:'Betritt eine Ruine.'},
  {n:2, title:'Aurion verblasst', from:29.2, to:37.8, cond:() => bossCount() >= 1, hint:'Besiege einen Höhlenboss.'},
  {n:3, title:'Die Gier', from:37.2, to:46.8, cond:() => bossCount() >= 2, hint:'Besiege einen zweiten Höhlenboss.'},
  {n:4, title:'Der Sturz', from:46.4, to:64, cond:() => storyState().ruins.length >= 3 && G.level >= 15, hint:'Besuche drei Ruinen und erreiche Stufe 15.'},
];
function storyState(){ const s = G.story = G.story || {}; s.seen = s.seen || []; s.ruins = s.ruins || []; s.bosses = s.bosses || 0; return s; }
function bossCount(){   // auch alte Spielstände: besiegte Bosse aus der erreichten Tiefe jeder Höhle ableiten
  let d = 0; for (const id in (G.depth || {})) for (const f of Object.keys(BOSSES).map(Number)) if (G.depth[id] > f) d++;
  return Math.max(storyState().bosses, d); }
function nextMemory(){ const s = storyState(); return MEMS.find(m => !s.seen.includes(m.n)); }
let storyT = 0, storyWait = 0;
function storyTick(dt){
  storyT -= dt; if (storyT > 0) return; storyT = 0.5;
  if (CUT.on || mode !== 'over' || !G || player.dead) { storyWait = 0; return; }
  const s = storyState();
  for (const r of RUINS) if (Math.hypot(r.x - player.pos.x, r.z - player.pos.z) < 26 && !s.ruins.includes(r.id)) s.ruins.push(r.id);
  const m = nextMemory(); if (!m || !m.cond()){ storyWait = 0; return; }
  const fight = enemies.some(e => !e.dead && e.state !== 'idle' && e.state !== 'dying' && Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 24);
  if (overlay || fight){ storyWait = 0; return; }
  storyWait += 0.5; if (storyWait >= 2.5){ storyWait = 0; playMemory(m.n); }
}
function playMemory(n, replay){
  const m = MEMS[n - 1]; if (!m || CUT.on) return;
  const s = storyState(); if (!replay && !s.seen.includes(n)) s.seen.push(n);
  playIntro(() => { if (!replay){ const nx = nextMemory(); message(`Erinnerung ${n} von 5: ${m.title}`, '#e8c56e'); if (typeof saveGame === 'function') try { saveGame(); } catch (e){} } }, false, m);
}
function memOverlay(S, t){
  const a = S.mem, k = Math.max(1 - csm(cseg(t, a.from, a.from + 1.4)), csm(cseg(t, a.to - 1.4, a.to)));
  if (k > 0.005) $('cut').style.background = `rgba(0,0,0,${k})`;
  const tl = $('csTitle'); if (!S.memT){ S.memT = true; tl.innerHTML = `<small>Erinnerung ${a.n}</small>${esc(a.title)}`; }
  tl.style.opacity = csm(cseg(t, a.from + 0.6, a.from + 1.6)) - csm(cseg(t, a.from + 4, a.from + 5));
}
