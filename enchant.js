// ============================================================ Verzauberungen: Zauberbücher + Erfahrung (EP) + Gold
const ROMAN = ['', 'I', 'II', 'III'];
const ENCH = {
  schaerfe:{n:'Schärfe', max:3, f:'all', c:'#ffffff', d:l => `+${l*12} % Schaden`},
  feuer:{n:'Feueraspekt', max:3, f:'all', c:'#ff8a3a', d:l => `Setzt Gegner ${1 + l*1.5} s in Brand`},
  frost:{n:'Frost', max:3, f:'all', c:'#8ad8ff', d:l => `Verlangsamt Gegner ${1 + l} s stark`},
  blitz:{n:'Kettenblitz', max:3, f:'all', c:'#fff27a', d:l => `${l*12} % Chance: Blitz springt auf einen nahen Gegner`},
  lebensraub:{n:'Lebensraub', max:3, f:'all', c:'#ff6a8a', d:l => `Heilt dich um ${l*4} % des Schadens`},
  abpraller:{n:'Abpraller', max:3, f:'ranged', c:'#b0ffb0', d:l => `Geschosse prallen beliebig oft von Wänden ab – Flugweite +${l*20} %, jeder Abprall +10 % Weite`},
  durchschlag:{n:'Durchschlag', max:3, f:'ranged', c:'#d0d0ff', d:l => `Geschosse durchbohren ${l} weitere Gegner`},
  mehrfach:{n:'Mehrfachschuss', max:3, f:'ranged', c:'#ffd0a0', d:l => `+${l + 1} Geschosse im Fächer`},
  zielsuche:{n:'Zielsuche', max:3, f:'ranged', c:'#ff9aff', d:l => ['', 'Geschosse lenken leicht zum Gegner (Suchradius 8)', 'Geschosse lenken deutlich zum Gegner (Suchradius 11)', 'Geschosse jagen den Gegner (Suchradius 14)'][l]},
  schwung:{n:'Weiter Schwung', max:3, f:'melee', c:'#ffe0a0', d:l => `+${l*25}° Schlagbogen, +${(l*0.3).toFixed(1)} Reichweite`},
  rueckstoss:{n:'Rückstoß', max:3, f:'melee', c:'#c0a080', d:l => `Schleudert Gegner ${['', 'weit', 'sehr weit', 'extrem weit'][l]} zurück`},
};
// Arkane Splitter: seltene Währung für Zauberbücher (Elite-Gegner, Wächter, Dungeon-Truhen)
ITEMS.arkan = {n:'Arkaner Splitter', c:'#c8a0ff', p:0, d:'Seltene Währung. In Bibliothek und Wasserturm tauschst du Splitter gegen Zauberbücher.'}; ITEM_ICON.arkan = 'crystal';
const bookPrice = id => { const l = +id.split('_')[2]; return l*4 - 1; };
// Bücher als Gegenstände: zb_<zauber>_<stufe>
for (const [k, e] of Object.entries(ENCH)) for (let l=1;l<=e.max;l++){ const id = `zb_${k}_${l}`; ITEMS[id] = {n:`Zauberbuch: ${e.n} ${ROMAN[l]}`, c:'#9a6aff', p:30*l + 20, d:e.d(l) + (e.f === 'ranged' ? ' (Bogen & Stab)' : e.f === 'melee' ? ' (Nahkampf)' : '')}; ITEM_ICON[id] = 'book'; }
const bookId = (k, l) => `zb_${k}_${l}`;
const ENCH_ON = false;   // Verzauberungen ruhen (v72): Bücher, Splitter und verzauberte Waffen bleiben im Spielstand erhalten, wirken aber nicht
const wEnch = () => { if (!ENCH_ON) return {}; const g = gearById(G.equip.weapon); return (g && g.ench) || {}; };
const enchLine = g => ENCH_ON && g && g.ench && Object.keys(g.ench).length ? ' · ✦ ' + Object.entries(g.ench).map(([k, l]) => ENCH[k].n + ' ' + ROMAN[l]).join(', ') : '';
const enchCost = (g, k, l) => ({ep:25*l + 15*Object.keys(g.ench || {}).length, gold:40*l + 20*(g.r || 0), cat:(ENCH_CAT[k] || []).filter(x => G.items[x] > 0).sort((a, b) => ITEMS[a].p - ITEMS[b].p)[0] || null, cats:ENCH_CAT[k] || []});
function enchFits(g, k){ const f = ENCH[k].f, r = !!WT[GEAR[g.t].wt]?.ranged; return GEAR[g.t].slot === 'weapon' && (f === 'all' || (f === 'ranged') === r); }
// zufälliges Buch (Stufe nach Tiefe/Ort)
function randomBook(maxL){ const ks = Object.keys(ENCH), k = ks[Math.floor(Math.random()*ks.length)], l = Math.max(1, Math.min(ENCH[k].max, 1 + Math.floor(Math.random()*maxL))); return bookId(k, l); }
function shopBooks(seedStr){ let h = 7; for (const c of seedStr) h = (h*31 + c.charCodeAt(0)) >>> 0; const ks = Object.keys(ENCH), out = []; for (let i=0;i<3;i++){ h = (h*1103515245 + 12345) >>> 0; const k = ks[h % ks.length]; const l = Math.min(ENCH[k].max, 1 + (((h >> 8) % 5) === 0 ? 1 : 0)); const id = bookId(k, l); if (!out.includes(id)) out.push(id); } return out; }
// ---------- Fenster: Verzauberungstisch
let enchSel = null;
function openEnchant(title, shopSeed){ if (!ENCH_ON) return;
  const weapons = G.gear.filter(g => GEAR[g.t].slot === 'weapon');
  if (!enchSel || !gearById(enchSel)) enchSel = G.equip.weapon || (weapons[0] && weapons[0].uid);
  const g = gearById(enchSel), books = Object.keys(G.items).filter(k => k.startsWith('zb_') && G.items[k] > 0);
  const wcard = w => `<button class="wc ench-w${w.uid === enchSel ? ' on' : ''}" data-ew="${w.uid}"><div class="wi r${w.r}">${gearIcon(w.t)}</div><div class="wn" style="color:${RARITIES[w.r][1]}">${esc(GEAR[w.t].n)}${w.uid === G.equip.weapon ? ' <small>(ausgerüstet)</small>' : ''}</div><div class="wd">${Object.keys(w.ench || {}).length ? Object.entries(w.ench).map(([k, l]) => `<span style="color:${ENCH[k].c}">✦ ${ENCH[k].n} ${ROMAN[l]}</span>`).join('<br>') : '<span class="dim">noch keine Verzauberung</span>'}</div></button>`;
  const bcard = id => { const [, k, ls] = id.split('_'), l = +ls, e = ENCH[k], fits = g && enchFits(g, k), cur = g && g.ench && g.ench[k] || 0, full = g && Object.keys(g.ench || {}).length >= 3 && !cur, c = g ? enchCost(g, k, l) : {ep:0, gold:0};
    const why = !g ? 'Keine Waffe gewählt' : !fits ? (e.f === 'ranged' ? 'Nur für Bogen & Stab' : 'Nur für Nahkampfwaffen') : cur >= l ? 'Schon vorhanden' : full ? 'Höchstens 3 Zauber pro Waffe' : (G.ep || 0) < c.ep ? 'Zu wenig EP' : G.gold < c.gold ? 'Zu wenig Gold' : !c.cat ? 'Fehlt: ' + c.cats.map(x => ITEMS[x].n).join(' oder ') : '';
    return `<div class="wc${why ? ' lock' : ''}"><div class="wi">${itemIcon(id)}</div><div class="wn" style="color:${e.c}">${e.n} ${ROMAN[l]} <small>×${G.items[id]}</small></div><div class="wd">${e.d(l)}</div><div class="ws"><span>✦ ${c.ep} EP</span><span>${c.gold} Gold</span><span>${c.cat ? '1× ' + esc(ITEMS[c.cat].n) : '1× ' + esc((c.cats || []).map(x => ITEMS[x].n).join(' / '))}</span></div>${why ? `<div class="dim" style="font-size:12px">${why}</div>` : `<button class="btn small" data-eb="${id}">Verzaubern</button>`}</div>`; };
  const shop = shopSeed ? shopBooks(shopSeed + ':' + G.day) : [];
  const scard = id => { const it = ITEMS[id], p = bookPrice(id), have = G.items.arkan || 0; return `<div class="wc"><div class="wi">${itemIcon(id)}</div><div class="wn">${esc(it.n.replace('Zauberbuch: ', ''))}</div><div class="wd">${esc(it.d)}</div><button class="btn small" data-buyb="${id}" ${have < p ? 'disabled' : ''}>${p} ✧ Splitter</button></div>`; };
  civDialog(title, `<div class="ench-head">✦ Erfahrung: <b>${G.ep || 0} EP</b> · ✧ Arkane Splitter: <b>${G.items.arkan || 0}</b> <span class="dim">· Du sammelst EP mit jeder Erfahrung, die du bekommst. Verzaubern kostet EP und Gold – dein Level bleibt erhalten.</span></div>
    <h3>1. Waffe wählen</h3><div class="wgrid">${weapons.map(wcard).join('') || '<div class="dim">Du hast keine Waffe.</div>'}</div>
    <h3>2. Zauberbuch einsetzen</h3><div class="wgrid">${books.map(bcard).join('') || '<div class="dim">Du hast noch keine Zauberbücher. Sie sind selten: manchmal in Dungeon-Truhen oder bei Wächtern. Sicherer: hier gegen Arkane Splitter tauschen.</div>'}</div>
    ${shop.length ? `<h3>Bücher gegen Arkane Splitter <span class="dim">(Angebot wechselt täglich)</span></h3><div class="wgrid">${shop.map(scard).join('')}</div>` : ''}`,
    {'[data-ew]':b => { enchSel = +b.dataset.ew; openEnchant(title, shopSeed); },
     '[data-buyb]':b => { const id = b.dataset.buyb, p = bookPrice(id); if ((G.items.arkan || 0) < p) return; takeItems({arkan:p}); addItem(id, 1, true); sfx('buy'); openEnchant(title, shopSeed); },
     '[data-eb]':b => { const id = b.dataset.eb, [, k, ls] = id.split('_'), l = +ls, g2 = gearById(enchSel), c = enchCost(g2, k, l);
        if ((G.ep || 0) < c.ep || G.gold < c.gold || !c.cat) return;
        G.ep -= c.ep; G.gold -= c.gold; takeItems({[id]:1, [c.cat]:1}); g2.ench = Object.assign({}, g2.ench || {}, {[k]:l});
        sfx('level'); sys(`${GEAR[g2.t].n} verzaubert: ${ENCH[k].n} ${ROMAN[l]}!`); if (g2.uid === G.equip.weapon) buildWeapon(); saveGame(false); openEnchant(title, shopSeed); }});
}
// ---------- Wirkung im Kampf
const ZERO_V = new THREE.Vector3();
const bolts = [];
function lightning(a, b){
  const pts = []; for (let i=0;i<=8;i++){ const f = i/8; pts.push(new THREE.Vector3(a.x + (b.x-a.x)*f + (i % 8 ? (Math.random()-0.5)*0.8 : 0), (a.y || 0) + 1.1 + (i % 8 ? (Math.random()-0.5)*0.6 : 0), a.z + (b.z-a.z)*f + (i % 8 ? (Math.random()-0.5)*0.8 : 0))); }
  const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0xfff27a, transparent:true}));
  scene.add(ln); bolts.push({ln, t:0.25});
}
function updateBolts(dt){ for (let i=bolts.length-1;i>=0;i--){ const b = bolts[i]; b.t -= dt; b.ln.material.opacity = Math.max(0, b.t/0.25); if (b.t <= 0){ scene.remove(b.ln); b.ln.geometry.dispose(); b.ln.material.dispose(); bolts.splice(i,1); } } }
function enchHit(e, amount){
  const E = wEnch(); if (!Object.keys(E).length || !e) return;
  if (E.feuer) e.burn = {t:1 + E.feuer*1.5, dps:Math.max(2, amount*0.12*E.feuer), acc:0};
  if (E.frost) e.slow = 1 + E.frost;
  if (E.lebensraub && !player.dead){ const h = amount*0.04*E.lebensraub; player.hp = Math.min(maxHp(), player.hp + h); }
  if (E.blitz && Math.random() < 0.12*E.blitz){
    let best = null, bd = 7; for (const o of enemies){ if (o === e || o.dead || o.neutralIdle) continue; const d = Math.hypot(o.pos.x-e.pos.x, o.pos.z-e.pos.z); if (d < bd){ bd = d; best = o; } }
    if (best){ lightning(e.pos, best.pos); sfx('magic'); best.hit(amount*0.6, false, ZERO_V, 0.3); }
  }
}
// Gegner: Brennen und Verlangsamung (wird aus Enemy.update aufgerufen)
function enemyStatus(e, dt){
  if (e.burn){ e.burn.t -= dt; e.burn.acc += dt; if (e.burn.acc >= 0.5){ e.burn.acc -= 0.5; e.hit(e.burn.dps*0.5, false, ZERO_V, 0); } if (e.burn && e.burn.t <= 0) e.burn = null; if (e.mat && e.flash <= 0 && !e.dead) e.mat.color.setHex(Math.sin(performance.now()*0.03) > 0 ? 0xff7a2a : e.color); }
  if (e.slow > 0){ e.slow -= dt; if (e.mat && e.flash <= 0 && !e.burn && !e.dead) e.mat.color.setHex(e.slow > 0 ? 0x9ad8ff : e.color); }
}

