// ---------- Kampfgefühl: alles, was in dem Augenblick passiert, in dem die Klinge trifft
// Reihenfolge je Treffer: Blitz und Stauchen, Klang, Teilchen, Rückstoß, kurzer Stillstand, Wackeln. Stärke 0 = normal, 1 = wuchtig, 2 = tödlich, 3 = Endgegner besiegt
const WUCHT = {frost:0, lupe:0, pause:0, shake:0, t:0, plan:[]};
const TREFF_T = 0.06;   // so lange braucht die Klinge vom Ausholen bis nach vorne
const FROST = [0.04, 0.08, 0.06, 0.15], RUCK = [0, 0.0055, 0.003, 0.014];
// Woraus der Gegner besteht: bestimmt Klang und Teilchen
const STOFF = {golem:'stein', steinbaer:'stein', schnecke:'stein', titan:'stein', kaefer:'panzer', spinne:'panzer', wicht:'blatt', wolf:'blatt', pilz:'blatt', pilzhirsch:'blatt', waldschrat:'blatt', wiedergaenger:'blatt', brute:'blatt', troll:'blatt', slime:'schleim', kroete:'schleim', hydra:'schleim', auge:'schleim', flatterfisch:'schleim', glutwurm:'schleim', salamander:'schleim', skelett:'knochen', irrlicht:'licht'};
const stoffVon = e => e.tier >= 2 ? 'panzer' : STOFF[e.kind] || 'fell';
const waffenArt = w => w.ranged === 'arrow' ? 'pfeil' : w.ranged ? 'magie' : w.n === WT.axt.n ? 'axt' : w.n === WT.speer.n ? 'stich' : 'klinge';
// Rückstoß: aus der Schlagkraft (3 = normal … 12 = Betäuben) wird ein Tempo. 3 → rund ein halber Meter, 9 → knapp zweieinhalb. Schwere Gegner stehen fester
const stossTempo = k => 2.67*Math.pow(k, 0.72);
// Der Treffer zählt erst, wenn die Klinge vorne ist
function wuchtPlan(f){ WUCHT.plan.push({t:TREFF_T, f, m:mode}); }
// Nachts wird das Bild aufgehellt: der Blitz ist dort schwächer, damit er nicht blendet
const blitzLicht = () => mode === 'over' ? 0.4 + 0.6*Math.min(1, Math.max(0, (sun.intensity - 0.34)/0.44)) : 0.65;
// Zeit des Spiels: steht beim Treffer für Millisekunden still. Unabhängig von der Bildrate
function wuchtZeit(dt){
  const W = WUCHT; if (isPaused() || CUT.on){ W.frost = W.lupe = W.shake = 0; return dt; }
  W.pause = Math.max(0, W.pause - dt); let a = 0; if (W.frost > 0){ a = Math.min(dt, W.frost); W.frost -= a; dt -= a; }
  if (W.lupe > 0){ W.lupe -= dt; dt *= 0.3; } return dt + a*0.02;
}
function wuchtTick(dt){ const W = WUCHT; for (let i = 0; i < W.plan.length; i++){ const p = W.plan[i]; if ((p.t -= dt) > 0) continue; W.plan.splice(i--, 1); if (p.m === mode && !player.dead) p.f(); } TEILCHEN.tick(dt); }
function wuchtKamera(dt){ const W = WUCHT; if (W.shake < 0.0002) return; W.t += dt; W.shake *= Math.exp(-dt*11); if (settings.wackeln === false) return; camera.rotation.x += Math.sin(W.t*71)*W.shake; camera.rotation.z += Math.sin(W.t*53 + 1)*W.shake*0.8; }
const shakeCam = s => { WUCHT.shake = Math.max(WUCHT.shake, s); };
// Aufprall am Boden: je näher, desto stärker
function bodenRuck(x, z, s){ const d = Math.hypot(player.pos.x - x, player.pos.z - z); if (d < 12) shakeCam(s*(1 - d/12)); }
// Stillstand: nur einer je Schlag, danach kurz gesperrt, sonst stockt das Spiel bei vielen Gegnern und schnellen Waffen
function wuchtFrost(s, art){
  const W = WUCHT, fern = art === 'pfeil' || art === 'magie'; let f = FROST[s]; if (fern && s < 3) f = s ? 0.025 : 0;
  if (s === 0 && !fern) f = Math.min(f, 0.12/aspd());
  if (!f || W.pause > 0 && s < 3) { if (f > W.frost && W.frost > 0) W.frost = f; return; }
  W.frost = Math.max(W.frost, f); W.pause = f + 0.12; if (s === 3) W.lupe = 0.22;
}
// Alles zusammen, aufgerufen aus Enemy.hit
function wuchtTreffer(e, art, dir, stark, tot){
  const s = tot ? e.boss && !e.summoner ? 3 : 2 : stark ? 1 : 0, st = stoffVon(e), l = Math.hypot(dir.x, dir.z) || 1, dx = dir.x/l, dz = dir.z/l, r = Math.min(e.r*0.75, 1.1), y = e.pos.y + e.fly + Math.min(1.25, e.h*0.45);
  e.wu = {t:0.17, s:s ? 1 : 0.6, dx, dz};
  TEILCHEN.los(e.pos.x - dx*r, y, e.pos.z - dz*r, dx, dz, st, e.color, s, e.pos.y);
  sfx('tr_' + art); sfx('st_' + st); if (s) sfx('tr_wucht'); wuchtFrost(s, art); if (RUCK[s] && !(art === 'pfeil' && s < 3)) shakeCam(RUCK[s]);
}
// Stauchen und Zurückkippen: läuft über die äußere Gruppe, die sonst niemand verändert
function wuchtKoerper(e, dt){ const w = e.wu; if (!w) return; w.t -= dt; const k = Math.max(0, w.t/0.17)*w.s, q = k*Math.min(1, 1.2/e.mass + 0.25); if (w.t <= 0){ e.wu = null; e.g.scale.set(1, 1, 1); e.g.rotation.set(0, 0, 0); return; }
  e.g.scale.set(1 + q*0.14, 1 - q*0.2, 1 + q*0.14); e.g.rotation.set(w.dz*q*0.3, 0, -w.dx*q*0.3); }
