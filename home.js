// ============================================================ Die eigene Holzhütte im Wald: Startpunkt, Bett, Truhe
// Blockhütte aus Rundhölzern auf einer Lichtung im Heimwald. Die Tür zeigt zum Waldweg nach Morgenrot.
const HUT_DOOR = (() => { const d = homeDoor(); return {type:'enter', kind:'home', own:true, hut:true, t:TOWNS[0], x:d.x, z:d.z, rot:HOME.rot, seed:7}; })();
{
  const W = 6, D = 5; bauHuette();
  addBox(HOME.x, HOME.z, W/2 + 0.3, D/2 + 0.3, HOME.rot);
  interact.push(HUT_DOOR);
}
function enterHut(n){
  enterBuilding(n); player.safe = null;
  inside.spots.push({x:-2.5, z:-2.2, label:'Im eigenen Bett schlafen', fn:() => { const h = hourOf(G.clock); if (!(isNight() || h >= 18)) return message('Schlafen kannst du ab 18 Uhr.', '#ffe0a0'); G.bed = {t:'gruenau', x:HUT_DOOR.x, z:HUT_DOOR.z, hut:true}; goSleep(TOWNS[0]); }});
  inside.spots.push({x:2.5, z:-2.2, label:'Truhe öffnen', fn:() => openBank('Deine Truhe')});
  ib(new THREE.BoxGeometry(1.0, 0.6, 0.7), 0x7a4a22, 2.5, 0.3, -3.0); ib(new THREE.BoxGeometry(1.05, 0.1, 0.75), 0xd8b048, 2.5, 0.62, -3.0);
  jonasBett(); schrankBau();
  playMusic('over');
}
// Der Schrank: hier liegen die ersten Waffen (G.schrank = 1, solange sie noch drin sind)
const SCHRANK = {x:-0.6, z:-3.5};   // an der Rückwand, damit man von vorn hineinsieht
function schrankBau(){
  const {x, z} = SCHRANK, H = 0x6a4426, D = 0x4e3220, S = (w, h, d, c, a, y, b, ry = 0) => ib(new THREE.BoxGeometry(w, h, d), c, x + b, y, z - a, ry + Math.PI/2);
  S(0.08, 2.1, 1.7, D, 0.38, 1.05, 0); S(0.75, 0.08, 1.7, H, 0, 2.1, 0); S(0.75, 0.12, 1.7, H, 0, 0.06, 0); for (const s of [-1, 1]){ S(0.75, 2.1, 0.08, H, 0, 1.05, s*0.85); S(0.7, 1.95, 0.05, 0x7a5030, -0.66, 1.05, s*1.08, s*0.42); S(0.05, 0.12, 0.05, 0xb09050, -0.98, 1.05, s*1.2); } S(0.66, 0.05, 1.6, H, 0, 0.5, 0);
  inside.obs.push({x, z, r:0, box:true, hw:0.95, hd:0.45, c:1, s:0});
  if (G.schrank){ const g = inside.schrankG = new THREE.Group(), zeig = (t, y, b, rx, rz) => { const m = weaponModel(t, 0), q = new THREE.Group(); q.add(m); q.position.set(-0.12, y, b); q.rotation.set(rx, 0, rz); g.add(q); }; zeig('rost', 0.95, 0.38, Math.PI/2, 0); zeig('jagdbogen', 1.22, -0.36, 0, 0);
    const l = new THREE.PointLight(0xffd9a0, 0.55, 3.2); l.position.set(-0.7, 1.5, 0); g.add(l); for (let i = 0; i < 5; i++){ const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.8, 5), new THREE.MeshLambertMaterial({color:0xb09468})); p.position.set(0.12, 0.95, -0.02 + i*0.045); p.rotation.x = 0.05*(i - 2); g.add(p); } g.position.set(x, 0, z); g.rotation.y = Math.PI/2; intGroup.add(g); }
  inside.spots.push({x, z:z + 1.35, label:'Schrank öffnen', fn:schrankAuf});
}
function schrankNehmen(bogen){   // beides kommt mit, eins davon in die Hand
  if (!G.schrank) return; delete G.schrank; const s = G.nextUid++, b = G.nextUid++; G.gear.push({uid:s, t:'rost', r:0, b:{}}, {uid:b, t:'jagdbogen', r:0, b:{}}); G.equip.weapon = bogen ? b : s; G.altW = bogen ? s : b; addItem('pfeil', 25, true); addItem('heiltrank', 1, true);
  if (inside && inside.schrankG && mode === 'int') intGroup.remove(inside.schrankG); buildWeapon(); buildGearLook(); refreshInv(); hudT = 0; tutT = 0; sfx('equip'); saveGame(false);
}
function schrankAuf(){
  if (!G.schrank) return message('Der Schrank ist leer.', '#d8d0b9');
  const karte = (t, n, d, a) => `<button class="wc" data-nimm="${a}" style="cursor:pointer;text-align:center;font:inherit;color:inherit"><div class="wi" style="height:64px">${gearIcon(t)}</div><div class="wn">${n}</div><div class="wd">${d}</div><div class="btn go" style="margin-top:8px">In die Hand nehmen</div></button>`;
  civDialog('Dein alter Schrank', `<p>Hinter der knarrenden Tür liegen ein <b>Rostschwert</b> und ein <b>Bogen</b> mit 25 Pfeilen, dazu ein Heiltrank. Draußen sind <b>Somniden</b> unterwegs: Tiere und Pflanzen, die Somnis verändert hat. Ohne Waffe gehst du besser nicht hinaus.</p><p>Du nimmst beides mit. Was möchtest du zuerst in der Hand haben?</p><div class="wgrid">${karte('rost', 'Rostschwert', 'Für den Nahkampf. Kein Verbrauch.', 0)}${karte('jagdbogen', 'Jagdbogen', 'Aus der Ferne. Verbraucht Pfeile.', 1)}</div><p class="dim">Wechseln kannst du jederzeit mit X oder dem Knopf „Wechseln“.</p>`,
    {'[data-nimm]':b => { const q = +b.dataset.nimm; closeOverlay(); schrankNehmen(q); sys(`Ausgerüstet: ${q ? 'Jagdbogen' : 'Rostschwert'}. ${q ? 'Das Rostschwert' : 'Der Bogen'} hängt auf deinem Rücken.`); }});
}
// Neues Spiel: in der Hütte aufwachen
function wakeInHut(){
  G.bed = {t:'gruenau', x:HUT_DOOR.x, z:HUT_DOOR.z, hut:true};
  enterHut(HUT_DOOR); player.pos.set(-1.6, 0, -1.4); player.face.set(1, 0, 0.4); camSnap = true;
}