// ---------- Zauberkunde: alle Verzauberungen mit Stufen und Herkunft (Bibliothek)
function enchCompendium(){
  const grp = {all:'Alle Waffen', ranged:'Bogen & Stab', melee:'Nahkampfwaffen'};
  return `<div class="ench-head">So funktioniert Verzaubern: <b>1.</b> Zauberbuch besorgen · <b>2.</b> am Verzauberungstisch (Bibliothek oder Wasserturm) eine Waffe wählen · <b>3.</b> Buch einsetzen – kostet EP und Gold. Höchstens 3 Zauber pro Waffe; ein höheres Buch ersetzt ein niedrigeres.</div>
    <div class="dim" style="margin:4px 0 8px">Woher Bücher kommen: selten in Dungeon-Truhen (tiefer = höhere Stufen) und manchmal bei Wächtern. Verlässlich: gegen <b>✧ Arkane Splitter</b> tauschen – die lassen Elite-Gegner (mit Rüstung und Stacheln), Wächter und Truhen fallen.</div>
    ${Object.entries(grp).map(([f, title]) => `<h3>${title}</h3><div class="wgrid">${Object.entries(ENCH).filter(([, e]) => e.f === f).map(([k, e]) => `<div class="wc"><div class="wi">${itemIcon(bookId(k, 1))}</div><div class="wn" style="color:${e.c}">${e.n}</div><div class="wd">${Array.from({length:e.max}, (_, i) => `<b>${ROMAN[i+1]}</b> ${e.d(i+1)}${G.items[bookId(k, i+1)] ? ` <span style="color:#9fe39f">(×${G.items[bookId(k, i+1)]})</span>` : ''}`).join('<br>')}</div><div class="ws"><span>Buch ${ROMAN[1]}: ${bookPrice(bookId(k,1))} ✧</span>${e.max > 1 ? `<span>${ROMAN[e.max]}: ${bookPrice(bookId(k, e.max))} ✧</span>` : ''}</div></div>`).join('')}</div>`).join('')}`;
}
