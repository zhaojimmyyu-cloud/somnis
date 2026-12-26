// ============================================================ U-Bahn-Netz: drei Linien verbinden die Bahnhöfe der alten Städte. Zu Fuß, denn Strom gibt es nicht
// Ein Tunnel ist eine eigene „Höhle“ (cave.tunnel), steht aber nicht in CAVES und TIEFEN. G.tunnel = {id:{da:1 betreten, auf:1 Tor offen, brief:1 gelesen}}
const LINIEN = [
  {id:'linie1', nr:1, a:'cave0', b:'cave1', lvl:5, brief:['Ein Blatt aus einem Schulheft', 'Wir gehen zu Fuß nach Lunavelle. Oben liegen zu viele auf der Straße, hier unten ist es still. Mama sagt, ich soll die Schwellen zählen, dann vergeht die Zeit. Bei 1204 habe ich aufgehört. Sie ist nicht mehr hinter uns.']},
  {id:'linie3', nr:3, a:'cave0', b:'cave10', lvl:10, spiegel:1, brief:['Ein Zettel in einer Brotdose', 'In Sankt Lethe soll es noch Ärzte geben. Wir waren elf, als wir losgingen. Jetzt sind wir vier. Die anderen haben sich nur kurz hingesetzt. Wir vier werden einfach nicht müde. Ich verstehe es nicht.']},
  {id:'linie6', nr:6, a:'cave1', b:'cave9', lvl:16, brief:['Mit Kreide auf eine Blechtafel geschrieben', 'Das Tor haben wir geschlossen, nicht um euch auszusperren. Von Astravia her zieht violetter Staub durch den Tunnel. Dreht die Kurbel erst, wenn ihr sicher seid, dass er sich gelegt hat. Wir gehen nach Lunavelle und warten dort auf euch.']},
].map(l => { const h = id => CAVES.find(c => c.id === id); return Object.assign(l, {A:h(l.a), B:h(l.b)}); });
const tunnelSt = id => ((G.tunnel = G.tunnel || {})[id] = G.tunnel[id] || {});
const tunnelAuf = id => !!(G && G.tunnel && G.tunnel[id] && G.tunnel[id].auf);
const linienAb = cave => LINIEN.filter(l => l.A === cave || l.B === cave);
const tunnelOrt = c => c.stadt.name;
// Grundriss in Zellen (40 × 40, je 4 m). Reihenfolge der Räume fest: Bahnsteig A, Abstellraum, Zwischenhalt, Kurbelraum A, Kurbelraum B, Bahnsteig B
function genTunnel(L){
  const grid = new Uint8Array(DW*DW), sp = L.spiegel, X = (x, w) => sp ? DW - x - w : x, R = (x, z, w, h) => ({x:X(x, w), z, w, h}), carve = r => { for (let j = r.z; j < r.z + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) grid[j*DW + i] = 1; };
  const rooms = [R(2, 3, 8, 6), R(20, 9, 6, 4), R(14, 15, 13, 7), R(17, 24, 6, 4), R(12, 33, 6, 4), R(30, 27, 8, 6)];
  const wege = [R(8, 5, 28, 2), R(34, 5, 2, 14), R(4, 17, 32, 2), R(4, 17, 2, 14), R(4, 29, 28, 2)], stich = [R(22, 7, 2, 2), R(19, 22, 2, 2), R(14, 31, 2, 2)]; for (const r of [...rooms, ...wege, ...stich]) carve(r);
  const mx = i => cellC(X(i, 1)), foes = [rooms[2], R(27, 5, 6, 2), R(8, 29, 6, 2)]; if (!tunnelAuf(L.id)) foes.push(rooms[1], rooms[3], rooms[4]);
  return {grid, rooms, foes, tor:{x:(sp ? DW - 12 - DW/2 : 12 - DW/2)*CS, z:cellC(17) + 2}, kurbeln:[{x:cellC(X(19, 2)) + 2, z:cellC(26)}, {x:cellC(X(14, 2)) + 2, z:cellC(35)}], brief:{x:mx(24), z:cellC(11)}, wagen:[[cellC(X(28, 3)) + 4, cellC(5) + 2], [cellC(X(20, 3)) + 4, cellC(29) + 2]],
    gleise:[[R(3, 5, 32, 1), 0], [R(34, 6, 1, 11), 1], [R(5, 17, 30, 1), 0], [R(4, 18, 1, 11), 1], [R(5, 29, 32, 1), 0]]};
}
function enterTunnel(L, von){
  const nach = L.A === von ? L.B : L.A; enterDungeon({x:von.x, z:von.z, name:`Linie ${L.nr}`, lvl:L.lvl, id:L.id, art:'ubahn', stadt:von.stadt, tunnel:{L, von, nach, um:L.B === von}}, 1);
  const st = tunnelSt(L.id); if (!st.da){ st.da = 1; message(`Folge den Gleisen. Irgendwo dort hinten liegt ${tunnelOrt(nach)}.`, '#d8d0b9'); }
}
// Wird am Ende von buildDungeon aufgerufen: Gleise, Tor, Kurbeln, Wagen, Brief
function tunnelBau(B, ob){
  const T = dun.cave.tunnel, L = T.L, bet = 0x9a968a, auf = tunnelAuf(L.id);
  for (const [r, quer] of dun.gleise) for (let j = r.z; j < r.z + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) tiefGleis(B, cellC(i) + (quer ? 2*(L.spiegel ? -1 : 1) : 0), cellC(j) + (quer ? 0 : 2), !!quer);
  for (const [x, z] of dun.wagen){ B.frame(x, 0.12, z); tiefWagen(B); B.end(); ob(x, z, 5.6, 1.25); }
  // Kabel und Rohre an den Tunnelwänden, Stützrippen: man läuft durch eine Röhre, nicht durch einen Flur
  for (const [r, quer] of dun.gleise) if (!quer) for (let i = r.x + 1; i < r.x + r.w - 1; i += 1) if (!dun.grid[(r.z - 1)*DW + i]){ const x = cellC(i), z = cellC(r.z) - 1.94; for (const [y, c] of [[1.9, 0x3a3f3e], [2.05, 0x4a3c32], [1.3, 0x5a6064]]) B.box('blech', x, y, z + 0.05, 4, y < 1.5 ? 0.12 : 0.05, 0.08, c); if (i % 3 === 0) B.box('stein', x, 1.4, z + 0.06, 0.45, 2.8, 0.26, bauTon(bet, 0.86)); }
  // Tor: Rahmen steht immer, das Blatt gleitet zur Seite in die Wand
  const {x, z} = dun.tor; for (const s of [-1, 1]) B.box('stein', x, 1.4, z + s*3.85, 1.1, 2.8, 0.5, bauTon(bet, 0.8)); B.box('blech', x, 0.04, z, 0.5, 0.05, 8, 0x3a3f3e);
  for (const k of dun.kurbeln){ B.box('blech', k.x, 0.5, k.z, 0.5, 1.0, 0.4, 0x55604f); B.box('blech', k.x, 1.05, k.z, 0.62, 0.1, 0.5, 0x3c4539); B.ring('blech', k.x, 1.45, k.z + 0.06, 0.34, 0xb8923c, 0, 0, 0); B.cyl('blech', k.x, 1.45, k.z - 0.02, 0.06, 0.3, 0x3c4539, Math.PI/2, 0, 0, 8); for (const w of [0, 1.05, 2.1]) B.box('blech', k.x, 1.45, k.z + 0.06, 0.62, 0.05, 0.05, 0xb8923c, 0, 0, w); ob(k.x, k.z, 0.36, 0.3); }
  { const b = dun.brief; B.box('stoff', b.x, 0.18, b.z, 0.55, 0.36, 0.34, 0x6a5a44, 0, 0.4); B.box('stoff', b.x, 0.4, b.z, 0.4, 0.1, 0.26, 0x5a4c3a, 0, 0.4); B.box('putz', b.x + 0.5, 0.03, b.z + 0.2, 0.3, 0.015, 0.4, 0xded6c0, 0, 0.7); }
  if (!auf){ const g = new THREE.Group(), C = bauer(L.nr*17 + 3); C.box('blech', 0, 1.35, 0, 0.3, 2.7, 7.4, 0x5d6660); for (const s of [-1, 1]){ for (let i = 0; i < 5; i++) C.box('blech', s*0.19, 1.35, -3 + i*1.5, 0.1, 2.6, 0.14, 0x454d48); for (const y of [0.5, 1.35, 2.2]) C.box('blech', s*0.2, y, 0, 0.08, 0.13, 7.3, 0x454d48); for (let i = 0; i < 12; i++) C.box('putz', s*0.23, 0.18, -3.4 + i*0.62, 0.03, 0.22, 0.36, i % 2 ? 0x2a2a26 : 0xb09a4c); } C.box('blech', 0, 2.74, 0, 0.42, 0.1, 7.4, 0x7d8680); const m = C.done(0, 0, 0, 0, g); m.traverse(o => { if (o.isMesh && !o.isInstancedMesh) o.userData.weg = 1; }); g.position.set(x, 0, z); dunGroup.add(g); dun.torBlatt = g; ob(x, z, 0.35, 4.2); dun.torOb = dun.obs[dun.obs.length - 1]; }
}
// Schilder: an den Bahnsteigen der Name der Stadt, am Zwischenhalt Linie und Richtung
function tunnelSchilder(add){
  const {L} = dun.cave.tunnel, g = new THREE.PlaneGeometry(3.4, 0.74), r = dun.rooms, S = [[r[0], tunnelOrt(L.A), L.A.name], [r[5], tunnelOrt(L.B), L.B.name], [r[2], `Linie ${L.nr}`, `${tunnelOrt(L.A)} – ${tunnelOrt(L.B)}`]];
  S.forEach(([q, a, b], n) => { const m = tiefM('schildT' + n, () => new THREE.MeshLambertMaterial()); if (m.map) m.map.dispose(); m.map = tiefSchild('ubahn', a, b); m.needsUpdate = true; const p = add(new THREE.Mesh(g, m)); p.position.set(cellC(q.x + (q.w>>1)), 2.2, cellC(q.z) - 1.9); });
}
let tunnelAnim = null;
function tunnelTick(dt){ const A = tunnelAnim; if (!A) return; if (mode !== 'dun' || A.d !== dun){ tunnelAnim = null; return; } A.t += dt; A.g.position.z = A.z - Math.min(1, Math.max(0, A.t - 0.4)/2.6)*7.8; if (A.t > 3){ tunnelAnim = null; A.g.visible = false; } }
function tunnelKurbel(){
  const L = dun.cave.tunnel.L, st = tunnelSt(L.id); if (st.auf || !dun.torBlatt) return; st.auf = 1; dun.obs.splice(dun.obs.indexOf(dun.torOb), 1); tunnelAnim = {d:dun, g:dun.torBlatt, z:dun.tor.z, t:0}; sfx('stairs'); setTimeout(() => sfx('quest'), 1400);
  const xp = 60 + L.lvl*30; addXp(xp); sys(`Das Stahltor ist offen. Linie ${L.nr} verbindet jetzt ${tunnelOrt(L.A)} und ${tunnelOrt(L.B)} (+${xp} Erfahrung).`); hudT = 0; saveGame(false);
}
function tunnelBrief(){ const L = dun.cave.tunnel.L, st = tunnelSt(L.id), neu = !st.brief; st.brief = 1; if (neu){ addXp(40 + L.lvl*8); saveGame(false); }
  openOverlay('talk'); talkNpc = null; delete talkEl.dataset.npc; talkEl.innerHTML = `<div class="who">${L.brief[0]} <span class="dim">· Linie ${L.nr}</span></div><p>„${L.brief[1]}“</p>${neu ? '<div class="dim still">Steht jetzt in deinem Tagebuch unter Funde.</div>' : ''}<div class="menu row"><button class="btn" data-bye>Zurücklegen</button></div>`; }
