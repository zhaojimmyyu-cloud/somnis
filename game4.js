// ============================================================ Eingabe
const keys = {};
let mouseSeen = false, attackHeld = false, overlay = 'start', camSnap = true;
const isPaused = () => overlay !== null;
const mouseNdc = new THREE.Vector2(), mouseGround = new THREE.Vector3(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0,1,0), 0);
const stick = {x:0, z:0, id:null, ox:0, oy:0};
function moveVec(){
  let x = (keys.KeyD||keys.ArrowRight?1:0) - (keys.KeyA||keys.ArrowLeft?1:0) + stick.x, z = (keys.KeyS||keys.ArrowDown?1:0) - (keys.KeyW||keys.ArrowUp?1:0) + stick.z;
  const l = Math.hypot(x,z); if (l > 1){ x /= l; z /= l; } return new THREE.Vector3(x,0,z).applyAxisAngle(UPV, camView.yaw);   // W = nach oben auf dem Bildschirm, egal wie die Kamera gedreht ist
}
// ---------- Kamera drehen: mittlere Maustaste ziehen (oder Alt + linke Maustaste), Mausrad, rechte Maustaste ziehen, am Handy Doppeltippen und ziehen
const UPV = new THREE.Vector3(0, 1, 0);
const camView = {yaw:0, pitch:0.998, zoom:1};   // pitch 1 = Standardwinkel; kleiner = flacher
let camDrag = null;
function camRotate(dx, dy){ camView.yaw -= dx*0.006; }   // nur die Blickrichtung drehen – Winkel und Abstand bleiben fest
function camOffset(base){ const R = Math.hypot(base.y, base.z)*camView.zoom, a0 = Math.atan2(base.y, base.z), a = Math.max(0.35, Math.min(1.4, a0*camView.pitch));
  return {x:Math.sin(camView.yaw)*Math.cos(a)*R, y:Math.sin(a)*R, z:Math.cos(camView.yaw)*Math.cos(a)*R}; }
function camReset(){ camView.yaw = 0; camView.pitch = 0.998; camView.zoom = 1; message('Kamera zurückgesetzt.', '#cfe8ff'); }
addEventListener('keydown', e => {
  if (['Tab','Space','ArrowUp','ArrowDown'].includes(e.code)) e.preventDefault();
  keys[e.code] = true; if (e.repeat) return;
  if (overlay === 'start' || overlay === 'confirm' || riding) return;
  if (e.code === 'Escape'){ if (overlay === 'look' && (lookFirst || lookCls)) return; if (overlay === 'inv' && sel && invTab === 'inv'){ sel = null; renderInv(); return; } if (overlay) closeOverlay(); else openOverlay('menu'); return; }
  if (overlay === 'look') return;
  if (e.code === 'KeyC') return overlay === 'inv' && invTab === 'stats' ? closeOverlay() : (invTab = 'stats', sel = null, overlay === 'inv' ? renderInv() : openOverlay('inv'));
  if (e.code === 'Tab' || e.code === 'KeyI') return overlay === 'inv' && invTab === 'inv' ? closeOverlay() : (invTab = 'inv', sel = null, overlay === 'inv' ? renderInv() : openOverlay('inv'));
  if (e.code === 'KeyM') return overlay === 'map' ? closeOverlay() : openOverlay('map');
  if (e.code === 'KeyH' || e.key === '?') return overlay === 'help' ? closeOverlay() : openOverlay('help');
  if (isPaused()) return;
  if (e.code === 'KeyR'){ setMounted(!player.mounted); return; }
  if (e.code === 'KeyX'){ swapWeapon(); return; }
  if (e.code === 'Space') act.dodge(); else if (e.code === 'KeyQ') act.q(); else if (e.code === 'KeyE') act.e();
  else if (e.code === 'KeyF') doInteract();
  else if (e.code === 'Digit1') act.potion('heiltrank'); else if (e.code === 'Digit2') act.potion('ausdauertrank'); else if (e.code === 'Digit3') act.potion('krafttrank');
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; attackHeld = false; });
const cv = renderer.domElement;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mousemove', e => { mouseSeen = true; mouseNdc.set(e.clientX/innerWidth*2-1, -(e.clientY/innerHeight)*2+1); });
cv.addEventListener('mousedown', e => { if (e.button === 1 || (e.button === 0 && e.altKey)){ e.preventDefault(); camDrag = {x:e.clientX, y:e.clientY, t:performance.now()}; return; }
  if (isPaused() || riding) return; mouseSeen = true; if (e.button === 0){ attackHeld = true; act.attack(); } else if (e.button === 2) camDrag = {x:e.clientX, y:e.clientY, sx:e.clientX, t:performance.now(), right:true}; })   // rechts ziehen = drehen, rechts klicken = schwerer Schlag
addEventListener('mousemove', e => { if (!camDrag) return; if (camDrag.right && !camDrag.moved){ if (Math.abs(e.clientX - camDrag.sx) < 6) return; camDrag.moved = true; camDrag.x = e.clientX; } camRotate(e.clientX - camDrag.x, e.clientY - camDrag.y); camDrag.x = e.clientX; camDrag.y = e.clientY; });
addEventListener('mouseup', e => { if (!camDrag) return; if (camDrag.right){ if (e.button !== 2) return; if (!camDrag.moved && performance.now() - camDrag.t < 350 && !isPaused() && !riding) act.heavy(); } camDrag = null; });
cv.addEventListener('auxclick', e => { if (e.button === 1) e.preventDefault(); });
cv.addEventListener('dblclick', e => { if (e.altKey) camReset(); });
cv.addEventListener('wheel', e => { if (overlay) return; e.preventDefault();
  const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; camRotate(Math.max(-60, Math.min(60, d))*0.6, 0); }, {passive:false});   // Mausrad dreht, kein Zoom
// Touch wie auf einem Touchpad: Tippen = Angriff · Doppeltippen, Finger liegen lassen und ziehen = Kamera drehen (der andere Daumen kann weiterlaufen)
{ let id = null, sx = 0, sy = 0, lx = 0, t0 = 0, lastTap = -1e9, tapX = 0, tapY = 0, turn = false, far = false;
  cv.addEventListener('touchstart', e => { e.preventDefault(); if (id !== null) return; const t = e.changedTouches[0], now = e.timeStamp; id = t.identifier; sx = lx = t.clientX; sy = t.clientY; t0 = now; far = false; turn = now - lastTap < 380 && Math.hypot(sx - tapX, sy - tapY) < 70; }, {passive:false});
  cv.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches){ if (t.identifier !== id) continue; if (!far && Math.hypot(t.clientX - sx, t.clientY - sy) < 9) continue; if (!far){ far = true; lx = t.clientX; continue; } if (turn && !isPaused()) camRotate((t.clientX - lx)*1.25, 0); lx = t.clientX; } }, {passive:false});
  const end = e => { for (const t of e.changedTouches){ if (t.identifier !== id) continue; id = null; const now = e.timeStamp; if (!far && now - t0 < 260 && e.type === 'touchend'){ lastTap = now; tapX = sx; tapY = sy; if (!isPaused() && !riding) act.attack(); } else lastTap = -1e9; } }; cv.addEventListener('touchend', end); cv.addEventListener('touchcancel', end); }
addEventListener('mouseup', e => { if (e.button === 0) attackHeld = false; });
const zone = $('stickzone'), stickEl = $('stick'), knob = $('knob');
zone.addEventListener('pointerdown', e => { stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; const r = zone.getBoundingClientRect(); stickEl.style.left = (e.clientX-r.left)+'px'; stickEl.style.top = (e.clientY-r.top)+'px'; zone.setPointerCapture(e.pointerId); });
zone.addEventListener('pointermove', e => {
  if (e.pointerId !== stick.id) return;
  const dx = e.clientX-stick.ox, dy = e.clientY-stick.oy, l = Math.hypot(dx,dy), R = 55, nx = l ? dx/l : 0, ny = l ? dy/l : 0, c = Math.min(l,R);
  knob.style.transform = `translate(${nx*c}px,${ny*c}px)`; stick.x = l > 6 ? nx*c/R : 0; stick.z = l > 6 ? ny*c/R : 0;
});
const endStick = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.z = 0; knob.style.transform = ''; };
zone.addEventListener('pointerup', endStick); zone.addEventListener('pointercancel', endStick);
function tbtn(id, down, up){
  const el = $(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); el.classList.add('on'); if (!isPaused() && !riding) down(); });
  const off = () => { el.classList.remove('on'); if (up) up(); };
  el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
}
tbtn('tA', () => { attackHeld = true; act.attack(); }, () => { attackHeld = false; });
tbtn('tH', () => act.heavy()); tbtn('tQ', () => act.q()); tbtn('tE', () => act.e()); tbtn('tD', () => act.dodge());
tbtn('tP', () => act.potion('heiltrank')); tbtn('tR', () => setMounted(!player.mounted)); tbtn('tW', () => swapWeapon()); tbtn('tI', () => doInteract());
$('bHelp').onclick = () => { closeGear(); openOverlay('help'); }; $('bMap').onclick = () => openOverlay('map'); $('mm').onclick = () => openOverlay('map');
$('bStat').onclick = () => { if (overlay === 'inv' && invTab === 'inv') return closeOverlay(); invTab = 'inv'; sel = null; overlay === 'inv' ? renderInv() : openOverlay('inv'); };
$('bChar').onclick = () => { if (overlay === 'inv' && invTab === 'stats') return closeOverlay(); invTab = 'stats'; sel = null; overlay === 'inv' ? renderInv() : openOverlay('inv'); };
$('bMenu').onclick = () => { closeGear(); openOverlay('menu'); };
// Zahnrad oben links: klappt Menü, Steuerung und Touch auf
function closeGear(){ $('gear').classList.remove('open'); $('bGear').setAttribute('aria-expanded', 'false'); }
$('bGear').onclick = e => { e.stopPropagation(); const o = $('gear').classList.toggle('open'); $('bGear').setAttribute('aria-expanded', o ? 'true' : 'false'); };
document.addEventListener('pointerdown', e => { if (!$('gear').contains(e.target)) closeGear(); });
$('bTouch').onclick = () => { settings.touch = !settings.touch; saveSettings(); applyTouch(); };
const closeAny = el => { if (!started){ el.closest('.ov').style.display = 'none'; return; } closeOverlay(); };
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => closeAny(b);
for (const id of ['help','mapov','inv','craft','talk']) $(id).addEventListener('pointerdown', e => { if (e.target.id === id) closeAny($(id).firstElementChild); });