// Teilchen: ein fester Vorrat, zwei Zeichenaufrufe, nichts wird im Kampf neu angelegt
const TEILCHEN = (() => {
  const N = 96, F = 40, geo = new THREE.OctahedronGeometry(1, 0), mk = (m, n) => { const o = new THREE.InstancedMesh(geo, m, n); o.setColorAt(0, new THREE.Color(1, 1, 1)); o.frustumCulled = false; o.visible = false; o.count = 0; scene.add(o); return o; };
  const teil = mk(new THREE.MeshLambertMaterial({color:0xffffff, flatShading:true}), N), funke = mk(new THREE.MeshBasicMaterial({color:0xffffff}), F);
  const tex = canvasTex(128, 128, (x, W, H) => { x.clearRect(0, 0, W, H); x.translate(64, 64); const g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-30, -30, 60, 60); x.fillStyle = '#fff'; for (let i = 0; i < 8; i++){ const L = i % 2 ? 30 : 60; x.rotate(Math.PI/4); x.beginPath(); x.moveTo(0, -5); x.lineTo(L, 0); x.lineTo(0, 5); x.fill(); } });
  const stern = Array.from({length:4}, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map:tex, transparent:true, depthWrite:false, depthTest:false, blending:THREE.AdditiveBlending, color:0xfff0cc, fog:false})); m.renderOrder = 9; m.visible = false; m.userData.t = 0; scene.add(m); return m; });
  // je Stoff: Maße (dünn, dick, lang), Farben (null = Farbe des Gegners), Schwerkraft, Funken
  const ART = {fell:[[0.035, 0.03, 0.17], null, 7, 0], blatt:[[0.11, 0.02, 0.16], [0x5f8a3c, 0x7a9a48, 0x6a4a2a, 0x8a6a3a], 5, 0], stein:[[0.11, 0.09, 0.12], [0x9a968c, 0x7a766e, 0xb0aca0], 17, 5], panzer:[[0.1, 0.035, 0.13], null, 15, 8], knochen:[[0.045, 0.045, 0.15], [0xe8e0cc, 0xcfc6ae], 15, 0], schleim:[[0.09, 0.09, 0.09], null, 14, 0], licht:[[0.05, 0.05, 0.05], [0xffd890], 2, 8]};
  const P = [], K = []; for (let i = 0; i < N; i++) P.push({t:0}); for (let i = 0; i < F; i++) K.push({t:0}); let pn = 0, kn = 0, sn = 0, an = false; const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), w = new THREE.Vector3(), c = new THREE.Color(), Z = new THREE.Vector3(0, 0, 1), r = (a, b) => a + (b - a)*Math.random();
  function zeig(m, L, dt, licht){ let n = 0; for (const p of L){ if (p.t <= 0) continue; p.t -= dt; if (p.t <= 0) continue; p.vy -= p.g*dt; p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt; if (p.y < p.b + 0.04){ p.y = p.b + 0.04; p.vy *= -0.3; p.vx *= 0.5; p.vz *= 0.5; } const k = Math.min(1, p.t*5);
      if (licht){ v.set(p.vx, p.vy, p.vz).normalize(); q.setFromUnitVectors(Z, v); w.set(0.028*k, 0.028*k, 0.24*k); } else { p.d += dt*p.dr; e.set(p.d, p.d*1.3, 0); q.setFromEuler(e); w.set(p.m[0]*p.s*k, p.m[1]*p.s*k, p.m[2]*p.s*k); }
      mx.compose(v.set(p.x, p.y, p.z), q, w); m.setMatrixAt(n, mx); m.setColorAt(n, c.setHex(p.c)); n++; } m.count = n; m.visible = n > 0; if (n){ m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } return n; }
  return {teil, funke, stern, zahl:() => teil.count + funke.count,
    los(x, y, z, dx, dz, stoff, farbe, s, boden){ const A = ART[stoff], n = [8, 14, 18, 36][s], kraft = [0.8, 1.2, 1.2, 1.6][s]; an = true;
      for (let i = 0; i < n; i++){ const p = P[pn++ % N], a = r(-1.1, 1.1), sp = r(1.2, 4.6)*kraft; Object.assign(p, {t:r(0.45, 0.8), x, y:y + r(-0.2, 0.25), z, vx:(dx*Math.cos(a) - dz*Math.sin(a))*sp, vz:(dz*Math.cos(a) + dx*Math.sin(a))*sp, vy:r(0.8, 3.6)*kraft, g:A[2], b:boden, d:r(0, 6), dr:r(-12, 12), s:r(0.7, 1.35)*(s === 3 ? 1.6 : 1), m:A[0], c:A[1] ? A[1][Math.floor(r(0, A[1].length))] : farbe}); }
      for (let i = 0; i < A[3]*(s ? 1.5 : 1); i++){ const p = K[kn++ % F], a = r(0, 6.28), sp = r(2.5, 6); Object.assign(p, {t:r(0.12, 0.3), x, y, z, vx:Math.cos(a)*sp - dx*1.5, vz:Math.sin(a)*sp - dz*1.5, vy:r(0.5, 4), g:12, b:boden, c:i % 2 ? 0xffd27a : 0xfff2c8}); }
      const m = stern[sn++ % 4]; m.userData.t = m.userData.max = s ? 0.11 : 0.08; m.userData.s = [0.8, 1.35, 1.35, 2.4][s]; m.userData.r = r(0, 0.8); m.position.set(x, y, z); m.visible = true; },
    tick(dt){ if (!an) return; let n = zeig(teil, P, dt) + zeig(funke, K, dt, true); for (const m of stern){ const u = m.userData; if (u.t <= 0){ m.visible = false; continue; } n++; const k = u.t/u.max; m.quaternion.copy(camera.quaternion); m.rotateZ(u.r); m.scale.setScalar(u.s*(1.25 - k*0.45)); m.material.opacity = Math.min(1, k*1.4)*0.9; u.t -= dt; } an = n > 0; }};
})();