function tunnelRaus(){ const n = dun.cave.tunnel.nach; leaveDungeon(false, n); streamChunks(49); }
function tunnelNah(){
  const T = dun.cave.tunnel, P = player.pos, nah = (q, d) => Math.hypot(P.x - q.x, P.z - q.z) < d;
  if (nah(dun.exit, 2.2)) return {label:`Nach oben: ${tunnelOrt(T.von)}`, fn:() => leaveDungeon()}; if (nah(dun.stairs, 2.2)) return {label:`Nach oben: ${tunnelOrt(T.nach)}`, fn:tunnelRaus};
  if (!tunnelAuf(T.L.id)){ if (dun.kurbeln.some(k => nah(k, 2))) return {label:'Kurbel drehen', fn:tunnelKurbel}; if (Math.abs(P.x - dun.tor.x) < 2.2 && Math.abs(P.z - dun.tor.z) < 4) return {label:'Stahltor ansehen', fn:() => message('Von Hand geht es nicht auf. Eine Kette führt in den Raum gleich in der Nähe. Dort muss eine Kurbel sein.', '#ffe0a0')}; }
  if (nah(dun.brief, 2)) return {label:'Zettel lesen', fn:tunnelBrief}; return null;
}
// Hinweis und Pfeil im Tunnel: erst zur Kurbel auf der eigenen Seite, dann zum anderen Bahnhof
function tunnelZiel(){
  const T = dun.cave.tunnel; if (tunnelAuf(T.L.id)) return {x:dun.stairs.x, z:dun.stairs.z, text:`Folge den Gleisen nach <b>${tunnelOrt(T.nach)}</b>.`};
  const k = dun.kurbeln[T.um ? 1 : 0]; return {x:k.x, z:k.z, text:`Ein Stahltor versperrt den Tunnel nach ${tunnelOrt(T.nach)}. Such die <b>Kurbel</b> im Raum daneben.`};
}
// Knöpfe am Eingang eines Bahnhofs
const tunnelKnoepfe = cave => linienAb(cave).map(l => { const n = l.A === cave ? l.B : l.A, st = (G.tunnel || {})[l.id] || {}; return `<button class="btn" data-linie="${l.id}">Linie ${l.nr} · ${esc(tunnelOrt(n))} <small style="opacity:.75">(${st.auf ? 'Tunnel offen' : `zu Fuß, etwa ab Level ${l.lvl}`})</small></button>`; }).join('');
// Karte: offene Linien durchgezogen, betretene gestrichelt
function tunnelKarte(c, toX, toY){
  for (const l of LINIEN){ const st = (G.tunnel || {})[l.id]; if (!st || !st.da) continue; const x0 = toX(l.A.x, l.A.z), y0 = toY(l.A.z, l.A.x), x1 = toX(l.B.x, l.B.z), y1 = toY(l.B.z, l.B.x), mx = (x0 + x1)/2, my = (y0 + y1)/2;
    c.save(); c.lineCap = 'round'; for (const [w, f] of [[7, 'rgba(20,26,30,.75)'], [3.5, st.auf ? '#7fa3c4' : '#8d9aa2']]){ c.lineWidth = w; c.strokeStyle = f; c.setLineDash(st.auf ? [] : [9, 9]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } c.setLineDash([]);
    c.fillStyle = '#27476a'; c.strokeStyle = '#e6e2d2'; c.lineWidth = 2; c.beginPath(); c.arc(mx, my, 11, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#e6e2d2'; c.font = '700 13px Inter, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(l.nr, mx, my + 0.5); c.restore(); }
}
