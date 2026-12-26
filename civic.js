// ============================================================ Neue Orte in Städten und Dörfern
const CIV = {
  temple:{n:'Tempel', ic:'sun', c:'#ffe08a', who:'Pflegerin'},
  library:{n:'Bibliothek', ic:'book', c:'#c8d8ff', who:'Bibliothekar'},
  jewel:{n:'Juwelier', ic:'gem', c:'#9ae8ff', who:'Juwelierin'},
  bank:{n:'Lagerhaus', ic:'chest', c:'#e8c890', who:'Lagerverwalter'},
  stable:{n:'Stall', ic:'horseshoe', c:'#d8b080', who:'Pferdehändlerin'},
  barracks:{n:'Kaserne', ic:'swords', c:'#ffb0a0', who:'Hauptmann'},
  arena:{n:'Arena', ic:'swords', c:'#ff9a6a', who:'Arenameister'},
  thieves:{n:'Zum Schwarzen Raben', ic:'mask', c:'#b0a0c8', who:'Hehler'},
  house:{n:'Haus zu verkaufen', ic:'key', c:'#c8f0a0', who:'Makler'},
};
const CITY_CIV = ['temple','library','jewel','bank','stable','barracks','arena','thieves','house'];
const VILLAGE_CIV = ['temple','stable','house'];
function civSign(x, z, rot, kind){
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
  c.fillStyle = '#6a4426'; c.fillRect(0,0,128,128); c.strokeStyle = '#d8b048'; c.lineWidth = 8; c.strokeRect(6,6,116,116);
  const tex = new THREE.CanvasTexture(cv), im = new Image();
  im.onload = () => { c.drawImage(im, 18, 18, 92, 92); tex.needsUpdate = true; };
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="128" height="128">${IC[CIV[kind].ic](CIV[kind].c)}</svg>`);
  const [sx, sz] = rotP(x, z, rot, 1.6, 0.4);
  const arm = mesh(box(0.08,0.08,1.0), 0x3a2414); arm.position.set(sx, 3.0, sz); arm.rotation.y = rot; world.add(arm);
  const [px, pz] = rotP(x, z, rot, 1.6, 0.85); const sg = new THREE.Mesh(box(0.06,0.9,0.9), new THREE.MeshLambertMaterial({map:tex})); sg.position.set(px, 2.45, pz); sg.rotation.y = rot + Math.PI/2; world.add(sg);
}
// Freie Wohnhäuser nahe dem Zentrum werden zu besonderen Gebäuden
{
  for (const t of TOWNS){
    const kinds = (t.city ? CITY_CIV : VILLAGE_CIV).slice(), cx = t.plaza ? t.plaza[0] : t.x, cz = t.plaza ? t.plaza[1] : t.z;
    const homes = interact.filter(n => n.type === 'enter' && n.kind === 'home' && !n.inn && n.t === t).sort((a,b) => Math.hypot(a.x-cx, a.z-cz) - Math.hypot(b.x-cx, b.z-cz));
    const used = [];
    for (const n of homes){
      if (!kinds.length) break;
      if (used.some(u => Math.hypot(u.x - n.x, u.z - n.z) < 14)) continue;
      const k = kinds.shift(); n.kind = 'civic'; n.civ = k; used.push(n);
      civSign(n.x, n.z, n.rot, k); { const hs = houses.find(h => { const [a, b] = rotP(h.x, h.z, h.rot, 0, h.d/2 + 1.3); return Math.hypot(a - n.x, b - n.z) < 0.3; }); if (hs) bauSchmuck(k, hs); }
      const [lx, lz] = rotP(n.x, n.z, n.rot, 0, -4);
      label(CIV[k].n, CIV[k].c, lx, 8.5, lz, 3.6);
      if (k === 'stable'){ const [hx, hz] = rotP(n.x, n.z, n.rot, -3.2, 0.8), h = makeHorse(0x8a5a30); h.g.position.set(hx, 0, hz); h.g.rotation.y = n.rot + Math.PI/2; world.add(h.g); addOb(hx, hz, 1.0); }

    }
  }
}
// ---------- Dialoge
function civDialog(title, html, buttons){
  openOverlay('craft'); craftEl.dataset.mode = 'civic';
  craftEl.innerHTML = `<button class="btn x" data-close aria-label="Schließen">✕</button><h2>${title}</h2><div class="gold">Dein Gold: <b>${G.gold}</b></div>${html}`;
  craftEl.querySelector('[data-close]').onclick = () => closeOverlay();
  for (const [sel, fn] of Object.entries(buttons || {})) craftEl.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
}
function blessed(){ return !!(G.blessUntil && (G.day*CYC + G.clock) < G.blessUntil); }
function openCivic(n){
  const t = n.t, k = n.civ, C = CIV[k], T = `${C.n} · ${esc(t.name)}`;
  markBuilding(k, t, n.x, n.z);
  if (k === 'temple'){
    const p = t.city ? 40 : 25;
    civDialog(T, `<p>Die Pflegerin legt dir die Hand auf die Schulter: „Bleib wach, hörst du?“</p>
      <div class="wgrid"><div class="wc"><div class="wn">Heilung</div><div class="wd">Stellt Leben und Ausdauer vollständig her. Spende nach Belieben.</div><button class="btn" data-heal>Heilen lassen (kostenlos)</button></div>
      <div class="wc"><div class="wn">Segen des Lichts</div><div class="wd">Einen ganzen Tag lang: +10 % Leben und +5 % Schaden.${blessed() ? ' <b>(aktiv)</b>' : ''}</div><button class="btn" data-bless ${G.gold >= p ? '' : 'disabled'}>Segen empfangen (${p} Gold)</button></div></div>`,
      {'[data-heal]':() => { player.hp = maxHp(); player.st = maxSt(); sfx('level'); sys('Du fühlst dich wie neu geboren.'); closeOverlay(); },
       '[data-bless]':() => { G.gold -= p; G.blessUntil = G.day*CYC + G.clock + CYC; player.hp = maxHp(); sfx('level'); sys('Segen des Lichts: +10 % Leben, +5 % Schaden für einen Tag.'); closeOverlay(); }});
  }
  else if (k === 'stable'){
    const p = t.city ? 450 : 380, cols = [['Fuchs',0x8a5a30],['Rappe',0x2a2420],['Schimmel',0xe8e0d0],['Schecke',0xa08060]];
    const html = G.horse ? `<p>Dein Pferd <b>${esc(G.horse.n)}</b> grast hinter dem Stall. Mit <b>R</b> (oder dem Pferde-Knopf) steigst du auf und ab.</p>`
      : `<p>„Ein eigenes Pferd? Damit bist du fast doppelt so schnell unterwegs. Absteigen musst du nur zum Kämpfen und in Gebäuden.“</p><div class="wgrid">${cols.map(([nm, c], i) => `<div class="wc"><div class="wi" style="background:#${c.toString(16).padStart(6,'0')}"></div><div class="wn">${nm}</div><div class="wd">Tempo +90 % beim Reiten</div><button class="btn" data-horse="${i}" ${G.gold >= p ? '' : 'disabled'}>${p} Gold</button></div>`).join('')}</div>`;
    civDialog(T, html, {'[data-horse]':b => { const [nm, c] = cols[+b.dataset.horse]; G.gold -= p; G.horse = {n:nm, c}; sfx('coin'); sfx('horse'); sys(`Du hast ${nm} gekauft! Drücke R zum Aufsteigen.`); buildMount(); updateMountBtn(); closeOverlay(); }});
  }
  else if (k === 'library') openLibrary(T, 'lex');
  else if (k === 'jewel'){ openStation('jewel', t); }
  else if (k === 'bank') openBank(T);
  else if (k === 'barracks') openBarracks(t, T);
  else if (k === 'arena') civDialog(T, `<p>Der Arenameister mustert dich: „Turniere, Wellenkämpfe und Duelle gegen andere Abenteurer – sobald die Tore der Arena öffnen.“</p><div class="dim">Die Arena wird mit den Mehrspieler-Kämpfen freigeschaltet.</div>`);
  else if (k === 'thieves'){
    if (!isNight()) civDialog(T, `<p>Die Tür ist verriegelt. Ein Zettel: „Geschlossen. Komm wieder, wenn es dunkel ist.“</p>`);
    else { const deals = ['mondkristall','silbererz','golemkern'].filter(x => ITEMS[x]);
      civDialog(T, `<p>Ein Mann mit Kapuze flüstert: „Ware ohne Fragen. Nur heute Nacht.“</p><div class="wgrid">${deals.map(x => itemCardHTML(x, {extra:`<div class="wl">${Math.round(ITEMS[x].p*1.6)} Gold</div>`, btn:`<button class="btn" data-deal="${x}" ${G.gold >= Math.round(ITEMS[x].p*1.6) ? '' : 'disabled'}>Kaufen</button>`})).join('')}</div><div class="dim" style="margin-top:8px">Hier sollen später auch Diebes-Aufträge für Schurken kommen.</div>`,
        {'[data-deal]':b => { const x = b.dataset.deal, pr = Math.round(ITEMS[x].p*1.6); if (G.gold >= pr){ G.gold -= pr; addItem(x, 1, true); sfx('coin'); openCivic(n); } }}); }
  }
  else if (k === 'house'){
    G.homes = G.homes || {};
    const p = t.city ? 2400 : 900, key = t.id + '_' + Math.round(n.x);
    if (G.homes[key]){ enterOwnHome(n); return; }
    civDialog(T, `<p>„Ein schönes Haus, solide gebaut. Mit eigenem Bett – du schläfst hier jede Nacht umsonst – und einer Truhe, die mit allen Lagerhäusern verbunden ist.“</p><button class="btn" data-buyhome ${G.gold >= p ? '' : 'disabled'}>Haus kaufen (${p} Gold)</button>`,
      {'[data-buyhome]':() => { G.gold -= p; G.homes[key] = true; sfx('level'); sys(`Glückwunsch! Das Haus in ${t.name} gehört jetzt dir.`); closeOverlay(); saveGame(false); }});
  }
}
// ---------- Eigenes Haus
function enterOwnHome(n){
  const d = Object.assign({}, n, {kind:'home', seed:Math.round(n.x*7 + n.z*13), own:true});
  enterBuilding(d);
  inside.spots.push({x:-2.5, z:-2.2, label:'Im eigenen Bett schlafen', fn:() => { const h = hourOf(G.clock); if (!(isNight() || h >= 18)) return message('Schlafen kannst du ab 18 Uhr.', '#ffe0a0'); G.bed = {t:n.t.id, x:n.x, z:n.z}; goSleep(n.t); }});
  inside.spots.push({x:2.5, z:-2.2, label:'Truhe öffnen', fn:() => openBank('Deine Truhe')});
  ib(new THREE.BoxGeometry(1.0, 0.6, 0.7), 0x7a4a22, 2.5, 0.3, -3.0); ib(new THREE.BoxGeometry(1.05, 0.1, 0.75), 0xd8b048, 2.5, 0.62, -3.0);
  sys('Willkommen zu Hause!');
}
// ---------- Lagerhaus (gemeinsamer Speicher)
function openBank(T){
  G.bank = G.bank || {items:{}, gold:0};
  const mine = Object.keys(G.items).filter(k => G.items[k] > 0), stored = Object.keys(G.bank.items).filter(k => G.bank.items[k] > 0);
  const cell = (k, n, attr) => `<button class="cell" ${attr}="${k}" title="${esc(ITEMS[k].n)}">${itemIcon(k)}<b>${n}</b></button>`;
  civDialog(T, `<div class="dim">Alles, was du hier einlagerst, kannst du in jedem Lagerhaus und in deinem eigenen Haus wieder abholen.</div>
    <div class="bankg"><div><h3>Dein Rucksack <span class="dim">(antippen = einlagern)</span></h3><div class="grid">${mine.map(k => cell(k, G.items[k], 'data-in')).join('') || '<div class="dim">leer</div>'}</div></div>
    <div><h3>Lager <span class="dim">(antippen = holen)</span></h3><div class="grid">${stored.map(k => cell(k, G.bank.items[k], 'data-out')).join('') || '<div class="dim">leer</div>'}</div>
    <div style="margin-top:10px">Gold im Lager: <b>${G.bank.gold}</b> <button class="btn small" data-gin>+50 einzahlen</button> <button class="btn small" data-gout>−50 abheben</button></div></div></div>`,
    {'[data-in]':b => { const k = b.dataset.in, n = G.items[k]; G.bank.items[k] = (G.bank.items[k]||0) + n; delete G.items[k]; sfx('equip'); openBank(T); },
     '[data-out]':b => { const k = b.dataset.out; addItem(k, G.bank.items[k], true); delete G.bank.items[k]; sfx('equip'); openBank(T); },
     '[data-gin]':() => { const v = Math.min(50, G.gold); G.gold -= v; G.bank.gold += v; sfx('coin'); openBank(T); },
     '[data-gout]':() => { const v = Math.min(50, G.bank.gold); G.bank.gold -= v; G.gold += v; sfx('coin'); openBank(T); }});
}
// ---------- Bibliothek: Monster-Lexikon, Geschichte, Zauber
const LORE = [
  ['Somnis', 'Es tut nicht weh, sagen die Alten. Man wird müde, legt sich hin und wacht nicht mehr auf. Im Frühling 2050 brauchte die Krankheit 78 Tage für die ganze Welt.'],
  ['Warum niemand gewarnt wurde', 'Wer etwas bemerkte, schlief ein, bevor er es weitersagen konnte. Selbst die Nachrichten brachen mitten im Satz ab.'],
  ['Die Schläfer', 'Sie essen nicht, sie trinken nicht. Sie leben nur, solange jemand an ihrem Bett sitzt. Damals war niemand mehr da.'],
  ['Die Ärzte', 'Auch sie schliefen ein. Ihr Wissen liegt noch in den Bunkern, Laboren und Krankenhäusern der alten Städte.'],
  ['Die Roten', 'Achte auf den Rand der Augen. Der rote Schimmer heißt: Dieser Mensch schläft nie ein. Fehlt er, weiß niemand, wie viel Zeit bleibt.'],
  ['Die Schlafzonen', 'Wo der Staub violett in der Luft hängt, bleib nicht zu lange. Tiere und Pflanzen haben sich dort über 80 Jahre verändert.'],
  ['Die Somniden', 'Auch die Tiere schliefen ein, und viele Arten starben aus. Manche trugen aber ein eigenes Gen in sich, schwächer als das der Roten. Es hielt sie wach, doch die Krankheit veränderte ihren Körper. Wir nennen sie Somniden.'],
  ['Gewandelte und Umgeformte', 'Bei den Gewandelten erkennt man das Tier noch. Die Umgeformten haben eine völlig neue Gestalt bekommen.'],
  ['Die Erwachten', 'Während die Menschen einschliefen, wachten die Pflanzen auf. Somnis hat in ihnen Gene eingeschaltet, die sonst schlafen. Seitdem laufen Pilze, Wurzeln und Baumstämme.'],
  ['Warum das Labor sie braucht', 'Somniden atmen den Staub seit 80 Jahren und schlafen nicht ein. In ihrem Gewebe steckt, was dagegen hilft: Wach, Klar, Stark und Schutz.'],
  ['Die alten Städte', 'Astravia hatte eine Million Lichter. Heute zählt man dort die Sterne.'],
  ['Der Blutmond', 'Jeder zweite Vollmond färbt sich rot. In diesen Nächten verlieren die Somniden ihre Scheu.'],
];
function openLibrary(T, tab){
  const tabs = `<div class="tabs"><button class="tab${tab === 'lex' ? ' on' : ''}" data-lt="lex">Somniden-Lexikon</button><button class="tab${tab === 'lore' ? ' on' : ''}" data-lt="lore">Geschichte</button></div>`;
  let body = '';
  if (tab === 'lex'){
    const list = Object.entries(MON).filter(([k,m]) => !m.bio.includes('wild') || true).sort((a,b) => a[1].lv[0] - b[1].lv[0]);
    const known = list.filter(([k]) => G.killsBy[k]).length;
    body = `<div class="dim">${known} von ${list.length} Somniden erforscht. Besiege einen, um seinen Eintrag freizuschalten.</div>${Object.entries(SOM_GRP).map(([gk, [gn, gt, gc]]) => `<h3 style="color:${gc}">${gn}</h3><div class="dim">${gt}</div><div class="wgrid">${list.filter(([k]) => (SOM_ART[k] || ['w'])[0] === gk).map(([k,m]) => { const n = G.killsBy[k] || 0; if (!n) return `<div class="wc lock"><div class="wi">❔</div><div class="wn">???</div><div class="wd">Lebensraum: ${[somOrt(k)].join(', ')}</div></div>`;
      return `<div class="wc">${mobImg(k)}<div class="wn">${esc(m.n)}</div><div class="wd">${(SOM_ART[k] || ['', ''])[1]}</div><div class="ws"><span>Leben ${m.hp}</span><span>Schaden ${m.dmg}</span><span>ab Lv ${m.lv[0]}</span></div><div class="wd">Beute: ${[m.drop, m.drop2, m.drop3].filter(x => ITEMS[x]).map(x => esc(ITEMS[x].n)).join(', ') || '–'}</div><div class="wd">Lebt: ${somOrt(k)}</div><div class="wl">Besiegt: ${n}×</div></div>`; }).join('')}</div>`).join('')}`;
  } else if (tab === 'lore') body = LORE.map(([h, x]) => `<div class="quest" style="display:block"><b>${h}</b><div>${x}</div></div>`).join('');
  else if (tab === 'ench') body = enchCompendium();
  else { openEnchant(T + ' · Verzauberungstisch', 'lib:' + T); return; }
  civDialog(T, tabs + body, {'[data-lt]':b => openLibrary(T, b.dataset.lt)}); mobStart();
}
// ---------- Kaserne: Kopfgelder
function bounties(t){
  const near = camps.filter(c => Math.hypot(c.x-t.x, c.z-t.z) < 1400).sort((a,b) => b.lvl - a.lvl);
  const kinds = [...new Set(near.flatMap(c => c.comp))].filter(k => MON[k] && !MON[k].neutral).slice(0, 3);
  return kinds.map((k, i) => ({id:`${t.id}_bounty_${k}_${Math.floor(G.day/2)}`, type:'hunt', kind:k, n:3 + i*2, gold:80 + MON[k].hp + i*60, xp:60 + MON[k].xp*4, title:`Kopfgeld: ${MON[k].n}`, intro:'', giver:'Kaserne', town:t.id}));
}
function openBarracks(t, T){
  const list = bounties(t).filter(q => !G.done[q.id]);
  const card = q => { const has = G.quests[q.id], done = has && questDone(has); return `<div class="wc"><div class="wn">${esc(q.title)}</div><div class="wd">Besiege ${q.n}× ${esc(MON[q.kind].n)} in der Umgebung.</div><div class="ws"><span>${q.gold} Gold</span><span>${q.xp} XP</span></div>${done ? `<button class="btn" data-bdone="${q.id}">Kopfgeld kassieren</button>` : has ? `<div class="wl">Läuft: ${questProgText(has)}</div>` : `<button class="btn" data-btake="${q.id}">Annehmen</button>`}</div>`; };
  civDialog(T, `<p>Der Hauptmann tippt auf das Brett: „Diese Somniden bedrohen unsere Straßen. Gutes Gold für jeden, der sie erledigt.“</p><div class="wgrid">${list.map(card).join('') || '<div class="dim">Im Moment keine Kopfgelder. Schau in zwei Tagen wieder vorbei.</div>'}</div>`,
    {'[data-btake]':b => { const q = bounties(t).find(q => q.id === b.dataset.btake); q.start = G.killsBy[q.kind] || 0; G.quests[q.id] = q; sys(`Kopfgeld angenommen: ${q.title}`); questProgress(); openBarracks(t, T); },
     '[data-bdone]':b => { const q = G.quests[b.dataset.bdone]; G.gold += q.gold; delete G.quests[q.id]; G.done[q.id] = true; sfx('quest'); addXp(q.xp); addRankPts && addRankPts(2); sys(`Kopfgeld kassiert: +${q.gold} Gold`); openBarracks(t, T); }});
}
// ---------- Pferd: aufsteigen mit R
let mountMesh = null;
function buildMount(){
  if (mountMesh){ yaw.remove(mountMesh.g); mountMesh = null; }
  if (!G.horse) return;
  mountMesh = makeHorse(G.horse.c); mountMesh.g.visible = false; mountMesh.g.rotation.y = 0; yaw.add(mountMesh.g);   // Kopf zeigt in Blickrichtung (-z)
}
function setMounted(on){
  if (on && (!G.horse || mode !== 'over' || riding)) return;
  player.mounted = !!on; if (!mountMesh) buildMount();
  if (mountMesh) mountMesh.g.visible = player.mounted;
  if (on) sfx('horse');
}
function updateMount(dt){
  if (player.mounted && (mode !== 'over' || player.dead)) setMounted(false);
  if (!player.mounted || !mountMesh) return;
  const M = mountMesh, sp = Math.hypot(player.vx, player.vz), gal = sp > 4.5 ? 1 : 0, f0 = M.ph || 0; if (sp > 0.5 && !M.los){ if (!(M.ruck > 0)) M.ruck = 0.28; } M.los = sp > 0.5; M.ruck = Math.max(0, (M.ruck || 0) - dt); M.ph = f0 + dt*(sp > 0.5 ? (gal ? 6 + sp*0.85 : 3 + sp*1.5) : 0); M.am = (M.am || 0) + ((sp > 0.5 ? (gal ? 0.85 + Math.min(0.2, Math.max(0, sp - 9)*0.05) : 0.7) : 0) - (M.am || 0))*Math.min(1, dt*8); M.gl = (M.gl || 0) + (gal - (M.gl || 0))*Math.min(1, dt*6);
  M.gait(M.ph, M.am, M.gl, dt); if (M.rear > 0){ M.rear -= dt; const r = Math.sin((0.45 - M.rear)/0.45*Math.PI); M.g.rotation.x = 0.3*r; M.g.position.y = 0.22*r; for (const i of [0, 1]){ M.legs[i].rotation.x = 0.95*r; M.low[i].rotation.x = -1.3*r; } } else { M.g.rotation.x = 0; M.g.position.y = 0; }
  rushV += ((sp > 5 ? player.spur > 0 ? 1 : 0.32*Math.min(1, (sp - 5)/4) : 0) - rushV)*Math.min(1, dt*(player.spur > 0 ? 7 : 2.2));
  if (gal && Math.floor(M.ph/Math.PI) !== Math.floor(f0/Math.PI)){ const n = player.spur > 0 ? 3 : 1, x = player.pos.x - player.face.x*0.7, z = player.pos.z - player.face.z*0.7, wet = inRiver(x, z, 0) || inLake(x, z, 0), col = wet ? 0xd6e8ee : terrH(x, z) > 22 ? 0xf0f4f8 : 0xb3a486; for (let k = 0; k < n; k++) DUST.puff(x + rand(-0.3, 0.3), player.pos.y + 0.12, z + rand(-0.3, 0.3), -player.face.x*1.2 + rand(-0.6, 0.6), -player.face.z*1.2 + rand(-0.6, 0.6), rand(0.22, 0.42), col); }
  if (sp > 3){ mountMesh.hoof = (mountMesh.hoof || 0) - dt; if (mountMesh.hoof <= 0){ mountMesh.hoof = 0.5; sfx('horse'); } }
}
function updateMountBtn(){ const b = document.getElementById('tR'); if (b) b.style.display = G.horse && isTouch ? '' : 'none'; }
// ---------- Angeln an den Seen (Stege)
const DOCKS = [];
{
  for (const l of LAKES){
    if (l.r < 22) continue;
    const a = l.p[0], r = lakeR(l, a), sx = l.x + Math.cos(a)*(r + 2), sz = l.z + Math.sin(a)*(r + 2), ex = l.x + Math.cos(a)*(r - 5), ez = l.z + Math.sin(a)*(r - 5);
    if (inTown(sx, sz, 10)) continue;
    const len = Math.hypot(ex-sx, ez-sz), rot = Math.atan2(ex-sx, ez-sz);
    const dk = mesh(box(1.8, 0.15, len), 0x8a6a48); dk.position.set((sx+ex)/2, 0.35, (sz+ez)/2); dk.rotation.y = rot; world.add(dk);
    for (let i=0;i<4;i++){ const f = i/3, p = mesh(cyl(0.1,0.1,1.0,5), 0x5a3a1e); p.position.set(sx + (ex-sx)*f + Math.cos(rot)*0.8, 0.1, sz + (ez-sz)*f - Math.sin(rot)*0.8); world.add(p); }
    DOCKS.push({x:ex, z:ez}); interact.push({type:'fish', x:ex - Math.sin(rot)*0.6, z:ez - Math.cos(rot)*0.6, t:null});
  }
}
let fishing = null;
function startFishing(n){
  if (fishing) return; fishing = {n, t:3 + Math.random()*4}; sfx('swing'); message('Du wirfst die Angel aus … nicht bewegen!', '#cfe8ff');
}
function updateFishing(dt){
  if (!fishing) return;
  if (Math.hypot(player.pos.x - fishing.n.x, player.pos.z - fishing.n.z) > 2.5){ fishing = null; message('Der Fisch ist weg – du hast dich bewegt.', '#ffb08a'); return; }
  fishing.t -= dt; if (fishing.t > 0) return;
  const q = Math.random(), k = q < 0.06 ? 'goldbarsch' : q < 0.16 ? 'stiefel' : q < 0.55 ? 'karpfen' : 'forelle';
  addItem(k, 1, true); sfx(k === 'goldbarsch' ? 'level' : 'coin'); sys(k === 'stiefel' ? 'Ein alter Stiefel … immerhin.' : `Gefangen: ${ITEMS[k].n}!`); fishing = null;
}
