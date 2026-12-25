// ============================================================ Innenräume: Gilde (2 Etagen) und Rathaus
const intGroup = new THREE.Group(); intGroup.visible = false; scene.add(intGroup);
let inside = null, drunkT = 0, chatT = 3;
const RANKS = ['F','E','D','C','B','A','S'], RANK_PTS = [0,2,5,9,14,20,28];
const HALL_CHAT = ['Wie lange dauert das denn noch?','Ich will nur meinen Stempel …','Die Steuern sind wieder gestiegen!','Mein Zaun steht auf dem Grund des Nachbarn – sagt er.','Ruhe in der Halle!','Nächster!','Hat jemand meine Kuh gesehen?','Ich bringe Holz für die Stadtkasse.','Der Bürgermeister hört heute nur bis Sonnenuntergang zu.','Mein Neffe schläft seit gestern. Wo melde ich das?'];
const CHATTER = ['Prost!','Noch ein Schnaps!','Wart ihr schon im U-Bahnhof Waldrand?','Ein Geröllriese soll da unten hausen …','Hicks!','Mein Schwert ist größer als deins.','Ein Orgelrücken hat mich erwischt …','Auf die Gilde!','Wer zahlt die nächste Runde?','Im alten Depot fahren keine Bahnen mehr. Da wohnt jetzt was anderes.'];
function intResolve(p, r){
  const b = inside.bounds;
  p.x = Math.max(b[0]+r, Math.min(b[1]-r, p.x)); p.z = Math.max(b[2]+r, Math.min(b[3]-r, p.z));
  for (const o of inside.obs) pushOut(p, o, r);
}
function ib(geo, c, x, y, z, rot, m){ if (m && innenArt() && FACADES.includes(m)){ m = innenWand(); wandUV(geo); } const o = new THREE.Mesh(geo, m || (innenArt() ? altMat(c) : mat(c))); o.position.set(x, y, z); if (rot) o.rotation.y = rot; o.castShadow = true; o.receiveShadow = true; intGroup.add(o); return o; }
function room(W, D, floorTex, wallMat, doorSouth){
  if (floorTex === plankTex || inside.kind === 'smithy') floorTex = innenBoden() || floorTex;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({map:floorTex}));
  floorTex.repeat.set(W/5, D/5); fl.rotation.x = -Math.PI/2; fl.receiveShadow = true; intGroup.add(fl);
  const wh = 2.8, t = 0.5;
  ib(new THREE.BoxGeometry(W + t*2, wh, t), 0, 0, wh/2, -D/2 - t/2, 0, wallMat);
  ib(new THREE.BoxGeometry(t, wh, D), 0, -W/2 - t/2, wh/2, 0, 0, wallMat);
  ib(new THREE.BoxGeometry(t, wh, D), 0, W/2 + t/2, wh/2, 0, 0, wallMat);
  if (doorSouth){ for (const s of [-1,1]) ib(new THREE.BoxGeometry(W/2 - 1.6, 1.0, t), 0, s*(W/4 + 0.8), 0.5, D/2 + t/2, 0, wallMat); ib(new THREE.BoxGeometry(3.2, 0.1, 0.8), 0x3a2010, 0, 0.05, D/2 - 0.2); }
  inside.bounds = [-W/2, W/2, -D/2, D/2 + 0.3];
}
const intPerson = (x, z, c, rot, sit, extra) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot || 0; g.userData.folk = {k:Math.abs(Math.round(x*17 + z*31 + (c & 255))), c, spec:typeof extra === 'string' ? extra : null, sit, inside:true, ph:Math.random()*6}; intGroup.add(g); makeFolk(g); if (typeof extra === 'function') extra(g); return g; };
function buildGuild(floor){
  const t = inside.t;
  if (floor === 1){
    room(26, 18, plankTex, FACADES[2], true);
    // Bar
    ib(new THREE.BoxGeometry(8, 1.1, 1.0), 0x6a4426, 8, 0.55, -5); ib(new THREE.BoxGeometry(1.0, 1.1, 4), 0x6a4426, 4.5, 0.55, -6.5);
    ib(new THREE.BoxGeometry(8.4, 0.1, 1.2), 0x8a5a33, 8, 1.12, -5);
    ib(new THREE.BoxGeometry(10, 2.4, 0.4), 0x5a3a1e, 7.5, 1.6, -8.75);
    for (let i=0;i<14;i++){ const c = [0x3a8a4a,0x8a2a2a,0x2a4a8a,0xc8a030][i%4]; ib(cyl(0.1,0.1,0.38,6), c, 3.2 + i*0.6, 1.25 + (i%2)*0.75, -8.4); }
    for (const [x,z] of [[11.6,-7.4],[11.6,-5.8],[3.4,-8]]) ib(cyl(0.55,0.55,1.2,10), 0x7a5030, x, 0.6, z);
    inside.obs.push({x:8, z:-5, r:0, box:true, hw:4.2, hd:0.7, c:1, s:0}, {x:4.5, z:-6.5, r:0, box:true, hw:0.7, hd:2.2, c:1, s:0});
    const keeper = intPerson(8, -7.2, 0xe8e0d0, 0, false, 'cook');
    inside.spots.push({x:8, z:-4, label:'Wirt: Getränke und Essen', fn:() => openStation('tavern', t)});
    // Tische mit Gästen
    const tables = [[-6,-1],[0,1],[-8,4.5],[1,6],[-3,-5.5]];
    tables.forEach(([x,z], i) => {
      ib(cyl(1.1,1.1,0.12,12), 0x8a5a33, x, 0.85, z); ib(cyl(0.18,0.25,0.8,6), 0x5a3a1e, x, 0.4, z);
      inside.obs.push({x, z, r:1.2});
      for (let k=0;k<4;k++){ const a = k*Math.PI/2 + i, sx = x + Math.cos(a)*1.7, sz = z + Math.sin(a)*1.7; ib(cyl(0.3,0.3,0.5,8), 0x6a4426, sx, 0.25, sz);
        if ((k + i) % 3 !== 0){ const p = intPerson(sx, sz, [0x8c3a3a,0x3a6a8c,0x6a8c3a,0x8c6a3a,0x6a3a8c][(k+i)%5], Math.atan2(x-sx, z-sz) + Math.PI, true); inside.patrons.push(p);
          const mug = mesh(cyl(0.09,0.09,0.2,6), 0xc8a060); mug.position.set(x + Math.cos(a)*0.7, 0.98, z + Math.sin(a)*0.7); intGroup.add(mug); } }
    });
    // Kamin
    ib(new THREE.BoxGeometry(3.4, 2.6, 1.2), 0x8a847a, -12.4, 1.3, -2.5, Math.PI/2);
    ib(new THREE.BoxGeometry(1.8, 1.0, 0.6), 0x1a1210, -12.0, 0.5, -2.5, Math.PI/2);
    const fire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.8, 6), new THREE.MeshBasicMaterial({color:0xff8a2a})); fire.position.set(-11.8, 0.4, -2.5); intGroup.add(fire); inside.fx.push(fire);
    const fl = new THREE.PointLight(0xff9040, 1.5, 14); fl.position.set(-10.5, 1.5, -2.5); intGroup.add(fl); inside.fx.push(fl);
    inside.obs.push({x:-12.4, z:-2.5, r:0, box:true, hw:0.8, hd:1.8, c:1, s:0});
    // Aushängebrett
    ib(new THREE.BoxGeometry(3.6, 2.0, 0.15), 0x7a5030, -6, 1.6, -8.8);
    for (let i=0;i<7;i++) ib(new THREE.BoxGeometry(0.6, 0.75, 0.04), i%3 ? 0xf4ecd0 : 0xffe08a, -7.4 + (i%4)*0.95, 2.0 - Math.floor(i/4)*0.9, -8.7);
    // Trophäenwand: für jeden besiegten Wächter eine Plakette
    { const tro = guildTrophies(); for (let k=0;k<Math.min(8, tro.length);k++){ const pl = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.12), new THREE.MeshLambertMaterial({color:0x6a4426})); pl.position.set(-1.8 + (k % 4)*1.2, 2.6 - Math.floor(k/4)*1.4, -7.9); intGroup.add(pl); const hd = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3, 0), new THREE.MeshLambertMaterial({color:[0x8a8a90,0x7a4a2a,0x5a6a4a,0x4a3a6a][k % 4], flatShading:true})); hd.position.set(pl.position.x, pl.position.y + 0.05, -7.75); intGroup.add(hd); }
      inside.spots.push({x:0, z:-6.8, label:'Trophäenwand & Bestenliste', fn:() => openTrophies(t)}); }
    inside.spots.push({x:-6, z:-7.4, label:'Aushängebrett: Gildenaufträge', fn:() => openBoard(t)});
    // Rezeption
    ib(new THREE.BoxGeometry(3.6, 1.1, 1.0), 0x5a3a22, 8, 0.55, 4.5); ib(new THREE.BoxGeometry(3.8, 0.1, 1.2), 0x8a5a33, 8, 1.12, 4.5);
    inside.obs.push({x:8, z:4.5, r:0, box:true, hw:1.9, hd:0.6, c:1, s:0});
    const rec = intPerson(8, 5.9, 0x4a6a9a, Math.PI);
    inside.spots.push({x:8, z:3.3, label:'Rezeption: Gildenrang', fn:() => reception(t)});
    // Treppe nach oben
    for (let i=0;i<6;i++) ib(new THREE.BoxGeometry(2.2, 0.3 + i*0.3, 0.6), 0x6a4426, -11, (0.3 + i*0.3)/2, -4.5 - i*0.6);
    inside.obs.push({x:-11, z:-6.2, r:0, box:true, hw:1.1, hd:1.9, c:1, s:0});
    inside.spots.push({x:-11, z:-3.6, label:'Treppe nach oben: Gildenmeister', fn:() => buildInteriorFloor(2)});
    // Lampen
    for (const [x,z] of [[0,-3],[-6,4],[6,1]]){ ib(cyl(0.4,0.4,0.08,8), 0x3a2a1a, x, 2.6, z); const l = ib(sph(0.15,6,4), 0, x, 2.45, z, 0, new THREE.MeshBasicMaterial({color:0xffd27a})); }
    const ll = new THREE.PointLight(0xffd8a0, 0.9, 22); ll.position.set(2, 3, 1); intGroup.add(ll);
    inside.spots.push({x:0, z:8.4, label:'Gilde verlassen', fn:() => leaveBuilding()});
    inside.start = [0, 7.2];
  } else {
    room(16, 12, plankTex, FACADES[0], false);
    ib(new THREE.BoxGeometry(7, 0.04, 4.5), 0x8a2a2a, 0, 0.02, -1);
    ib(new THREE.BoxGeometry(4, 1.0, 1.6), 0x5a3a22, 0, 0.5, -3.2); ib(new THREE.BoxGeometry(4.2, 0.1, 1.8), 0x7a4e2a, 0, 1.02, -3.2);
    inside.obs.push({x:0, z:-3.2, r:0, box:true, hw:2.1, hd:0.9, c:1, s:0});
    for (const sx of [-5.5, 5.5]){ ib(new THREE.BoxGeometry(2.4, 2.4, 0.6), 0x5a3a1e, sx, 1.2, -5.6); for (let i=0;i<8;i++) ib(new THREE.BoxGeometry(0.2, 0.5, 0.35), [0x8a2a2a,0x2a5a8a,0x3a7a3a,0x8a6a2a][i%4], sx - 0.9 + (i%4)*0.55, 0.7 + Math.floor(i/4)*0.9, -5.35); }
    for (const sx of [-2.6, 2.6]) ib(new THREE.BoxGeometry(1.0, 2.2, 0.06), 0xc0392b, sx, 1.6, -5.95);
    const gm = intPerson(0, -4.4, 0xa03a2a, 0, false, 'meister');
    const gmName = (QUEST_NPCS[t.id] && QUEST_NPCS[t.id][0][0].startsWith('Gilden')) ? QUEST_NPCS[t.id][0][0] : `Gildenmeister von ${t.name}`;
    const npc = {type:'npc', id:`${t.id}_gm`, name:gmName, t, x:0, z:-2};
    inside.spots.push({x:0, z:-1.8, label:`Mit ${gmName} reden`, fn:() => talkTo(npc)});
    for (let i=0;i<6;i++) ib(new THREE.BoxGeometry(2.2, 0.3, 0.6), 0x6a4426, -6.5, 0.15 + i*0.02, 4.5 - i*0.6);
    inside.spots.push({x:-6.5, z:3.2, label:'Treppe nach unten', fn:() => buildInteriorFloor(1)});
    const l = new THREE.PointLight(0xffd8a0, 1.1, 18); l.position.set(0, 3, 0); intGroup.add(l);
    inside.start = [-5, 2];
  }
}
// ---------- Gasthaus: unten Restaurant + Empfang + Treppe, oben Flur mit Zimmern
const innKey = () => inside.t.id + '_' + Math.round(inside.door.x) + '_' + Math.round(inside.door.z);
function buildInn(floor){
  const t = inside.t, W = 20, D = 14, key = innKey();
  if (floor === 1){
    room(W, D, plankTex, FACADES[2], true);
    // Restaurant: Tische mit Gästen
    for (const [x2, z2] of [[-6,2],[-1.5,2.6],[-6,-2.2],[-1.5,-1.8],[3,3.6]]){ ib(cyl(0.9,0.9,0.1,10), 0x8a5a33, x2, 0.8, z2); ib(cyl(0.15,0.2,0.8,6), 0x5a3a1e, x2, 0.4, z2); inside.obs.push({x:x2, z:z2, r:1});
      for (const a of [0, Math.PI]){ const sx = x2 + Math.cos(a)*1.3, sz = z2 + Math.sin(a)*1.3; ib(cyl(0.3,0.3,0.45,8), 0x6a4426, sx, 0.22, sz); if ((x2*7 + z2*3 + a) % 3 > 1) inside.patrons.push(intPerson(sx, sz, [0x8c3a3a,0x3a6a8c,0x6a8c3a,0x8c6a3a][Math.abs(Math.round(x2 + z2)) % 4], Math.atan2(x2 - sx, z2 - sz) + Math.PI, true)); }
      ib(cyl(0.1,0.1,0.2,6), 0xe8b040, x2 + 0.3, 0.95, z2); }
    // Theke mit Wirtin
    ib(new THREE.BoxGeometry(5, 1.1, 1.0), 0x5a3a22, -4.5, 0.55, -5.2); ib(new THREE.BoxGeometry(5.2, 0.1, 1.2), 0x8a5a33, -4.5, 1.12, -5.2);
    inside.obs.push({x:-4.5, z:-5.2, r:0, box:true, hw:2.6, hd:0.6, c:1, s:0});
    for (let k=0;k<8;k++) ib(cyl(0.1,0.1,0.36,6), [0x3a8a4a,0x8a2a2a,0x2a4a8a,0xc8a030][k%4], -7 + k*0.7, 1.4 + (k%2)*0.6, -6.7);
    ib(new THREE.BoxGeometry(6, 2, 0.3), 0x5a3a1e, -4.5, 1.4, -6.85);
    inside.patrons.push(intPerson(-4.5, -6.2, 0xe8e0d0, 0, false, 'cook'));
    inside.spots.push({x:-4.5, z:-4.2, label:'Wirtin: Essen und Trinken', fn:() => openStation('tavern', t)});
    // Kamin
    ib(new THREE.BoxGeometry(2.6, 2.4, 0.8), 0x7a6e64, -W/2 + 0.5, 1.2, 1.5, Math.PI/2); const fire = ib(new THREE.BoxGeometry(0.2, 0.7, 1.2), 0, -W/2 + 0.95, 0.5, 1.5, 0, new THREE.MeshLambertMaterial({color:0xff7a2a, emissive:0xff5a0a, emissiveIntensity:1.3})); inside.fx.push(fire);
    inside.obs.push({x:-W/2 + 0.5, z:1.5, r:0, box:true, hw:0.6, hd:1.4, c:1, s:0});
    // Empfang mit Sekretärin
    ib(new THREE.BoxGeometry(3.6, 1.1, 1.0), 0x4a2e18, 5.5, 0.55, -2.2); ib(new THREE.BoxGeometry(3.8, 0.1, 1.2), 0x8a5a33, 5.5, 1.12, -2.2);
    ib(new THREE.BoxGeometry(2.4, 1.6, 0.15), 0x5a3a1e, 5.5, 1.8, -3.8); for (let k=0;k<8;k++) ib(new THREE.BoxGeometry(0.12, 0.2, 0.05), 0xd8b048, 4.6 + (k%4)*0.6, 1.5 + Math.floor(k/4)*0.5, -3.7);   // Schlüsselbrett
    inside.obs.push({x:5.5, z:-2.2, r:0, box:true, hw:1.9, hd:0.6, c:1, s:0});
    inside.patrons.push(intPerson(5.5, -3.1, 0x6a3a8a, 0, false, 'dame'));
    inside.spots.push({x:5.5, z:-1.0, label:'Empfang: Zimmer mieten', fn:() => innReception(t, key)});
    // Treppe nach oben an der Seite
    for (let k=0;k<7;k++) ib(new THREE.BoxGeometry(2.2, 0.3 + k*0.3, 0.6), 0x6a4426, W/2 - 1.3, (0.3 + k*0.3)/2, 2.8 - k*0.6);
    ib(new THREE.BoxGeometry(0.1, 1.0, 4.2), 0x4a2e18, W/2 - 2.45, 1.4, 1.0);
    inside.obs.push({x:W/2 - 1.3, z:1.0, r:0, box:true, hw:1.1, hd:2.1, c:1, s:0});
    inside.spots.push({x:W/2 - 1.3, z:3.9, label:'Treppe nach oben: Zimmer', fn:() => buildInteriorFloor(2)});
    for (const [x2, z2] of [[-3,0],[4,2],[-7,-3]]){ ib(cyl(0.4,0.4,0.08,8), 0x3a2a1a, x2, 2.6, z2); ib(sph(0.15,6,4), 0, x2, 2.45, z2, 0, new THREE.MeshBasicMaterial({color:0xffd27a})); }
    const l = new THREE.PointLight(0xffd8a0, 1.0, 26); l.position.set(0, 3, 0); intGroup.add(l);
    inside.spots.push({x:0, z:D/2 - 0.6, label:'Gasthaus verlassen', fn:() => leaveBuilding()});
    inside.start = inside.fromUp ? [W/2 - 1.3, 4.6] : [0, D/2 - 1.2]; inside.fromUp = false;
    inside.greet = null;
  } else {
    // Obergeschoss: langer Flur, links und rechts je 4 Zimmer
    const FW = 3, RW = 4.2, RD = 4.4, N = 4, LEN = N*RW;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(FW + RD*2 + 1, LEN + 4), new THREE.MeshLambertMaterial({map:innenBoden() || plankTex})); fl.material.map.repeat.set((FW + RD*2 + 1)/5, (LEN + 4)/5); fl.rotation.x = -Math.PI/2; intGroup.add(fl);
    ib(new THREE.BoxGeometry(FW - 0.4, 0.02, LEN + 2), 0x4a6052, 0, 0.02, 0);   // Teppich im Flur
    const wallM = FACADES[2], wh = 2.8, zs = -LEN/2;
    for (const s of [-1,1]){
      ib(new THREE.BoxGeometry(0.4, wh, LEN + 4), 0, s*(FW/2 + RD + 0.5), wh/2, 0, 0, wallM);           // Außenwand
      for (let k=0;k<N;k++){
        const z0 = zs + k*RW, cz = z0 + RW/2, wx = s*FW/2, n = k + 1 + (s > 0 ? N : 0);
        // Trennwände und Flurwand mit Türöffnung
        ib(new THREE.BoxGeometry(RD, wh, 0.2), 0, s*(FW/2 + RD/2), wh/2, z0, 0, wallM);
        ib(new THREE.BoxGeometry(0.2, wh, (RW - 1.4)/2), 0, wx, wh/2, z0 + (RW - 1.4)/4, 0, wallM);
        ib(new THREE.BoxGeometry(0.2, wh, (RW - 1.4)/2), 0, wx, wh/2, z0 + RW - (RW - 1.4)/4, 0, wallM);
        ib(new THREE.BoxGeometry(0.2, 0.6, 1.4), 0, wx, wh - 0.3, cz, 0, wallM);
        inside.obs.push({x:wx, z:z0 + (RW - 1.4)/4, r:0, box:true, hw:0.15, hd:(RW - 1.4)/4, c:1, s:0}, {x:wx, z:z0 + RW - (RW - 1.4)/4, r:0, box:true, hw:0.15, hd:(RW - 1.4)/4, c:1, s:0}, {x:s*(FW/2 + RD/2), z:z0, r:0, box:true, hw:RD/2, hd:0.12, c:1, s:0});
        // Türschild mit Nummer
        const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const c = cv.getContext('2d'); c.fillStyle = '#d8b048'; c.beginPath(); c.arc(32,32,30,0,7); c.fill(); c.fillStyle = '#3a2414'; c.font = '900 36px Georgia'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), 32, 34);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.45), new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv)})); sign.position.set(wx - s*0.12, 2.0, cz + 1.05); sign.rotation.y = -s*Math.PI/2; intGroup.add(sign);
        // Einrichtung: Bett, Truhe, Fenster, Lampe
        const bx = s*(FW/2 + RD - 1.1);
        ib(new THREE.BoxGeometry(1.4, 0.5, 2.2), 0x8a5a33, bx, 0.25, cz); ib(new THREE.BoxGeometry(1.3, 0.15, 1.6), 0xe8e0d0, bx, 0.55, cz + 0.25); ib(new THREE.BoxGeometry(1.3, 0.18, 0.5), 0xffffff, bx, 0.6, cz - 0.75);
        ib(new THREE.BoxGeometry(1.32, 0.12, 1.2), [0x8a2a2a,0x2a4a8a,0x3a7a3a,0x7a5a2a][(k + (s > 0 ? 2 : 0)) % 4], bx, 0.62, cz + 0.45);
        inside.obs.push({x:bx, z:cz, r:0, box:true, hw:0.75, hd:1.15, c:1, s:0});
        ib(new THREE.BoxGeometry(0.8, 0.5, 0.5), 0x6a4426, s*(FW/2 + 0.8), 0.25, z0 + 0.5);
        ib(new THREE.BoxGeometry(0.1, 0.9, 1.0), 0, s*(FW/2 + RD + 0.28), 1.6, cz, 0, new THREE.MeshBasicMaterial({color:0x8ab8e8}));
        const mine = G.room && G.room.key === key && G.room.n === n, picked = G.innPick && G.innPick.key === key && G.innPick.n === n;
        inside.spots.push({room:n, x:s*(FW/2 + RD/2), z:cz, label: mine ? `Zimmer ${n}: Schlafen` : picked ? `Zimmer ${n} ist ausgewählt – unten bezahlen` : `Zimmer ${n} auswählen`, fn:() => roomAction(t, key, n)});
        if (mine){ const glow = ib(new THREE.BoxGeometry(0.5, 0.06, 0.5), 0, wx - s*0.12, 2.35, cz + 1.05, 0, new THREE.MeshBasicMaterial({color:0x8af08a})); }
      }
    }
    // Stirnwände, Treppe nach unten
    ib(new THREE.BoxGeometry(FW + RD*2 + 1, wh, 0.4), 0, 0, wh/2, -LEN/2 - 1.2, 0, wallM);
    ib(new THREE.BoxGeometry(FW + RD*2 + 1, wh, 0.4), 0, 0, wh/2, LEN/2 + 2.2, 0, wallM);
    for (let k=0;k<5;k++) ib(new THREE.BoxGeometry(FW - 0.6, 0.3, 0.5), 0x6a4426, 0, 0.15 - k*0.02, LEN/2 + 1.6 - k*0.35);
    inside.spots.push({x:0, z:LEN/2 + 1.2, label:'Treppe nach unten', fn:() => { inside.fromUp = true; buildInteriorFloor(1); }});
    for (let k=0;k<3;k++){ const l = new THREE.PointLight(0xffd8a0, 0.8, 10); l.position.set(0, 2.5, zs + k*LEN/2); intGroup.add(l); ib(sph(0.15,6,4), 0, 0, 2.5, zs + k*LEN/2, 0, new THREE.MeshBasicMaterial({color:0xffd27a})); }
    inside.bounds = [-(FW/2 + RD + 0.3), FW/2 + RD + 0.3, -LEN/2 - 1, LEN/2 + 2];
    inside.start = [0, LEN/2 + 0.6];
  }
}
function roomAction(t, key, n){
  if (G.room && G.room.key === key && G.room.n === n) return sleepInRoom(t);
  G.innPick = {key, n}; sfx('equip');
  message(`Zimmer ${n} ausgewählt. Geh nach unten zum Empfang und bezahle es.`, '#ffe0a0');
  for (const sp of inside.spots) if (sp.room) sp.label = sp.room === n ? `Zimmer ${n} ist ausgewählt – unten bezahlen` : `Zimmer ${sp.room} auswählen`;
}
function innReception(t, key){
  const p = innPrice(t); openOverlay('talk'); sfx('talk'); talkNpc = null;
  const pick = G.innPick && G.innPick.key === key ? G.innPick.n : null, has = G.room && G.room.key === key;
  let text, btns = '';
  if (has){ text = `Willkommen zurück! Zimmer <b>${G.room.n}</b> gehört dir. Die Treppe hoch, dann den Flur entlang. Wenn dir draußen etwas zustößt, bringt man dich hierher.`; }
  else if (pick){ text = `Ah, Zimmer <b>${pick}</b> – gute Wahl! Das kostet <b>${p} Gold</b> pro Nacht, Frühstück inklusive. Danach ist es dein Rückkehrpunkt.`; btns = `<button class="btn" data-rent ${G.gold >= p ? '' : 'disabled'}>Zimmer ${pick} mieten (${p} Gold)</button>`; }
  else text = `Willkommen im Gasthaus! Unsere Zimmer sind oben. Geh die Treppe hoch, schau dir die Zimmer an und such dir eins aus – dann komm zu mir und bezahle. Eine Nacht kostet <b>${p} Gold</b>.`;
  talkEl.innerHTML = `<div class="who">Empfang · <span class="dim">Gasthaus in ${esc(t.name)}</span></div><div>${text}</div><div class="btns">${btns}<button class="btn" data-bye>Danke</button></div>`;
  talkEl.querySelector('[data-bye]').onclick = () => closeOverlay();
  const b = talkEl.querySelector('[data-rent]'); if (b) b.onclick = () => { G.gold -= p; G.room = {key, n:pick, t:t.id}; G.innPick = null; G.bed = {t:t.id, x:inside.door.x, z:inside.door.z}; sfx('buy'); closeOverlay(); sys(`Zimmer ${pick} gemietet. Es ist jetzt dein Rückkehrpunkt.`); saveGame(false); };
}
function sleepInRoom(t){
  const h = hourOf(G.clock);
  if (!(isNight() || h >= 18)){ message('Du bist noch nicht müde. Schlafen kannst du ab 18 Uhr.', '#ffe0a0'); return; }
  G.room = null;   // die Nacht ist bezahlt und verbraucht
  goSleep(t);
}
function buildSmithy(){
  const t = inside.t, W = 14, D = 10;
  room(W, D, stoneFloorTex, FACADES[9], true);
  // Theke mit ausgestellten Klingen
  ib(new THREE.BoxGeometry(6, 1.1, 1.0), 0x5a3a22, 0, 0.55, -1.6); ib(new THREE.BoxGeometry(6.2, 0.1, 1.2), 0x7a4e2a, 0, 1.12, -1.6);
  inside.obs.push({x:0, z:-1.6, r:0, box:true, hw:3.1, hd:0.6, c:1, s:0});
  for (let i=0;i<4;i++){ const b = ib(new THREE.BoxGeometry(0.08, 0.04, 1.0), 0xd0d4dc, -2.2 + i*1.4, 1.2, -1.6); b.rotation.y = 0.3; }
  // Esse hinten mit Glut und Licht
  ib(new THREE.BoxGeometry(3, 1.2, 1.6), 0x6a625a, -4.4, 0.6, -4.1); const coal = ib(new THREE.BoxGeometry(2.4, 0.12, 1.2), 0, -4.4, 1.25, -4.1, 0, new THREE.MeshLambertMaterial({color:0xff6a1a, emissive:0xff4a0a, emissiveIntensity:1.4})); inside.fx.push(coal);
  ib(new THREE.BoxGeometry(1.4, 1.8, 1.0), 0x6a625a, -4.4, 2.2, -4.4); inside.obs.push({x:-4.4, z:-4.1, r:0, box:true, hw:1.5, hd:0.8, c:1, s:0});
  const l = new THREE.PointLight(0xff8a3a, 1.6, 14); l.position.set(-4.4, 1.8, -3.2); intGroup.add(l); inside.fx.push(l); l.isLight = true;
  // Waffen- und Schildwand
  ib(new THREE.BoxGeometry(5, 2.2, 0.15), 0x5a3a1e, 3.2, 1.4, -4.85);
  for (let i=0;i<5;i++){ ib(new THREE.BoxGeometry(0.09, 1.3, 0.04), 0xc8ccd4, 1.2 + i*0.9, 1.5, -4.72); ib(new THREE.BoxGeometry(0.35, 0.07, 0.06), 0x8a6a2a, 1.2 + i*0.9, 0.88, -4.72); }
  for (const [sx, c] of [[-6.6, 0x8a2a2a],[-6.6, 0x2a4a8a]]) 0;
  for (let i=0;i<3;i++){ const sh = ib(cyl(0.45,0.45,0.08,12), [0xb04030,0x2a5a9a,0xc8a040][i], -6.65, 1.5, -2 + i*1.6); sh.rotation.z = Math.PI/2; ib(cyl(0.12,0.12,0.1,8), 0xe0dcc8, -6.6, 1.5, -2 + i*1.6).rotation.z = Math.PI/2; }
  // Rüstungsständer
  for (const sx of [5.2, 6.2]){ ib(cyl(0.05,0.05,1.2,5), 0x5a3a1e, sx, 0.6, 1.5); ib(cyl(0.3,0.38,0.8,8), 0x9aa3ad, sx, 1.45, 1.5); ib(sph(0.2,8,6), 0x9aa3ad, sx, 2.05, 1.5); inside.obs.push({x:sx, z:1.5, r:0.45}); }
  // Fässer, Amboss
  for (const [bx, bz] of [[-5.8, 3.4],[-5.0, 3.9]]){ ib(cyl(0.45,0.45,0.9,10), 0x7a5030, bx, 0.45, bz); inside.obs.push({x:bx, z:bz, r:0.5}); }
  ib(cyl(0.35,0.42,0.55,8), 0x6a4426, -2.4, 0.28, -3.6); ib(new THREE.BoxGeometry(0.9, 0.28, 0.4), 0x3d3d48, -2.4, 0.7, -3.6);
  // Schmied hinter der Theke
  const smith = intPerson(0, -2.9, 0x5a3a2a, 0, false, 'smith');
  inside.patrons.push(smith);
  inside.spots.push({x:0, z:-0.6, label:'Mit dem Schmied handeln', fn:() => openStation('smith', t)});
  inside.spots.push({x:0, z:D/2 - 0.6, label:'Schmiede verlassen', fn:() => leaveBuilding()});
  inside.start = [0, D/2 - 1.2];
  inside.greet = ['Willkommen in meiner Schmiede!', 'Gutes Eisen, gute Klinge.', 'Bring mir Erz, dann wird’s was Feines.'];
}
function buildLab(){
  const t = inside.t, W = 13, D = 10;
  room(W, D, plankTex, FACADES[4], true);
  // lange Experimentiertische mit Kolben
  for (const tz of [-1.8, 1.4]){
    ib(new THREE.BoxGeometry(5, 0.9, 1.1), 0x6a4426, -2.6, 0.45, tz); ib(new THREE.BoxGeometry(5.2, 0.08, 1.3), 0x3a3a3a, -2.6, 0.94, tz);
    inside.obs.push({x:-2.6, z:tz, r:0, box:true, hw:2.6, hd:0.65, c:1, s:0});
    for (let i=0;i<6;i++){ const c = [0x8ab890,0xb87a84,0x84a4b8,0xc0ac68,0x9b8ab8,0x8cb8ac][(i + (tz > 0 ? 3 : 0))%6]; const f = ib(i%2 ? sph(0.18,8,6) : cyl(0.08,0.14,0.36,8), 0, -4.6 + i*0.8, 1.15, tz, 0, new THREE.MeshLambertMaterial({color:c, emissive:c, emissiveIntensity:0.1, transparent:true, opacity:0.75})); if (i%2) inside.fx.push(f); }
  }
  // Destille: Glaskugel + Rohr
  ib(sph(0.4,10,8), 0, 3.6, 1.4, -3.8, 0, new THREE.MeshLambertMaterial({color:0xa8c0b4, emissive:0x1a2a22, transparent:true, opacity:0.6})); ib(cyl(0.05,0.05,1.6,5), 0xd8f0ff, 4.4, 1.7, -3.8).rotation.z = -1.0;
  ib(new THREE.BoxGeometry(1.6, 1.0, 1.0), 0x6a4426, 4.0, 0.5, -3.8); inside.obs.push({x:4.0, z:-3.8, r:0, box:true, hw:0.9, hd:0.6, c:1, s:0});
  // Regale mit Flaschen und Büchern
  for (const sx of [-W/2 + 0.35, W/2 - 0.35]){ ib(new THREE.BoxGeometry(0.5, 2.4, 4), 0x5a3a1e, sx, 1.2, 1); for (let r=0;r<4;r++) for (let i=0;i<6;i++){ const c = r % 2 ? [0x8a2a2a,0x2a4a8a,0x6a6a2a,0x2a6a3a][i%4] : [0x8ab890,0xb87a84,0x84a4b8,0xc0ac68][i%4]; ib(r % 2 ? new THREE.BoxGeometry(0.3, 0.38, 0.12) : cyl(0.07,0.09,0.3,6), 0, sx + (sx < 0 ? 0.2 : -0.2), 0.35 + r*0.58, -0.7 + i*0.6, 0, r % 2 ? mat(c) : new THREE.MeshLambertMaterial({color:c, emissive:c, emissiveIntensity:0.1})); } inside.obs.push({x:sx, z:1, r:0, box:true, hw:0.3, hd:2, c:1, s:0}); }
  // Kessel mit grünem Gebräu und Licht
  ib(cyl(0.7,0.55,0.8,12), 0x2a2a2a, 3.6, 0.4, 2.6); const brew = ib(cyl(0.64,0.64,0.05,12), 0, 3.6, 0.82, 2.6, 0, new THREE.MeshLambertMaterial({color:0x8aa05a, emissive:0x2a4a20, emissiveIntensity:0.4})); inside.fx.push(brew);
  inside.obs.push({x:3.6, z:2.6, r:0.8});
  const l = new THREE.PointLight(0xffd8a0, 0.9, 16); l.position.set(3.6, 1.8, 2.6); intGroup.add(l); inside.fx.push(l); l.isLight = true;
  // Mikroskop, Kräuterbündel unter der Decke
  ib(new THREE.BoxGeometry(0.8,0.9,0.5), 0x5a3a1e, 0, 0.45, -4.4); ib(new THREE.BoxGeometry(0.24,0.04,0.3), 0x2c3230, 0, 0.92, -4.4); ib(new THREE.BoxGeometry(0.07,0.42,0.08), 0x2c3230, 0, 1.12, -4.52); ib(cyl(0.045,0.055,0.32,8), 0x7a8078, 0, 1.24, -4.36).rotation.x = 0.35;
  for (let i=0;i<6;i++) ib(new THREE.ConeGeometry(0.15,0.5,5), [0x4a8a3a,0x8a6a3a,0x6a9a4a][i%3], -4 + i*1.6, 2.4, -4.6).rotation.x = Math.PI;
  const alch = intPerson(0, -2.9, 0xf4f4f0, 0, false, 'alch');
  ib(new THREE.BoxGeometry(3, 1.0, 0.8), 0x6a4426, 0, 0.5, -2.0); inside.obs.push({x:0, z:-2.0, r:0, box:true, hw:1.5, hd:0.4, c:1, s:0});
  inside.patrons.push(alch);
  inside.spots.push({x:0, z:-1.0, label:'Mit dem Alchemisten reden', fn:() => openStation('alch', t)});
  inside.spots.push({x:0, z:D/2 - 0.6, label:'Labor verlassen', fn:() => leaveBuilding()});
  inside.start = [0, D/2 - 1.2];
  inside.greet = ['Vorsicht, nichts anfassen!', 'Ah, ein Kunde! Oder ein Versuchskaninchen?', 'Die grüne Flasche bitte nicht schütteln.'];
}
function buildHall(){
  const t = inside.t;
  room(22, 14, stoneFloorTex, FACADES[9], true);
  ib(new THREE.BoxGeometry(3, 0.03, 12), 0x4a6052, 0, 0.02, 0.5);
  for (const sx of [-5, 5]) for (const sz of [-3, 2]){ ib(cyl(0.45,0.5,2.8,8), 0xd8d0c0, sx, 1.4, sz); inside.obs.push({x:sx, z:sz, r:0.55}); }
  ib(new THREE.BoxGeometry(5, 1.1, 1.4), 0x5a3a22, 0, 0.55, -4.6); ib(new THREE.BoxGeometry(5.2, 0.1, 1.6), 0x7a4e2a, 0, 1.12, -4.6);
  inside.obs.push({x:0, z:-4.6, r:0, box:true, hw:2.6, hd:0.8, c:1, s:0});
  for (const sx of [-3.5, 3.5]) ib(new THREE.BoxGeometry(1.4, 2.4, 0.06), t.roof, sx, 1.6, -6.9);
  const mayor = intPerson(0, -5.8, 0x2a2a5a, 0, false, 'buerger');
  const npc = {type:'npc', id:`${t.id}_mayor`, name:`Bürgermeister${t.city ? 'in' : ''} von ${t.name}`, t, x:0, z:-3};
  inside.spots.push({x:0, z:-3.4, label:`Mit ${npc.name} reden`, fn:() => talkTo(npc)});
  for (const sz of [2.5, 5]) for (const sx of [-6.5, 6.5]){ ib(new THREE.BoxGeometry(3, 0.5, 0.8), 0x6a4426, sx, 0.25, sz); inside.obs.push({x:sx, z:sz, r:0, box:true, hw:1.5, hd:0.4, c:1, s:0}); }
  const clerk = intPerson(-8.5, -4.5, 0x5a5a3a, Math.PI/2); ib(new THREE.BoxGeometry(1.2, 1, 2), 0x5a3a22, -7.5, 0.5, -4.5);
  inside.spots.push({x:-6.3, z:-4.5, label:'Stadtschreiber: Neuigkeiten, Bürgeraufträge, Stadtkasse', fn:() => openClerk(t)});
  // Bürger in der Warteschlange, Wachen an der Tür, ein Bote mit Papieren
  inside.patrons = [];
  for (let k=0;k<4;k++){ const p = intPerson(-5.2 + k*0.05, -2.6 + k*1.3, [0x8c3a3a,0x3a6a8c,0x6a8c3a,0x8c6a3a][k], -Math.PI/2 + 0.3, false); inside.patrons.push(p); }
  for (const sx of [-2.2, 2.2]){ const gd = intPerson(sx, 5.6, 0x6a6a72, Math.PI, false, 'wache'); inside.patrons.push(gd); }
  { const map = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.6), new THREE.MeshLambertMaterial({color:0xd8c8a0})); map.position.set(5.5, 1.0, -2.6); intGroup.add(map); ib(new THREE.BoxGeometry(2.6, 0.95, 1.8), 0x5a3a22, 5.5, 0.48, -2.6); inside.obs.push({x:5.5, z:-2.6, r:0, box:true, hw:1.3, hd:0.9, c:1, s:0}); }
  inside.spots.push({x:5.5, z:-1.3, label:'Kartentisch: Umgebung ansehen', fn:() => { leaveBuilding(); setTimeout(() => openOverlay('map'), 300); }});
  inside.hallLife = true;
  const l = new THREE.PointLight(0xfff0d0, 1.0, 22); l.position.set(0, 3, -1); intGroup.add(l);
  inside.spots.push({x:0, z:6.4, label:'Rathaus verlassen', fn:() => leaveBuilding()});
  inside.start = [0, 5.2];
}
const FIRST = ['Hans','Greta','Lotte','Karl','Wilma','Fritz','Elsa','Otto','Frieda','Konrad','Hedwig','Anton','Liesel','Bruno','Magda','Ulrich'];
const JOBS = ['Bäckerin','Schuster','Weberin','Holzschnitzer','Kräutersammlerin','Fischer','Hirte','Zimmermann','Näherin','Töpfer','Imkerin','Kerzenzieher'];
const DIRS = ['Osten','Südosten','Süden','Südwesten','Westen','Nordwesten','Norden','Nordosten'];
const dirTo = (x, z) => DIRS[((Math.round(Math.atan2(z, x)/(Math.PI/4)) % 8) + 8) % 8];
function homeTalk(seed){
  const t = inside.t, n = FIRST[seed % FIRST.length], job = JOBS[(seed >> 3) % JOBS.length];
  const cave = CAVES.filter(c => !discovered.caves[c.id]).sort((a,b) => Math.hypot(a.x-t.x,a.z-t.z) - Math.hypot(b.x-t.x,b.z-t.z))[0];
  const town = TOWNS.filter(o => o !== t).sort((a,b) => Math.hypot(a.x-t.x,a.z-t.z) - Math.hypot(b.x-t.x,b.z-t.z))[0];
  const lines = [
    cave ? `Kennst du „${cave.name}“? Der Eingang soll im ${dirTo(cave.x-t.x, cave.z-t.z)} liegen, am Fuß der ${cave.R.name}.` : 'Du hast alle alten Anlagen gefunden? Respekt!',
    `Nach ${town.name} geht es Richtung ${dirTo(town.x-t.x, town.z-t.z)}. Folg einfach der Straße.`,
    'Draußen auf den Wiesen grasen Orgelrücken. Lass sie in Ruhe, dann lassen sie dich in Ruhe.',
    'In der Gilde gibt es Aufträge am Aushängebrett. Melde dich vorher an der Rezeption an!',
    'Vor ein paar Tagen hat ein Glimmsack unseren Garten umgegraben … der ganze Kohl ist hin.',
    'Der Schmied sagt, mit Glück wird ein Schwert sogar episch. Ich glaube, das ist Aberglaube.',
  ];
  openOverlay('talk'); sfx('talk');
  const gift = !G.done['gift_' + seed] && seed % 3 === 0;
  talkEl.innerHTML = `<div class="who">${n} <span class="dim">· ${job} in ${esc(t.name)}</span></div><p>${lines[seed % lines.length]}</p>${gift ? '<p class="dim">„Hier, nimm eine Brotzeit für unterwegs.“</p>' : ''}<div class="menu row"><button class="btn" data-bye>Danke!</button></div>`;
  talkEl.dataset.npc = '';
  if (gift){ G.done['gift_' + seed] = true; addItem('brotzeit', 1); }
}
function logWand(){ if (!buildHome.logMat){ const lt = canvasTex(256, 256, (x, W2, H2) => { for (let r=0;r<10;r++){ x.fillStyle = ['#7a4e2a','#8a5a33','#6e4424','#835530'][r%4]; x.fillRect(0, r*H2/10, W2, H2/10); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, (r + 1)*H2/10 - 3, W2, 3); x.fillStyle = 'rgba(255,220,170,.12)'; x.fillRect(0, r*H2/10 + 2, W2, 3); } }); lt.repeat.set(3, 1); buildHome.logMat = new THREE.MeshLambertMaterial({map:lt}); } return buildHome.logMat; }
function buildHome(seed){
  const R = mulberry(seed), inn = inside.door.inn;
  const W = inn ? 16 : 10, D = inn ? 11 : 8;
  logWand();
  room(W, D, plankTex, inside.door.hut ? buildHome.logMat : FACADES[seed % FACADES.length], true);   // Hütte: Rundholzwände
  ib(new THREE.BoxGeometry(W*0.5, 0.03, D*0.4), [0x8a2a2a,0x2a5a8a,0x6a4a2a][seed % 3], 0, 0.02, 0.5);
  // Bett
  ib(new THREE.BoxGeometry(2.0, 0.5, 1.2), 0x6a4426, -W/2 + 1.4, 0.25, -D/2 + 0.9); ib(new THREE.BoxGeometry(1.8, 0.2, 1.1), [0xc04a4a,0x4a7ac0,0x5a9a4a][seed % 3], -W/2 + 1.5, 0.55, -D/2 + 0.9); ib(new THREE.BoxGeometry(0.5, 0.18, 0.9), 0xf0f0e8, -W/2 + 0.75, 0.62, -D/2 + 0.9);
  inside.obs.push({x:-W/2 + 1.4, z:-D/2 + 0.9, r:0, box:true, hw:1.1, hd:0.7, c:1, s:0});
  // Tisch und Stühle
  ib(new THREE.BoxGeometry(1.8, 0.1, 1.1), 0x8a5a33, 1, 0.8, -0.5); for (const [dx,dz] of [[-0.75,-0.4],[0.75,-0.4],[-0.75,0.4],[0.75,0.4]]) ib(new THREE.BoxGeometry(0.1, 0.8, 0.1), 0x6a4426, 1 + dx, 0.4, -0.5 + dz);
  for (const s of [-1,1]) ib(new THREE.BoxGeometry(0.5, 0.5, 0.5), 0x6a4426, 1 + s*1.3, 0.25, -0.5);
  inside.obs.push({x:1, z:-0.5, r:1.0});
  ib(cyl(0.12,0.12,0.2,6), 0xc8a060, 1.2, 0.95, -0.4); ib(cyl(0.25,0.25,0.06,10), 0xe8e0d0, 0.6, 0.88, -0.6);
  // Kachelofen
  ib(new THREE.BoxGeometry(1.3, 1.8, 1.1), [0x3a7a5a,0x2a5a8a,0x8a4a2a][seed % 3], W/2 - 0.9, 0.9, -D/2 + 0.8); const gl = ib(new THREE.BoxGeometry(0.5, 0.35, 0.05), 0, W/2 - 0.9, 0.5, -D/2 + 1.37, 0, new THREE.MeshBasicMaterial({color:0xff8a2a})); inside.fx.push(gl);
  inside.obs.push({x:W/2 - 0.9, z:-D/2 + 0.8, r:0, box:true, hw:0.7, hd:0.6, c:1, s:0});
  // Regal, Fass, Truhe
  ib(new THREE.BoxGeometry(1.8, 1.8, 0.4), 0x5a3a1e, 1.5, 0.9, -D/2 + 0.25); for (let i=0;i<6;i++) ib(cyl(0.12,0.12,0.25,6), [0xd8a040,0x8a3a2a,0x5a8a4a][i%3], 0.9 + (i%3)*0.55, 0.65 + Math.floor(i/3)*0.7, -D/2 + 0.3);
  ib(cyl(0.4,0.4,0.9,8), 0x7a5030, -W/2 + 0.7, 0.45, D/2 - 1.2); ib(new THREE.BoxGeometry(1.1, 0.6, 0.6), 0x6a4426, W/2 - 1.0, 0.3, D/2 - 1.4);
  if (inn) for (const [x2, z2] of [[-3, 2],[4, 2],[-4, -1.5]]){ ib(cyl(0.9,0.9,0.1,10), 0x8a5a33, x2, 0.8, z2); ib(cyl(0.15,0.2,0.8,6), 0x5a3a1e, x2, 0.4, z2); inside.obs.push({x:x2, z:z2, r:1}); const p = intPerson(x2 + 1.3, z2, [0x8c3a3a,0x3a6a8c,0x6a8c3a][Math.floor(R()*3)], -Math.PI/2, true); inside.patrons.push(p); }
  // Bewohner
  const own = inside.door && inside.door.own, res = own ? null : intPerson(1, -1.6, [0x8a5a3a,0x5a6a8a,0x7a3a5a,0x4a7a4a][seed % 4], 0, true); if (res) inside.patrons.push(res);
  if (inn){ inside.spots.push({x:1, z:0.6, label:'Wirtin: Essen und Trinken', fn:() => openStation('tavern', inside.t)}); inside.spots.push({x:-W/2 + 1.6, z:-D/2 + 1.6, label:'Zimmer mieten & schlafen', fn:() => rentRoom(inside.t, inside.door)});
    ib(new THREE.BoxGeometry(1.4, 0.5, 2.2), 0x8a5a33, -W/2 + 1.0, 0.25, -D/2 + 1.4); ib(new THREE.BoxGeometry(1.3, 0.15, 1.6), 0xe8e0d0, -W/2 + 1.0, 0.55, -D/2 + 1.7); ib(new THREE.BoxGeometry(1.3, 0.18, 0.5), 0xffffff, -W/2 + 1.0, 0.6, -D/2 + 0.6); ib(new THREE.BoxGeometry(1.32, 0.12, 1.2), 0x8a2a2a, -W/2 + 1.0, 0.62, -D/2 + 1.9); }
  else if (!own) inside.spots.push({x:1, z:0.9, label:`Mit ${FIRST[seed % FIRST.length]} reden`, fn:() => homeTalk(seed)});
  const l = new THREE.PointLight(0xffd8a0, 0.9, 16); l.position.set(0, 2.6, 0); intGroup.add(l);
  inside.spots.push({x:0, z:D/2 - 0.6, label:inn ? 'Gasthaus verlassen' : inside.door && inside.door.hut ? 'Hütte verlassen' : 'Haus verlassen', fn:() => { if (inside.door && inside.door.hut && G.schrank){ message('Nimm zuerst deine Waffen aus dem Schrank.', '#ffd84d'); return schrankAuf(); } leaveBuilding(); }});
  inside.start = [0, D/2 - 1.6];
}
function buildInteriorFloor(floor){
  intGroup.clear(); inside.obs = []; inside.spots = []; inside.fx = []; inside.patrons = []; inside.floor = floor;
  inside.walkers = null; for (const b of bubbles) b.el.remove(); bubbles.length = 0;
  if (inside.kind === 'guild'){ buildGuild(floor); if (floor === 1) spawnWalkers(); } else if (inside.kind === 'home' && inside.door.inn) buildInn(floor); else if (inside.kind === 'home') buildHome(inside.door.seed); else if (inside.kind === 'smithy') buildSmithy(); else if (inside.kind === 'lab') buildLab(); else if (inside.kind === 'schlaf') buildSchlaf(); else buildHall();
  innenDeko();
  if (inside.greet && inside.patrons[0]) setTimeout(() => { if (inside && inside.greet) say(inside.patrons[0], inside.greet[Math.floor(Math.random()*inside.greet.length)], 3, 1.7); }, 500);
  player.pos.set(inside.start[0], 0, inside.start[1]); player.face.set(0,0,-1); camSnap = true; sfx('stairs');
}
function enterBuilding(n){
  clearEnemies();
  inside = {kind:n.kind, t:n.t, door:n};
  mode = 'int'; world.visible = false; intGroup.visible = true;
  scene.background.setHex(0x1a120c); scene.fog.color.setHex(0x1a120c); scene.fog.near = 60; scene.fog.far = 140;
  hemi.intensity = 0.5; sun.intensity = 0.35;
  buildInteriorFloor(1); player.safe = n.t;
  if (n.kind === 'guild'){ sys(`Abenteurergilde von ${n.t.name}`); if (G.rank === undefined) message('Tipp: Melde dich an der Rezeption an, um Gildenaufträge anzunehmen.', '#ffe0a0'); playMusic('tavern'); }
  else if (n.kind === 'schlaf'){ sys(`Schlafhalle von ${n.t.name}`); playMusic('town'); }
  else if (n.kind === 'hall'){ sys(`Rathaus von ${n.t.name}`); playMusic('town'); }
  else if (n.kind === 'smithy'){ sys(`Schmiede von ${n.t.name}`); playMusic('town'); }
  else if (n.kind === 'lab'){ sys(`Alchemielabor von ${n.t.name}`); playMusic('town'); }
  else if (n.inn){ playMusic('tavern'); } else playMusic('town');
}
function leaveBuilding(){
  const d = inside.door; intGroup.clear(); inside = null; for (const b of bubbles) b.el.remove(); bubbles.length = 0;
  mode = 'over'; world.visible = true; intGroup.visible = false;
  scene.background.setHex(SKY); scene.fog.color.setHex(SKY); scene.fog.near = 46; scene.fog.far = 96;
  hemi.intensity = 0.58; sun.intensity = 0.78;
  player.pos.set(d.x + Math.sin(d.rot)*0.6, 0, d.z + Math.cos(d.rot)*0.6); player.face.set(Math.sin(d.rot), 0, Math.cos(d.rot)); camSnap = true; playMusic(d.hut ? 'over' : 'town'); sfx('stairs');
}
function intNear(){
  if (!inside) return null;
  let best = null, bd = 2.2;
  for (const s of inside.spots){ const d = Math.hypot(s.x-player.pos.x, s.z-player.pos.z); if (d < bd){ bd = d; best = s; } }
  return best;
}
function updateInterior(dt){
  for (const f of inside.fx){ if (f.isLight) f.intensity = 1.4 + Math.sin(worldT*12)*0.2; else f.scale.y = 1 + Math.sin(worldT*14)*0.2; }
  chatT -= dt;
  if (chatT <= 0 && inside.patrons.length && inside.hallLife){ chatT = rand(4, 7); const p = inside.patrons[Math.floor(Math.random()*inside.patrons.length)]; say(p, HALL_CHAT[Math.floor(Math.random()*HALL_CHAT.length)], 2.8, 1.7); }
  if (chatT <= 0 && inside.patrons.length && (inside.kind === 'guild' || inside.door.inn)){ chatT = rand(4, 8); const p = inside.patrons[Math.floor(Math.random()*inside.patrons.length)]; say(p, CHATTER[Math.floor(Math.random()*CHATTER.length)], 2.6, 1.7); }
  if (inside.kind === 'guild'){ guildJokes(dt); updateWalkers(dt); }
  for (const p of inside.patrons) p.rotation.z = Math.sin(worldT*2 + p.position.x)*0.05;
}
// ---------- Sprechblasen (auch draußen nutzbar)
const bubbles = [];
function say(obj, text, dur=3.2, y=2.1){
  const el = document.createElement('div'); el.className = 'bub'; el.textContent = text; hud.appendChild(el);
  bubbles.push({obj, el, t:dur, y});
}
function updateBubbles(dt){
  for (let i=bubbles.length-1;i>=0;i--){ const b = bubbles[i]; b.t -= dt;
    const p = b.obj.getWorldPosition ? b.obj.getWorldPosition(new THREE.Vector3()) : b.obj;
    const [sx, sy, ok] = project(p.x, p.y + b.y, p.z);
    if (b.t <= 0 || !b.obj.parent && b.obj.isObject3D){ b.el.remove(); bubbles.splice(i,1); continue; }
    b.el.style.display = ok ? '' : 'none'; b.el.style.left = sx + 'px'; b.el.style.top = sy + 'px'; b.el.style.opacity = Math.min(1, b.t*2);
  }
}
const JOKES = [
  ['Warum gewinnt ein Knochengänger nie im Armdrücken?', 'Ihm fehlen die Muskeln.'],
  ['Was macht ein Golem nach Feierabend?', 'Er lässt sich steinalt werden.'],
  ['Ich hab einen Schleimling gezähmt!', 'Und?', 'Er hat meine Stiefel gefressen.'],
  ['Ein Einauge geht zum Augenarzt …', '… und der sagt: „Einmal zudrücken reicht.“'],
  ['Mein Gildenrang ist F.', 'F wie Fantastisch?', 'F wie „Fünfkopfkuh hat mich verprügelt“.'],
  ['Wie nennt man einen Ritter ohne Pferd?', 'Fußvolk.'],
  ['Der Drache im Hort hortet Gold.', 'Und zahlt bestimmt keine Steuern.'],
  ['Warum schläft der Troll unter der Brücke?', 'Das Gasthaus ist ihm zu teuer.'],
  ['Ich hab beim Bogner gelernt.', 'Und, triffst du jetzt?', 'Meistens den Bogner.'],
  ['Blutmond soll bald kommen.', 'Dann bestell ich jetzt schon drei Schnäpse vor.'],
  ['Die Moorkröte hat mich abgeleckt.', 'Glückwunsch. Jetzt seid ihr verlobt.'],
  ['Mein Schwert hat einen Namen!', 'Welchen?', '„Rostiges Schwert“. Steht so im Inventar.'],
  ['Hab gestern einen Moostitanen gesehen.', 'Und?', 'Und dann bin ich sehr schnell sehr weit gelaufen.'],
  ['Wieso trägt der Alchemist eine Schutzbrille?', 'Seit dem Vorfall mit dem Krafttrank. Frag nicht.'],
];
const ENTER_LINES = ['Bin wieder da!','Aufträge, Aufträge …','Wer hat meinen Schnaps getrunken?!','Puh, war das ein Tag.','Hat jemand meine Axt gesehen?','Zwei Wölfe! Mindestens! Vielleicht drei!'];
const LEAVE_LINES = ['Ich geh jagen. Wartet nicht auf mich.','Bis später, Leute!','Diesmal bring ich den Bären mit!','Wenn ich nicht zurückkomme: Mein Schnaps gehört Gerd.'];
let jokeT = 6, walkT = 0;
function spawnWalkers(){
  inside.walkers = [];
  const targets = [[7,-3.6],[-6,0.5],[2.5,3],[-9,-4],[9,3.5],[-3,-6]];
  for (let k=0;k<3;k++){
    const p = intPerson(0, 8.4, [0x6a8a4a,0x8a6a3a,0x4a5a8a,0x8a3a3a][k], Math.PI, false, 'abenteurer');
    p.visible = false;
    inside.walkers.push({p, state:'out', t:2 + k*5, tgt:targets[k], targets});
  }
}
function updateWalkers(dt){
  if (!inside.walkers) return;
  for (const w of inside.walkers){
    w.t -= dt;
    if (w.state === 'out'){ if (w.t <= 0){ w.state = 'in'; w.p.visible = true; w.p.position.set(0, 0, 8.4); w.tgt = w.targets[Math.floor(Math.random()*w.targets.length)]; if (Math.random() < 0.6) say(w.p, ENTER_LINES[Math.floor(Math.random()*ENTER_LINES.length)]); } continue; }
    const [tx, tz] = w.state === 'in' ? w.tgt : [0, 8.6], dx = tx - w.p.position.x, dz = tz - w.p.position.z, d = Math.hypot(dx, dz);
    if (w.state === 'stay'){ w.p.position.y = 0; if (w.t <= 0){ w.state = 'leave'; if (Math.random() < 0.5) say(w.p, LEAVE_LINES[Math.floor(Math.random()*LEAVE_LINES.length)]); } continue; }
    if (d < 0.3){ if (w.state === 'in'){ w.state = 'stay'; w.t = 6 + Math.random()*10; } else { w.state = 'out'; w.p.visible = false; w.t = 4 + Math.random()*10; } continue; }
    const sp = 1.6; w.p.position.x += dx/d*sp*dt; w.p.position.z += dz/d*sp*dt; w.p.rotation.y = Math.atan2(dx, dz) + Math.PI;
    w.p.position.y = Math.abs(Math.sin(worldT*9))*0.05;
  }
}
function guildJokes(dt){
  jokeT -= dt; if (jokeT > 0 || inside.patrons.length < 2) return;
  jokeT = 9 + Math.random()*7;
  const J = JOKES[Math.floor(Math.random()*JOKES.length)], a = inside.patrons[Math.floor(Math.random()*inside.patrons.length)];
  let b = a; for (let k=0;k<5 && b === a;k++) b = inside.patrons[Math.floor(Math.random()*inside.patrons.length)];
  J.forEach((line, i) => setTimeout(() => { if (inside && inside.kind === 'guild'){ say(i % 2 ? b : a, line, 2.8); if (i === J.length - 1) setTimeout(() => { if (inside && inside.kind === 'guild' && Math.random() < 0.7) say(inside.patrons[Math.floor(Math.random()*inside.patrons.length)], ['Hahaha!','Der war gut!','*prust*','Buuh!','Hicks … hahaha'][Math.floor(Math.random()*5)], 2); }, 1600); } }, i*2300));
}
// ---------- Draußen: Abenteurer gehen in die Gilde hinein und kommen heraus
function updateGuildVisitors(dt){
  if (mode !== 'over') return;
  for (const D of GUILD_DOORS){
    const near = Math.abs(D.x - player.pos.x) < 70 && Math.abs(D.z - player.pos.z) < 70;
    if (!near){ for (const v of D.v) v.g.visible = false; continue; }
    if (!D.v.length) for (let k=0;k<2;k++){ const g = person(D.x, D.z, [0x8a3a3a,0x3a6a3a,0x4a5a8a][k%3], null, 'abenteurer'); g.visible = false; D.v.push({g, state:'in', t:3 + k*6, tx:0, tz:0}); }
    for (const v of D.v){
      v.t -= dt;
      if (v.state === 'in'){ v.g.visible = false; if (v.t <= 0){ v.state = 'go'; v.g.visible = true; v.g.position.set(D.x, 0, D.z); const a = D.rot + (Math.random()-0.5)*1.4, L = 9 + Math.random()*8; v.tx = D.x + Math.sin(a)*L; v.tz = D.z + Math.cos(a)*L; if (Math.random() < 0.5) say(v.g, LEAVE_LINES[Math.floor(Math.random()*LEAVE_LINES.length)], 2.6, 1.6); } continue; }
      const tx = v.state === 'go' ? v.tx : D.x, tz = v.state === 'go' ? v.tz : D.z, dx = tx - v.g.position.x, dz = tz - v.g.position.z, d = Math.hypot(dx, dz);
      if (v.state === 'wait'){ if (v.t <= 0){ v.state = 'back'; if (Math.random() < 0.4) say(v.g, ENTER_LINES[Math.floor(Math.random()*ENTER_LINES.length)], 2.6, 1.6); } continue; }
      if (d < 0.3){ if (v.state === 'go'){ v.state = 'wait'; v.t = 3 + Math.random()*6; } else { v.state = 'in'; v.t = 5 + Math.random()*12; } continue; }
      v.g.position.x += dx/d*1.7*dt; v.g.position.z += dz/d*1.7*dt; v.g.rotation.y = Math.atan2(dx, dz);
    }
  }
}
// ---------- Gildenrang & Aushang
function rankName(){ return G.rank === undefined ? 'nicht registriert' : `Rang ${RANKS[G.rank]}`; }
function addRankPts(n){
  if (G.rank === undefined) return;
  G.rankPts = (G.rankPts||0) + n;
  while (G.rank < RANKS.length-1 && G.rankPts >= RANK_PTS[G.rank+1]){ G.rank++; sys(`Gildenrang aufgestiegen: Rang ${RANKS[G.rank]}!`); sfx('level'); }
}
function reception(t){
  openOverlay('talk'); sfx('talk');
  let text, btns = `<button class="btn" data-bye>Danke</button>`;
  if (G.rank === undefined){ text = `Willkommen in der Abenteurergilde von ${esc(t.name)}! Möchtest du dich als Abenteurer registrieren? Du beginnst mit Rang F. Erledigte Aufträge vom Aushängebrett bringen dich bis Rang S.`; btns = `<button class="btn" data-reg>Registrieren</button><button class="btn" data-bye>Später</button>`; }
  else {
    const done = Object.values(G.quests).filter(q => q.giver === 'Rezeption' && questDone(q));
    text = `Schön dich zu sehen! Dein Gildenrang: <b>${RANKS[G.rank]}</b> (${G.rankPts||0} Punkte${G.rank < RANKS.length-1 ? `, nächster Rang bei ${RANK_PTS[G.rank+1]}` : ''}).`;
    if (done.length){ text += `<div class="qbox">Erledigte Aufträge: ${done.map(q => esc(q.title)).join(', ')}</div>`; btns = `<button class="btn" data-turnall>Belohnungen abholen</button>` + btns; }
  }
  talkEl.innerHTML = `<div class="who">Rezeptionistin Elin <span class="dim">· Gilde von ${esc(t.name)}</span></div><p>${text}</p><div class="menu row">${btns}</div>`;
  talkEl.dataset.npc = '';
  const q = s => talkEl.querySelector(s);
  if (q('[data-reg]')) q('[data-reg]').onclick = () => { G.rank = 0; G.rankPts = 0; sys('Du bist jetzt registrierter Abenteurer: Rang F!'); sfx('quest'); unlockTitle('Abenteurer der Gilde', 'Zugang zu Gildenaufträgen'); closeOverlay(); };
  if (q('[data-turnall]')) q('[data-turnall]').onclick = () => {
    for (const qq of Object.values(G.quests).filter(q => q.giver === 'Rezeption' && questDone(q))){ if (qq.type === 'fetch') takeItems({[qq.item]:qq.n}); G.gold += qq.gold; addXp(qq.xp); delete G.quests[qq.id]; G.done[qq.id] = true; addRankPts(qq.rp || 1); sys(`Auftrag abgeschlossen: ${qq.title} (+${qq.gold} Gold)`); }
    sfx('quest'); closeOverlay(); saveGame(false);
  };
}
function boardQuests(t){
  const sorted = CAVES.slice().sort((a,b) => Math.hypot(a.x-t.x,a.z-t.z) - Math.hypot(b.x-t.x,b.z-t.z));
  const c1 = sorted[0], c2 = CAVES[0];
  const near = camps.filter(c => Math.hypot(c.x-t.x, c.z-t.z) < 800), lvl = near.length ? Math.min(...near.map(c => c.lvl)) : 1;
  const kinds = [...new Set(near.flatMap(c => c.comp))];
  const k1 = kinds[2] || kinds[0] || 'wolf', k2 = kinds[3] || kinds[1] || 'slime';
  const list = [
    {type:'visit', place:'cave:'+c2.id, title:`Erkundung: ${c2.name}`, intro:'', gold:60, xp:120, rp:1},
    {type:'depth', cave:c2.id, floor:3, title:`Vorstoß: ${c2.name} Ebene 3`, intro:'', gold:150, xp:300, rp:2},
    {type:'hunt', kind:k1, n:6, title:`Gildenjagd: ${MON[k1].n}`, intro:'', gold:40 + lvl*15, xp:60*lvl, rp:1},
    {type:'fetch', item:MON[k2].drop, n:5, title:`Lieferung: ${ITEMS[MON[k2].drop].n}`, intro:'', gold:50 + lvl*12, xp:50*lvl, rp:1},
    {type:'depth', cave:c2.id, floor:5, title:`Wächter der Tiefe besiegen`, intro:'', gold:400, xp:800, rp:3},
    {type:'visit', place:'cave:'+c1.id, title:`Erkundung: ${c1.name}`, intro:'', gold:80, xp:150, rp:1},
    {type:'depth', cave:c1.id, floor:2, title:`Vorstoß: ${c1.name} Ebene 2`, intro:'', gold:200, xp:400, rp:2},
  ];
  return list.map((q,i) => Object.assign(q, {id:`${t.id}_board_${i}`, giver:'Rezeption', town:t.id}));
}
function openBoard(t){
  if (G.rank !== undefined) G.tutBoard = true;
  openOverlay('talk'); sfx('talk');
  const list = boardQuests(t).filter(q => !G.done[q.id]).slice(0, 5);
  const rows = list.map(q => { const act = G.quests[q.id]; return `<div class="qbox"><b>${esc(q.title)}</b> <span class="dim">· +${q.gold} Gold · ${q.rp} Rangpunkt${q.rp > 1 ? 'e' : ''}</span><br>${questText(q)}<br>${act ? `<span class="${questDone(act) ? 'ok' : 'dim'}">${questDone(act) ? 'Erledigt – an der Rezeption abgeben' : 'Angenommen · ' + questProgText(act)}</span>` : G.rank === undefined ? '<span class="dim">Erst an der Rezeption registrieren</span>' : `<button class="btn" data-take="${q.id}">Annehmen</button>`}</div>`; }).join('');
  talkEl.innerHTML = `<div class="who">Aushängebrett <span class="dim">· Gilde von ${esc(t.name)} · ${rankName()}</span></div>${rows || '<p>Alle Aufträge sind erledigt. Großartig!</p>'}<div class="menu row"><button class="btn" data-bye>Schließen</button></div>`;
  talkEl.dataset.npc = '';
  for (const b of talkEl.querySelectorAll('[data-take]')) b.onclick = () => { const q = boardQuests(t).find(q => q.id === b.dataset.take); q.start = q.type === 'hunt' ? (G.killsBy[q.kind]||0) : 0; G.quests[q.id] = q; sys(`Gildenauftrag angenommen: ${q.title}`); questProgress(); openBoard(t); };
}

