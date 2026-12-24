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
  jonasBett();
  playMusic('over');
}
// Neues Spiel: in der Hütte aufwachen
function wakeInHut(){
  G.bed = {t:'gruenau', x:HUT_DOOR.x, z:HUT_DOOR.z, hut:true};
  enterHut(HUT_DOOR); player.pos.set(-1.6, 0, -1.4); player.face.set(1, 0, 0.4); camSnap = true;
}
