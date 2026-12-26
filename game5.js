// ============================================================ Welt-Update
let worldT = 0, mmT = 0, mmYaw = 0, qT = 0;
function updateWorld(dt){
  worldT += dt; lifeTick(dt);
  drunkT = Math.max(0, drunkT - dt);
  { let c = 0; for (const e of enemies) if (!e.dead && (e.state === 'chase' || e.state === 'windup' || e.state === 'dash') && Math.hypot(e.pos.x-player.pos.x, e.pos.z-player.pos.z) < 16) c++; combatLvl += ((c ? Math.min(1, 0.4 + c*0.2) : 0) - combatLvl)*Math.min(1, dt*(c ? 1.5 : 0.4)); }
  if (mode === 'int'){ updateInterior(dt); return; }
  if (mode === 'dun'){ tunnelTick(dt); torch.position.set(player.pos.x, 3, player.pos.z); torch.intensity = 1.4 + Math.sin(worldT*11)*0.12; dunReveal(); return; }
  streamChunks(1);
  for (const s of ortTafeln){ const d = Math.hypot(s.position.x - player.pos.x, s.position.z - player.pos.z), o = Math.max(0, Math.min(1, (30 - d)/9)); s.visible = o > 0; s.material.opacity = o; }
  for (const h of houses){
    if (Math.abs(h.x-player.pos.x) > 30 || Math.abs(h.z-player.pos.z) > 30){ if (h.cut) setCut(h, false); continue; }
    const cs = Math.cos(camView.yaw), sn = Math.sin(camView.yaw), ex = h.x - player.pos.x, ez = h.z - player.pos.z, al = ex*sn + ez*cs, sd = Math.abs(ex*cs - ez*sn);   // liegt das Haus zwischen Kamera und Figur? (auch bei gedrehter Kamera)
    if (h.stump){ const cr = Math.abs(Math.cos(h.rot - camView.yaw)), sr = Math.abs(Math.sin(h.rot - camView.yaw)); setCut(h, al > 1 && al < h.r + 17 && sd < cr*h.w/2 + sr*h.d/2 + 1); } else setCut(h, al > -1 && al < h.r + 9 && sd < h.r + 2);
  }
  for (const wm of windmills) wm.rotation.z += dt*0.8;
  for (const c of critters){
    if (Math.abs(c.cx-player.pos.x) > 70 || Math.abs(c.cz-player.pos.z) > 70) continue;
    c.w -= dt;
    if (c.w <= 0){ c.w = rand(1.5,5); const [x, z] = rotP(c.cx, c.cz, c.rot, rand(-c.hw, c.hw), rand(-c.hd, c.hd)); c.tx = x; c.tz = z; }
    const dx = c.tx-c.g.position.x, dz = c.tz-c.g.position.z, d = Math.hypot(dx,dz);
    if (d > 0.2){ c.g.position.x += dx/d*c.sp*dt; c.g.position.z += dz/d*c.sp*dt; c.g.rotation.y = Math.atan2(-dx,-dz); c.g.position.y = Math.abs(Math.sin(worldT*10 + c.cx))*0.05; }
  }
  for (const n of npcs){
    if (Math.abs(n.t.x-player.pos.x) > n.t.r + 70 || Math.abs(n.t.z-player.pos.z) > n.t.r + 70) continue;
    n.w -= dt;
    if (n.w <= 0){ n.w = rand(3,8); const f = rand(0,1), sg = n.seg; n.tx = sg[0] + (sg[2]-sg[0])*f + rand(-1.5,1.5); n.tz = sg[1] + (sg[3]-sg[1])*f + rand(-1.5,1.5); }
    const dx = n.tx-n.g.position.x, dz = n.tz-n.g.position.z, d = Math.hypot(dx,dz);
    if (d > 0.3){ n.g.position.x += dx/d*1.4*dt; n.g.position.z += dz/d*1.4*dt; n.g.rotation.y = Math.atan2(dx, dz); }
  }
  for (const n of interact) if (n.mark) n.mark.position.y = 2.3 + Math.sin(worldT*3 + n.x)*0.12;
  // Sichere Orte
  const t = inTown(player.pos.x, player.pos.z, -0.5) || null;
  if (t !== player.safe){
    if (!started){ player.safe = t; }
    else if (t){
      if (!discovered.towns[t.id]){ discovered.towns[t.id] = true; sys(`Neuer Ort entdeckt: ${t.name}${t.city ? ' (Stadt)' : ''}. Labor, Händler und alle wichtigen Gebäude sind jetzt auf der Karte.`); }
      for (const I of INNS) if (I.t === t) markBuilding('inn', t, I.x, I.z, true);
      markTownAll(t);
      ortZeigen(t);
      player.respawn = t.id; player.safe = t; for (const e of enemies) if (e.state === 'windup' || e.state === 'chase'){ e.clearTel(); e.state = 'return'; }
      playMusic('town'); questProgress(); saveGame(false);
    } else { message(`Du verlässt ${player.safe.name}.`, '#ffe0c0'); player.safe = null; playMusic('over'); }
    if (started && t) discovered.towns[t.id] = true;
  }
  for (const cv of TIEFEN){
    const d = Math.hypot(player.pos.x-cv.x, player.pos.z-cv.z);
    cv.label.visible = d < 40 && !!discovered.caves[cv.id];
    if (d < 22 && !discovered.caves[cv.id]){ discovered.caves[cv.id] = true; sys(`Versteckter Ort entdeckt: ${cv.name}! (empfohlen ab Level ${cv.lvl}${waechterAb(cv, ', der Wächter ab Level ')})`); sfx('quest'); saveGame(false); }
  }
  qT -= dt; if (qT <= 0){ qT = 1; questProgress(); }
  reveal(player.pos.x, player.pos.z, 46);
}

