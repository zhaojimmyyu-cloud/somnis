// ============================================================ Akt 2: Lagerplätze in den alten Städten und der Bunker unter Kronfall
// Freier Platz mit Radius R in einer alten Stadt, möglichst nah am Punkt auf dem Weg nach Morgenrot (f = Anteil des Stadtradius)
function altPlatz(C, R, f, schon = [], nah = 40, max = 0.86, weit = 1.3){
  const g0 = TOWNS[0], a = Math.atan2(g0.z - C.z, g0.x - C.x), px = C.x + Math.cos(a)*C.r*f, pz = C.z + Math.sin(a)*C.r*f, N = [];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i*i + j*j <= 5) N.push([i*R/2, j*R/2]);
  const frei = (x, z) => { for (const q of schon) if (Math.hypot(q.x - x, q.z - z) < nah) return false; if (inTown(x, z, 40)) return false;
    for (const [i, j] of N){ const u = x + i, v = z + j; if (covered(u, v) || oldSolidAt(u, v) || inRiver(u, v, 5) || inLake(u, v, 5) || nearAB(u, v, 16) || C.roadD && C.roadD(u, v, -1) < 1.5 || Math.abs(terrH(u, v)) > 0.3) return false; }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++){ const l = OLDB.get(oldKey(x + i*CH*0.7, z + j*CH*0.7)); if (l) for (const k in l) if (k !== 'b' && k !== 'beam' && k !== 'deck') for (const o of l[k]) if (Math.hypot(o.x - x, o.z - z) < R + 1.2) return false; } return true; };
  for (let d = 0; d < C.r*weit; d += 5) for (let k = 0, n = Math.max(1, Math.round(d*1.2)); k < n; k++){ const w = k/n*6.283, x = px + Math.cos(w)*d, z = pz + Math.sin(w)*d; if (Math.hypot(x - C.x, z - C.z) < C.r*max && frei(x, z)) return {x, z}; }
  return null;
}
const campWeg = (x, z, R) => { for (let i = camps.length - 1; i >= 0; i--) if (!camps[i].tut && camps[i].ruin === undefined && Math.hypot(camps[i].x - x, camps[i].z - z) < R) camps.splice(i, 1); };