// ============================================================ Fenster
const OV = {help:'help', map:'mapov', menu:'menu', confirm:'confirm', inv:'inv', craft:'craft', talk:'talk', look:'look'};
function openOverlay(name){
  if (overlay && overlay !== name) closeOverlay(true);
  overlay = name; attackHeld = false;
  if (OV[name]) $(OV[name]).style.display = 'grid';
  if (name === 'map'){ mapCenterOnPlayer(); { const z = mapZu || folgePunkt(); mapZu = null; if (z) mapZeig(z); } requestAnimationFrame(drawBigMap); }
  if (name === 'inv') renderInv();
  if (name === 'look') renderLook();
  if (name === 'menu'){ updateSoundBtns(); $('mDev').style.display = settings.dev ? '' : 'none'; }
  $('paused').style.display = name === 'start' ? 'none' : 'block';
  if (name !== 'start') sfx('click');
}
function closeOverlay(){
  if (overlay === 'look' && !G.cls && G.look.cls){ delete G.look.cls; lookCls = false; buildBody(); }
  if (OV[overlay]) $(OV[overlay]).style.display = 'none';
  overlay = null; $('paused').style.display = 'none';
}
function updateSoundBtns(){ $('mMusic').innerHTML = `${sym('ui_musik')} Musik: ${settings.music === false ? 'aus' : 'an'}`; $('mSfx').innerHTML = `${sym('ui_effekte')} Effekte: ${settings.sfx === false ? 'aus' : 'an'}`; }
$('mMusic').onclick = () => { settings.music = settings.music === false; saveSettings(); setVolumes(); updateSoundBtns(); };
$('mSfx').onclick = () => { settings.sfx = settings.sfx === false; saveSettings(); setVolumes(); updateSoundBtns(); };

// ============================================================ HUD
let hudSy = '';
const SLOT_SY = {attack:'skill_schlag', heavy:'skill_schwer', q:'skill_wirbel', e:'skill_schild', dodge:'skill_rolle', pot:'skill_heilung', swap:'skill_wechsel'};
const SLOTS = [['attack','LMB','Angriff'],['heavy','RMB','Schwer'],['q','Q','Spezial'],['e','E','Schild'],['dodge','Space','Rolle'],['pot','1','Heilung'],['swap','X','Wechseln']];
$('skills').innerHTML = SLOTS.map(([k,h,t]) => `<div class="slot out" data-k="${k}"><small>${h}</small>${sym(SLOT_SY[k])}<span class="lb">${t}</span><div class="sh"></div><div class="cd"></div>${k === 'pot' ? '<span class="n" id="potN"></span>' : ''}</div>`).join('');
const slotEls = SLOTS.map(([k]) => [k, document.querySelector(`.slot[data-k="${k}"]`)]);
const touchCd = [['heavy','tH'],['q','tQ'],['e','tE'],['dodge','tD']].map(([k,id]) => [k, $(id).querySelector('.sh')]);
let hudT = 0;
// Anzeige nur anfassen, wenn sich der Text ändert (sonst zeichnet der Browser sie jedes Bild neu)
const hudText = (el, v) => { v = String(v); if (el.textContent !== v) el.textContent = v; };
function updateHud(){
  hudText($('lvl'), `Lv ${G.level}` + (G.pts > 0 ? `  (+${G.pts})` : ''));
  hudText($('ttl'), `${G.gold} Gold` + (G.title && !settings.touch ? ` · »${G.title}«` : ''));
  hudText($('zone'), mode === 'int' ? `${inside.kind === 'guild' ? 'Abenteurergilde' : inside.kind === 'hall' ? 'Rathaus' : inside.kind === 'schlaf' ? 'Schlafhalle' : inside.door.inn ? 'Gasthaus' : inside.door.hut ? 'Deine Hütte' : 'Wohnhaus'}${inside.door.hut ? '' : ' · ' + inside.t.name}${G.rank !== undefined ? ' · Rang ' + RANKS[G.rank] : ''}` : mode === 'dun' ? `${dun.cave.name} · ${ebText(dun.cave, dun.floor)}` : player.safe ? `${player.safe.name} · sicherer Ort` : (powerT > 0 ? `Kraft ${Math.ceil(powerT)} s` : ''));
  const mh = maxHp(), ms = maxSt();
  $('hpb').firstElementChild.style.width = (player.hp/mh*100)+'%'; hudText($('hpb').lastElementChild, `${Math.ceil(player.hp)} / ${mh}`);
  $('stb').firstElementChild.style.width = (player.st/ms*100)+'%'; hudText($('stb').lastElementChild, `Ausdauer ${Math.floor(player.st)}`);
  $('xpb').firstElementChild.style.width = (G.xp/xpNext()*100)+'%';
  $('dead').style.display = player.dead ? 'grid' : 'none';
  for (const [k,el] of slotEls){ if (k === 'attack' || k === 'swap') continue; const left = player.cd[k], tot = CD[k]; el.querySelector('.sh').style.height = (Math.min(1,left/tot)*100)+'%'; hudText(el.querySelector('.cd'), left <= 0.05 ? '' : left < 1 ? left.toFixed(1) : Math.ceil(left)); }
  for (const [k,sh] of touchCd) sh.style.height = (Math.min(1, player.cd[k]/CD[k])*100)+'%';
  hudText($('potN'), have('heiltrank')); hudText($('tPn'), have('heiltrank'));
  hudT -= 1; if (hudT <= 0){ hudT = 20; const w = weaponType(); { const k = w.ranged ? 'ort_bogenbauer' : 'skill_schlag'; if (hudSy !== k){ hudSy = k; for (const q of ['#tA .sy', '.slot[data-k="attack"] .sy']) document.querySelector(q).style.cssText = symPos(k); } } document.querySelector('.slot[data-k="attack"] .lb').textContent = w.n; document.querySelector('.slot[data-k="q"] .lb').textContent = w.ranged === 'magic' ? 'Sterne' : 'Wirbel'; document.querySelector('.slot[data-k="dodge"] .lb').textContent = player.mounted ? 'Sporen' : 'Rolle'; $('tD').querySelector('span').textContent = player.mounted ? 'Sporen' : 'Rolle'; const aw = altWeapon(); document.querySelector('.slot[data-k="swap"] .lb').textContent = aw ? WT[GEAR[aw.t].wt].n : 'Wechseln'; $('tW').style.display = aw && settings.touch ? '' : 'none'; const ik = aw ? aw.t : ''; if ($('tW').dataset.k !== ik){ $('tW').dataset.k = ik; $('tW').querySelector('span').innerHTML = aw ? `<i class="swi">${gearIcon(aw.t)}</i><b class="sws">⇄</b>` : '⇄'; } }
  // Interaktion
  let label = null;
  if (mode === 'dun'){ const n = dunNear(); label = n && n.label; }
  else if (mode === 'int'){ const n = intNear(); label = n && n.label; }
  else { nearInt = findInteract(); label = nearInt && intLabel(nearInt); }
  const pr = $('prompt'), tI = $('tI');
  if (label){ pr.textContent = settings.touch ? label : `[F] ${label}`; pr.style.display = settings.touch ? 'none' : 'block'; tI.firstElementChild.textContent = label; tI.style.display = 'grid'; }
  else { pr.style.display = 'none'; tI.style.display = 'none'; }
}

