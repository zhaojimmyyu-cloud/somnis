{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const SAVE_KEY = 'forgebound_save_v6', SET_KEY = 'forgebound_settings', PREV_KEY = 'forgebound_save_v6_prev';
let settings = {touch: isTouch};
try { Object.assign(settings, JSON.parse(localStorage.getItem(SET_KEY) || '{}')); } catch (e) {}
const saveSettings = () => { try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) {} };
const applyTouch = () => { document.body.classList.toggle('tc', !!settings.touch); $('bTouch').textContent = settings.touch ? 'Touch an' : 'Touch aus'; };
applyTouch();

if (!window.THREE){ $('loading').textContent = '3D-Engine konnte nicht geladen werden. Bitte Seite neu laden.'; throw new Error('three missing'); }

// ============================================================ Spielzustand
const RARITIES = [['Gewöhnlich','#a69cba'],['Ungewöhnlich','#8ac07a'],['Selten','#78b4e0'],['Episch','#b88ae0'],['Legendär','#e8b86a'],['Mythisch','#e8707a'],['Einzigartig','#f4e08a']];
const STAT_NAMES = {STR:'Stärke',DEX:'Geschick',VIT:'Ausdauer',LUK:'Glück'};
const freshState = () => ({akt:{n:1, schritt:0, wahl:null}, gid:Date.now().toString(36) + Math.random().toString(36).slice(2,6), tut:0, level:1,xp:0,pts:0,stats:{STR:1,DEX:1,INT:1,VIT:1,LUK:1}, statV:2, cls:'frei',gold:30,items:{heiltrank:2},gear:[{uid:1,t:'rost',r:0,b:{}}],equip:{weapon:1},nextUid:2,quests:{},done:{},killsBy:{},titles:[],title:'',kills:0,pdodge:0,crafted:0,clock:120,day:1,look:Object.assign({}, LOOK_DEFAULT, {hair:'strubbel', hairC:'#2a2422', eyes:'#6f8f6a', style:'rolli', top:'#2b2e31', top2:'auto', sleeve:'lang', jacket:'wander', jackC:'#4a5f4e', jack2:'#cfc4ab', pstyle:'eng', bottom:'#34363a', shoe:'stiefel', shoes:'#3d2f28', trim:'#a89a78', gloves:'finger', extra:'kein'})});
let G = freshState();
const rand = (a,b) => a + Math.random()*(b-a);
const toward = (v,t,s) => Math.abs(t-v) <= s ? t : v + Math.sign(t-v)*s;
const dirWord = (dx, dz) => ['Osten','Südosten','Süden','Südwesten','Westen','Nordwesten','Norden','Nordosten'][((Math.round(Math.atan2(dz, dx)/(Math.PI/4)) % 8) + 8) % 8];
const angDiff = (a,b) => { let d = Math.abs(a-b) % (Math.PI*2); return d > Math.PI ? Math.PI*2-d : d; };
// Werte aus Ausrüstung
const RMULT = [1, 1.15, 1.32, 1.52, 1.78, 2.1, 2.5];
function gearStats(g){ const base = GEAR[g.t].s, out = {}; for (const k in base) out[k] = base[k]*RMULT[g.r]; for (const k in g.b) out[k] = (out[k]||0) + g.b[k]; return out; }
const gearById = uid => G.gear.find(g => g.uid === uid);
function gearStat(k){ let v = 0; for (const s in G.equip){ const g = gearById(G.equip[s]); if (g){ const st = gearStats(g); v += st[k] || 0; } } return v; }
const weaponType = () => { const g = gearById(G.equip.weapon), w = g ? wtVon(GEAR[g.t]) : WT.schwert, E = g && g.ench; if (!E || w.ranged || !E.schwung) return w; return Object.assign({}, w, {reach:w.reach + E.schwung*0.3, arc:w.arc + E.schwung*25}); };
const clsIs = k => G.cls === k;
// Werte: alle starten bei 1, je Stufe 1 Punkt; intern zählt ein Punkt fünffach (gleiche Stärke wie früher)
const stv = k => (G.stats[k] || 0)*5;
const maxHp = () => Math.round((80 + stv('VIT')*10 + gearStat('hp'))*(blessed() ? 1.1 : 1)*1), maxSt = () => Math.round(80 + stv('VIT')*4 + gearStat('st'));
// Hauptwert mit abnehmendem Ertrag: bis 40 Punkte voll, darüber zählt jeder Punkt nur noch 55 %
const softStat = s => s <= 40 ? s : 40 + (s - 40)*0.55;
const baseDmg = () => { const w = weaponType(), main = w.ranged === 'magic' ? softStat(stv('INT'))*1.8 : w.ranged === 'arrow' ? softStat(stv('DEX'))*1.5 : softStat(stv('STR'))*1.5; return 0.9*(8 + main + gearStat('dmg')) * w.dmg * ((w.ranged === 'magic' && clsIs('magier')) || (w.ranged === 'arrow' && clsIs('bogen')) ? 1.15 : 1) * meleeMult(w) * (1 + 0.12*(((gearById(G.equip.weapon) || {}).ench || {}).schaerfe || 0)); };
// Nahkampf: Krieger stark, Fernkämpfer mit Schwert deutlich schwächer
const meleeMult = w => 1;
const critCh = () => Math.min(0.6, 0.05 + softStat(stv('DEX'))*0.008 + gearStat('crit')), aspd = () => (1 + softStat(stv('DEX'))*0.014) * weaponType().spd;
const armor = () => gearStat('arm'), moveSpd = () => 6*(1 + gearStat('spd'))*(player.mounted ? 1.55*((player.spur || 0) > 0 ? 1.25 : 1) : 1);
// Erfahrungskurve: bis Level 30 wie gehabt, danach immer steiler – Level 70 schaffen aktive Spieler, 90+ nur sehr Fleißige, 100 ist die Krönung
const xpNext = () => Math.floor(40*Math.pow(G.level,1.5)*(1 + Math.pow(Math.max(0, G.level - 30)/30, 2)*3));
let powerT = 0, stamBoostT = 0;
function rollDamage(mult){
  let d = baseDmg()*mult*rand(0.9,1.1); const c = Math.random() < critCh();
  if (c) d *= 1.75; if (G.title === 'Schleimjäger') d *= 1.05; if (powerT > 0) d *= 1.25; if (blessed()) d *= 1.05;
  return {amount:d, crit:c};
}
function rollRarity(bonus=0){
  const luck = stv('LUK')*0.004 + bonus, r = Math.random(), th = [0.55,0.82,0.94,0.985,0.997];
  for (let i=0;i<th.length;i++) if (r < th[i] - luck*(i+1)) return i;
  return th.length;
}
function sys(t){ message(t, '#f2f8ff', true); sfx('sys'); }
function addXp(n){
  G.xp += n; G.ep = (G.ep || 0) + Math.round(n);
  while (G.xp >= xpNext()){
    if (G.level >= 100){ G.xp = 0; break; }
    G.xp -= xpNext(); G.level++; G.pts += 1;
    if (G.level % 10 === 0) setTimeout(() => { sys(`Die Wildnis wird gefährlicher! Somniden an der Oberfläche sind jetzt um bis zu ${G.level} Stufen stärker (Wildnis-Stufe ${G.level/10}) – dafür bringen sie mehr Erfahrung und Gold.`); message('⚠ Die Somniden der Wildnis werden stärker', '#ffb08a'); }, 600);
    sys(`Level aufgestiegen! Du bist jetzt Level ${G.level}.`);
    message('Du hast einen Statuspunkt erhalten. Öffne das Inventar → Status.', '#cfe8ff');
    player.hp = maxHp(); player.st = maxSt(); popup(player.pos, 2.4, 'LEVEL UP!', '#d8d0b9', 34); jingle('level');
  }
  refreshInv();
}
function registerKill(kind, xp){
  G.kills++; G.killsBy[kind] = (G.killsBy[kind]||0) + 1; addXp(xp); questProgress();
  if (G.kills === 25) unlockTitle('Schleimjäger','+5 % Schaden');
}
function unlockTitle(n,b){
  if (G.titles.includes(n)) return;
  G.titles.push(n); G.title = n; sys(`Titel erhalten: »${n}« (${b}). Automatisch aktiviert.`); refreshInv();
}