for (const c of CAVES) if (c.stadt) campWeg(c.x, c.z, 26);   // erst nach dem Verteilen, damit alle anderen Lager bleiben, wo sie sind
// ---------- Der Bunker: steht nicht in CAVES, damit Dorfaufträge und alte Spielstände gleich bleiben. tief = letzte Ebene, dort liegt das Archiv
const KRON = (() => { const C = OLDC.find(c => c.name === 'Kronfall'), p = C && altPlatz(C, 9, 0.62); return p && {x:p.x, z:p.z - 3, name:'Bunker unter Kronfall', lvl:9, id:'kronfall', art:'bunker', tief:3, stadt:C, boss:{k:'minotaurus', n:'Der Nachtwächter von Kronfall'}}; })();
// Der Fernsehturm in der Mitte von Astravia: gleiche Mechanik, nur nach oben. Aussehen in turm.js
const TURM = (() => { const C = OLDC.find(c => c.capital); return C && {x:C.x, z:C.z + 3.6, name:'Fernsehturm Astravia', lvl:16, id:'turm', art:'labor', tief:3, hoch:1, stadt:C, boss:{k:'troll', n:'Der Türmer von Astravia'}}; })();
// Das Institutsschiff auf dem Trockendock von Port Vesper. Ebenen heißen Decks und führen nach unten. Aussehen in schiff.js
const SCHIFF = (() => { const C = OLDC.find(c => c.name === 'Port Vesper'), p = C && (altPlatz(C, 18, 0.5) || altPlatz(C, 14, 0.5)); return p && {x:p.x, z:p.z + 1, name:'Forschungsschiff Morgenstern', lvl:26, id:'schiff', art:'schiff', tief:3, schiff:1, stadt:C, boss:{k:'waldschrat', n:'Der Gärtner von Port Vesper'}}; })();
const TIEFEN = [...CAVES, KRON, TURM, SCHIFF].filter(Boolean);   // für Karte und Entdeckung
const naechsterBoss = (cave, floor) => { const f = cave.tief ? cave.tief : Object.keys(BOSSES).map(Number).find(f => f >= floor); return f && f >= floor ? {f, lvl:bossLevel(cave, f)} : null; };
const tiefBoss = (cave, floor) => cave.tief ? floor === cave.tief ? cave.boss : null : BOSSES[floor];
if (KRON){
  const {x, z} = KRON, y = terrH(x, z), B = bauer(91), bet = 0x9a968a; campWeg(x, z, 34);
  opPoly([[x - 6, z + 1], [x + 6, z + 1], [x + 5, z + 8], [x - 5, z + 8]], '#8f8b80'); tiefPortal(KRON);
  // Betonklotz hinter dem Portal, halb von Erde und Efeu bedeckt
  B.box('stein', 0, 1.7, -2.6, 8.6, 3.4, 7.4, bet); B.box('stein', 0, 3.55, -2.6, 9.3, 0.42, 8.1, bauTon(bet, 0.86)); B.box('stein', 0, 0.35, -2.6, 9.6, 0.7, 8.4, bauTon(bet, 0.78));
  for (const s of [-1, 1]){ B.box('blech', s*4.34, 2.5, -2.0, 0.1, 0.5, 1.5, 0x3c4539); for (let k = 0; k < 3; k++) B.box('blech', s*4.4, 2.35 + k*0.15, -2.0, 0.06, 0.05, 1.5, 0x59615a); }
  B.cyl('blech', -2.2, 4.4, -3.8, 0.3, 1.5, 0x6a7074, 0, 0, 0, 12); B.cyl('blech', -2.2, 5.2, -3.8, 0.46, 0.22, 0x59615a, 0, 0, 0, 12); B.box('blech', 1.8, 4.0, -4.4, 1.5, 0.6, 1.1, 0x55604f);
  B.ivy(-4.4, 1.1, -4.4, -6.3, 3.2, 26); B.ivy(4.4, 1.1, 4.4, -6.3, 3.0, 22); B.ivy(-4.2, -6.4, 4.2, -6.4, 3.3, 24); for (let k = 0; k < 14; k++) B.leaf(B.r(-4, 4), 3.8, B.r(-6, 0.4), B.r(0.3, 0.6), [0x4f7038, 0x5f8242, 0x456632][k % 3]);
  B.kiste(-5.4, 0, 3.4, 0.8, 0x66694c, 0.3); B.fass(5.6, 0, 3.0, 0.32, 0.9, 0x4f5f52); B.rock('stein', 6.2, 0.1, 4.4, 0.5, 0x85817a, 0.6); B.rock('stein', -6.3, 0.1, 5.0, 0.35, 0x85817a, 0.6);
  B.done(x, z, 0, y - 0.05); addBox(x, z - 2.6, 4.8, 4.3, 0); addOb(x - 3.4, z + 2.2, 1.3); addOb(x + 3.4, z + 2.2, 1.3); addOb(x - 5.4, z + 3.4, 0.6); addOb(x + 5.6, z + 3.0, 0.5);
  KRON.label = label(`${KRON.name}\nab Level ${KRON.lvl}`, '#d8d0b9', x, y + 5.9, z, 4.5); KRON.label.visible = false; interact.push({type:'cave', cave:KRON, x, z:z + 3.2});
}
// Letzte Ebene: Brandts Archiv statt einer Treppe nach unten
function tiefArchiv(B, X, Z, ob){
  B.frame(X, 0, Z); B.box('holz', 0, 0.76, 0, 2.2, 0.08, 1.0, 0x6a4a30); for (const s of [-1, 1]) B.box('holz', s*0.85, 0.37, 0, 0.42, 0.74, 0.9, 0x5a3e28); B.box('stoff', -0.45, 0.82, 0.05, 0.42, 0.05, 0.56, 0xcfc6ae, 0, 0.2); B.box('stoff', -0.38, 0.87, 0.02, 0.36, 0.05, 0.5, 0x7a4a3a, 0, -0.1); for (let i = 0; i < 5; i++) B.box('putz', 0.15 + (i % 3)*0.24, 0.805 + i*0.004, -0.2 + (i % 2)*0.32, 0.21, 0.005, 0.3, 0xded6c0, 0, i*0.7);
  B.cyl('blech', 0.92, 0.86, -0.3, 0.11, 0.12, 0x8a7a4a); B.box('holz', 0, 0.45, 1.0, 0.5, 0.06, 0.5, 0x7a5638); for (const a of [-0.2, 0.2]) for (const b of [0.8, 1.2]) B.box('holz', a, 0.22, b, 0.05, 0.44, 0.05, 0x4a3626);
  for (let i = 0; i < 5; i++){ B.box('blech', -1.7 + i*0.85, 0.72, -1.55, 0.8, 1.44, 0.62, [0x5f6a5c, 0x667062, 0x586356][i % 3]); for (let k = 0; k < 4; k++){ B.box('blech', -1.7 + i*0.85, 0.24 + k*0.34, -1.22, 0.7, 0.29, 0.04, [0x727c6e, 0x687264][k % 2]); B.box('blech', -1.7 + i*0.85, 0.26 + k*0.34, -1.18, 0.2, 0.03, 0.05, 0x2c3230); } } B.end(); ob(X, Z, 1.15, 0.55); ob(X, Z - 1.55, 2.2, 0.36);
}