// ============================================================ Karte, Minimap, Nebel
const RV = 512, revealed = new Uint8Array(RV*RV), RCELL = (HALF*2)/RV;
const fogCanvas = document.createElement('canvas'); fogCanvas.width = fogCanvas.height = RV;
const fogCtx = fogCanvas.getContext('2d');
const FOG = 'rgba(27,36,37,.9)';
function resetFog(){ revealed.fill(0); fogCtx.clearRect(0,0,RV,RV); fogCtx.fillStyle = FOG; fogCtx.fillRect(0,0,RV,RV); }
resetFog();
const discovered = {towns:{}, caves:{}, bld:{}};
const BLD_ICON = {schlaf:['bed','#d8d0b9'], guild:['guild','#c0392b'], hall:['hall','#4a7ac0'], inn:['mug','#e8b040'], smith:['hammer','#9aa3ad'], tailor:['spool','#e8dfc8'], bowyer:['bow','#8a5a2a'], alch:['potion','#5ec45e'], labor:['potion','#e8c56e'], mage:['staff','#9ab0ff'], shop:['coin','#ffd84a'], cook:['steak','#d0564a'], coach:['coach','#c8a060'], temple:['sun','#ffe08a'], library:['book','#c8d8ff'], jewel:['gem','#9ae8ff'], bank:['chest','#e8c890'], stable:['horseshoe','#d8b080'], barracks:['swords','#ffb0a0'], arena:['swords','#ff9a6a'], thieves:['mask','#b0a0c8'], house:['key','#c8f0a0']};
const BLD_NAME = {schlaf:'Schlafhalle', guild:'Gilde', hall:'Rathaus', inn:'Gasthaus', coach:'Wagenstation', temple:'Tempel', library:'Bibliothek', jewel:'Juwelier', bank:'Lagerhaus', stable:'Stall', barracks:'Kaserne', arena:'Arena', thieves:'Diebesgilde', house:'Haus', labor:'Labor'};
const BLD_SY = {guild:'ort_gilde', hall:'ort_rathaus', inn:'ort_gasthaus', smith:'ort_schmiede', tailor:'ort_schneiderei', bowyer:'ort_bogenbauer', alch:'ort_alchemist', shop:'ort_haendler', cook:'ort_kueche', stable:'ort_pferd'};
const bldImg = {};
for (const k in BLD_ICON){ const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${IC[BLD_ICON[k][0]](BLD_ICON[k][1])}</svg>`); bldImg[k] = im; }
// Ankunft in einem Ort: alle wichtigen Gebäude kommen sofort auf die Karte
function markTownAll(t){
  for (const n of interact){ if (n.t !== t || n.off) continue; let k = null;
    if (n.type === 'station') k = n.st; else if (n.type === 'labor') k = 'labor'; else if (n.type === 'coach' || n.type === 'coachman') k = 'coach';
    else if (n.type === 'enter' && n.kind === 'civic') k = BLD_NAME[n.civ] ? n.civ : null; else if (n.type === 'enter' && (n.kind !== 'home' || n.inn)) k = n.st || (n.inn ? 'inn' : n.kind);
    if (k && (BLD_NAME[k] || (STATIONS[k] && STATIONS[k].n))) markBuilding(k, t, n.x, n.z, true); }
}
function markBuilding(kind, t, x, z, quiet){ if (!BLD_NAME[kind] && !STATIONS[kind]) return;
  const key = `${t.id}_${kind}_${Math.round(x)}`;
  if (discovered.bld[key]) return;
  discovered.bld[key] = {k:kind, x:Math.round(x), z:Math.round(z), t:t.id};
  if (!quiet) message(`Auf der Karte vermerkt: ${BLD_NAME[kind] || STATIONS[kind].n} in ${t.name}`, '#cfe8ff');
}
function reveal(x, z, rad){
  const ci = Math.floor((x+HALF)/RCELL), cj = Math.floor((z+HALF)/RCELL), rc = Math.ceil(rad/RCELL);
  for (let j=cj-rc;j<=cj+rc;j++) for (let i=ci-rc;i<=ci+rc;i++){
    if (i < 0 || j < 0 || i >= RV || j >= RV || revealed[j*RV+i]) continue;
    if (Math.hypot(i-ci, j-cj) > rc) continue;
    revealed[j*RV+i] = 1; fogCtx.clearRect(i,j,1,1);
  }
}
function redrawFog(){ fogCtx.clearRect(0,0,RV,RV); fogCtx.fillStyle = FOG; fogCtx.fillRect(0,0,RV,RV); for (let k=0;k<RV*RV;k++) if (revealed[k]) fogCtx.clearRect(k%RV, Math.floor(k/RV), 1, 1); }
// Himmelsrichtungen am Rand der großen Karte, wie auf der kleinen
const kartenRose = (w, h) => [['N', w/2, 20], ['O', w - 20, h/2], ['S', w/2, h - 20], ['W', 20, h/2]];
function drawIcons(c, toX, toY, big){
  // Namen erst sammeln, dann nach Wichtigkeit setzen: überlappt einer, rückt er nach oben oder unten
  const dp = big ? Math.min(2, devicePixelRatio || 1) : 1, belegt = big ? [...questTargets().filter(p => !p.r).map(p => [toX(p.x, p.z), toY(p.z, p.x), 16, 12]), ...kartenRose(c.canvas.width/dp, c.canvas.height/dp).map(q => [q[1], q[2], 13, 13])] : [], texte = [], schrift = (t, x, y, font, farbe, rand, rang) => texte.push({t, x, y, font, farbe, rand, rang});
  if (G.ruinMark != null && RUINS[G.ruinMark]){ const R = RUINS[G.ruinMark]; if (!ruinChestReady(R)) G.ruinMark = null; else { const x = toX(R.x, R.z), y = toY(R.z, R.x), s = big ? 9 : 6; c.lineWidth = 3; c.strokeStyle = '#e8c56e'; c.beginPath(); c.moveTo(x - s, y - s); c.lineTo(x + s, y + s); c.moveTo(x + s, y - s); c.lineTo(x - s, y + s); c.stroke(); } }
  // Gebirge immer als Umriss
  c.strokeStyle = 'rgba(220,215,200,.55)'; c.fillStyle = 'rgba(160,150,130,.28)'; c.lineWidth = 1.5;
  if (big) for (const T of [...TITAN, ...HOCH]){ const x = toX(T.x, T.z), y = toY(T.z, T.x); schrift(T.name, x, y, '700 italic 12px Inter, sans-serif', '#c8f0b0', 'rgba(0,0,0,.6)', 5); }
  if (big) for (const R of RANGES){ const x = toX(R.x, R.z), y = toY(R.z, R.x); schrift(R.name, x, y, '700 italic 13px Inter, sans-serif', '#f2eee4', 'rgba(0,0,0,.6)', 5); }
  if (false) for (const m of MOUNTAINS){ const x = toX(m.x, m.z), y = toY(m.z, m.x), s = m.r*(big ? 0.55 : 1)*Math.abs(toX(1)-toX(0)); if (s < 1) continue; c.beginPath(); c.moveTo(x-s, y+s*0.5); c.lineTo(x, y-s*0.7); c.lineTo(x+s, y+s*0.5); c.closePath(); c.fill(); c.stroke(); }
  if (big && typeof OLDC !== 'undefined') for (const C of OLDC){ const x = toX(C.x, C.z), y = toY(C.z, C.x); const n = C.name; schrift(n, x, y, '700 italic 15px Georgia, serif', '#c3b4dc', 'rgba(0,0,0,.7)', 3); symMal(c, 'zone_infektion', x, y - 26, 26); belegt.push([x, y - 26, 11, 11]); }   // Ruinenstädte: Violett = Krankheit
  for (const t of TOWNS){
    const known = discovered.towns[t.id]; if (!known && !big) continue;
    const x = toX(t.x, t.z), y = toY(t.z, t.x);
    c.fillStyle = known ? (t.city ? '#d8d0b9' : '#b7b99a') : 'rgba(183,185,154,.45)'; c.strokeStyle = '#20282b'; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, (t.city ? 7 : 5)*(big ? 1.3 : 1), 0, Math.PI*2); c.fill(); c.stroke();
    if (big){ schrift(t.name, x, y-13, `700 ${t.city ? 16 : 13}px Inter, sans-serif`, known ? '#ece4cd' : 'rgba(236,228,205,.72)', 'rgba(0,0,0,.8)', 2); }
  }
  { const x = toX(HOME.x, HOME.z), y = toY(HOME.z, HOME.x), s = big ? 7 : 5;   // eigene Hütte
    if (!symMal(c, 'zone_sicher', x, y, big ? 24 : 17)){ c.fillStyle = '#b08a5c'; c.strokeStyle = '#20282b'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - s, y + s*0.8); c.lineTo(x - s, y - s*0.1); c.lineTo(x, y - s); c.lineTo(x + s, y - s*0.1); c.lineTo(x + s, y + s*0.8); c.closePath(); c.fill(); c.stroke(); }
    if (big){ schrift('Deine Hütte', x, y - 17, '700 13px Inter, sans-serif', '#ffe0b0', 'rgba(0,0,0,.8)', 1); } }
  for (const l of LAGER) if (lagerDa(l)){ const x = toX(l.x, l.z), y = toY(l.z, l.x), q = big ? 8 : 6; c.fillStyle = '#747a5e'; c.strokeStyle = '#20282b'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - q); c.lineTo(x + q, y + q*0.8); c.lineTo(x - q, y + q*0.8); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#20282b'; c.beginPath(); c.moveTo(x, y - q*0.2); c.lineTo(x + q*0.35, y + q*0.8); c.lineTo(x - q*0.35, y + q*0.8); c.fill(); if (big){ schrift('Dein Lager', x, y + 22, '700 12px Inter, sans-serif', '#e6dcc0', 'rgba(0,0,0,.8)', 4); } }
  if (big) tunnelKarte(c, toX, toY);
  for (const cv of TIEFEN){
    const known = discovered.caves[cv.id];
    if (!known && !big) continue;
    const x = toX(cv.x, cv.z), y = toY(cv.z, cv.x); if (!known && Object.values(G.quests).some(q => q.type === 'visit' && !q.reached && q.place === 'cave:' + cv.id)) continue;   // das Questziel hat seine eigene Marke mit Namen
    if (!known){ c.globalAlpha = 0.55; c.fillStyle = '#87977b'; c.beginPath(); c.moveTo(x, y-6); c.lineTo(x+6, y+5); c.lineTo(x-6, y+5); c.closePath(); c.fill(); c.globalAlpha = 1; schrift('Eingang?', x, y - 10, '700 12px Inter, sans-serif', 'rgba(205,212,184,.6)', 'rgba(0,0,0,.35)', 6); continue; }
    if (symOk){ const q = big ? 24 : 18; c.fillStyle = 'rgba(32,40,43,.88)'; c.strokeStyle = '#87977b'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, q*0.62, 0, Math.PI*2); c.fill(); c.stroke(); symMal(c, 'ort_hoehle', x, y, q); }
    else { c.fillStyle = '#87977b'; c.strokeStyle = '#20282b'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y-7); c.lineTo(x+7, y+6); c.lineTo(x-7, y+6); c.closePath(); c.fill(); c.stroke(); }
    if (big){ const n = `${cv.name} (Lv ${cv.lvl})`; schrift(n, x, y-18, '700 13px Inter, sans-serif', '#cdd4b8', 'rgba(0,0,0,.8)', 3); }
  }
  // Besuchte Gebäude
  for (const b of Object.values(discovered.bld)){
    const x = toX(b.x, b.z), y = toY(b.z, b.x), sz = big ? 18 : 22, im = bldImg[b.k];
    if (x < -20 || y < -20 || x > c.canvas.width + 20 || y > c.canvas.height + 20) continue;
    c.fillStyle = 'rgba(32,40,43,.88)'; c.strokeStyle = '#b7b99a'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, sz*0.62, 0, Math.PI*2); c.fill(); c.stroke();
    if (!(BLD_SY[b.k] && symMal(c, BLD_SY[b.k], x, y, sz*1.02)) && im.complete) c.drawImage(im, x - sz/2, y - sz/2, sz, sz);
  }
  // Quest-Ziele
  const pulse = 0.5 + 0.5*Math.sin(performance.now()/260);
  const ZL = questTargets();
  if (ZL.some(p => p.x === CAVES[0].x && p.z === CAVES[0].z)){ c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#d9bd86'; c.globalAlpha = 0.85; for (const L of [PFAD.haupt, ...PFAD.neben]){ c.lineWidth = L === PFAD.haupt ? (big ? 2.4 : 4) : (big ? 1.2 : 2); c.beginPath(); L.forEach(([wx, wz], i) => c[i ? 'lineTo' : 'moveTo'](toX(wx, wz), toY(wz, wx))); c.stroke(); } c.restore(); }   // der Trampelpfad ist auch im Unerforschten zu sehen
  for (const p of ZL) if (p.r){   // Revier: unregelmäßiger Umriss, gestrichelt, leicht gefüllt
    c.beginPath(); for (let i = 0; i <= 40; i++){ const a = i/40*Math.PI*2, r = p.r*(1 + 0.13*Math.sin(a*2 + p.x) + 0.08*Math.sin(a*3 + p.z)), wx = p.x + Math.cos(a)*r, wz = p.z + Math.sin(a)*r; c[i ? 'lineTo' : 'moveTo'](toX(wx, wz), toY(wz, wx)); } c.closePath();
    c.fillStyle = 'rgba(255,138,60,.2)'; c.fill(); c.save(); c.setLineDash(big ? [9, 6] : [7, 5]); c.strokeStyle = '#ff8a3c'; c.lineWidth = big ? 2.5 : 3; c.stroke(); c.restore();
    if (big){ const x = toX(p.x, p.z), y = toY(p.z, p.x); schrift(p.q.title, x, y - 3, '800 14px Inter, sans-serif', '#ffc79a', 'rgba(30,12,2,.9)', 0); if (Math.abs(toX(p.x + p.r, p.z) - x) > 26) schrift(p.tiere.slice(0, 3).join(' · '), x, y + 14, '600 11px Inter, sans-serif', '#f4e2cf', 'rgba(30,12,2,.85)', 1); } }
  for (const p of ZL){ if (p.r) continue;
    const x = toX(p.x, p.z), y = toY(p.z, p.x), r = big ? 8 : 6, F = zielFarbe(p);
    c.strokeStyle = 'rgba(' + F.rgb + ',' + (0.35 + pulse*0.5) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r + 5 + pulse*4, 0, Math.PI*2); c.stroke();
    c.fillStyle = F.f; c.strokeStyle = F.d; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, Math.PI*2); c.fill(); c.stroke();
    if (big){ schrift(p.q.title, x, y - r - 12, '700 13px Inter', F.t, 'rgba(20,12,4,.85)', 0); }
  }
  c.save(); c.lineJoin = 'round'; c.textAlign = 'center'; c.lineWidth = 4;
  for (const q of texte.sort((a, b) => a.rang - b.rang)){
    c.font = q.font; const hb = c.measureText(q.t).width/2 + 3, hh = (parseInt(q.font.match(/(\d+)px/)[1]) + 3)/2;
    const dy = [0, -16, 16, -32, 32, 48, -48].find(d => !belegt.some(o => Math.abs(o[0] - q.x) < o[2] + hb && Math.abs(o[1] - (q.y + d - hh*0.6)) < o[3] + hh));
    if (dy === undefined && q.rang > 3) continue;
    const y = q.y + (dy || 0); belegt.push([q.x, y - hh*0.6, hb, hh]); c.strokeStyle = q.rand; c.strokeText(q.t, q.x, y); c.fillStyle = q.farbe; c.fillText(q.t, q.x, y);
  }
  c.restore();
}
function drawArrow(c, x, y, s, dreh = 0){
  const a = Math.atan2(player.face.x, -player.face.z) + dreh;
  c.save(); c.translate(x,y); c.rotate(a); c.fillStyle = '#ffffff'; c.strokeStyle = '#1a3a7a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0,-s); c.lineTo(s*0.7, s*0.8); c.lineTo(0, s*0.35); c.lineTo(-s*0.7, s*0.8); c.closePath(); c.fill(); c.stroke(); c.restore();
}
const mmC = $('mm'), mm = mmC.getContext('2d');
// Die kleine Karte dreht sich mit der Kamera: Oben auf der Karte ist immer vorn im Bild
function drawMinimap(){
  const W = mmC.width, D = camView.yaw, cD = Math.cos(D), sD = Math.sin(D), drehen = () => { mm.translate(W/2, W/2); mm.rotate(D); mm.translate(-W/2, -W/2); };
  mm.save(); mm.clearRect(0,0,W,W); mm.beginPath(); mm.arc(W/2,W/2,W/2,0,Math.PI*2); mm.clip();
  if (mode === 'dun'){ mm.save(); drehen(); drawDunMap(mm, W, true); mm.restore(); drawArrow(mm, W/2, W/2, 13, D); mm.restore(); compass(); return; }
  if (mode === 'int'){ mm.fillStyle = '#3a2614'; mm.fillRect(0,0,W,W); mm.save(); drehen(); const b = inside.bounds, k2 = W/40; mm.fillStyle = '#8a5a33'; mm.fillRect(W/2 + (b[0]-player.pos.x)*k2, W/2 + (b[2]-player.pos.z)*k2, (b[1]-b[0])*k2, (b[3]-b[2])*k2); mm.fillStyle = '#ffd84a'; for (const sp of inside.spots){ mm.beginPath(); mm.arc(W/2 + (sp.x-player.pos.x)*k2, W/2 + (sp.z-player.pos.z)*k2, 5, 0, 7); mm.fill(); } mm.restore(); drawArrow(mm, W/2, W/2, 13, D); mm.restore(); compass(); return; }
  const view = 150, k = W/view, px = player.pos.x, pz = player.pos.z;
  mm.fillStyle = '#eef3fa'; mm.fillRect(0,0,W,W); mm.save(); drehen();
  mm.drawImage(mapCanvas, toPx(px - view/2), toPx(pz - view/2), view*PXM, view*PXM, 0, 0, W, W);
  mm.imageSmoothingEnabled = true;
  paintOps(mm, px - view/2, pz - view/2, view, W); mapGrade(mm, W, W);
  mm.drawImage(fogCanvas, (px-view/2+HALF)/RCELL, (pz-view/2+HALF)/RCELL, view/RCELL, view/RCELL, 0, 0, W, W); mm.restore();
  const toX = (x, z) => W/2 + ((x-px)*cD - (z-pz)*sD)*k, toY = (z, x) => W/2 + ((x-px)*sD + (z-pz)*cD)*k;   // Punkte drehen, Symbole bleiben aufrecht
  drawIcons(mm, toX, toY, false);
  for (const n of interact) if (n.type === 'npc' && n.mark.visible && Math.hypot(n.x-px, n.z-pz) < view){ mm.fillStyle = '#ffd84a'; mm.font = '900 20px Inter'; mm.textAlign = 'center'; mm.fillText('!', toX(n.x, n.z), toY(n.z, n.x)+7); }
  mm.fillStyle = '#ff4a3a';
  for (const e of enemies){ if (e.dead) continue; mm.fillStyle = e.neutralIdle ? '#ffe8c0' : '#ff4a3a'; mm.beginPath(); mm.arc(toX(e.pos.x, e.pos.z), toY(e.pos.z, e.pos.x), e.mass > 2 ? 6 : 4, 0, Math.PI*2); mm.fill(); }
  drawArrow(mm, W/2, W/2, 13, D);
  // Pfeil am Rand zum nächsten Questziel
  const tg = questTarget();
  if (tg){ const dx = tg.x-px, dz = tg.z-pz, d = Math.hypot(dx,dz); if (d > view/2){ const a = Math.atan2(dz, dx) + D, r = W/2 - 16; mm.save(); mm.translate(W/2 + Math.cos(a)*r, W/2 + Math.sin(a)*r); mm.rotate(a); mm.fillStyle = zielFarbe(tg).f; mm.strokeStyle = zielFarbe(tg).d; mm.lineWidth = 2; mm.beginPath(); mm.moveTo(12,0); mm.lineTo(-8,-9); mm.lineTo(-8,9); mm.closePath(); mm.fill(); mm.stroke(); mm.restore(); } }
  mm.restore(); compass();
}
// Ziel eines Auftrags in der Welt (Jagd/Sammeln: nächstes passendes Monsterlager)
function questPoint(q, from){
  let p = null;
  if (q.type === 'visit' && !q.reached){ const [kind, id] = q.place.split(':'); p = kind === 'town' ? townById(id) : CAVES.find(c => c.id === id); }
  else if (q.type === 'depth' && !questDone(q)) p = CAVES.find(c => c.id === q.cave);
  else if (questDone(q)) p = q.giver === 'Rezeption' && interact.find(n => n.type === 'enter' && n.kind === 'guild' && n.t && n.t.id === q.town) || townById(q.town) || null;
  else if (q.type === 'hunt' || q.type === 'fetch'){
    const kinds = q.type === 'hunt' ? [q.kind] : Object.keys(MON).filter(k => MON[k].drop === q.item);
    let bd = 1e9; for (const c of camps){ if (!c.comp.some(k => kinds.includes(k))) continue; const d = Math.hypot(c.x-from.x, c.z-from.z) + (c.tut ? -30 : 0); if (d < bd){ bd = d; p = c; } }
  }
  return p;
}
function questTargets(){ const from = mode === 'int' ? {x:inside.door.x, z:inside.door.z} : player.pos, out = []; for (const q of Object.values(G.quests)){ const p = questPoint(q, from); if (p) out.push({x:p.x, z:p.z, q}); } { const L = aktGebiete(), a = !L.length && aktPunkt(); if (a) out.push(a); out.push(...L); } return out; }
// Farben der Ziele: Orange = Geschichte und Material für das Heilmittel, Gelb = Aufträge aus Gilde und Dörfern
const zielFarbe = p => p.heil ? {f:'#ff8a3c', rgb:'255,138,60', t:'#ffc79a', d:'#3a1604'} : {f:'#ffd84a', rgb:'255,216,74', t:'#ffe9a8', d:'#3a2a08'};
function questTarget(){
  { const p = folgePunkt(); if (p) return p; }   // der verfolgten Quest zeigt der Pfeil immer nach
  let best = null, bd = 1e9;
  for (const p of questTargets()){ const d = Math.hypot(p.x-player.pos.x, p.z-player.pos.z); if (d < bd){ bd = d; best = p; } }
  return best;
}
function compass(){
  const W = mmC.width, D = camView.yaw, R = W/2 - 16;
  mm.font = '800 22px Inter, sans-serif'; mm.textAlign = 'center'; mm.textBaseline = 'middle'; mm.lineWidth = 5; mm.strokeStyle = 'rgba(0,0,0,.85)';
  for (const [t,q,c] of [['N',-1,'#e9d9a8'],['O',0,'#fff'],['S',1,'#fff'],['W',2,'#fff']]){ const x = W/2 + Math.cos(q*Math.PI/2 + D)*R, y = W/2 + Math.sin(q*Math.PI/2 + D)*R; mm.strokeText(t,x,y); mm.fillStyle = c; mm.fillText(t,x,y); }
  mm.textBaseline = 'alphabetic';
}
const bigC = $('mapc'), bc = bigC.getContext('2d');
// Weltkarte: Querformat, Zoom (Mausrad, Finger, +/−) und Verschieben
const mv = {cx:0, cz:0, span:1800};
function fitMapCanvas(){
  const r = bigC.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width*dpr), h = Math.round(r.height*dpr);
  if (w && h && (bigC.width !== w || bigC.height !== h)){ bigC.width = w; bigC.height = h; }
  return dpr;
}
// Karte in den Farben der Oberfläche: ruhiges Moosgrün statt greller Wiesen
function mapGrade(c, w, h){ c.save(); c.globalCompositeOperation = 'color'; c.globalAlpha = 0.5; c.fillStyle = '#6f8262'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'multiply'; c.globalAlpha = 0.55; c.fillStyle = '#c9c8ae'; c.fillRect(0, 0, w, h); c.restore(); }
function drawBigMap(){
  const dpr = fitMapCanvas(), W = bigC.width, H = bigC.height;
  if (mode === 'dun'){ bc.fillStyle = '#050407'; bc.fillRect(0,0,W,H); const S = Math.min(W,H); bc.save(); bc.translate((W-S)/2, (H-S)/2); const [tx, tz] = drawDunMap(bc, S, false); drawArrow(bc, tx(player.pos.x), tz(player.pos.z), 12); bc.restore(); return; }
  mv.span = Math.max(220, Math.min(HALF*2.4, mv.span));
  const k = W/mv.span;
  mv.cx = Math.max(-HALF, Math.min(HALF, mv.cx)); mv.cz = Math.max(-HALF, Math.min(HALF, mv.cz));
  bc.setTransform(1,0,0,1,0,0); bc.fillStyle = '#20282b'; bc.fillRect(0,0,W,H);
  bc.save(); bc.translate(W/2 - (mv.cx + HALF)*k, H/2 - (mv.cz + HALF)*k); const s = k*2*HALF/mapCanvas.width; bc.scale(s, s);
  bc.imageSmoothingEnabled = true; bc.drawImage(mapCanvas, 0, 0);
  if (mv.span < 2200){ bc.restore(); bc.save(); paintOps(bc, mv.cx - mv.span/2, mv.cz - H/k/2, mv.span, W, 0, 0.7, H/k); bc.translate(W/2 - (mv.cx + HALF)*k, H/2 - (mv.cz + HALF)*k); bc.scale(s, s); }   // Straßen in voller Schärfe statt aus dem kleinen Übersichtsbild
  mapGrade(bc, mapCanvas.width, mapCanvas.height, true); bc.drawImage(fogCanvas, 0, 0, mapCanvas.width, mapCanvas.height); bc.restore();
  const toX = x => (x - mv.cx)*k + W/2, toY = z => (z - mv.cz)*k + H/2;
  bc.save(); bc.scale(dpr, dpr); const toXd = x => toX(x)/dpr, toYd = z => toY(z)/dpr;
  drawIcons(bc, toXd, toYd, true); { const pp = mode === 'int' ? inside.door : player.pos; drawArrow(bc, toXd(pp.x), toYd(pp.z), 12); }
  // Ziele außerhalb des Ausschnitts: Pfeil am Rand mit Namen und Entfernung
  { const w = W/dpr, h = H/dpr, pp = mode === 'int' ? inside.door : player.pos, da = [[w - 40, 120, 90], ...kartenRose(w, h).map(q => [q[1], q[2], 90])]; for (const p of questTargets()){ const x = toXd(p.x), y = toYd(p.z); if (x > 14 && x < w - 14 && y > 26 && y < h - 14) continue; const a = Math.atan2(y - h/2, x - w/2), m = Math.min((w/2 - 26)/Math.max(1e-6, Math.abs(Math.cos(a))), (h/2 - 30)/Math.max(1e-6, Math.abs(Math.sin(a)))), X = w/2 + Math.cos(a)*m; let Y = h/2 + Math.sin(a)*m; for (let i = 0; i < 6 && da.some(q => Math.abs(q[0] - X) < q[2] && Math.abs(q[1] - Y) < 26); i++) Y += Y < h/2 ? 28 : -28; da.push([X, Y, 150]);
    bc.save(); bc.translate(X, Y); bc.rotate(a); bc.fillStyle = zielFarbe(p).f; bc.strokeStyle = zielFarbe(p).d; bc.lineWidth = 2; bc.beginPath(); bc.moveTo(14, 0); bc.lineTo(-8, -10); bc.lineTo(-8, 10); bc.closePath(); bc.fill(); bc.stroke(); bc.restore();
    const t = `${p.q.title} · ${ruf(Math.hypot(p.x - pp.x, p.z - pp.z))} Ruf`, li = X > w/2; bc.font = '700 13px Inter, sans-serif'; bc.textAlign = Math.abs(X - w/2) < w*0.3 ? 'center' : li ? 'right' : 'left'; const tx = bc.textAlign === 'center' ? X : li ? X - 18 : X + 18, ty = bc.textAlign === 'center' ? Y + (Y < h/2 ? 28 : -18) : Y + 5; bc.lineWidth = 4; bc.strokeStyle = 'rgba(20,12,4,.9)'; bc.strokeText(t, tx, ty); bc.fillStyle = zielFarbe(p).t; bc.fillText(t, tx, ty); } }
  { const LG = [['#ff8a3c', 'Geschichte und Heilmittel'], ['#ffd84a', 'Aufträge']]; let x = 16; const y = 16; bc.font = '600 12px Inter, sans-serif'; bc.textAlign = 'left'; bc.textBaseline = 'middle'; const br = LG.reduce((s, l) => s + bc.measureText(l[1]).width + 36, 0); bc.fillStyle = 'rgba(32,40,43,.82)'; bc.fillRect(8, 5, br + 2, 23); for (const [f, t] of LG){ bc.fillStyle = f; bc.beginPath(); bc.arc(x + 4, y, 5, 0, 7); bc.fill(); bc.fillStyle = '#ece4cd'; bc.fillText(t, x + 14, y + 0.5); x += bc.measureText(t).width + 36; } bc.textBaseline = 'alphabetic'; }
  // Maßstab
  const Wd = W/dpr, Hd = H/dpr, kd = k/dpr, opts = [5,10,25,50,100,200], want = 120/kd/RUF, n = opts.find(o => o >= want) || 200, px = n*RUF*kd;
  bc.fillStyle = 'rgba(38,61,53,.88)'; bc.fillRect(10, Hd - 34, px + 20, 26); bc.strokeStyle = '#d8d0b9'; bc.lineWidth = 3; bc.beginPath(); bc.moveTo(20, Hd - 16); bc.lineTo(20 + px, Hd - 16); bc.moveTo(20, Hd - 22); bc.lineTo(20, Hd - 12); bc.moveTo(20 + px, Hd - 22); bc.lineTo(20 + px, Hd - 12); bc.stroke();
  bc.fillStyle = '#fbefd8'; bc.font = '700 12px Inter'; bc.textAlign = 'center'; bc.fillText(`${n} Ruf`, 20 + px/2, Hd - 21);
  bc.font = '800 22px Cinzel, serif'; bc.lineWidth = 5; bc.strokeStyle = 'rgba(0,0,0,.7)'; bc.lineJoin = 'round'; for (const [t, x, y] of kartenRose(Wd, Hd)){ bc.strokeText(t, x, y + 8); bc.fillStyle = t === 'N' ? '#e9d9a8' : '#fff'; bc.fillText(t, x, y + 8); }
  bc.restore();
}
let mapZu = null, mapNr = 0;
function mapZeig(p){ const pp = mode === 'int' ? inside.door : player.pos, r = bigC.getBoundingClientRect(), f = r.height ? r.width/r.height : 1.7; mv.cx = (pp.x + p.x)/2; mv.cz = (pp.z + p.z)/2; mv.span = Math.max(420, Math.abs(p.x - pp.x)*1.35, Math.abs(p.z - pp.z)*1.5*f); }   // dich und das Ziel zusammen ins Bild
function mapCenterOnPlayer(){ const pp = mode === 'int' ? inside.door : player.pos; mv.cx = pp.x; mv.cz = pp.z; }
{
  const ptrs = new Map(); let pinch0 = null;
  const zoomAt = (f, sx, sy) => { const r = bigC.getBoundingClientRect(), wx = mv.cx + (sx - r.width/2)/r.width*mv.span, wz = mv.cz + (sy - r.height/2)/r.width*mv.span; const ns = Math.max(220, Math.min(HALF*2.4, mv.span*f)); mv.cx = wx - (wx - mv.cx)*ns/mv.span; mv.cz = wz - (wz - mv.cz)*ns/mv.span; mv.span = ns; drawBigMap(); };
  bigC.addEventListener('wheel', e => { e.preventDefault(); const r = bigC.getBoundingClientRect(); zoomAt(e.deltaY > 0 ? 1.15 : 1/1.15, e.clientX - r.left, e.clientY - r.top); }, {passive:false});
  bigC.addEventListener('pointerdown', e => { bigC.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, {x:e.clientX, y:e.clientY}); if (ptrs.size === 2){ const [a,b] = [...ptrs.values()]; pinch0 = {d:Math.hypot(a.x-b.x, a.y-b.y), span:mv.span}; } });
  bigC.addEventListener('pointermove', e => { const p = ptrs.get(e.pointerId); if (!p) return; const r = bigC.getBoundingClientRect();
    if (ptrs.size === 1){ mv.cx -= (e.clientX - p.x)/r.width*mv.span; mv.cz -= (e.clientY - p.y)/r.width*mv.span; p.x = e.clientX; p.y = e.clientY; drawBigMap(); }
    else { p.x = e.clientX; p.y = e.clientY; const [a,b] = [...ptrs.values()], d = Math.hypot(a.x-b.x, a.y-b.y); if (pinch0 && d > 10){ mv.span = Math.max(220, Math.min(HALF*2.4, pinch0.span*pinch0.d/d)); drawBigMap(); } } });
  const up = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = null; };
  bigC.addEventListener('pointerup', up); bigC.addEventListener('pointercancel', up);
  $('mzIn').onclick = () => { mv.span /= 1.4; drawBigMap(); }; $('mzOut').onclick = () => { mv.span *= 1.4; drawBigMap(); }; $('mzZiel').onclick = () => { const L = questTargets(); if (mode === 'dun' || !L.length) return message('Du hast gerade kein Ziel.', '#ffe0a0'); const p = L[mapNr++ % L.length]; mapZeig(p); drawBigMap(); message(`Ziel: ${p.q.title}`, '#ffe9a8'); }; $('mzMe').onclick = () => { mapCenterOnPlayer(); drawBigMap(); };
  addEventListener('resize', () => { if (overlay === 'map') drawBigMap(); });
}

// ============================================================ Speichern
function hasStorage(){ try { localStorage.setItem('__t','1'); localStorage.removeItem('__t'); return true; } catch (e) { return false; } }
const STORAGE_OK = hasStorage();
function readSave(){ try { const s = localStorage.getItem(SAVE_KEY); if (s) return JSON.parse(s); } catch (e) {} return cloud && cloud.fallback || null; }
function readPrev(){ try { const s = localStorage.getItem(PREV_KEY); if (s) return JSON.parse(s); } catch (e) {} return cloud && cloud.prev || null; }
// ---------- Speichern: lokal + Sicherung + Cloud
// Schutz: Wird ein Spielstand eines ANDEREN Spiels mit höherem Level überschrieben, wandert er vorher in die Sicherung.
function guardOverwrite(newData){
  try {
    const old = readSave(); if (!old || !old.G) return;
    if ((old.G.gid || '') !== (newData.G.gid || '') && (old.G.level || 1) >= (newData.G.level || 1) && !(old.G.level === 1 && !old.G.xp)){ localStorage.setItem(PREV_KEY, JSON.stringify(old)); cloudPush('prev', old); }
  } catch (e){}
}
function saveData(){
  let bits = ''; for (let k=0;k<RV*RV;k+=6){ let v = 0; for (let b=0;b<6;b++) v = v*2 + (revealed[k+b] ? 1 : 0); bits += String.fromCharCode(48+v); }
  const pos = mode === 'dun' ? vorCave(dun.cave, 5) : mode === 'int' ? [inside.door.x, inside.door.z] : [player.pos.x, player.pos.z];
  return {v:3, wv:WORLD_V, dorf:90, G, pos, hp:player.hp, respawn:player.respawn, discovered, fog:bits, at:Date.now()};
}
let lastSaveOk = 0;
function saveGame(manual){
  if (!started && !manual || CUT.scene && CUT.scene.draussen) return;   // im Film kurz nach draußen geschaltet: der Ort der Figur stimmt dann nicht
  const data = saveData();
  if (STORAGE_OK){ try { guardOverwrite(data); localStorage.setItem(SAVE_KEY, JSON.stringify(data)); lastSaveOk = Date.now(); } catch (e) { if (manual) message('Speichern im Browser fehlgeschlagen.', '#ffb3a3'); } }
  cloudPush('save', data, manual);
  if (manual) message(cloud.ok ? 'Spiel gespeichert (Browser + Cloud).' : STORAGE_OK ? 'Spiel gespeichert.' : 'Speichern ist in diesem Browser nicht möglich.', STORAGE_OK || cloud.ok ? '#cfe8ff' : '#ffb3a3');
}
// Cloud-Speicher (pro Spieler privat, übersteht geleerte Browserdaten und Gerätewechsel)
const cloud = {ok:false, ref:null, busy:{}, pend:{}, last:0};
function cloudDoc(k){ return cloud.base ? cloud.base.doc(k) : null; }
async function cloudPush(k, data, force){
  if (!cloud.ok) return;
  if (k === 'save' && !force && Date.now() - cloud.last < 15000){ cloud.pend[k] = data; return; }
  if (cloud.busy[k]){ cloud.pend[k] = data; return; }
  cloud.busy[k] = true; if (k === 'save') cloud.last = Date.now();
  try { await cloudDoc(k).set({at:data.at || Date.now(), level:data.G.level, gid:data.G.gid || '', s:JSON.stringify(data)}); }
  catch (e){ if (e && e.code === 'unavailable'){ setTimeout(() => cloudPush(k, data, true), 3000 + Math.random()*2000); } }
  cloud.busy[k] = false;
  if (cloud.pend[k]){ const d = cloud.pend[k]; delete cloud.pend[k]; setTimeout(() => cloudPush(k, d, true), k === 'save' ? 15000 : 500); }
}
async function cloudGet(k){ try { const sn = await cloudDoc(k).get(); if (!sn.exists) return null; return JSON.parse(sn.data().s); } catch (e){ return null; } }
async function cloudInit(){
  try {
    if (!window.claude || !window.claude.use) return;
    const db = await window.claude.use('db'), user = await window.claude.use('user'); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    cloud.base = db.collection('data/users/' + id); cloud.ok = true;
    const c = await cloudGet('save'), l = readSave();
    if (c && (!l || (c.at || 0) > (l.at || 0) + 2000)){   // Cloud ist neuer → übernehmen
      if (l && STORAGE_OK) guardOverwrite(c);
      if (STORAGE_OK) try { localStorage.setItem(SAVE_KEY, JSON.stringify(c)); } catch (e){}
      cloud.fallback = c;
    } else if (l && (!c || (l.at || 0) > (c.at || 0))) cloudPush('save', l, true);
    const pc = await cloudGet('prev'); if (pc && STORAGE_OK && !localStorage.getItem(PREV_KEY)) try { localStorage.setItem(PREV_KEY, JSON.stringify(pc)); } catch (e){} else if (pc) cloud.prev = pc;
    if (!started && overlay === 'start') buildStart();
  } catch (e){}
}
setTimeout(cloudInit, 50);
// Umbenannte Orte (v71): Die Kürzel (gruenau …) bleiben für immer, nur Texte im Spielstand (Quests, Titel) werden übersetzt
const OLD_PLACES = {'Grünau':'Morgenrot', 'Eisenfurt':'Stahlwacht', 'Sonnenhall':'Sonnentrutz', 'Nebelwacht':'Sturmwehr', 'Kleeheim':'Wachtraum', 'Birkenfeld':'Windherz', 'Fuchsau':'Fuchsfeuer', 'Steinbach':'Klingenbach', 'Moorhain':'Glimmermoor', 'Seewinkel':'Stillwasser', 'Rabenstein':'Rabenruf'};
const newPlace = v => typeof v === 'string' ? v.replace(/Grünau|Eisenfurt|Sonnenhall|Nebelwacht|Kleeheim|Birkenfeld|Fuchsau|Steinbach|Moorhain|Seewinkel|Rabenstein/g, m => OLD_PLACES[m]) : v;
function renamePlaces(G){
  for (const q of Object.values(G.quests || {})) if (q) for (const k of ['title', 'intro', 'giver']) if (q[k]) q[k] = newPlace(q[k]);
  if (Array.isArray(G.titles)) G.titles = [...new Set(G.titles.map(newPlace))];
  if (G.title) G.title = newPlace(G.title);
}
// Magie raus (v72): Stäbe werden zu gleich starken Waffen (Seltenheit bleibt), Intelligenz-Punkte kommen zurück
const STAFF_TO = {pilgerstab:'eisenschwert', eichenstab:'langschwert', augenstab:'stahlklinge'};
function dropMagic(G){
  let n = 0; for (const g of G.gear || []) if (STAFF_TO[g.t]){ g.t = STAFF_TO[g.t]; n++; }
  const back = G.statV && G.stats && G.stats.INT > 1 ? G.stats.INT - 1 : 0; if (back){ G.stats.INT = 1; G.pts = (G.pts || 0) + back; }
  if (G.cls === 'magier' || G.cls === 'priester') G.cls = 'frei';
  if (n || back) setTimeout(() => sys(`Magie gibt es nicht mehr.${n ? ' Deine Stäbe wurden zu gleich starken Klingen.' : ''}${back ? ` ${back} Punkte aus Intelligenz kannst du neu verteilen.` : ''}`), 2200);
}
function loadGame(d){
  renamePlaces(d.G); dropMagic(d.G);
  G = Object.assign(freshState(), d.G); if (!d.G.statV){ G.statV = 2; G.cls = 'frei'; for (const k in G.stats) G.stats[k] = 1; G.pts = Math.max(0, (G.level || 1) - 1); G._respec = true; } if (!d.G.gid) G.gid = 'alt' + (d.G.nextUid || 0); if (d.G.tut === undefined) G.tut = 99; if (d.G.ep === undefined) G.ep = (G.level || 1)*20;
  { const C = CLASSES[G.cls]; if (C && C.alt && !G.gear.some(g => GEAR[g.t] && GEAR[g.t].slot === 'weapon' && !WT[GEAR[g.t].wt].ranged)){ const a = G.nextUid++; G.gear.push({uid:a, t:C.alt, r:0, b:{}}); G.altW = a; } } G.look = Object.assign({}, LOOK_DEFAULT, d.G.look || {}); player.pos.set(d.pos[0], 0, d.pos[1]); player.hp = Math.min(maxHp(), d.hp || maxHp()); player.st = maxSt(); player.respawn = d.respawn || 'gruenau';
  discovered.towns = (d.discovered && d.discovered.towns) || {}; discovered.caves = (d.discovered && d.discovered.caves) || {}; discovered.bld = (d.discovered && d.discovered.bld) || {};
  for (const k in discovered.bld) if (discovered.bld[k].k === 'mage') delete discovered.bld[k];
  { const q = {x:player.pos.x, z:player.pos.z}; for (let i = 0; i < 12; i++) resolve(q, 0.5, false); player.pos.x = q.x; player.pos.z = q.z; }   // Städte wurden umgebaut: nie in einem Haus aufwachen
  if ((d.wv || 1) < WORLD_V) migrateWorld(d);
  dorfUmzug(d);
  for (const I of INNS) if (discovered.towns[I.t.id]) markBuilding('inn', I.t, I.x, I.z, true);
  for (const t of TOWNS) if (discovered.towns[t.id]) markTownAll(t);
  revealed.fill(0);
  if (d.fog) for (let n=0;n<d.fog.length;n++){ let v = d.fog.charCodeAt(n)-48; for (let b=5;b>=0;b--){ const k = n*6+b; if (k < RV*RV) revealed[k] = v & 1; v >>= 1; } }
  if (!G.film){ G.film = {somnis:1, ausfall:1}; if (redZone(player.pos.x, player.pos.z) > 0.3) G.film.schlafzone = 1; setTimeout(() => sys('Neu: Das Opening liegt im Filmarchiv (Menü).'), 4200); }   // alte Spielstände: nicht von selbst abspielen
  else if (!G.film.ausfall && (G.hutWoke || G.level > 1 || G.xp)){ G.film.ausfall = 1; setTimeout(() => sys('Neu im Filmarchiv (Menü): „Als das Licht ausging“.'), 4200); }   // laufende Abenteuer: nur im Archiv
  for (const q of Object.values(G.quests || {})) if (q.type === 'hunt' && q.n === 5 && q.giver !== 'Rezeption' && q.giver !== 'Kaserne'){ q.n = 3; if (q.intro) q.intro = q.intro.replace('Besiege 5', 'Besiege 3'); }   // Dorfjagden brauchen seit Version 108 nur noch 3 Tiere
  aktLaden(d.G.akt);
  redrawFog(); buildBody(); buildWeapon(); buildGearLook(); updateMarks(); player.safe = null; player.mounted = false; buildMount(); updateMountBtn();
}
// Seit Version 90 haben die Dörfer einen neuen Ortsplan: Karteneinträge, eigenes Haus, Zimmer und Bett ziehen an die neue Stelle
function dorfUmzug(d){
  if (d.dorf >= 90) return; for (const k in discovered.bld){ const t = townById(discovered.bld[k].t); if (t && !t.city) delete discovered.bld[k]; }   // markTownAll trägt gleich alles neu ein
  for (const t of TOWNS){ if (t.city) continue; const alt = Object.keys(G.homes || {}).filter(k => k.startsWith(t.id + '_')), h = interact.find(n => n.type === 'enter' && n.civ === 'house' && n.t === t), inn = INNS.find(i => i.t === t);
    if (alt.length && h){ for (const k of alt) delete G.homes[k]; G.homes[t.id + '_' + Math.round(h.x)] = true; }
    if (G.bed && G.bed.t === t.id && !G.bed.hut && !G.bed.lager){ const z = alt.length && !G.room && h || inn || h; if (z){ G.bed.x = z.x; G.bed.z = z.z; } } if (G.room && G.room.t === t.id) G.room = null; }
}
// Alter Spielstand aus der früheren Welt: Fortschritt bleibt, Orte haben sich verschoben → vor die eigene Hütte, Ortsbezogenes bereinigen
function migrateWorld(d){
  G.hutOut = true; G.hutWoke = true;
  for (const [k, q] of Object.entries(G.quests || {})) if (q.town && !townById(q.town)) delete G.quests[k];
  let refund = 0; for (const k of Object.keys(G.homes || {})){ const t = townById(k.split('_')[0]); refund += t && t.city ? 2400 : 900; } G.homes = {}; if (refund){ G.gold += refund; setTimeout(() => sys(`Deine Häuser standen in der alten Welt – du bekommst ${refund} Gold zurück.`), 2600); }
  G.room = null; G.bed = {t:'gruenau', x:HUT_DOOR.x, z:HUT_DOOR.z, hut:true}; G.ruins = {}; G.ruinSeen = {};
  player.pos.set(START.x, 0, START.z); player.respawn = 'gruenau'; d.fog = null; discovered.bld = {};
  setTimeout(() => sys('Die Welt hat sich verändert. Du findest dich vor deiner eigenen Hütte im Wald wieder – dein Fortschritt ist erhalten.'), 1500);
}
function newGame(){
  try { if (mode === 'dun') leaveDungeon(); if (mode === 'int') leaveBuilding(); if (player.inCoach) leaveCoach(); } catch (e){}
  try { const old = readSave(); if (old && old.G && !(old.G.level === 1 && !old.G.xp)){ if (STORAGE_OK) localStorage.setItem(PREV_KEY, JSON.stringify(old)); cloudPush('prev', old); } } catch (e){}
  player.mounted = false; player.dead = false; fishing = null;
  G = freshState(); G.bed = {t:'gruenau', x:HUT_DOOR.x, z:HUT_DOOR.z, hut:true}; player.pos.set(START.x,0,START.z); player.hp = maxHp(); player.st = maxSt(); player.respawn = 'gruenau'; player.face.set(0,0,-1);
  discovered.towns = {}; discovered.caves = {}; discovered.bld = {}; resetFog();
  clearEnemies(); buildBody(); buildWeapon(); buildGearLook(); updateMarks(); player.safe = null;
}
setInterval(() => { if (started && !isPaused() && !player.dead) saveGame(false); }, 20000);
document.addEventListener('visibilitychange', () => { if (document.hidden && started) saveGame(false); attackHeld = false; last = performance.now(); });

// ============================================================ Startbildschirm
let started = false;
function buildStart(){
  const s = readSave(), m = $('startMenu'); $('startOpt').style.display = 'none'; m.style.display = '';
  const where = s ? (TOWNS.find(t => Math.hypot(t.x-s.pos[0], t.z-s.pos[1]) < t.r+40)?.name || 'Wildnis') : '';
  const ago = s && s.at ? Math.max(1, Math.round((Date.now() - s.at)/60000)) : 0, agoTxt = ago < 60 ? `vor ${ago} Min.` : ago < 1440 ? `vor ${Math.round(ago/60)} Std.` : `vor ${Math.round(ago/1440)} Tagen`;
  m.innerHTML = (s ? `<button class="btn main" id="sCont"><i>▶</i><span class="savecard">Weiterspielen<small>${esc(s.G.look && s.G.look.name || 'Abenteurer')} · Level ${s.G.level} · ${esc(where)} · Tag ${s.G.day || 1}</small><small>${s.G.gold} Gold · gespeichert ${agoTxt}</small></span></button>` : '')
    + `<button class="btn${s ? '' : ' main'}" id="sNew"><i>✦</i><span>Neues Abenteuer</span></button>`
    + `<button class="btn" id="sOpt"><i>⚙</i><span>Optionen</span></button><button class="btn" id="sHelp"><i>?</i><span>Steuerung</span></button>`;
  if (!$('sndHint') && !(typeof AC !== 'undefined' && AC && AC.state === 'running')){ const h = document.createElement('div'); h.id = 'sndHint'; h.textContent = '🔊 Tippe irgendwo, um die Musik zu starten'; h.style.cssText = 'margin-top:8px;font-size:12.5px;color:#f0d8a8;opacity:.85;animation:tutB 1.6s ease-in-out infinite'; $('loading').after(h); }
  $('loading').textContent = cloud.ok ? '☁ Dein Spielstand wird im Browser und in deinem Claude-Konto gespeichert.' : STORAGE_OK ? 'Dein Spielstand wird in diesem Browser gespeichert.' : 'Hinweis: In diesem Browser kann nicht gespeichert werden.';
  if (s) $('sCont').onclick = () => { loadGame(s); begin(); };
  $('sNew').onclick = () => { if (!s){ newGame(); begin(true); return; }
    m.innerHTML = `<div class="sconf"><b>Neues Abenteuer beginnen?</b><span>Dein aktueller Spielstand (Level ${s.G.level}, ${s.G.gold} Gold) wird als Sicherung aufbewahrt und kann unter Optionen wiederhergestellt werden.</span></div>
      <button class="btn main" id="cYes2"><i>✦</i><span>Ja, neu beginnen</span></button><button class="btn" id="cNo2"><i>↩</i><span>Abbrechen</span></button>`;
    $('cYes2').onclick = () => { newGame(); begin(true); };
    $('cNo2').onclick = () => buildStart(); };
  $('sHelp').onclick = () => { $('help').style.display = 'grid'; };
  $('sOpt').onclick = () => buildOptions();
}
function buildOptions(){
  const o = $('startOpt'), m = $('startMenu'); m.style.display = 'none'; o.style.display = '';
  const pct = v => Math.round((v ?? 1)*100);
  o.innerHTML = `<h3 style="margin:0;color:#f0d49a">Optionen</h3>
    <label>Musik <input type="range" min="0" max="100" value="${settings.music === false ? 0 : pct(settings.mv)}" id="oMus"></label>
    <label>Effekte <input type="range" min="0" max="100" value="${settings.sfx === false ? 0 : pct(settings.sv)}" id="oSfx"></label>
    <label>Erzähler <input type="range" min="0" max="100" value="${pct(settings.ev)}" id="oErz"></label>
    <label>Touch-Steuerung <button class="btn small" id="oTouch">${settings.touch ? 'an' : 'aus'}</button></label>
    <label>Grafik <button class="btn small" id="oGfx">${({niedrig:'Niedrig', mittel:'Mittel', hoch:'Hoch'})[settings.gfx] || 'Automatisch'}</button></label>
    <label>Bewegungsunschärfe zu Pferd <button class="btn small" id="oBlur">${settings.mblur === false ? 'aus' : 'an'}</button></label>
    <label>Wackeln bei Treffern <button class="btn small" id="oWack">${settings.wackeln === false ? 'aus' : 'an'}</button></label>
    <label>Bildrate anzeigen <button class="btn small" id="oFps">${settings.fps ? 'an' : 'aus'}</button></label>
    <label>Entwickler-Optionen <button class="btn small" id="oDev">${settings.dev ? 'an' : 'aus'}</button></label>${settings.dev ? '<div style="font-size:14px;text-align:left;opacity:.85;margin:-2px 0 6px">Im Spiel: Zahnrad → Menü → Entwickler. Auf der Karte tippen, um zu springen.</div>' : ''}
    <label>Schatten <button class="btn small" id="oShadow">${settings.noShadow ? 'aus' : 'an'}</button></label>
    <label>Sprache / Language <select id="oLang" class="btn small">${Object.entries(LANGS).map(([k, n]) => `<option value="${k}" ${(settings.lang || 'de') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
    <label>Spielstand <button class="btn small" id="oDel" ${readSave() ? '' : 'disabled'}>löschen</button></label>
    ${readPrev() ? `<label>Sicherung (Level ${readPrev().G.level}, ${readPrev().G.gold} Gold) <button class="btn small" id="oRest">wiederherstellen</button></label>` : ''}
    <button class="btn main" id="oBack" style="width:100%;margin-top:8px">Zurück</button>`;
  $('oMus').oninput = e => { const v = e.target.value/100; settings.music = v > 0; settings.mv = v || 0.0001; saveSettings(); setVolumes(); };
  $('oSfx').oninput = e => { const v = e.target.value/100; settings.sfx = v > 0; settings.sv = v || 0.0001; saveSettings(); setVolumes(); };
  if ($('oErz')) $('oErz').oninput = e => { settings.ev = e.target.value/100; saveSettings(); };
  $('oTouch').onclick = () => { settings.touch = !settings.touch; saveSettings(); applyTouch(); buildOptions(); };
  $('oGfx').onclick = () => { const l = ['', 'niedrig', 'mittel', 'hoch']; settings.gfx = l[(l.indexOf(settings.gfx || '') + 1) % 4]; saveSettings(); buildOptions(); message('Die neue Grafikstufe gilt ab dem nächsten Laden des Spiels.', '#d8d0b9'); };
  $('oWack').onclick = () => { settings.wackeln = settings.wackeln === false; saveSettings(); buildOptions(); };
  $('oFps').onclick = () => { settings.fps = !settings.fps; saveSettings(); buildOptions(); };
  $('oDev').onclick = () => { settings.dev = !settings.dev; if (!settings.dev) DEV.gott = false; saveSettings(); buildOptions(); };
  $('oBlur').onclick = () => { settings.mblur = settings.mblur === false; saveSettings(); buildOptions(); };
  $('oShadow').onclick = () => { settings.noShadow = !settings.noShadow; saveSettings(); renderer.shadowMap.enabled = !settings.noShadow; scene.traverse(o2 => { if (o2.material) o2.material.needsUpdate = true; }); buildOptions(); };
  $('oDel').onclick = () => { if (confirmDel()) { try { const cur = readSave(); if (cur) localStorage.setItem(PREV_KEY, JSON.stringify(cur)); localStorage.removeItem(SAVE_KEY); } catch(e){} cloud.fallback = null; if (cloud.ok) cloudDoc('save').delete().catch(() => {}); buildOptions(); } };
  if ($('oRest')) $('oRest').onclick = () => { const p = readPrev(), cur = readSave(); if (!p) return; try { if (cur) localStorage.setItem(PREV_KEY, JSON.stringify(cur)); localStorage.setItem(SAVE_KEY, JSON.stringify(Object.assign({}, p, {at:Date.now()}))); } catch (e){} cloud.fallback = Object.assign({}, p, {at:Date.now()}); cloudPush('save', cloud.fallback, true); if (cur) cloudPush('prev', cur); buildStart(); };
  $('oLang').onchange = e => { settings.lang = e.target.value; saveSettings(); location.reload(); };
  $('oBack').onclick = () => buildStart();
}
let delArm = 0;
function confirmDel(){ if (Date.now() - delArm < 3000) return true; delArm = Date.now(); $('oDel').textContent = 'wirklich? nochmal tippen'; return false; }
$('cYes').onclick = () => { $('confirm').style.display = 'none'; newGame(); begin(true); };
$('cNo').onclick = () => { $('confirm').style.display = 'none'; overlay = 'start'; };
$('mResume').onclick = () => closeOverlay();
$('mSave').onclick = () => { saveGame(true); closeOverlay(); };
$('mCut').onclick = () => { closeOverlay(); openFilmarchiv(); };
$('mTitle').onclick = () => { saveGame(true); closeOverlay(); if (mode === 'dun') leaveDungeon(); if (mode === 'int') leaveBuilding(); started = false; playMusic('title'); overlay = 'start'; $('start').style.display = 'grid'; document.body.classList.add('title'); buildStart(); };
$('bQuit').onclick = () => { closeGear(); $('mTitle').onclick(); message('Spiel gespeichert.', '#9ad0a0'); };
let beginning = false;
// Titelmusik: Browser erlauben Ton erst nach der ersten Berührung – dann startet das Titelthema
// (iPhone/iPad geben Ton erst bei „touchend“/„click“ frei – darum auf mehrere Ereignisse hören, bis der Ton wirklich läuft)
function titleMusic(){
  try {
    const fresh = !AC; audioInit(); if (!AC) return;
    if (AC.state !== 'running') AC.resume();
    // stummer Mini-Ton im Klick selbst: entsperrt Audio zuverlässig auf iOS
    const b = AC.createBuffer(1, 1, 22050), src = AC.createBufferSource(); src.buffer = b; src.connect(AC.destination); src.start(0);
    if (fresh) setVolumes();
    if (!started && musicMode !== 'title') playMusic('title');
    setTimeout(() => { if (AC.state === 'running'){ for (const ev of ['pointerdown','touchend','click','keydown']) document.removeEventListener(ev, titleMusic, true); const h = $('sndHint'); if (h) h.remove(); } }, 300);
  } catch (e){}
}
for (const ev of ['pointerdown','touchend','click','keydown']) document.addEventListener(ev, titleMusic, true);
function begin(fresh){
  if (beginning) return; beginning = true;
  $('loading').textContent = 'Welt wird geladen …'; $('startMenu').style.opacity = 0.5; $('startMenu').style.pointerEvents = 'none';
  try { audioInit(); setVolumes(); } catch(e){}
  setTimeout(() => { beginning = false; $('startMenu').style.opacity = ''; $('startMenu').style.pointerEvents = ''; begin2(fresh); }, 40);
}
function begin2(fresh){
  streamChunks(49); warmUp(2500);
  $('start').style.display = 'none'; $('confirm').style.display = 'none'; document.body.classList.remove('title'); overlay = null; started = true; camSnap = true; last = performance.now();
  musicMode = null; playMusic('over');
  if (fresh){ lookFirst = true; openOverlay('look'); }
  else if (G.film && !G.film.somnis) playFilm('somnis', nachOpening);   // im Opening geschlossen: noch einmal von vorn
  else if (G.film && !G.film.ausfall && !G.hutWoke && G.level === 1 && !G.xp) playFilm('ausfall', welcome);
  else { sys(`Willkommen zurück${G.look.name ? ', ' + G.look.name : ''}.`); if (G._respec){ delete G._respec; setTimeout(() => sys(`Neu: Es gibt keine Klassen mehr. Alle Werte stehen bei 1, du hast ${G.pts} Punkte zum Verteilen (Status).`), 1200); } }
}
function welcome(){
  showControls();
  if (!G.hutWoke && G.level === 1 && !G.xp && mode === 'over'){ G.hutWoke = true; wakeInHut(); setTimeout(() => sys('Du erwachst in deiner kleinen Holzhütte im Wald.'), 400); setTimeout(() => sys(`Willkommen, ${G.look.name || 'Wanderer'}.`), 1600); setTimeout(() => sys('Quest-Hinweis: Folge dem Waldweg nach Morgenrot – Dorfälteste Mira wartet am Brunnen.'), 2900); saveGame(false); return; }
  setTimeout(() => sys(`Willkommen, ${G.look.name || 'Wanderer'}.`), 300);
  setTimeout(() => sys('Quest-Hinweis: Sprich mit Dorfälteste Mira am Brunnen (gelbes !).'), 1700);
}
buildBody(); buildWeapon(); buildGearLook(); updateMarks(); buildStart();
// Welt schon im Hintergrund vorladen, während der Startbildschirm offen ist
{ const s0 = readSave(); if (s0 && s0.pos && !s0.dun && (s0.wv || 1) >= WORLD_V) player.pos.set(s0.pos[0], 0, s0.pos[1]); else player.pos.set(START.x, 0, START.z);
  const pre = setInterval(() => { if (started){ clearInterval(pre); return; } streamChunks(1); if (chunks.size >= 25 && warmUp(12)) clearInterval(pre); }, 60); }

// ---------- Tafeln über die Türen hängen (statt hoch über den Dächern)
for (const s of ortTafeln){ let b = null, bd = 10; for (const n of interact){ if (n.type !== 'enter' || n.kind === 'home' && !n.inn && !n.st || n.tafel) continue; const d = Math.hypot(n.x - s.position.x, n.z - s.position.z); if (d < bd){ bd = d; b = n; } } if (b){ b.tafel = s; s.position.set(b.x, 4.2, b.z); } else s.position.y = Math.min(s.position.y, 5); }
// ---------- Ortsname beim Betreten: erscheint groß im Bild und blendet wieder aus
let ortZuletzt = '', ortWann = 0;
function ortZeigen(t){ const el = $('ortName'), jetzt = performance.now(); if (ortZuletzt === t.id && jetzt - ortWann < 25000) return; ortZuletzt = t.id; ortWann = jetzt;
  el.innerHTML = `<b>${esc(t.name)}</b><i>${t.city ? 'Stadt' : 'Dorf'} · sicherer Ort</i>`; el.classList.remove('an'); void el.offsetWidth; el.classList.add('an'); }