// ============================================================ Renderer
const scene = new THREE.Scene();
const SKY = 0xb4cbd0;
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, 46, 96);
const renderer = new THREE.WebGLRenderer({antialias:true});
const pixelR = () => Math.min(devicePixelRatio, isTouch ? Math.max(1, Math.min(1.5, Math.sqrt(2.2e6/(innerWidth*innerHeight)))) : 2);   // große Tablets: höchstens 2,2 Millionen Bildpunkte
renderer.setPixelRatio(pixelR());
renderer.shadowMap.enabled = true; try { const st = JSON.parse(localStorage.getItem('forgebound_settings') || '{}'); if (st.noShadow) renderer.shadowMap.enabled = false; } catch(e){} renderer.shadowMap.type = GFX > 1 ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
$('game').appendChild(renderer.domElement);
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 220), SCHILD = 2; camera.layers.enable(SCHILD);   // SCHILD = Bildebene der Namen, Türschilder und Ausrufezeichen, in Filmen aus
const CAM = new THREE.Vector3(0, 15.5, 10);
function resize(){
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(pixelR()); renderer.setSize(w,h); camera.aspect = w/h;
  CAM.set(0, h > w ? 21 : 15.5, h > w ? 13 : 10); camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
scene.add(new THREE.HemisphereLight(0xcfe3ff, 0x4a5a3a, 0.58));
const sun = new THREE.DirectionalLight(0xfff3df, 0.78);
sun.castShadow = true; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
Object.assign(sun.shadow.camera, {left:-30,right:30,top:30,bottom:-30,near:1,far:90});
scene.add(sun, sun.target);

const matCache = {};
const mat = c => matCache[c] || (matCache[c] = new THREE.MeshLambertMaterial({color:c, flatShading:true}));
function mesh(geo, color, cast=true){ const m = new THREE.Mesh(geo, typeof color === 'object' ? color : mat(color)); m.castShadow = cast; m.receiveShadow = true; return m; }
const cyl = (t,b,h,s=6) => new THREE.CylinderGeometry(t,b,h,s,1);
const sph = (r,w=6,h=4,...a) => new THREE.SphereGeometry(r,w,h,...a);
const box = (x,y,z) => new THREE.BoxGeometry(x,y,z);

// ============================================================ Weltplan
const HALF = 2500, EDGE = HALF - 14, WS = 3.16;
let mode = 'over';   // 'over' = Oberwelt, 'dun' = Dungeon
let seed = 1337;
const srand = (a,b) => { seed = (seed*16807) % 2147483647; return a + (seed/2147483647)*(b-a); };
const hash = (i,j) => { let h = (Math.imul(i,374761393) + Math.imul(j,668265263)) | 0; h = Math.imul(h ^ (h>>>13), 1274126177); return ((h ^ (h>>>16))>>>0)/4294967296; };
function vnoise(x,z,s){
  x /= s; z /= s; const i = Math.floor(x), j = Math.floor(z), fx = x-i, fz = z-j, u = fx*fx*(3-2*fx), v = fz*fz*(3-2*fz);
  const a = hash(i,j), b = hash(i+1,j), c = hash(i,j+1), d = hash(i+1,j+1);
  return a + (b-a)*u + (c-a)*v + (a-b-c+d)*u*v;
}
// Welt-Zufall: fester Startwert (alle haben dieselbe Welt), aber nichts ist von Hand angeordnet
const WORLD_V = 2;
let wseed = 20261211; const wr = (a = 0, b = 1) => { wseed = wseed + 0x6D2B79F5 | 0; let t = Math.imul(wseed ^ wseed >>> 15, 1 | wseed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + (b - a)*(((t ^ t >>> 14) >>> 0)/4294967296); };
const CITY = (id,name,x,z,wall,roof) => ({id,name,x,z,r:125,city:true,gates:[0,Math.PI/2,Math.PI,-Math.PI/2],wall,roof});
const VIL = (id,name,x,z,wall,roof) => ({id,name,x,z,r:46,city:false,gates:[],wall,roof});
const TOWNS = [];
{
  // Best-Candidate-Verteilung: viele zufällige Kandidaten, genommen wird der mit dem größten Abstand – zufällig, aber ohne große Lücken
  const place = (edge, n, group, weight = () => 1) => { let best = null, bs = -1; for (let k=0;k<n;k++){ const x = wr(-HALF + edge, HALF - edge), z = wr(-HALF + edge, HALF - edge);
      let d = Math.min(...group.map(t => Math.hypot(t.x - x, t.z - z)/weight(t)), Math.min(HALF - Math.abs(x), HALF - Math.abs(z))*1.6); if (!group.length) d = wr(); if (d > bs){ bs = d; best = [Math.round(x), Math.round(z)]; } } return best; };
  // drei Hauptstädte weit auseinander, dann Morgenrot, dann wenige Dörfer in die Lücken
  for (const [id, n, w, r] of [['eisenfurt','Stahlwacht',0xe9e2d6,0x3d5a8c], ['sonnenhall','Sonnentrutz',0xf2e6c8,0xc0702a], ['nebelwacht','Sturmwehr',0xd8dde2,0x4d4d66]])
    TOWNS.push(CITY(id, n, ...place(520, 14, TOWNS), w, r));
  TOWNS.unshift(VIL('gruenau', 'Morgenrot', ...place(560, 10, TOWNS, t => t.city ? 1.2 : 1), 0xe8d9b8, 0xa8452f));
  for (const [id, n, w, r] of [['kleeheim','Wachtraum',0xece0c4,0x9c4a32], ['birkenfeld','Windherz',0xe5dccb,0x7a5a3a], ['fuchsau','Fuchsfeuer',0xe0d2b4,0xb05a2a], ['steinbach','Klingenbach',0xd9cfc0,0x6b4a3a], ['moorhain','Glimmermoor',0xcfd8b8,0x4f6b3a], ['seewinkel','Stillwasser',0xdfe6ea,0x3a6a7a], ['rabenstein','Rabenruf',0xcfcfd4,0x3a3a4a]])
    TOWNS.push(VIL(id, n, ...place(320, 12, TOWNS, t => t.city ? 1.25 : 1), w, r));
}
// Die eigene Holzhütte im Wald, ein Stück vor Morgenrot
const HOME = {x:0, z:0, rot:0, r:150};
{
  const g = TOWNS[0];
  for (let k=0;k<400;k++){ const a = wr(0, Math.PI*2), d = wr(240, 310), x = g.x + Math.cos(a)*d, z = g.z + Math.sin(a)*d;
    if (Math.abs(x) > HALF - 220 || Math.abs(z) > HALF - 220 || TOWNS.some(t => t !== g && Math.hypot(t.x - x, t.z - z) < t.r + 380)) continue;
    Object.assign(HOME, {x, z, rot:Math.atan2(g.x - x, g.z - z)}); break; }
}
const homeDoor = () => ({x:HOME.x + Math.sin(HOME.rot)*3.6, z:HOME.z + Math.cos(HOME.rot)*3.6});
// Gebirge: Anzahl, Größe, Form und Lage zufällig – nur nicht in Orten oder ineinander
const RANGES = [];
const inRange = (x,z,pad=0) => RANGES.find(R => Math.hypot((x-R.x)/(R.rx+pad), (z-R.z)/(R.rz+pad)) < 1);
{
  const names = ['Nordostkamm','Rabenzinnen','Westwall','Sonnengrat','Frostzähne','Aschenhöhen','Mittelhorn','Grauer Riegel','Kesselberge','Hirschkamm','Nebelspitzen'];
  for (let k=0, tries=0; k<names.length && tries<9000; tries++){
    const big = wr() < 0.45, a = big ? wr(360, 720) : wr(190, 340), b = big ? wr(200, 360) : wr(160, 290), flip = wr() < 0.5, rx = flip ? b : a, rz = flip ? a : b;
    const x = wr(-HALF + rx + 60, HALF - rx - 60), z = wr(-HALF + rz + 60, HALF - rz - 60);
    if (TOWNS.some(t => Math.hypot((t.x-x)/(rx+t.r+150), (t.z-z)/(rz+t.r+150)) < 1)) continue;
    if (Math.hypot((HOME.x-x)/(rx+HOME.r+120), (HOME.z-z)/(rz+HOME.r+120)) < 1) continue;
    if (RANGES.some(R => Math.hypot((R.x-x)/(R.rx+rx+80), (R.z-z)/(R.rz+rz+80)) < 1)) continue;
    RANGES.push({name:names[k], x, z, rx, rz}); k++;
  }
}
const TITAN = [];
{
  // Titanenwälder: uralte, dichte Wälder am Fuß einiger Gebirge
  const tn = ['Titanenwald','Zyklopenhain','Hain der Riesen','Moosgrund'];
  let n = 0;
  for (const R of RANGES.slice().sort(() => wr() - 0.5)){
    if (n >= tn.length) break;
    for (let k=0;k<8;k++){
      const a = wr(0, Math.PI*2), x = R.x + Math.cos(a)*(R.rx + 170), z = R.z + Math.sin(a)*(R.rz + 170), r = wr(150, 210);
      if (Math.abs(x) > HALF-250 || Math.abs(z) > HALF-250) continue;
      if (TOWNS.some(t => Math.hypot(t.x-x, t.z-z) < t.r + r + 70) || Math.hypot(HOME.x-x, HOME.z-z) < HOME.r + r + 60) continue;
      if (RANGES.some(Q => Math.hypot((Q.x-x)/(Q.rx+r*0.6), (Q.z-z)/(Q.rz+r*0.6)) < 1)) continue;
      if (TITAN.some(T => Math.hypot(T.x-x, T.z-z) < T.r + r + 200)) continue;
      TITAN.push({name:tn[n], x, z, r}); n++; break;
    }
  }
}
// Hochwälder: uralte, sehr hohe Laubwälder (Kronen werden durchsichtig, wenn man darunter läuft)
const HOCH = [];
{
  const names = ['Eichenhochwald','Silberbuchenwald','Bärenforst','Altwald von Morgenrot','Dämmerforst'];
  let hs = 424242; const hr = (a,b) => a + (b-a)*((hs = (hs*16807) % 2147483647)/2147483647);
  for (let k=0, tries=0; k<names.length && tries<400; tries++){
    const x = hr(-HALF+300, HALF-300), z = hr(-HALF+300, HALF-300), r = hr(190, 260);
    if (TOWNS.some(t => Math.hypot(t.x-x, t.z-z) < t.r + r + 60) || Math.hypot(HOME.x-x, HOME.z-z) < HOME.r + r + 40) continue;
    if (RANGES.some(Q => Math.hypot((Q.x-x)/(Q.rx+r*0.8), (Q.z-z)/(Q.rz+r*0.8)) < 1)) continue;
    if (TITAN.some(T => Math.hypot(T.x-x, T.z-z) < T.r + r + 150) || HOCH.some(T => Math.hypot(T.x-x, T.z-z) < T.r + r + 250)) continue;
    HOCH.push({name:names[k], x, z, r}); k++;
  }
}
const blobR = (T, x, z) => T.r*(0.68 + 0.55*vnoise(x*0.6 + T.x, z*0.6 + T.z, 70));   // ausgefranster Waldrand statt Kreis
const inHoch = (x,z,pad=0) => HOCH.find(T => Math.hypot(x-T.x, z-T.z) < blobR(T, x, z) + pad);
const inTitan = (x,z,pad=0) => TITAN.find(T => Math.hypot(x-T.x, z-T.z) < blobR(T, x, z) + pad);
const townById = id => TOWNS.find(t => t.id === id);
// Straßen: minimaler Spannbaum + Stadtverbindungen
const ROADS = [];
{
  const inT = [0], rest = TOWNS.map((_,i) => i).slice(1);
  while (rest.length){
    let best = null;
    for (const a of inT) for (const b of rest){ const d = Math.hypot(TOWNS[a].x-TOWNS[b].x, TOWNS[a].z-TOWNS[b].z); if (!best || d < best[2]) best = [a,b,d]; }
    ROADS.push([TOWNS[best[0]].id, TOWNS[best[1]].id]); inT.push(best[1]); rest.splice(rest.indexOf(best[1]),1);
  }
  for (const [a,b] of [['eisenfurt','sonnenhall'],['eisenfurt','nebelwacht'],['sonnenhall','nebelwacht']]) if (!ROADS.some(r => (r[0]===a&&r[1]===b)||(r[0]===b&&r[1]===a))) ROADS.push([a,b]);
}
const RUF = 18;   // eigene Längeneinheit: 1 Ruf = etwa 3 Sekunden Fußmarsch
const ruf = d => Math.max(1, Math.round(d/RUF));
const roadSegs = [];
for (const [a,b] of ROADS){
  const A = townById(a), B = townById(b), pts = [];
  for (const [T,O] of [[A,B],[B,A]]){
    const ang = Math.atan2(O.z-T.z, O.x-T.x);
    let g = ang;
    if (T.city) g = T.gates.reduce((best,c) => angDiff(c,ang) < angDiff(best,ang) ? c : best, T.gates[0]);
    else { const near = T.gates.find(x => angDiff(x,g) < 0.4); if (near !== undefined) g = near; else T.gates.push(g); }
    pts.push([T.x + Math.cos(g)*(T.r+8), T.z + Math.sin(g)*(T.r+8)], T);
  }
  const [p1,T1,p2,T2] = pts;
  roadSegs.push([T1.x,T1.z,p1[0],p1[1]], [p1[0],p1[1],p2[0],p2[1]], [p2[0],p2[1],T2.x,T2.z]);
}
// Waldweg von Morgenrot zur Hütte (leicht geschwungen)
{ const g = TOWNS[0], ang = Math.atan2(HOME.z - g.z, HOME.x - g.x); let gate = g.gates.find(x => angDiff(x, ang) < 0.5); if (gate === undefined){ g.gates.push(ang); gate = ang; }
  const gx = g.x + Math.cos(gate)*(g.r + 8), gz = g.z + Math.sin(gate)*(g.r + 8), d = homeDoor(), dx = d.x + Math.sin(HOME.rot)*3, dz = d.z + Math.cos(HOME.rot)*3;
  const mx = (gx + dx)/2 + (gz - dz)*0.14, mz = (gz + dz)/2 - (gx - dx)*0.14;
  roadSegs.push([g.x, g.z, gx, gz], [gx, gz, mx, mz], [mx, mz, dx, dz]); HOME.path = [[gx, gz], [mx, mz], [dx, dz]]; }
for (const t of TOWNS) if (!t.city && t.gates.length < 2) t.gates.push(t.gates[0] + Math.PI);
function segDist(px,pz,[x1,z1,x2,z2]){
  const dx = x2-x1, dz = z2-z1, l2 = dx*dx+dz*dz || 1, t = Math.max(0, Math.min(1, ((px-x1)*dx+(pz-z1)*dz)/l2));
  return Math.hypot(px-(x1+t*dx), pz-(z1+t*dz));
}
// Straßenverlauf zum Malen und Ausweichen: die Strecke zwischen den Toren schlängelt sich (roadSegs bleibt für Wegweiser und Kutschen in Dreiergruppen)
const roadPath = [];
for (let i=0; i+2<roadSegs.length; i+=3){
  const [s0, s1, s2] = [roadSegs[i], roadSegs[i+1], roadSegs[i+2]]; roadPath.push(s0, s2);
  const [x1, z1, x2, z2] = s1, L = Math.hypot(x2 - x1, z2 - z1), n = Math.max(2, Math.round(L/90)), px = -(z2 - z1)/(L || 1), pz = (x2 - x1)/(L || 1), amp = Math.min(150, L*0.13);
  let lx = x1, lz = z1;
  for (let k=1;k<=n;k++){ const f = k/n, o = k === n ? 0 : (vnoise(f*L/260 + i*17.3, i*9.1, 1) - 0.5)*2*amp*Math.sin(Math.PI*f), x = x1 + (x2 - x1)*f + px*o, z = z1 + (z2 - z1)*f + pz*o; roadPath.push([lx, lz, x, z]); lx = x; lz = z; }
}
// Gemalter Verlauf des Waldwegs, von der Hütte bis zum Tor (die letzte Dreiergruppe ist der Waldweg)
{ const k = roadPath.findIndex(s => s[0] === HOME.path[0][0] && s[1] === HOME.path[0][1]), door = HOME.path[2], L = [HOME.path[0].slice()]; for (let i = k; i < roadPath.length; i++) L.push([roadPath[i][2], roadPath[i][3]]); L.push(door.slice()); HOME.road = L.reverse(); }
const nearRoad = (x,z,d) => roadPath.some(s => segDist(x,z,s) < d);
const inTown = (x,z,pad=0) => TOWNS.find(t => Math.hypot(x-t.x,z-t.z) < t.r+pad);
// Höhengelände: große, begehbare Bergmassive
const MOUNTAINS = [];
const sm01 = (a, b, v) => { const t = Math.max(0, Math.min(1, (v-a)/(b-a))); return t*t*(3-2*t); };
const FLAT = [];
function groundH(x, z){
  let h = 0;
  for (const R of RANGES){
    const ex = (x-R.x)/R.rx, ez = (z-R.z)/R.rz, ed = ex*ex + ez*ez;
    if (ed >= 1) continue;
    const m = 1 - Math.sqrt(ed), s = sm01(0, 0.5, m);
    const r1 = 1 - Math.abs(2*vnoise(x+311, z-197, 210) - 1), r2 = 1 - Math.abs(2*vnoise(x-71, z+53, 85) - 1), r3 = vnoise(x+13, z+7, 30);
    const rid = (r1*0.62 + r2*0.28 + r3*0.1);
    h = Math.max(h, s*(8 + 78*rid*rid*(0.55 + 0.45*s)));
  }
  if (h > 0) for (const f of FLAT){ const d = Math.hypot(x-f.x, z-f.z); if (d < f.r + f.fall) h *= sm01(f.r, f.r + f.fall, d); }
  return h;
}
// Höhe exakt wie das Boden-Gitter (2,5 m Raster, gleiche Dreiecke) – damit nichts im Hang versinkt
const TSEG = 2.5, hCache = new Map();
function gridH(i, j){ const k = i*100000 + j; let v = hCache.get(k); if (v === undefined){ if (hCache.size > 300000) hCache.clear(); v = groundH(-HALF + i*TSEG, -HALF + j*TSEG); hCache.set(k, v); } return v; }
function terrH(x, z){
  const fx = (x + HALF)/TSEG, fz = (z + HALF)/TSEG, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const ha = gridH(i,j), hb = gridH(i,j+1), hd = gridH(i+1,j);
  if (ha === 0 && hb === 0 && hd === 0 && gridH(i+1,j+1) === 0) return 0;
  if (u + v <= 1) return ha + (hd-ha)*u + (hb-ha)*v;
  const hc = gridH(i+1,j+1); return hc + (hb-hc)*(1-u) + (hd-hc)*(1-v);
}
for (const t of TOWNS) FLAT.push({x:t.x, z:t.z, r:t.r + 25, fall:90});
FLAT.push({x:HOME.x, z:HOME.z, r:24, fall:40});
// Eingänge zu U-Bahn, Bunkern und Laboren (CAVES) am Südrand jedes Massivs (Eingang zeigt zur Kamera). Die nächste Höhle zur Hütte ist die leichteste; Kennungen bleiben fest (Spielstand)
const CAVES = [];
{
  const NAMES = [['U-Bahnhof Waldrand',1,'cave0','ubahn'],['Bunker Moosgrund',4,'cave8','bunker'],['Depot der Linie 6',6,'cave1','ubahn'],['Labor am Steinbruch',9,'cave6','labor'],['Bunker Frostberg',11,'cave2','bunker'],['U-Bahnhof Nebeltal',12,'cave10','ubahn'],['Bunker Eisentor',14,'cave7','bunker'],['Labor Kristallberg',16,'cave3','labor'],['Tiefbahnhof Sternplatz',19,'cave9','ubahn'],['Labor Nordwand',21,'cave4','labor'],['Regierungsbunker',27,'cave5','bunker']];
  for (const R of RANGES){
    for (const th of [Math.PI/2, Math.PI/2 - 0.35, Math.PI/2 + 0.35, Math.PI/2 - 0.7, Math.PI/2 + 0.7, Math.PI/2 - 1.05, Math.PI/2 + 1.05]){
      const x = R.x + Math.cos(th)*R.rx*0.9, z = R.z + Math.sin(th)*R.rz*0.9;
      if (Math.abs(z) > HALF-110 || Math.abs(x) > HALF-110) continue;
      if (TOWNS.some(t => Math.hypot(t.x-x, t.z-z) < t.r + 140) || roadPath.some(s => segDist(x,z,s) < 25) || Math.hypot(HOME.x-x, HOME.z-z) < 220) continue;
      CAVES.push({x, z, R}); FLAT.push({x, z:z+4, r:7, fall:10}); break;
    }
  }
  CAVES.sort((a,b) => Math.hypot(a.x-HOME.x,a.z-HOME.z) - Math.hypot(b.x-HOME.x,b.z-HOME.z)); CAVES.splice(NAMES.length);
  CAVES.forEach((c,i) => { [c.name, c.lvl, c.id, c.art] = NAMES[i]; });
}
const LAKES = [];
{
  const ok = (x,z,r) => !(Math.abs(x) > HALF-120 || Math.abs(z) > HALF-120 || TOWNS.some(t => Math.hypot(x-t.x, z-t.z) < t.r + r + 30) || RANGES.some(R => Math.hypot((x-R.x)/(R.rx+r+20), (z-R.z)/(R.rz+r+20)) < 1) || roadPath.some(s => segDist(x,z,s) < r*1.4+8) || LAKES.some(l => Math.hypot(l.x-x,l.z-z) < (l.r+r)*1.4+20) || Math.hypot(HOME.x-x,HOME.z-z) < r*1.4 + 40);
  const add = (x,z,r) => LAKES.push({x,z,r, p:[wr(0,6.28), wr(0,6.28), wr(0,6.28)], e:wr(0.65,1.0), rot:wr(0,3.14)});
  for (let c=0, tries=0; c<6 && tries<600; tries++){   // Seenplatten: mehrere Seen dicht beieinander
    const cx = wr(-HALF+300, HALF-300), cz = wr(-HALF+300, HALF-300); if (TOWNS.some(t => Math.hypot(cx-t.x, cz-t.z) < t.r + 220)) continue; c++;
    const n = 3 + Math.floor(wr()*6); for (let k=0, t2=0; k<n && t2<80; t2++){ const a = wr(0,6.28), d = Math.sqrt(wr())*300, r = wr(18, 66), x = cx + Math.cos(a)*d, z = cz + Math.sin(a)*d; if (ok(x,z,r)){ add(x,z,r); k++; } } }
  for (let tries=0; LAKES.length < 48 && tries < 3000; tries++){ const x = wr(-HALF+120, HALF-120), z = wr(-HALF+120, HALF-120), r = wr(14, 44); if (ok(x,z,r)) add(x,z,r); }   // einzelne Weiher
}
// natürliche Uferform: Radius hängt vom Winkel ab
function lakeR(l, a){ const b = a - l.rot; return l.r * (1 + 0.2*Math.sin(2*a + l.p[0]) + 0.12*Math.sin(3*a + l.p[1]) + 0.06*Math.sin(5*a + l.p[2])) * (1 - (1-l.e)*Math.abs(Math.sin(b))); }
const inLake = (x,z,pad=0) => LAKES.some(l => { const d = Math.hypot(x-l.x,z-l.z); return d < l.r*1.4 + pad && d < lakeR(l, Math.atan2(z-l.z, x-l.x)) + pad; });
const inMount = () => false;
const mountArea = (x,z) => !!inRange(x,z,25);
function lakeNear(l, x, z, pad){ const d = Math.hypot(x-l.x,z-l.z); return d < l.r*1.4 + pad && d < lakeR(l, Math.atan2(z-l.z, x-l.x)) + pad; }
const FB = 100, fBias = new Float32Array(FB*FB);
{
  const cs = HALF*2/FB;
  for (let j=0;j<FB;j++) for (let i=0;i<FB;i++){
    const x = -HALF + (i + 0.5)*cs, z = -HALF + (j + 0.5)*cs; let b = 0;
    for (const R of RANGES){ const e = Math.hypot((x-R.x)/(R.rx+430), (z-R.z)/(R.rz+430)); if (e < 1) b += (1 - e)*0.26; }
    for (const c of CAVES){ const d = Math.hypot(x-c.x, z-c.z); if (d < 480) b += (1 - d/480)*0.12; }
    for (const l of LAKES){ const d = Math.hypot(x-l.x, z-l.z); if (d < l.r + 240) b += (1 - d/(l.r + 240))*0.1; }
    for (const t of TOWNS){ const d = Math.hypot(x-t.x, z-t.z), R = t.r + (t.city ? 420 : 240); if (d < R) b -= (1 - d/R)*0.42; }
    fBias[j*FB + i] = Math.max(-0.35, Math.min(0.34, b));
  }
}
function forestBias(x, z){ const f = (x + HALF)/(HALF*2)*FB - 0.5, g = (z + HALF)/(HALF*2)*FB - 0.5, i = Math.max(0, Math.min(FB - 2, Math.floor(f))), j = Math.max(0, Math.min(FB - 2, Math.floor(g))), u = Math.max(0, Math.min(1, f - i)), v = Math.max(0, Math.min(1, g - j));
  return fBias[j*FB + i]*(1-u)*(1-v) + fBias[j*FB + i + 1]*u*(1-v) + fBias[(j+1)*FB + i]*(1-u)*v + fBias[(j+1)*FB + i + 1]*u*v; }
function forest(x,z){
  const edge = HALF - Math.max(Math.abs(x), Math.abs(z));
  for (const T of HOCH){ const d = Math.hypot(x-T.x, z-T.z); if (d > T.r*1.3) continue; const rr = blobR(T, x, z); if (d < rr){ const k = Math.min(1, (1 - d/rr)*3); return [1, 0.03 + k*0.12, null, T]; } }
  for (const T of TITAN){ const d = Math.hypot(x-T.x, z-T.z); if (d > T.r*1.3) continue; const rr = blobR(T, x, z); if (d < rr){ const k = 1 - d/rr; return [1, Math.max(0.04, 0.14 + Math.min(1, k*2.2)*0.2 - (vnoise(x,z,16) > 0.6 ? 0.25 : 0)), T]; } }
  if (edge < 30) return [2, 0.85];
  if (edge < 68) return [1, 0.33 + (68-edge)/38*0.25];
  const hd = Math.hypot(x-HOME.x, z-HOME.z);
  if (hd < HOME.r){ if (hd < 22) return [0, 0.02]; return [1, Math.min(0.5, 0.16 + (hd - 22)/HOME.r*0.5)]; }   // Heimwald um die Hütte, mit Lichtung
  const n = 0.5*vnoise(x+500, z+500, 320) + 0.32*vnoise(x-170, z+90, 120) + 0.18*vnoise(x+33, z-71, 42) + forestBias(x, z);
  if (n > 0.6) return [1, Math.min(0.7, 0.06 + (n - 0.6)*2.6)];
  if (n > 0.53 && vnoise(x-9, z+4, 22) > 0.74) return [1, 0.08];   // kleine Haine und Baumgruppen
  return [0, 0.03];
}
const BAHN_ALT = [];   // frühere Plätze der U-Bahnhöfe: bleiben frei, damit die Natur ringsum gleich bleibt
const nearCave = (x,z,d) => CAVES.some(c => Math.hypot(x-c.x, z-c.z) < d) || BAHN_ALT.some(c => Math.hypot(x-c.x, z-c.z) < d);
const blocked = (x,z) => inTown(x,z,12) || inLake(x,z,4) || nearRoad(x,z,5) || nearCave(x,z,16);

// ============================================================ Kollision
const GRID = 10, grid = new Map(), tgrid = new Map(), bigObs = [];
const gkey = (i,j) => i*10007 + j;
function addOb(x,z,r){
  if (r > 4){ bigObs.push({x,z,r}); return; }
  const k = gkey(Math.floor(x/GRID), Math.floor(z/GRID));
  let l = grid.get(k); if (!l) grid.set(k, l = []); l.push({x,z,r});
}
// gedrehtes Rechteck (Häuser, Mauern)
function addBox(x, z, hw, hd, rot){
  const o = {x, z, r:Math.hypot(hw,hd), box:true, hw, hd, c:Math.cos(rot), s:Math.sin(rot)};
  const R = o.r, i0 = Math.floor((x-R)/GRID), i1 = Math.floor((x+R)/GRID), j0 = Math.floor((z-R)/GRID), j1 = Math.floor((z+R)/GRID);
  for (let i=i0;i<=i1;i++) for (let j=j0;j<=j1;j++){ const k = gkey(i,j); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(o); }
}
function pushOut(p, o, r){
  if (o.box){
    const dx = p.x-o.x, dz = p.z-o.z, lx = dx*o.c - dz*o.s, lz = dx*o.s + dz*o.c;
    const cx = Math.max(-o.hw, Math.min(o.hw, lx)), cz = Math.max(-o.hd, Math.min(o.hd, lz)), ex = lx-cx, ez = lz-cz, d = Math.hypot(ex,ez);
    if (d >= r) return;
    let nx, nz;
    if (d > 1e-4){ nx = cx + ex/d*r; nz = cz + ez/d*r; }
    else { const px = o.hw - Math.abs(lx), pz = o.hd - Math.abs(lz); if (px < pz){ nx = Math.sign(lx||1)*(o.hw+r); nz = lz; } else { nx = lx; nz = Math.sign(lz||1)*(o.hd+r); } }
    p.x = o.x + nx*o.c + nz*o.s; p.z = o.z - nx*o.s + nz*o.c; return;
  }
  const dx = p.x-o.x, dz = p.z-o.z, d = Math.hypot(dx,dz), m = r+o.r;
  if (d < m && d > 1e-4){ p.x = o.x + dx/d*m; p.z = o.z + dz/d*m; }
}
function resolve(p, r, avoidTowns, ohneBaum){   // ohneBaum: Pfeile fliegen an Baumstämmen vorbei
  if (mode === 'dun') return dunResolve(p, r);
  if (mode === 'int') return intResolve(p, r);
  const ci = Math.floor(p.x/GRID), cj = Math.floor(p.z/GRID);
  for (let i=ci-1;i<=ci+1;i++) for (let j=cj-1;j<=cj+1;j++){ const k = gkey(i,j), l = grid.get(k); if (l) for (const o of l) pushOut(p,o,r); const l2 = tgrid.get(k); if (l2) for (const o of l2) if (!ohneBaum || o.t !== 'tree' && o.t) pushOut(p,o,r); }
  for (const o of bigObs) if (Math.abs(p.x-o.x) < o.r+r && Math.abs(p.z-o.z) < o.r+r) pushOut(p,o,r);
  if (avoidTowns) for (const t of TOWNS) pushOut(p, {x:t.x, z:t.z, r:t.r+1.5}, r);
  p.x = Math.max(-EDGE, Math.min(EDGE, p.x)); p.z = Math.max(-EDGE, Math.min(EDGE, p.z));
}