// ---------- Gilde: Trophäen (besiegte Wächter) und Bestenliste der Abenteurer
function guildTrophies(){
  const out = [];
  for (const c of CAVES){ const d = (G.depth || {})[c.id] || 0; for (const f of Object.keys(BOSSES).map(Number)) if (d > f) out.push({cave:c.name, floor:f, n:BOSSES[f].n}); }
  for (const c of [KRON, TURM, SCHIFF]) if (c && ((G.depth || {})[c.id] || 0) > c.tief) out.push({cave:c.name, floor:c.tief, n:c.boss.n});
  return out;
}
const RIVALS = ['Brakk Eisenfaust','Selia Morgentau','Odo der Fuchs','Yrsa Sturmklinge','Fenno Brückenwart','Magda Rabenfeder','Til Kettenbrecher','Ilse von Grauweiler','Jorvik Bärenherz','Nele Funkenwurf'];
function openTrophies(t){
  const tro = guildTrophies(), seed = t.id.length*13;
  const rivals = RIVALS.map((n, i) => ({n, lvl:Math.max(3, Math.round(12 + ((seed + i*37) % 50) + G.day*0.15 - i*3)), me:false}));
  rivals.push({n:(G.look.name || 'Du') + ' (du)', lvl:G.level, me:true}); rivals.sort((a, b) => b.lvl - a.lvl);
  const myRank = rivals.findIndex(r => r.me) + 1;
  civDialog(`Trophäenwand · Gilde von ${t.name}`, `<p>${tro.length ? `An der Wand hängen ${tro.length} Plaketten mit deinem Namen. Die anderen Abenteurer bleiben oft davor stehen.` : 'Die Wand ist noch leer. Besiege einen Wächter unter der Erde, dann hängt hier deine erste Plakette.'}</p>
    ${tro.length ? `<div class="wgrid">${tro.map(x => `<div class="wc"><div class="wi">🏆</div><div class="wn">${esc(x.n)}</div><div class="wd">${esc(x.cave)} · Ebene ${x.floor}</div></div>`).join('')}</div>` : ''}
    <h3>Bestenliste der Gilde</h3><div class="dim">Du stehst auf Platz <b>${myRank}</b> von ${rivals.length}.</div>
    <div style="display:grid;grid-template-columns:auto 1fr auto;gap:3px 14px;margin-top:8px;font-size:14px">${rivals.map((r, i) => `<span>${i + 1}.</span><span${r.me ? ' style="color:#ffd84a;font-weight:700"' : ''}>${esc(r.n)}</span><span>Lv ${r.lvl}</span>`).join('')}</div>`, {});
}
// ---------- Rathaus: Stadtschreiber
function townRep(t){ return ((G.rep || {})[t.id]) || 0; }
const REP_STEPS = [[0,'Fremder'],[150,'Bekannter'],[600,'Bürger'],[2000,'Ehrenbürger']];
const repRank = v => REP_STEPS.reduce((r, s, i) => v >= s[0] ? i : r, 0);
function clerkOrders(t){ // drei Bürgeraufträge pro Tag: Waren liefern
  const pool = ['holz','stein','fleisch','wolfsfell','schleimgel','kraut','eisen','fisch'].filter(k => ITEMS[k]);
  let h = 7; for (const c of t.id + ':' + G.day) h = (h*31 + c.charCodeAt(0)) >>> 0;
  return [0,1,2].map(i => { h = (h*1103515245 + 12345) >>> 0; const it = pool[h % pool.length], n = 3 + (h >>> 6) % 6; return {id:`${t.id}_ord_${G.day}_${i}`, it, n, gold:n*(8 + i*4) + 20, rep:n*6 + 20}; });
}
function openClerk(t, tab = 'news'){
  G.rep = G.rep || {}; const rep = townRep(t), rk = repRank(rep), next = REP_STEPS[rk + 1];
  const tabs = `<div class="tabs">${[['news','Neuigkeiten'],['ord','Bürgeraufträge'],['kasse','Stadtkasse']].map(([k, n]) => `<button class="tab${tab === k ? ' on' : ''}" data-ct="${k}">${n}</button>`).join('')}</div>`;
  let body = '';
  if (tab === 'news'){
    const cave = CAVES.filter(c => !discovered.caves[c.id]).sort((a, b) => Math.hypot(a.x-t.x, a.z-t.z) - Math.hypot(b.x-t.x, b.z-t.z))[0];
    const news = [
      [0,1,2].some(k => isBloodDay(G.day + k)) ? '⚠ Die Sterndeuter warnen: In den nächsten Nächten färbt sich der Mond rot. Bleibt nachts in den Häusern!' : 'Die Nächte sind ruhig – doch die Wachen bleiben wachsam.',
      cave ? `Händler berichten von einer alten Anlage im ${dirTo(cave.x - t.x, cave.z - t.z)}: „${cave.name}“. Niemand traut sich hinein.` : 'Alle bekannten Anlagen wurden erkundet. Die Gilde ist stolz auf dich.',
      'Bauern klagen, dass die Monster in der Wildnis stärker werden, je bekannter du wirst.',
      'Gelehrte der Bibliothek suchen Arkane Splitter – sie tauschen dafür Zauberbücher.',
      'Alte Sagen erzählen von einem Himmelsreich, das einst über der Welt schwebte …',
    ];
    body = `<div class="ench-head">Dein Ansehen in ${esc(t.name)}: <b>${REP_STEPS[rk][1]}</b> (${rep}${next ? ' / ' + next[0] : ''})</div>${news.map(n => `<div class="quest" style="display:block">📜 ${n}</div>`).join('')}`;
  } else if (tab === 'ord'){
    G.done = G.done || {};
    body = `<div class="dim">Die Stadt braucht Waren. Jeder Auftrag bringt Gold und Ansehen. Neue Aufträge gibt es jeden Tag.</div><div class="wgrid">${clerkOrders(t).map(o => { const have = G.items[o.it] || 0, done = G.done[o.id];
      return `<div class="wc${done ? ' lock' : ''}"><div class="wi">${itemIcon(o.it)}</div><div class="wn">${o.n}× ${esc(ITEMS[o.it].n)}</div><div class="ws"><span>${o.gold} Gold</span><span>+${o.rep} Ansehen</span></div>${done ? '<div class="dim">Erledigt – danke!</div>' : `<div class="dim">Du hast ${have}</div><button class="btn small" data-ord="${o.id}" ${have < o.n ? 'disabled' : ''}>Liefern</button>`}</div>`; }).join('')}</div>`;
  } else {
    body = `<div class="ench-head">Ansehen: <b>${REP_STEPS[rk][1]}</b> (${rep}${next ? ' / ' + next[0] + ' für „' + next[1] + '“' : ''})</div>
      <p>Spenden an die Stadtkasse steigern dein Ansehen (1 Gold = 1 Punkt). Vorteile: als <b>Bürger</b> zahlst du im Gasthaus die Hälfte, als <b>Ehrenbürger</b> schläfst du umsonst und trägst den Titel „Ehrenbürger von ${esc(t.name)}“.</p>
      <div class="menu row">${[50, 200, 1000].map(v => `<button class="btn" data-don="${v}" ${G.gold < v ? 'disabled' : ''}>${v} Gold spenden</button>`).join('')}</div>`;
  }
  civDialog(`Stadtschreiber · ${t.name}`, tabs + body, {
    '[data-ct]':b => openClerk(t, b.dataset.ct),
    '[data-ord]':b => { const o = clerkOrders(t).find(x => x.id === b.dataset.ord); if (!o || (G.items[o.it] || 0) < o.n) return; takeItems({[o.it]:o.n}); G.gold += o.gold; addRep(t, o.rep); G.done[o.id] = true; sfx('buy'); openClerk(t, 'ord'); },
    '[data-don]':b => { const v = +b.dataset.don; if (G.gold < v) return; G.gold -= v; addRep(t, v); sfx('buy'); openClerk(t, 'kasse'); },
  });
}
function addRep(t, v){
  const before = repRank(townRep(t)); G.rep[t.id] = townRep(t) + v; const after = repRank(G.rep[t.id]);
  if (after > before){ sys(`Dein Ansehen in ${t.name} steigt: ${REP_STEPS[after][1]}!`); sfx('level'); if (after === 3) unlockTitle(`Ehrenbürger von ${t.name}`, 'Kostenlos im Gasthaus schlafen'); }
  saveGame(false);
}