// ============================================================ Hauptschleife
let last = performance.now(), pauseN = 0;
function frame(now){
  requestAnimationFrame(frame);
  const roh = Math.max(0, Math.min(0.05, (now-last)/1000)), dt = wuchtZeit(roh); last = now;   // das erste Bild kann einen Zeitstempel von vor dem Laden haben
  if (!isPaused()){
    if (mouseSeen){ plane.constant = -player.pos.y; ray.setFromCamera(mouseNdc, camera); ray.ray.intersectPlane(plane, mouseGround); if (mode === 'over') for (let k=0;k<4;k++){ plane.constant = -terrH(mouseGround.x, mouseGround.z); if (!ray.ray.intersectPlane(plane, mouseGround)) break; } }
    if (player.inCoach && overlay !== 'craft' && !riding) leaveCoach();
    if (riding) updateRide(dt); else if (!player.inCoach) updatePlayer(dt);
    wuchtTick(dt);
    updateRipples(dt);
    for (let i=enemies.length-1;i>=0;i--) enemies[i].update(dt);
    updateArcs(dt); updateHazards(dt);
    updateShots(dt); updateZiel(); updateFx(dt); updateCamps(dt); updateRuins(dt);
  }
  if (isPaused() || riding || player.inCoach) zielLinie.visible = zielRing.visible = false;
  updateWorld(isPaused() ? 0 : dt);
  yaw.position.copy(player.pos);
  const k = camSnap ? 1 : Math.min(1, dt*6 || 0.1); camSnap = false;
  const zoom = overlay === 'look';
  const LC = zoom ? lookCam() : null, off = zoom ? {x:0, y:LC.y + LC.up, z:LC.z} : camOffset(CAM); if (!zoom && devFliegt()){ const q = 1 + (DEV.h || 0)/45; off.x *= q; off.y *= q; off.z *= q; scene.fog.near += DEV.h*3; scene.fog.far += DEV.h*3.4; }
  const py = player.pos.y;
  let ty = py + off.y;
  if (mode === 'over' && !zoom){ for (const f of [0.35, 0.7, 1]){ const gh = groundH(player.pos.x + off.x*f, player.pos.z + off.z*f); if (gh + 2.5 > py + off.y*f) ty = Math.max(ty, gh + 2.5 + off.y*(1-f) + 1.5); } }
  camera.position.x += (player.pos.x+off.x-camera.position.x)*k; camera.position.y += (ty-camera.position.y)*k; camera.position.z += (player.pos.z+off.z-camera.position.z)*k;
  camera.lookAt(camera.position.x - off.x, py + (zoom ? camera.position.y - py - LC.up : 0.8), camera.position.z - off.z);
  if (!started && !window.__camOv){ const a = performance.now()*0.00006; camera.position.set(player.pos.x + Math.cos(a)*60, player.pos.y + 34, player.pos.z + Math.sin(a)*60); camera.lookAt(player.pos.x, player.pos.y + 2, player.pos.z); }
  if (CUT.on) updateCutscene(); else { filmTick(dt); aktTick(dt); halleTick(); lagerTick(dt); if (!isPaused()){ muedeTick(dt); buchTick(dt); } }
  umgTick(dt);
  if (typeof labTick === 'function') labTick(dt);
  if (typeof oldTick === 'function') oldTick();
  if (window.__camLook){ const o = window.__camLook; camera.position.set(player.pos.x + o[0], player.pos.y + o[1], player.pos.z + o[2]); camera.lookAt(player.pos.x + (o[3] || 0), player.pos.y + 1.4 + (o[4] || 0), player.pos.z + (o[5] || 0)); }
  if (window.__camAt){ const o = window.__camAt; camera.position.set(o.x, o.y, o.z); camera.lookAt(o.lx, o.ly, o.lz); }   // nur für Testbilder
  if (window.__camOv){ const o = window.__camOv; camera.position.set(o.x, o.y, o.z + o.y*0.35); camera.lookAt(o.x, 0, o.z); camera.far = 2000; camera.updateProjectionMatrix(); scene.fog.far = 5000; scene.fog.near = 4000; }
  if (!zoom && !CUT.on) wuchtKamera(roh);
  if (drunkT > 0) camera.rotation.z += Math.sin(worldT*1.3)*0.07*Math.min(1, drunkT/12);
  if (zoom){ yaw.rotation.y += (Math.PI + Math.sin(performance.now()*0.0005)*0.35*lookAuto + lookRot - yaw.rotation.y)*Math.min(1, 0.08 + dt*9); }
  { const P = CUT.at ? {x:CUT.at.x, y:terrH(CUT.at.x, CUT.at.z), z:CUT.at.z} : player.pos; sun.position.set(P.x + 14, P.y + 26, P.z + 9); sun.target.position.copy(P); }
  lookStudio(zoom); if (zoom) studioFrame();
  if (isPaused() && started && !zoom && !CUT.on && !riding){ if (pauseN++ % 4 === 0){ const h = POST && POST.hold; if (POST) POST.hold = true; drawFrame(); if (POST) POST.hold = h; } } else { pauseN = 0; drawFrame(); }   // hinter Menüs steht die Welt still: seltener zeichnen, dann reagieren Knöpfe sofort
  updatePops(isPaused() ? 0 : dt); updateGather(isPaused() ? 0 : dt); updateTutorial(dt); updateControls(dt); updateTips(dt); updateBolts(dt);
    if (!isPaused()){ updateMount(dt); updateFishing(dt); if (G.cls === 'priester' && !player.dead && player.hp < maxHp()) player.hp = Math.min(maxHp(), player.hp + dt*(1 + maxHp()*0.004)); } updateBubbles(isPaused() ? 0 : dt); if (!isPaused()) updateGuildVisitors(dt); if (!isPaused()) updateDayNight(dt); else if (mode === 'over') applySky(); { const inside = mode === 'over' && inHoch(player.pos.x, player.pos.z, -12), tgt = inside ? 0.13 : 1; canopyMat.opacity += (tgt - canopyMat.opacity)*Math.min(1, dt*3); canopyMat.depthWrite = canopyMat.opacity > 0.97; const tr = canopyMat.opacity < 0.985; if (canopyMat.transparent !== tr){ canopyMat.transparent = tr; canopyMat.needsUpdate = true; } } if (mode === 'over'){ updateWorkshops(dt); updateSmoke(dt); } updateAmbient(isPaused() ? 0 : dt); if (!isPaused()) updateWildlife(dt); if (overlay === "inv") updatePreview(dt);
  for (const e of enemies) e.updateUi();
  updateHud();
  mmT -= dt; if (mmT <= 0 || mmYaw !== camView.yaw && mmT < 0.066){ mmT = 0.1; mmYaw = camView.yaw; drawMinimap(); }   // beim Drehen der Kamera öfter
}
requestAnimationFrame(frame);
window.__fb = {camView, STADTBAU, ausblick, buildAusblick, duskK, OLDB, WUCHT, TEILCHEN, LINIEN, enterTunnel, tunnelNah, tunnelZiel, brettZettel, brettFest, openBoard, reception, brettDank, addRankPts, openBuch, hourOf, saveData, loadGame, camps, questsFor, questPoint, lagerSoll, frT:(x, z) => inLake(x, z, 6) ? "s" : inRiver(x, z, 6) ? "f" : inTown(x, z, 8) ? "D" : terrH(x, z) > 0.35 ? "b" : oldCityAt(x, z, 4) ? "S" : covered(x, z) ? "c" : RUINS.some(q => Math.hypot(q.x - x, q.z - z) < 15*q.size + 5) ? "R" : nearAB(x, z, 12) ? "A" : roadPath.some(s => segDist(x, z, s) < 3) ? "w" : ".", AUSF, AB_LUECKE, nele:{neleMoment, neleSt, NELE_MOMENTE},gebiete:() => aktGebiete(), PFAD, amPfad, gildeZiel, autoZiel, baumGemeint, ortTafeln, buch:{openBuch, buchTick, buchVoll, buchBonus, buchSchlaefer, buchFunde, HALTE, BUCH_SOM}, klima:{OLDC, LAGER, halle:() => enterBuilding(HALLE), muedeTick, muedeWert, muedeKraft, muedeTempo, umgOrt, UMG_ORT, get UMG(){ return UMG; }, get AC(){ return AC; }, get bus(){ return sfxBus; }}, drin:() => inside, som:{mobBild, SOM_ART, SOM_GRP, somOrt, somQuelle, labFuell, haltLesen, schrankNehmen, folgeZiel, questPoint, devFlug, labInfo:v => { labInfo = v; openLab(); }, WIRK, LAB_UP, sampleProps, needName, openLibrary}, a4:{SCHIFF, SIEDLER, JONA_NPC, heilFuer, aktKabine, aktBluete}, a3:{FUNDE, TURM, fundNehmen, aktSender, aktMarke, schutzFuer, aktNpc, dun:() => dun}, dev:{DEV, openDev, devHin, devLevel, devAkt, devFrei, devAlt, devZurueck, DEV_FILM}, camView, drawMinimap, weaponModel, limbs, body, dump:() => ({ITEMS, GEAR, WT, MEDS, POTION_RECIPES, STATIONS, ENCH, GRP, IC:Object.keys(IC), WT_ICON, SLOTS_EQ, INV_CATS}), LO:LOOK_OPTS, POST, RU, drawFrame, mus:() => ({cur:curTrack, vol:curNode && +curNode.g.gain.value.toFixed(2), mode:musicMode, h:+hourOf(G.clock).toFixed(1), ac:AC && AC.state}), chunks, folk:{FOLK, FOLK_T, AIR, FISCH, DUST}, makeHorse, houses, get cullN(){ return cullN; }, get rushV(){ return rushV; }, set rushV(v){ rushV = v; }, get mountMesh(){ return mountMesh; }, buildBody, buildWeapon, paintOps, hazards, castPattern, PATTERNS, get G(){ return G; }, setMounted: typeof setMounted === 'function' ? setMounted : null, grid, tgrid, bigObs, GRID, scene, renderer, ITEMS, POTION_RECIPES, STATIONS, roadPath, inLake, segDist, resolve, film:{FILME, playFilm, openFilmarchiv, csEnd}, kron:{KRON, LAGER, TIEFEN, openLager, lagerDa, lagerBau, altPlatz, redZone}, aktx:{AKT2, aktArchiv, NELE_NPC, halleNeu, aktLaden, aktSchritt, aktZiel, aktTick, aktRedet, aktJona, HALLE, AKT1, aktNpc}, get inside(){ return inside; }, labx:{lab, openLab, labTick, sampleProps, MEDS}, oldw:{oldGrid:() => OLD_GRID, OLDC, OLDB, DECKS, oldBlockAt, ABSEG, RIVERS, inWater, LAKES, inRiver, oldDeckAt}, RUINS, mapCanvas, HOME, HALF, TOWNS, LAKES, openRuinChest, camps, get musicHold(){ return musicHold; }, get musicMode(){ return musicMode; }, openClerk, openTrophies, openLibrary, rollDamage, xpNext, maxHp, get camera(){ return camera; }, CUT, caveGate, buildBody, openEnchant, shots, rangedAttack, GOPS, FENCE_OBS, get TUT_CAMP(){ return TUT_CAMP; }, tutStep, questsFor, setMounted, buildMount, Enemy, applyStart, playMusic, audioInit, get AC(){ return AC; }, get theme(){ return theme; }, get master(){ return master; }, player, enemies, camps, act, damagePlayer, openOverlay, closeOverlay, saveGame, readSave, TOWNS, CAVES, MOUNTAINS, discovered, interact, enterDungeon, leaveDungeon, get dun(){ return dun; }, addItem, openStation, talkTo, doInteract, get overlay(){ return overlay; }, get mode(){ return mode; }, MON, Enemy, COACH, openCoach, startRide, get riding(){ return riding; }, get bat(){ return bat; }, harvestHit, tgrid, terrH, groundH, chunks, gkey, GRID, camera, RANGES, LAKES, TITAN, HOCH, rentRoom, newDay, applySky, enterBuilding, leaveBuilding, openCivic, setMounted, get DOCKS(){ return DOCKS; }, buildInteriorFloor, doInteract, coachmanTalk, get dunChests(){ return dunChests; }, openChest, nightSpawns, isNight, get overlay(){ return overlay; }, inTown, inLake, buildBody, setPv:(r,z)=>{ pvRot=r; pvZoom=z; pvIdle=-999; }, econ:{have, canPay, takeItems, ITEMS, GEAR, MON, POTION_RECIPES}};
// Prüfbogen: viele Figuren auf einmal (nur für Tests)
window.__fb.sheet = (list, W = 1500, H = 1500, cols = 5) => { ensurePreview(); const sc = new THREE.Scene(); sc.background = new THREE.Color(0x6f8f78); sc.add(new THREE.HemisphereLight(0xcfe3ff, 0x4a5a3a, 0.58)); const d = new THREE.DirectionalLight(0xfff3df, 0.78); d.position.set(-2, 3, 3); sc.add(d); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), s = Math.floor(W/cols), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20); list = list || Array.from({length:cols*cols}, (_, i) => ({})); pvR.setPixelRatio(1); pvR.setSize(s, s, false); pvR._w = -1; list.forEach((o, i) => { const p = makeCharacter(Object.assign({}, LOOK_DEFAULT, o), o.eq || {}); p.root.rotation.y = Math.PI + (o.ry ?? 0.35); if (o.pose) o.pose(p); sc.add(p.root); const z = o.z || 0; cam.position.set(0, (o.cy ?? (z ? 1.75 : 0.98)) + 0.08, z || 5.2); cam.lookAt(0, o.cy ?? (z ? 1.75 : 0.98), 0); pvR.render(sc, cam); c.drawImage(pvR.domElement, (i % cols)*s, Math.floor(i/cols)*s); sc.remove(p.root); freeFig(p.root); }); pvR.setPixelRatio(Math.min(2, devicePixelRatio)); return cv.toDataURL(); };
}