// ---------- Lager: in jeder alten Stadt ein Platz, an dem man ein Zelt aufstellen kann. G.lager = {Stadtname:1}
const LAGER_NEED = {holz:3, stein:2};
const LAGER = OLDC.map(C => { const p = altPlatz(C, 5, 0.62, [KRON, SCHIFF].filter(Boolean)); return p && {C, n:C.name, x:p.x, z:p.z, g:null, da:null}; }).filter(Boolean);
for (const l of LAGER){ campWeg(l.x, l.z, 30); opCircle(l.x, l.z, 4.2, '#b89a68'); addOb(l.x - 1.9, l.z - 1.9, 1.15); addOb(l.x + 0.9, l.z + 0.7, 0.45); interact.push(l.int = {type:'lager', x:l.x + 0.6, z:l.z + 1, lager:l}); }
const lagerDa = l => !!(G && G.lager && G.lager[l.n]);
const lagerNah = (d = 22) => LAGER.some(l => lagerDa(l) && Math.hypot(l.x - player.pos.x, l.z - player.pos.z) < d);
function lagerBau(l){
  const da = lagerDa(l), B = bauer(l.n.length*13 + 5), R = B.r; if (l.g) lagerWeg(l);
  for (let i = 0; i < 9; i++){ const a = i/9*6.283; B.rock('stein', 0.9 + Math.cos(a)*0.46, 0.06, 0.7 + Math.sin(a)*0.46, R(0.11, 0.16), 0x85817a, 0.7); }
  if (!da){ B.cyl('holz', 0.9, 0.04, 0.7, 0.3, 0.04, 0x2a2622, 0, 0, 0, 10); for (let i = 0; i < 3; i++) B.cyl('holz', -1.9 + i*0.16, 0.07 + (i % 2)*0.08, -1.7, 0.045, 2.2, 0x6a4c32, Math.PI/2, 0.2, 0, 6); B.box('stoff', -1.2, 0.12, -1.5, 0.7, 0.22, 0.5, 0x77745f, 0, 0.4); }
  else {   // Zelt aus Plane: First entlang z, vorn offen
    B.frame(-1.9, 0, -1.7, 0.5); const w = 0.98, h = 1.45, L = Math.hypot(w, h), a = Math.atan2(w, h); for (const s of [-1, 1]){ for (let i = 0; i < 4; i++) B.box('stoff', s*w/2, h/2, -0.95 + i*0.62, 0.035, L + 0.12, 0.63, [0x6d7358, 0x747a5e, 0x686e54, 0x70765a][i], 0, 0, s*a); for (const z of [-1.27, 1.2]) B.cyl('holz', s*w/2, h/2 + 0.04, z, 0.035, L + 0.3, 0x6a4c32, 0, 0, s*a, 6); for (const z of [-1, 0.9]) B.cyl('blech', s*(w + 0.12), 0.06, z, 0.02, 0.2, 0x54585c, 0, 0, s*0.4, 5); }
    B.cyl('holz', 0, h, 0, 0.035, 2.8, 0x6a4c32, Math.PI/2, 0, 0, 6); B.box('stoff', 0, 0.06, 0, 1.0, 0.1, 2.0, 0x8a7f62); B.box('stoff', 0, 0.14, -0.72, 0.6, 0.12, 0.34, 0xb0aa94); B.end();
    for (let i = 0; i < 4; i++) B.cyl('holz', 0.9, 0.14, 0.7, 0.05, 0.7, 0x4a3424, 1.2, i*0.8, 0, 6); for (const [x, z, r] of [[2.3, 0.9, 0.3], [0.7, 2.2, 1.7]]) B.cyl('holz', x, 0.17, z, 0.17, 1.1, 0x5e4630, Math.PI/2, r, 0, 9); B.kiste(-0.4, 0, -2.6, 0.55, 0x7a5a3a, 0.3); B.cyl('blech', 1.7, 0.1, -0.1, 0.13, 0.2, 0x54585c); }
  l.g = B.done(l.x, l.z, 0, terrH(l.x, l.z)); l.da = da; l.feuer = null;
  if (da){ const f = l.feuer = new THREE.Group(); for (const [c, s, o] of [[0xff7a24, 1, 0.85], [0xffc860, 0.6, 0.95]]){ const m = new THREE.Mesh(new THREE.ConeGeometry(0.2*s, 0.62*s, 7), new THREE.MeshBasicMaterial({color:c, transparent:true, opacity:o, depthWrite:false})); m.position.y = 0.2 + 0.31*s; f.add(m); } f.position.set(0.9, 0, 0.7); l.g.add(f); }
}
function lagerWeg(l){ if (!l.g) return; world.remove(l.g); l.g.traverse(o => { if (o.geometry && o.geometry !== NAT.bush[1]) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && o.material.isMeshBasicMaterial) o.material.dispose(); }); l.g = null; l.feuer = null; }
let lagerT = 0;
function lagerTick(dt){
  for (const l of LAGER) if (l.feuer) l.feuer.children.forEach((m, i) => { m.scale.set(1 + Math.sin(worldT*9 + i)*0.12, 1 + Math.sin(worldT*13 + i*2)*0.16, 1); });
  lagerT -= dt; if (lagerT > 0 || !G) return; lagerT = 0.5; if (mode !== 'over') return;
  for (const l of LAGER){ const d = Math.max(Math.abs(l.x - player.pos.x), Math.abs(l.z - player.pos.z)); if (d < 85 && (!l.g || l.da !== lagerDa(l))) lagerBau(l); else if (d > 120 && l.g) lagerWeg(l); }
}
const lagerFehlt = () => Object.keys(LAGER_NEED).filter(k => have(k) < LAGER_NEED[k]).map(k => `${LAGER_NEED[k] - have(k)}× ${ITEMS[k].n}`);
const lagerGefahr = () => enemies.some(e => !e.dead && !e.neutral && Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 18);
function openLager(l){
  openOverlay('talk'); sfx('talk'); talkNpc = null; delete talkEl.dataset.npc; const da = lagerDa(l), F = lagerFehlt(), h = hourOf(G.clock), nacht = isNight() || h >= 18;
  talkEl.innerHTML = da ? `<div class="who">Dein Lager <span class="dim">· ${esc(l.n)}</span></div><p>Das Feuer glimmt, die Plane hält den Staub ab. Wenn dir in der Nähe etwas zustößt, kommst du hier wieder zu dir.</p><div class="menu row" style="flex-wrap:wrap"><button class="btn" data-rast>Kurz rasten (1 Stunde)</button>${nacht ? '<button class="btn" data-nacht>Bis zum Morgen bleiben</button>' : ''}<button class="btn ghost" data-bye>Weitergehen</button></div>`
    : `<div class="who">Geschützter Platz <span class="dim">· ${esc(l.n)}</span></div><p>Jemand hat hier vor Jahren ein Feuer gemacht. Ein guter Ort für ein eigenes Lager zum Rasten.</p><div class="dim">Du brauchst ${Object.keys(LAGER_NEED).map(k => `${LAGER_NEED[k]}× ${ITEMS[k].n}`).join(' und ')}.${F.length ? ` Es fehlt noch ${F.join(' und ')}. Holz bekommst du von Bäumen, Stein von Felsen am Stadtrand.` : ''}</div><div class="menu row"><button class="btn" data-bau ${F.length ? 'disabled' : ''}>Lager aufbauen</button><button class="btn ghost" data-bye>Später</button></div>`;
  const on = (s, f) => { const b = talkEl.querySelector(s); if (b) b.onclick = e => { e.stopPropagation(); f(); }; }, bett = () => { const t = TOWNS.slice().sort((a, b) => Math.hypot(a.x - l.x, a.z - l.z) - Math.hypot(b.x - l.x, b.z - l.z))[0]; G.bed = {t:t.id, x:l.x + 0.6, z:l.z + 2.9, lager:l.n}; }, ruhig = () => { if (!lagerGefahr()) return true; closeOverlay(); message('Hier streifen noch Gegner umher. So kannst du nicht rasten.', '#ffb08a'); return false; };
  on('[data-bye]', closeOverlay);
  on('[data-bau]', () => { if (lagerFehlt().length) return; takeItems(Object.assign({}, LAGER_NEED)); G.lager = G.lager || {}; G.lager[l.n] = 1; bett(); lagerBau(l); closeOverlay(); sfx('level'); sys(`Dein Lager in ${l.n} steht. Hier kannst du rasten, und hier wachst du auf, wenn dir etwas zustößt.`); saveGame(false); });
  on('[data-rast]', () => { if (!ruhig()) return; bett(); closeOverlay(); G.clock = G.clock < DAYLEN ? Math.min(DAYLEN - 0.5, G.clock + CYC/24) : G.clock + CYC/24; player.hp = maxHp(); player.st = maxSt(); muedeAus(); sfx('brew'); message('Du ruhst dich am Feuer aus. Leben und Ausdauer sind wieder voll, und du bist wieder wach.', '#d8ffd0'); saveGame(false); });
  on('[data-nacht]', () => { if (!ruhig()) return; bett(); closeOverlay(); goSleep({name:`das Lager in ${l.n}`}); });
}
