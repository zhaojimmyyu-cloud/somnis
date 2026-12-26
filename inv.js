// ============================================================ Inventar, Handwerk, Quests
// Reihenfolge des Erhaltens: Ausrüstung hat ihre laufende Nummer (uid), Gegenstände merken sich in G.itemT, zwischen welchen Nummern sie zuletzt dazukamen
function addItem(id, n=1, quiet){
  G.itemN = (G.itemN || 0) + 1; (G.itemT = G.itemT || {})[id] = (G.nextUid || 1) - 1 + Math.min(0.999, G.itemN*1e-6);
  G.items[id] = (G.items[id]||0) + n;
  if (!quiet){ message(`Erhalten: ${ITEMS[id].n}${n > 1 ? ' ×'+n : ''}`, ITEMS[id].c); sfx('pickup'); }
  questProgress(); refreshInv();
}
const have = id => { const q = parseNeed(id); if (!q) return G.items[id] || 0; return grpItems(q.g, q.t).reduce((s, k) => s + (G.items[k] || 0), 0); };
function takeItems(need){ for (const k in need){ const q = parseNeed(k); if (!q){ G.items[k] -= need[k]; if (G.items[k] <= 0) delete G.items[k]; continue; }
  let n = need[k]; for (const x of grpItems(q.g, q.t).filter(x => G.items[x] > 0).sort((a, b) => ITEMS[a].t - ITEMS[b].t || ITEMS[a].p - ITEMS[b].p)){ const u = Math.min(n, G.items[x]); G.items[x] -= u; if (G.items[x] <= 0) delete G.items[x]; n -= u; if (!n) break; } } }
const canPay = (need, g) => G.gold >= (g||0) && Object.keys(need).every(k => have(k) >= need[k]);
function makeGear(t, r){
  const bonusKeys = ['dmg','arm','hp','st','crit','spd'].filter(k => k !== 'spd' || r >= 3), b = {};
  for (let i=0;i<Math.max(0,r-1);i++){ const k = bonusKeys[Math.floor(Math.random()*bonusKeys.length)]; const v = k === 'crit' ? 0.02 : k === 'spd' ? 0.03 : k === 'hp' || k === 'st' ? 8 : 2; b[k] = (b[k]||0) + v*(1 + Math.floor(G.level/5)); }
  const g = {uid:G.nextUid++, t, r, b}; G.gear.push(g); return g;
}
// Waffe wechseln (Taste X): zur gemerkten Zweitwaffe, sonst zur besten Waffe der anderen Art (Nah- ↔ Fernkampf)
function altWeapon(){
  const cur = gearById(G.equip.weapon), curR = !!(cur && WT[GEAR[cur.t].wt].ranged);
  const a = G.altW && gearById(G.altW); if (a && a.uid !== G.equip.weapon && GEAR[a.t].slot === 'weapon') return a;
  if (G.noAlt) return null;
  let best = null, bv = -1; for (const g of G.gear){ if (GEAR[g.t].slot !== 'weapon' || g.uid === G.equip.weapon || !!WT[GEAR[g.t].wt].ranged === curR) continue; const v = (gearStats(g).dmg || 0) + 0.1; if (v > bv){ bv = v; best = g; } }
  return best;
}
function swapWeapon(){
  if (player.dead || player.atk > 0.2) return;
  const g = altWeapon(); if (!g){ message('Keine Zweitwaffe gewählt. Im Inventar kannst du eine festlegen.', '#ffd84d'); return; }
  G.altW = G.equip.weapon; G.equip.weapon = g.uid; buildWeapon(); sfx('equip'); hudT = 0;
  popup(player.pos, 2.4, GEAR[g.t].n, RARITIES[g.r][1], 16); if (overlay === 'inv') refreshInv();
}
function equip(uid){
  const g = gearById(uid); if (!g) return;
  const slot = GEAR[g.t].slot; if (slot === 'weapon' && G.equip.weapon && G.equip.weapon !== uid && !G.noAlt && (!gearById(G.altW) || G.altW === uid)) G.altW = G.equip.weapon; if (G.altW === uid) G.altW = null; G.equip[slot] = uid; sfx('equip');
  if (slot === 'weapon') buildWeapon(); buildGearLook();
  player.hp = Math.min(player.hp, maxHp()); refreshInv();
}
function unequip(slot){ if (slot === 'weapon') return; delete G.equip[slot]; buildGearLook(); player.hp = Math.min(player.hp, maxHp()); refreshInv(); }
const gearName = g => g.n || GEAR[g.t].n;
const gearLine = g => (Object.entries(gearStats(g)).filter(([k,v]) => v).map(([k,v]) => fmtStat(k,v)).join(' · ') || 'keine Werte') + (typeof enchLine === 'function' ? enchLine(g) : '');
const isEquipped = g => Object.values(G.equip).includes(g.uid) || g.uid === G.altW;

// ---------- Inventar-Fenster (Ausrüstung + Taschen in einem Bild)
const INV_SORT = [['', 'nach Art'], ['neu', 'neueste zuerst'], ['alt', 'älteste zuerst'], ['viel', 'meiste zuerst'], ['wenig', 'wenigste zuerst']];
let invTab = 'inv', sel = null, invCat = 'all';
// Inventar-Kategorien
const INV_CATS = [['all','Alle'],['waffe','Waffen'],['ruest','Rüstung'],['kleid','Kleidung'],['werk','Werkzeug'],['essen','Essen & Tränke'],['mat','Material']];
function gearCat(g){ const T = GEAR[g.t]; if (!T) return 'mat'; if (T.slot === 'weapon') return 'waffe'; if (T.st === 'smith' && T.slot !== 'ring' && T.slot !== 'amulet') return 'ruest'; return 'kleid'; }
function itemCat(k){ const it = ITEMS[k]; if (!it) return 'mat'; if (k.startsWith('zb_')) return 'buch'; if (it.tool || k === 'wetzstein' || k === 'pfeil' || k === 'schatzkarte' || k === 'notizbuch' || k === 'bluete' || it.use === 'gear' || it.use === 'map' || it.grp === 'ausr') return 'werk'; if (it.use) return 'essen'; return 'mat'; }
const invEl = $('invc');
function refreshInv(){ if (overlay === 'inv') renderInv(); }
const FIGURE = `<svg viewBox="0 0 60 110" class="fig" aria-hidden="true"><circle cx="30" cy="16" r="10" fill="#2a3550"/><path d="M16 30h28l4 34h-8l-2-22-2 62h-8l-2-36-2 36h-8l-2-62-2 22h-8z" fill="#2a3550"/></svg>`;
const VIS_SLOTS = ['head','chest','legs','feet','back','belt','weapon'];
function slotBtn(s, n){
  const g = gearById(s === 'weapon2' ? G.altW : G.equip[s]), on = sel && sel.kind === 'gear' && g && sel.uid === g.uid, hid = (G.hide || {})[s];
  const eye = VIS_SLOTS.includes(s) ? `<button class="eye${hid ? ' off' : ''}" data-eye="${s}" title="${hid ? 'Unsichtbar – tippen zum Zeigen' : 'Sichtbar – tippen zum Verstecken'}">${hid ? '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M3 3l18 18" stroke="currentColor" stroke-width="2.4"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>'}</button>` : '';
  return `<div class="eqw"><button class="eq${g ? ' r'+g.r : ''}${on ? ' sel' : ''}${hid && g ? ' hid' : ''}" data-slot="${s}" title="${n}">${g ? gearIcon(g.t) : slotIcon(s === 'weapon2' ? 'weapon' : s)}<small>${n}</small></button>${g ? eye : ''}</div>`;
}
// Kurzbeschreibungen der Ausrüstung
const GEAR_D = {rost:'Vom Rost zerfressen, aber besser als leere Hände.', kurzschwert:'Leicht, handlich und schnell gezogen.', eisenschwert:'Solides Schmiedewerk, auf das man sich verlassen kann.', langschwert:'Lange Klinge für Kämpfer, die Abstand halten.', stahlklinge:'Fein geschliffener Stahl mit Messingadern.', krumm:'Geschwungene Klinge, die in weitem Bogen trifft.', axt:'Aus dem Eisen eines Brechers. Fällt auch Bäume.', golemhammer:'Schwer wie der Geröllriese, aus dem er gemacht ist.', speer:'Hält selbst große Gegner auf Distanz.', ritualdolch:'Eine schmale Klinge mit altem Blattmuster.', dolche:'Zwei Klingen, eine in jeder Hand.', jagdbogen:'Biegsames Holz, noch mit Blättern daran.', sturmbogen:'Kristalle im Holz lassen die Sehne summen.',
  lederkappe:'Weiches Leder mit Schnalle. Hält Regen und leichte Schläge ab.', eisenhelm:'Schützt Kopf, Nase und Wangen.', federhut:'Breite Krempe, zwei Federn. Wer ihn trägt, zielt ruhiger.', rindenmaske:'Lebendes Holz, das noch austreibt.', sturmmaske:'Klingen aus dunklem Metall, geformt wie ein Windstoß.', sternmaske:'Bein und Gold. Der Stern darauf leuchtet bei Neumond.', reiseumhang:'Fester Stoff mit Goldkante, für lange Wege.', wollumhang:'Dicht mit Flaum besetzt und wunderbar warm.', wolfsumhang:'Von blühenden Ranken durchwachsen.', schattenmantel:'Im Halbdunkel kaum zu sehen. Mit Kapuze und lila Futter.', lederwams:'Gekreuzte Riemen, verstärkte Schultern.', kettenhemd:'Tausende kleine Ringe, darüber ein grünes Halstuch.', kristallpanzer:'Kristalle wachsen aus den Platten und fangen Schläge ab.', ledergurt:'Breite Schnalle, dazu ein Tuch für schmutzige Hände.', hydragurt:'Kannenblätter und grüne Tücher. Zäher, als er aussieht.', leinenhose:'Weit geschnitten, mit Tasche am Bein.', wollhose:'Weite dunkle Hose mit lila Schärpe.', beinschienen:'Stahlplatten für Knie und Schienbein.', lederstiefel:'Umgeschlagener Schaft, drei Schnallen.', windlaeufer:'Leicht gewickelt, mit einer Blüte am Schaft.',
  silberring:'Schlichtes Silber mit lila Stein.', rubinring:'Der Stein fühlt sich immer ein wenig warm an.', falkenring:'Wer ihn trägt, sieht die Lücke in jeder Deckung.', lebensamulett:'Ein Kristall im Ring, von Blättern gehalten.', mondamulett:'Im Glas schimmert ein Stück Mondlicht.'};
const FX_TXT = {heal:'Heilt 50 % Leben', food:'Heilt 15 % Leben', food3:'Heilt 60 % Leben, dazu Ausdauer'};
function usedIn(k){ const o = [], hit = n => Object.keys(n || {}).some(x => { if (x === k) return true; const q = parseNeed(x); return q && grpItems(q.g, q.t).includes(k); }); for (const g of Object.values(GEAR)) if (hit(g.need)) o.push(g.n); for (const [id, r] of Object.entries(POTION_RECIPES)) if (hit(r.need) && ITEMS[r.out || id]) o.push(ITEMS[r.out || id].n); return [...new Set(o)]; }
const ipRow = (a, b, c = '') => `<div class="ipr"><span>${a}</span><b class="${c}">${b}</b></div>`;
function popHtml(){
  if (!sel) return ''; let ic, name, sub, col, desc, rows = '', btn = '', cls = 'r0';
  if (sel.kind === 'item'){
    const it = ITEMS[sel.id]; if (!it || !have(sel.id)) return ''; const k = sel.id, pr = sampleProps(k), kn = G.lab && G.lab.known && G.lab.known[k], us = usedIn(k), CAT = {waffe:'Waffe', werk:'Werkzeug', essen:it.use && /food|beer|drink/.test(it.use) ? 'Essen & Trinken' : 'Trank', mat:it.wert ? 'Wertsache' : 'Material', buch:'Buch'};
    ic = itemIcon(k); name = it.n; col = 'var(--mt)'; sub = [it.med ? 'Medizin' : GRP[it.grp] || CAT[itemCat(k)], it.t ? '★'.repeat(it.t) : ''].filter(Boolean).join(' · '); desc = it.d || 'Material. Wird für Rezepte gebraucht.';
    rows = ipRow('Im Besitz', '×' + have(k)) + (it.fest ? '' : ipRow('Wert', it.p + ' Gold')) + (pr ? ipRow('Wirkstoffe', kn ? Object.entries(pr).map(([w, n]) => `<i class="ipw" style="--c:${WIRK[w][1]}">${WIRK[w][0]} ${n}</i>`).join('') : 'im Labor untersuchen') : '') + (us.length ? ipRow('Gebraucht für', esc(us.slice(0, 4).join(', ')) + (us.length > 4 ? ` und ${us.length - 4} weitere` : '')) : '') + ipRow('Zu finden', esc(it.use && !it.t && POTION_RECIPES[k] ? 'Herstellen: ' + STATIONS[POTION_RECIPES[k].st].n : sourceOf(k)));
    if (it.use) btn = `<button class="btn ipm" data-use="${k}">Benutzen</button>`;
  } else {
    const g = gearById(sel.uid); if (!g) return ''; const T = GEAR[g.t], alt = T.slot === 'weapon' && g.uid === G.altW, eq = isEquipped(g), cur = eq ? null : gearById(G.equip[T.slot]), a = gearStats(g), b = cur ? gearStats(cur) : {}, w = T.wt ? wtVon(T) : null, pct = q => q === 'spd' || q === 'crit', sh = (q, v) => pct(q) ? Math.round(v*100) + ' %' : Math.round(v);
    ic = gearIcon(g.t); name = g.n || T.n; col = RARITIES[g.r][1]; cls = 'r' + g.r; sub = `${RARITIES[g.r][0]} · ${w ? w.n : SLOTS_EQ.find(q => q[0] === T.slot)[1]}${T.lvl > 1 ? ' · ab Level ' + T.lvl : ''}`; desc = GEAR_D[g.t] || '';
    for (const q of [...new Set([...Object.keys(a), ...Object.keys(b)])]){ const v = a[q] || 0, d = v - (b[q] || 0); if (!v && !d) continue; rows += ipRow(statLabel[q], (v ? '+' : '') + sh(q, v) + (cur && Math.abs(d) >= 0.005 ? ` <em class="${d > 0 ? 'ok' : 'no'}">${d > 0 ? '▲' : '▼'} ${sh(q, Math.abs(d))}</em>` : '')); }
    if (!rows) rows = ipRow('Werte', 'keine'); if (w) rows += ipRow('Angriff', w.ranged ? 'Fernkampf mit Pfeilen' : `${String(w.reach).replace('.', ',')} m weit, ${w.arc}° breit`) + ipRow('Tempo', w.spd >= 1.3 ? 'sehr schnell' : w.spd >= 1.05 ? 'schnell' : w.spd >= 0.95 ? 'normal' : w.spd >= 0.78 ? 'langsam' : 'sehr langsam') + (WT_SKILL[T.wt] ? ipRow('Besonders', esc(WT_SKILL[T.wt])) : ''); if (g.perk) rows += ipRow('Eigenschaft', '✦ ' + esc(g.perk), 'gold'); const en = typeof enchLine === 'function' ? enchLine(g) : ''; if (en) rows += `<div class="ipr">${en}</div>`; if (cur) rows += `<div class="ipn">Vergleich mit: ${esc(cur.n || GEAR[cur.t].n)}</div>`;
    btn = alt ? `<button class="btn ipm" data-equip="${g.uid}">Als Hauptwaffe</button><button class="btn" data-noalt="1">Aus Zweitslot nehmen</button>` : eq ? (T.slot === 'weapon' ? '<div class="ipn">Angelegt</div>' : `<button class="btn ipm" data-unequip="${T.slot}">Ablegen</button>`) : `<button class="btn ipm" data-equip="${g.uid}">Anlegen</button>${T.slot === 'weapon' ? `<button class="btn" data-alt="${g.uid}">Als Zweitwaffe</button>` : ''}<button class="btn ghost" data-sellgear="${g.uid}">Wegwerfen</button>`;
  }
  return `<div class="ipop" role="dialog" aria-label="${esc(name)}"><div class="ipc"><button class="btn x" data-ipx aria-label="Schließen">✕</button><div class="iph"><div class="ipi ${cls}">${ic}</div><div><h3 style="color:${col}">${esc(name)}</h3><div class="dim">${sub}</div></div></div><div class="ipl"></div><p>${esc(desc)}</p><div class="ipg">${rows}</div><div class="ipb">${btn}</div></div></div>`;
}
function renderInv(){
  const tabs = [['inv','Inventar'],['stats','Status'],['quests','Quests'], ['buch','Tagebuch'],['cat','Katalog']];
  const title = invTab === 'stats' ? 'Status' : invTab === 'quests' ? 'Quests' : invTab === 'cat' ? 'Katalog' : 'Inventar';
  let body = '';
  if (invTab === 'inv'){
    const L = [['head','Kopf'],['chest','Brust'],['legs','Beine'],['feet','Füße']], R = [['back','Rücken'],['belt','Hüfte'],['weapon','Waffe'],['weapon2','Zweitwaffe'],['ring','Ring'],['amulet','Amulett']];
    const doll = `<div class="doll"><div class="col">${L.map(([s,n]) => slotBtn(s,n)).join('')}</div><div class="mid"><div id="pv3d" title="Ziehen zum Drehen"></div><div class="nm">${esc(G.look.name || 'Abenteurer')}</div><button class="btn small" data-look>Aussehen</button></div><div class="col">${R.map(([s,n]) => slotBtn(s,n)).join('')}</div></div>
      <div class="sum"><span>Schaden <b>${Math.round(baseDmg())}</b></span><span>Rüstung <b>${Math.round(armor())}</b></span><span>Leben <b>${maxHp()}</b></span><span>Ausdauer <b>${maxSt()}</b></span><span>Krit <b>${Math.round(critCh()*100)} %</b></span><span>Tempo <b>${Math.round(moveSpd()/6*100)} %</b></span></div>`;
    const gearAll = G.gear.filter(g => !isEquipped(g)), itemAll = Object.keys(G.items).filter(k => G.items[k] > 0 && ITEMS[k] && (ENCH_ON || !(k === 'arkan' || k.startsWith('zb_'))));
    const cnt = {}; for (const g of gearAll){ const k = gearCat(g); cnt[k] = (cnt[k] || 0) + 1; } for (const k of itemAll){ const c = itemCat(k); cnt[c] = (cnt[c] || 0) + 1; } cnt.all = gearAll.length + itemAll.length;
    const cats = `<div class="icats">${INV_CATS.map(([k, n]) => `<button class="tab icat${k === invCat ? ' on' : ''}" data-icat="${k}">${n} <span class="dim">${cnt[k] || 0}</span></button>`).join('')}</div>`;
    const gearCells = gearAll.filter(g => invCat === 'all' || gearCat(g) === invCat).sort((a,b) => b.r - a.r).map(g => `<button class="cell r${g.r}${sel && sel.uid === g.uid ? ' sel' : ''}" data-gear="${g.uid}" title="${esc(GEAR[g.t].n)}">${gearIcon(g.t)}</button>`);
    const itemCells = itemAll.filter(k => invCat === 'all' || itemCat(k) === invCat).sort((a,b) => (ITEMS[b].use ? 1 : 0) - (ITEMS[a].use ? 1 : 0)).map(k => `<button class="cell${sel && sel.id === k ? ' sel' : ''}" data-item="${k}" title="${esc(ITEMS[k].n)}">${itemIcon(k)}<b>${G.items[k]}</b></button>`);
    const so = G.invSort || '', gL = gearAll.filter(g => invCat === 'all' || gearCat(g) === invCat).sort((a,b) => b.r - a.r), iL = itemAll.filter(k => invCat === 'all' || itemCat(k) === invCat).sort((a,b) => (ITEMS[b].use ? 1 : 0) - (ITEMS[a].use ? 1 : 0));
    const alle = Object.keys(G.items), wann = k => (G.itemT || {})[k] ?? -1 + alle.indexOf(k)*1e-4, L2 = gL.map((g, i) => ({h:gearCells[i], n:1, t:g.uid})).concat(iL.map((k, i) => ({h:itemCells[i], n:G.items[k], t:wann(k)})));   // alte Spielstände: Reihenfolge im Beutel
    if (so) L2.sort(so === 'neu' ? (a, b) => b.t - a.t : so === 'alt' ? (a, b) => a.t - b.t : so === 'viel' ? (a, b) => b.n - a.n : (a, b) => a.n - b.n);
    const cells = L2.map(q => q.h), empty = Math.max(0, 24 - cells.length);
    body = `<div class="invwrap"><div class="left">${doll}</div><div class="right"><div class="gold">${pic('ui_gold') || svgWrap('<circle cx="16" cy="16" r="10" fill="#ffd84a" stroke="#7a5a00" stroke-width="1.6"/><path d="M13 12h6M13 16h6M13 20h6" stroke="#7a5a00" stroke-width="1.6"/>')}<b>${G.gold}</b> Gold<button class="btn small isort" data-isort>Sortieren: ${INV_SORT.find(q => q[0] === so)[1]}</button></div>${cats}<div class="grid">${cells.join('')}${'<div class="cell empty"></div>'.repeat(empty)}</div><div class="dim iphint">Tippe auf einen Gegenstand für alle Infos.</div></div></div>`;
  } else if (invTab === 'stats'){
    body = `<div>Level ${G.level} · XP ${G.xp} / ${xpNext()}</div><div style="color:#ffd36b;font-weight:600">Freie Statuspunkte: ${G.pts}</div><hr>` +
      Object.keys(STAT_NAMES).map(k => `<div class="row"><span>${STAT_NAMES[k]} (${k})</span><span style="color:#fff3b0;font-weight:700">${G.stats[k]}</span><button class="btn" data-stat="${k}" ${G.pts<=0?'disabled':''}>+</button></div>`).join('') +
      `<div class="dim" style="margin-top:6px">STR: Nahkampf · DEX: Tempo, Krit, Bogen · VIT: Leben · LUK: bessere Seltenheit beim Herstellen</div>` +
      `<h3>Titel</h3>${G.titles.length ? G.titles.map(t => `<button class="btn t" data-title="${esc(t)}">${t===G.title?'✔ ':''}${esc(t)}</button>`).join('') : '<div class="dim">Noch keine. Das System beobachtet dich …</div>'}` +
      `<h3>Besiegte Gegner</h3><div class="dim">${Object.entries(G.killsBy).map(([k,v]) => `${esc(MON[k].n)} ×${v}`).join(' · ') || 'Noch keine'}</div>`;
  } else if (invTab === 'quests'){
    const qs = Object.values(G.quests);
    body = aktKarte() + (qs.length ? qs.map(q => `<div class="quest">${qIcon(q)}<div><b>${esc(q.title)}</b><div class="dim">${esc(q.giver)} · ${esc(townById(q.town).name)}</div><div>${questText(q)}</div><div class="${questDone(q) ? 'ok' : 'dim'}">${questDone(q) ? 'Erledigt – zurück zu ' + esc(q.giver) : 'Fortschritt: ' + questProgText(q)}</div>${rewardLine(q)}${questPoint(q, player.pos) ? `<div class="menu row" style="justify-content:flex-start;gap:8px;margin-top:6px"><button class="btn small" data-qkarte="${esc(q.id)}">Auf der Karte zeigen</button><button class="btn small${G.folgt === q.id ? ' go' : ''}" data-qweg="${esc(q.id)}">${G.folgt === q.id ? 'Weg wird gezeigt ✓' : 'Weg zeigen'}</button></div>` : ''}</div></div>`).join('') : '<div class="dim">Keine aktiven Quests. Sprich Leute mit einem gelben ! über dem Kopf an.</div>');
  } else {
    const groups = Object.keys(STATIONS).filter(s => s !== 'shop').map(s => {
      const rec = Object.entries(GEAR).filter(([id,g]) => g.st === s).map(([id,g]) => recipeCard(id, g, false)).concat(Object.entries(POTION_RECIPES).filter(([id,r]) => r.st === s).map(([id,r]) => potionCard(id, r, false)));
      return `<h3>${STATIONS[s].n} <span class="dim">(${esc(TOWNS.filter(t => (t.city || (VILLAGE_STATIONS[t.id]||[]).includes(s))).map(t => t.name).join(', '))})</span></h3><div class="list">${rec.join('')}</div>`;
    });
    body = `<div class="dim">Alle Rezepte. Hergestellt wird an der passenden Werkstatt in Städten und Dörfern.</div>${groups.join('')}`;
  }
  invEl.innerHTML = `<button class="btn x" data-close aria-label="Schließen">✕</button><h2>${title}</h2><div class="tabs">${tabs.map(([k,n]) => `<button class="tab${k===invTab?' on':''}" data-tab="${k}">${n}</button>`).join('')}</div><div class="tbody">${body}</div>${invTab === 'inv' ? popHtml() : ''}`;
  invEl.querySelector('[data-close]').onclick = () => closeOverlay();
}
function recipeCard(id, g, craft){
  const need = Object.entries(g.need).map(([k,n]) => `<span class="${have(k) >= n ? 'ok' : 'no'}">${esc(needName(k))} ${have(k)}/${n}</span>`).join(' ');
  const base = Object.entries(g.s).map(([k,v]) => fmtStat(k,v)).join(' · ');
  const lvlOk = G.level >= g.lvl, ok = canPay(g.need, g.g) && lvlOk;
  return `<div class="rc ic"><div class="rci">${gearIcon(id)}</div><div><b>${esc(g.n)}</b> <span class="dim">${SLOTS_EQ.find(s => s[0] === g.slot)[1]}${g.wt ? ' · '+WT[g.wt].n : ''} · ab Lv ${g.lvl}</span><div class="dim">${base}${g.wt && wtVon(g).reach ? ` · Reichweite ${String(wtVon(g).reach).replace('.', ',')} m, Winkel ${wtVon(g).arc}°` : g.wt ? ' · Fernkampf' : ''}</div><div class="need">${need} <span class="${G.gold >= g.g ? 'ok' : 'no'}">${g.g} Gold</span></div>${craft ? `<button class="btn" data-craft="${id}" ${ok ? '' : 'disabled'}>${lvlOk ? 'Herstellen' : 'Level zu niedrig'}</button>` : ''}</div></div>`;
}
function potionCard(rid, r, craft){
  const id = r.out || rid;
  const need = Object.entries(r.need).map(([k,n]) => `<span class="${have(k) >= n ? 'ok' : 'no'}">${esc(needName(k))} ${have(k)}/${n}</span>`).join(' ');
  return `<div class="rc ic"><div class="rci">${itemIcon(id)}</div><div><b>${esc(ITEMS[id].n)}${r.amount ? ' ×'+r.amount : ''}</b><div class="dim">${esc(ITEMS[id].d || '')}</div><div class="need">${need}${r.g ? ` <span class="${G.gold >= r.g ? 'ok' : 'no'}">${r.g} Gold</span>` : ''}</div>${craft ? `<button class="btn" data-brew="${rid}" ${canPay(r.need, r.g) ? '' : 'disabled'}>Herstellen</button>` : ''}</div></div>`;
}
let lastTap = {k:null, t:0};
invEl.addEventListener('click', e => {
  if (e.target.classList.contains('ipop')){ const q = sel, uid = q && q.uid, two = performance.now() - lastTap.t < 380; sel = null; if (two && q && q.kind === 'gear' && lastTap.k === 'g' + uid) return equip(uid); return renderInv(); }   // neben die Karte getippt; schneller Doppelklick legt weiter direkt an
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.ipx !== undefined){ sel = null; sfx('click'); return renderInv(); }
  const dbl = (k) => { const now = performance.now(), r = lastTap.k === k && now - lastTap.t < 400; lastTap = {k, t:now}; return r; };
  if (b.dataset.tab === 'buch'){ sfx('click'); return openBuch(); }
  if (b.dataset.tab){ invTab = b.dataset.tab; sel = null; sfx('click'); return renderInv(); }
  if (b.dataset.qkarte){ const p = questPoint(G.quests[b.dataset.qkarte], player.pos); if (p){ mapZu = p; openOverlay('map'); } return; }
  if (b.dataset.qweg){ const id = b.dataset.qweg; if (G.folgt === id) delete G.folgt; else { G.folgt = id; message('Folge den gelben Pfeilen am Boden.', '#ffe9a8'); } tutT = 0; sfx('click'); return renderInv(); }
  if (b.dataset.isort !== undefined){ G.invSort = INV_SORT[(INV_SORT.findIndex(q => q[0] === (G.invSort || '')) + 1) % INV_SORT.length][0]; sel = null; sfx('click'); return renderInv(); }
  if (b.dataset.icat){ invCat = b.dataset.icat; sel = null; sfx('click'); return renderInv(); }
  if (b.dataset.look !== undefined){ openOverlay('look'); return; }
  if (b.dataset.gear){ const uid = +b.dataset.gear; if (dbl('g'+uid)) return equip(uid); sel = {kind:'gear', uid}; sfx('click'); return renderInv(); }
  if (b.dataset.eye){ G.hide = G.hide || {}; G.hide[b.dataset.eye] = !G.hide[b.dataset.eye]; buildBody(); buildWeapon(); sfx('click'); saveGame(false); return renderInv(); }
  if (b.dataset.slot === 'weapon2'){ const g = gearById(G.altW); if (!g){ invCat = 'waffe'; sel = null; sfx('click'); message('Tippe eine Waffe an und wähle »Als Zweitwaffe«: Bogen, zweites Schwert oder gar keine.', '#ffe0a0'); return renderInv(); } sel = {kind:'gear', uid:g.uid}; sfx('click'); return renderInv(); }
  if (b.dataset.slot){ const g = gearById(G.equip[b.dataset.slot]); if (!g) return; if (dbl('s'+g.uid) && b.dataset.slot !== 'weapon') return unequip(b.dataset.slot); sel = {kind:'gear', uid:g.uid}; sfx('click'); return renderInv(); }
  if (b.dataset.item){ const id = b.dataset.item; if (dbl('i'+id) && ITEMS[id].use){ act.potion(id); return renderInv(); } sel = {kind:'item', id}; sfx('click'); return renderInv(); }
  if (b.dataset.use){ const u = ITEMS[b.dataset.use].use; if (u === 'buch') return notizbuchLesen(); if (u === 'gear' || u === 'map') useSpecial(b.dataset.use); else act.potion(b.dataset.use); return renderInv(); }
  if (b.dataset.alt){ G.altW = +b.dataset.alt; G.noAlt = false; sfx('equip'); hudT = 0; buildWeapon(); return renderInv(); }
  if (b.dataset.noalt){ G.altW = null; G.noAlt = true; hudT = 0; sfx('click'); buildWeapon(); return renderInv(); }
  if (b.dataset.equip){ sel = null; return equip(+b.dataset.equip); }
  if (b.dataset.unequip){ sel = null; return unequip(b.dataset.unequip); }
  if (b.dataset.sellgear){ if (!b.dataset.sure){ b.dataset.sure = 1; b.textContent = 'Wirklich wegwerfen?'; return; } const uid = +b.dataset.sellgear; G.gear = G.gear.filter(g => g.uid !== uid); sel = null; sfx('click'); return renderInv(); }
  if (b.dataset.stat && G.pts > 0){ G.stats[b.dataset.stat]++; G.pts--; sfx('click'); return renderInv(); }
  if (b.dataset.title){ G.title = b.dataset.title; sys(`Titel aktiviert: »${G.title}«`); return renderInv(); }
});

// ---------- Station: Handwerk & Händler
let curStation = null;
const craftEl = $('craftc');
function openStation(st, town){ curStation = {st, town}; craftEl.dataset.mode = 'st'; openOverlay('craft'); renderCraft(); }
// ---------- Werkstatt-Ansicht: Karten im Raster (4 Spalten), rechts die Meisterstücke des Ortes
const WT_SKILL = {schwert:'Ausgewogen: solide Reichweite und Tempo.', lang:'Große Reichweite – hält Gegner auf Abstand.', krumm:'Weiter Bogen (180°) – trifft mehrere Gegner.', axt:'Wuchtige Hiebe. Fällt Bäume doppelt so schnell.', speer:'Sehr weite, schmale Stiche.', dolch:'Blitzschnelle Hiebe, ideal für Krits.', bogen:'Fernkampf: verschießt Pfeile.'};
function sourceOf(k){
  const gs = needSource(k); if (gs) return gs;
  const bs = {quarz:'Felsen abbauen', amethyst:'Erzadern ab mittlerer Höhe; Rohkristall schleifen', saphir:'Erzadern im Hochgebirge, Kristalle unter der Erde', sternsplitter:'Kristalle unter der Erde, Wächter', mithrilerz:'Erzadern im Hochgebirge, Kristalle unter der Erde', mithril:'Schmiede: aus Mithrilerz', sternerz:'Gipfel-Erzadern, nur nachts', sternenstahl:'Schmiede: Sternerz + Sternenstaub', esche:'Bäume fällen', eibe:'Bäume in dunklen Wäldern', mondholz:'Bäume fällen, nur nachts'}[k]; if (bs) return bs;
  if (T5_BASE.includes(k)) return 'Wächter tief unter der Erde';
  if (SHOP_BASIC.includes(k) || SHOP_CITY.includes(k)) return 'Händler';
  const mon = Object.values(MON).find(m => m.drop === k || m.drop2 === k || m.drop3 === k); if (mon) return 'Beute: ' + mon.n + (mon.drop3 === k ? ' (selten)' : '');
  const src = {holz:'Bäume fällen', harz:'Bäume fällen', stein:'Felsen abbauen', eisenerz:'Felsen & Erzadern', silbererz:'Erzadern im Hochgebirge', mondkristall:'Gipfel & Kristalle unter der Erde'}[k];
  if (src) return src;
  const r = Object.entries(POTION_RECIPES).find(([id, r]) => (r.out || id) === k); if (r) return 'Herstellen: ' + STATIONS[r[1].st].n;
  return 'Vorratskisten unter der Erde';
}
const needList = (need, gold) => Object.entries(need).map(([k,n]) => `<div class="nd ${have(k) >= n ? 'ok' : 'no'}" title="${esc(sourceOf(k))}"><span class="ni">${itemIcon(needIconId(k))}</span><span>${esc(needName(k))}</span><b>${have(k)}/${n}</b><small>${esc(sourceOf(k))}</small></div>`).join('') + (gold ? `<div class="nd ${G.gold >= gold ? 'ok' : 'no'}"><span class="ni">${pic('ui_gold') || svgWrap(IC.coin('#ffd84a'))}</span><span>Gold</span><b>${gold}</b></div>` : '');
function statLines(g, b){
  const out = Object.entries(g.s || {}).map(([k,v]) => `<span>${fmtStat(k, v)}</span>`);
  if (b) for (const [k,v] of Object.entries(b)) out.push(`<span class="bon">${fmtStat(k, v)}</span>`);
  if (g.wt){ const W = wtVon(g); out.push(`<span>Tempo ${Math.round(W.spd*100)} %</span>`); if (W.reach) out.push(`<span>Reichweite ${String(W.reach).replace('.', ',')} m · ${W.arc}°</span>`); }
  return out.join('');
}
function gearCardHTML(id, g, opts){
  const r = opts.r ?? 0, slotN = SLOTS_EQ.find(s => s[0] === g.slot)[1], lvlOk = G.level >= (g.lvl || 1);
  const skill = g.wt ? WT_SKILL[g.wt] : '';
  return `<div class="wc r${r}"><div class="wi r${r}">${gearIcon(id)}</div>
    <div class="wn">${esc(opts.name || g.n)}</div><div class="wt2"><span style="color:${RARITIES[r][1]}">${opts.rarText || RARITIES[r][0]}</span> · ${slotN}${g.wt ? ' · ' + WT[g.wt].n : ''}</div>
    <div class="ws">${statLines(g, opts.b)}</div>
    ${opts.perk ? `<div class="wp">✦ ${esc(opts.perk)}</div>` : skill ? `<div class="wsk">${esc(skill)}</div>` : ''}
    ${opts.need ? `<div class="wneed">${needList(opts.need, opts.gold)}</div>` : ''}
    <div class="wl ${lvlOk ? '' : 'no'}">ab Level ${g.lvl || 1}</div>
    ${opts.btn || ''}</div>`;
}
function itemCardHTML(id, opts){
  const I = ITEMS[id];
  return `<div class="wc"><div class="wi">${itemIcon(id)}</div><div class="wn" style="color:${I.c}">${esc(I.n)}${opts.amount ? ' ×' + opts.amount : ''}</div><div class="wd">${esc(I.d || '')}</div>${opts.need ? `<div class="wneed">${needList(opts.need, opts.gold)}</div>` : ''}${opts.extra || ''}${opts.btn || ''}</div>`;
}
// Meisterstücke: je Ort eigene Ware, wechselt alle 3 Tage
const PERKS = [['Wuchtig','dmg',6],['Scharfsinn','crit',0.06],['Bollwerk','arm',6],['Lebenskraft','hp',30],['Ausdauernd','st',25],['Windschritt','spd',0.08]];
const SMITH_NAMES = ['Brannoc','Hilda','Torvin','Gerda','Ulrich','Mareike','Hagen','Ilse','Bodo','Sigrun'];
function masterName(t){ let h = 0; for (const ch of t.id) h = (h*31 + ch.charCodeAt(0)) % 9973; return SMITH_NAMES[h % SMITH_NAMES.length]; }
function masterStock(t, st){
  let s = 7; for (const ch of t.id + st) s = (s*31 + ch.charCodeAt(0)) % 2147483647; s = (s + Math.floor(G.day/3)*7919) % 2147483647;
  const rnd = () => (s = (s*16807) % 2147483647)/2147483647;
  const pool = Object.keys(GEAR).filter(k => GEAR[k].st === st && (st !== 'smith' || true));
  const out = [];
  for (let k=0; k<3 && pool.length; k++){
    const id = pool[Math.floor(rnd()*pool.length)], q = rnd(), r = q < 0.03 ? 5 : q < 0.35 ? 3 : 2, P = PERKS[Math.floor(rnd()*PERKS.length)];
    const b = {}; b[P[1]] = P[2]*(1 + r*0.3)*(1 + Math.floor(G.level/8)*0.3);
    const price = Math.round(((GEAR[id].g || 20)*4 + 60) * (r === 5 ? 6 : r === 3 ? 2.4 : 1.4));
    out.push({key:`${t.id}_${st}_${Math.floor(G.day/3)}_${k}`, id, r, b, perk:`${P[0]}: ${fmtStat(P[1], b[P[1]])}`, name:`${masterName(t)}s ${GEAR[id].n}`, price});
  }
  return out;
}
const sellPrice = (k, town) => ITEMS[k].wert && town && town.city ? ITEMS[k].p : Math.ceil(ITEMS[k].p*0.5);
function renderCraft(){
  if (craftEl.dataset.mode === 'dev') return;
  const {st, town} = curStation, S = STATIONS[st];
  let main, side = '';
  if (st === 'shop' || st === 'tavern'){
    const goods = st === 'tavern' ? SHOP_TAVERN : SHOP_BASIC.concat(town.city ? SHOP_CITY : []);
    const sell = Object.keys(G.items).filter(k => G.items[k] > 0 && !SHOP_BASIC.includes(k) && (!ITEMS[k].use || ITEMS[k].wert || ITEMS[k].use === 'gear' || ITEMS[k].use === 'map') && !k.startsWith('zb_') && k !== 'arkan');
    main = `<h3>Kaufen</h3><div class="wgrid">${goods.map(k => itemCardHTML(k, {extra:`<div class="wl">${ITEMS[k].p} Gold · im Besitz: ${have(k)}</div>`, btn:`<div class="wb"><button class="btn" data-buy="${k}" ${G.gold >= ITEMS[k].p ? '' : 'disabled'}>Kaufen</button><button class="btn" data-buy5="${k}" ${G.gold >= ITEMS[k].p*5 ? '' : 'disabled'}>×5</button></div>`})).join('')}</div>
      <h3>Verkaufen</h3><div class="wgrid">${sell.map(k => itemCardHTML(k, {extra:`<div class="wl">${sellPrice(k, town)} Gold${ITEMS[k].wert && town.city ? ' · Sammler zahlt voll' : ''} · ×${G.items[k]}</div>`, btn:`<div class="wb"><button class="btn" data-sell="${k}">Verkaufen</button></div>`})).join('') || '<div class="dim">Nichts zu verkaufen.</div>'}</div>`;
  } else {
    const gear = Object.entries(GEAR).filter(([id,g]) => g.st === st).sort((a,b) => (a[1].lvl||1) - (b[1].lvl||1)).map(([id,g]) => { const ok = canPay(g.need, g.g) && G.level >= (g.lvl||1); return gearCardHTML(id, g, {need:g.need, gold:g.g, rarText:'Seltenheit zufällig', btn:`<button class="btn" data-craft="${id}" ${ok ? '' : 'disabled'}>${G.level >= (g.lvl||1) ? 'Herstellen' : 'Level zu niedrig'}</button>`}); });
    const pots = Object.entries(POTION_RECIPES).filter(([id,r]) => r.st === st).map(([id,r]) => itemCardHTML(r.out || id, {amount:r.amount, need:r.need, gold:r.g, btn:`<button class="btn" data-brew="${id}" ${canPay(r.need, r.g) ? '' : 'disabled'}>Herstellen</button>`}));
    main = `${gear.length ? `<h3>Selbst herstellen lassen</h3><div class="wgrid">${gear.join('')}</div>` : ''}${pots.length ? `<h3>${st === 'alch' ? 'Tränke brauen' : 'Weitere Rezepte'}</h3><div class="wgrid">${pots.join('')}</div>` : ''}
      <div class="dim" style="margin-top:8px">Fahre mit dem Finger oder der Maus über ein Material, um zu sehen, wo du es bekommst. Glück (${G.stats.LUK}) erhöht die Chance auf seltene Stücke.</div>`;
    if (Object.values(GEAR).some(g => g.st === st)){
      G.bought = G.bought || {};
      const stock = masterStock(town, st).map(m => { const sold = G.bought[m.key]; return gearCardHTML(m.id, GEAR[m.id], {r:m.r, b:m.b, perk:m.perk, name:m.name, btn: sold ? '<div class="wl">Verkauft</div>' : `<button class="btn" data-master="${m.key}" ${G.gold >= m.price ? '' : 'disabled'}>${m.price} Gold</button>`}); });
      side = `<aside class="wside"><h3>Meisterstücke</h3><div class="dim">Von ${masterName(town)} selbst geschmiedet – nur hier in ${esc(town.name)}. Neue Ware alle 3 Tage.</div>${stock.join('')}</aside>`;
    } else if (st === 'alch'){
      const rare = ['mondkristall','silbererz','golemkern','augenlinse'].filter(k => ITEMS[k]);
      side = `<aside class="wside"><h3>Raritäten</h3><div class="dim">Seltene Zutaten aus dem Vorrat des Alchemisten.</div>${rare.map(k => itemCardHTML(k, {extra:`<div class="wl">${ITEMS[k].p*3} Gold</div>`, btn:`<button class="btn" data-rare="${k}" ${G.gold >= ITEMS[k].p*3 ? '' : 'disabled'}>Kaufen</button>`})).join('')}</aside>`;
    }
  }
  craftEl.innerHTML = `<button class="btn x" data-close aria-label="Schließen">✕</button><h2 style="color:${S.c}">${S.n} · ${esc(town.name)}</h2><div class="gold">Dein Gold: <b>${G.gold}</b>${false ? ' <button class="btn small" id="toEnch">✦ Verzauberungstisch</button>' : ''}</div><div class="wlay${side ? ' hasside' : ''}"><div class="wmain">${main}</div>${side}</div>`;
  craftEl.querySelector('[data-close]').onclick = () => closeOverlay();
  if ($('toEnch')) $('toEnch').onclick = () => openEnchant(`Wasserturm · ${esc(town.name)} · Verzauberungstisch`, 'mage:' + town.id);
}
craftEl.addEventListener('click', e => {
  if (craftEl.dataset.mode === 'coach' || craftEl.dataset.mode === 'civic' || craftEl.dataset.mode === 'lab' || craftEl.dataset.mode === 'buch') return;
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.buy || b.dataset.buy5){ const k = b.dataset.buy || b.dataset.buy5, n = b.dataset.buy5 ? 5 : 1; if (G.gold >= ITEMS[k].p*n){ G.gold -= ITEMS[k].p*n; addItem(k, k === 'pfeil' ? n*10 : n, true); sfx('coin'); } }
  if (b.dataset.sell){ const k = b.dataset.sell; G.items[k]--; if (!G.items[k]) delete G.items[k]; G.gold += sellPrice(k, curStation.town); sfx('coin'); }
  if (b.dataset.craft){
    const id = b.dataset.craft, g = GEAR[id]; if (!canPay(g.need, g.g)) return;
    takeItems(g.need); G.gold -= g.g; const item = makeGear(id, rollRarity(0.01 * Math.min(10, G.crafted))); G.crafted++;
    sfx('anvil'); sys(`Hergestellt: ${g.n} (${RARITIES[item.r][0]})!`); if (item.r >= 3) sfx('level');
    questProgress('craft');
  }
  if (b.dataset.master){ const {town, st} = curStation, m = masterStock(town, st).find(m => m.key === b.dataset.master); if (m && G.gold >= m.price && !G.bought[m.key]){ G.gold -= m.price; G.bought[m.key] = 1; const it = makeGear(m.id, m.r); it.b = Object.assign({}, m.b); it.n = m.name; it.perk = m.perk; sfx('coin'); sfx('level'); sys(`Gekauft: ${m.name} (${RARITIES[m.r][0]})!`); } }
  if (b.dataset.rare){ const k = b.dataset.rare; if (G.gold >= ITEMS[k].p*3){ G.gold -= ITEMS[k].p*3; addItem(k, 1, true); sfx('coin'); } }
  if (b.dataset.brew){
    const id = b.dataset.brew, r = POTION_RECIPES[id]; if (!canPay(r.need, r.g)) return;
    takeItems(r.need); G.gold -= r.g; addItem(r.out || id, r.amount || 1); sfx(r.st === 'smith' || r.st === 'bowyer' ? 'anvil' : 'brew');
  }
  const sc = craftEl.scrollTop, wm = craftEl.querySelector('.wmain'), ws = wm ? wm.scrollTop : 0; renderCraft(); craftEl.scrollTop = sc; const wm2 = craftEl.querySelector('.wmain'); if (wm2) wm2.scrollTop = ws;
});

// ---------- Quests
// Typen: hunt (Monster jagen), fetch (Material abgeben), visit (Ort finden), craft (etwas herstellen)
function questsFor(npc){
  const t = npc.t, near = camps.filter(c => Math.hypot(c.x-t.x, c.z-t.z) < 700).sort((a,b) => Math.hypot(a.x-t.x,a.z-t.z) - Math.hypot(b.x-t.x,b.z-t.z));
  const kinds = [...new Set(near.flatMap(c => c.comp))].slice(0, 4);
  const lvl = near.length ? near[0].lvl : 1;
  const k1 = kinds[0] || 'slime', k2 = kinds[1] || k1, k3 = kinds[2] || k2;
  const cave = CAVES.slice().sort((a,b) => Math.hypot(a.x-t.x,a.z-t.z) - Math.hypot(b.x-t.x,b.z-t.z))[0];
  const otherTown = TOWNS.filter(o => o !== t).sort((a,b) => Math.hypot(a.x-t.x,a.z-t.z) - Math.hypot(b.x-t.x,b.z-t.z))[0];
  const gold = l => 20 + l*12;
  const list = [
    {type:'hunt', kind:k1, n:3, title:`Plage: ${MON[k1].n}`, intro:`Die ${MON[k1].n} rund um ${t.name} werden immer frecher. Kannst du welche erledigen?`, gold:gold(lvl), xp:30*lvl},
    {type:'fetch', item:MON[k2].drop, n:3, title:`Bitte um ${ITEMS[MON[k2].drop].n}`, intro:`Ich brauche ${ITEMS[MON[k2].drop].n} für meine Arbeit. Man bekommt es von ${MON[k2].n}.`, gold:gold(lvl)+15, xp:35*lvl, reward:'heiltrank'},
    {type:'craft', n:1, title:'Werde Handwerker', intro:'Ein Abenteurer ohne eigene Ausrüstung lebt nicht lange. Stell an einer Werkstatt irgendetwas her!', gold:30, xp:40*lvl},
    {type:'visit', place:'town:'+otherTown.id, title:`Botengang nach ${otherTown.name}`, intro:`Bring diese Nachricht nach ${otherTown.name}. Der Weg führt über die Straße.`, gold:gold(lvl), xp:40*lvl},
    {type:'hunt', kind:k3, n:3, title:`Großjagd: ${MON[k3].n}`, intro:`Für die Gilde zählt jeder Erfolg. Besiege 3 ${MON[k3].n}.`, gold:gold(lvl)*2, xp:60*lvl},
    {type:'visit', place:'cave:'+cave.id, title:`Gerücht: ${cave.name}`, intro:`Reisende erzählen von einer alten Anlage ${caveOrt(cave)}: „${cave.name}“. Finde den Eingang!`, gold:gold(cave.lvl)*2, xp:80*Math.max(lvl, cave.lvl), reward:'krafttrank'},
  ];
  if (t.id === 'gruenau') list.splice(0, 0, {type:'visit', place:'cave:'+CAVES[0].id, title:CAVES[0].name, intro:`Gut gemacht! Weit im ${dirWord(CAVES[0].x - t.x, CAVES[0].z - t.z)}, in den ersten Häusern der Ruinenstadt ${CAVES[0].stadt.name}, führt in einem eingestürzten Haus eine Treppe hinunter zur alten U-Bahn: ${CAVES[0].name}. Abenteurer werden dort stark. Am Weg zu deiner Hütte zweigt gleich hinter dem Dorf ein Trampelpfad ab, der führt dorthin. Auf der Karte habe ich dir die Stelle markiert.`, gold:50, xp:80, reward:'heiltrank'});
  if (t.id === 'gruenau') list.unshift({type:'hunt', kind:'slime', n:3, title:'Erste Schritte', intro:'Willkommen in Morgenrot! Schleimlinge fressen unsere Felder kahl. Zeig mir, was du kannst: Besiege 3 Schleimlinge.', gold:30, xp:40, reward:'heiltrank'});
  return list.map((q,i) => Object.assign(q, {id:`${npc.id}_${i}`, giver:npc.name, town:t.id}));
}
const questText = q => q.type === 'depth' ? `Erreiche Ebene ${q.floor} in ${CAVES.find(c => c.id === q.cave).name}.` : q.type === 'hunt' ? `Besiege ${q.n}× ${MON[q.kind].n}.` : q.type === 'fetch' ? `Bringe ${q.n}× ${ITEMS[q.item].n}.` : q.type === 'craft' ? 'Stelle an einer Werkstatt etwas her.' : q.place.startsWith('town') ? `Reise nach ${townById(q.place.slice(5)).name}.` : `Finde ${CAVES.find(c => c.id === q.place.slice(5)).name}.`;
// Wie viele Tiere ein Lager für laufende Aufträge mindestens braucht: Ein Lager reicht, niemand muss weitersuchen
function lagerSoll(c){ let k = null, n = 0; for (const q of Object.values(G.quests)){ if (q.type !== 'hunt' && q.type !== 'fetch' || questDone(q)) continue; const a = c.comp.find(k => q.type === 'hunt' ? k === q.kind : MON[k].drop === q.item); if (!a) continue; const f = Math.min(6, q.type === 'hunt' ? q.n - ((G.killsBy[q.kind]||0) - q.start) : q.n - have(q.item)) - c.comp.filter(k => k === a).length; if (f > n){ n = f; k = a; } } return n > 0 ? Array(n).fill(k) : []; }
function questDone(q){
  if (q.type === 'hunt') return (G.killsBy[q.kind]||0) - q.start >= q.n;
  if (q.type === 'fetch') return have(q.item) >= q.n;
  if (q.type === 'craft') return G.crafted > q.start;
  if (q.type === 'depth') return ((G.depth||{})[q.cave]||0) >= q.floor;
  return !!q.reached;
}
const questProgText = q => q.type === 'depth' ? `Ebene ${((G.depth||{})[q.cave]||0)}/${q.floor}` : q.type === 'hunt' ? `${Math.min(q.n, (G.killsBy[q.kind]||0) - q.start)}/${q.n}` : q.type === 'fetch' ? `${Math.min(q.n, have(q.item))}/${q.n}` : 'offen';
function questProgress(){
  for (const q of Object.values(G.quests)){
    if (q.type === 'visit' && !q.reached){
      if (q.place.startsWith('town') && player.safe && player.safe.id === q.place.slice(5)) q.reached = true;
      if (q.place.startsWith('cave')){ const c = CAVES.find(c => c.id === q.place.slice(5)); if (Math.hypot(player.pos.x-c.x, player.pos.z-c.z) < 20 && mode === 'over') q.reached = true; }
    }
    if (questDone(q) && !q.notified){ q.notified = true; message(`Quest erfüllt: ${q.title} – kehre zu ${q.giver} zurück.`, '#9dffb0'); sfx('quest'); }
  }
}
function npcQuest(npc){
  if (npc.story) return null;   // nur Figuren der Geschichte
  const list = questsFor(npc);
  const active = list.find(q => G.quests[q.id]);
  if (active) return {q:G.quests[active.id], state:'active'};
  const next = list.find(q => !G.done[q.id]);
  return next ? {q:next, state:'new'} : null;
}
// ---------- Dialog
const talkEl = $('talkc');
let talkNpc = null;
const QICON = {hunt:['sword','#c9ced8'], fetch:['pelt','#c49a6c'], craft:['hammer','#9aa3ad'], visit:['hall','#c8a060'], depth:['crystal','#b070ff'], gather:['log','#a0703c']};
const qIcon = q => { const [k,c] = QICON[q.type] || ['coin','#ffd84a']; return `<span class="qi">${svgWrap(IC[k](c))}</span>`; };
const rewardLine = q => `<div class="rew"><span>${pic('ui_gold') || svgWrap(IC.coin('#ffd84a'))}${q.gold}</span><span class="xp">✦ ${q.xp} XP</span>${q.reward ? `<span>${itemIcon(q.reward)}${esc(ITEMS[q.reward].n)}</span>` : ''}</div>`;
function talkTo(npc){
  if (aktRedet(npc)) return;
  talkNpc = npc; const info = npcQuest(npc); openOverlay('talk'); sfx('talk');
  let text, btns;
  if (!info){ text = 'Danke für alles, Abenteurer! Im Moment habe ich keine Aufgabe für dich. Schau in anderen Orten vorbei.'; btns = `<button class="btn" data-bye>Auf Wiedersehen</button>`; }
  else if (info.state === 'new'){ const q = info.q; text = `${q.intro}<div class="qbox">${qIcon(q)}<div><b>${esc(q.title)}</b><div>${questText(q)}</div>${rewardLine(q)}</div></div>`; btns = `<button class="btn" data-accept="${q.id}">Annehmen</button><button class="btn" data-bye>Später</button>`; }
  else if (questDone(info.q)){ text = `Großartig, du hast es geschafft! Hier ist deine Belohnung.`; btns = `<button class="btn" data-turnin="${info.q.id}">Belohnung nehmen</button>`; }
  else { text = `Wie läuft es mit »${esc(info.q.title)}«? ${questText(info.q)} (${questProgText(info.q)})`; btns = `<button class="btn" data-bye>Bin dran!</button>`; }
  talkEl.innerHTML = `<div class="who">${esc(npc.name)} <span class="dim">· ${esc(npc.t.name)}</span></div><p>${text}</p><div class="menu row">${btns}</div>`;
  talkEl.dataset.npc = npc.id;
}
talkEl.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const npc = talkEl.dataset.npc ? talkNpc : null;
  if (!npc){ if (b.dataset.bye !== undefined) closeOverlay(); return; }
  if (b.dataset.accept){ const q = questsFor(npc).find(q => q.id === b.dataset.accept); q.start = q.type === 'hunt' ? (G.killsBy[q.kind]||0) : q.type === 'craft' ? G.crafted : 0; G.quests[q.id] = q; sys(`Quest angenommen: ${q.title}`); if (q.type === 'visit' && (G.tut >= 99 || !tutStep())) G.folgt = q.id; else if (q.type === 'visit') setTimeout(() => sys('Den Weg dorthin zeigt dir das Questbuch (Status → Quests → „Weg zeigen“).'), 1500); questProgress(); closeOverlay(); }
  else if (b.dataset.turnin){
    const q = G.quests[b.dataset.turnin];
    if (q.type === 'fetch') takeItems({[q.item]:q.n});
    G.gold += q.gold; if (q.reward) addItem(q.reward, 1, true);
    delete G.quests[q.id]; G.done[q.id] = true; sfx('quest'); sys(`Quest abgeschlossen: ${q.title} (+${q.gold} Gold${q.reward ? ', ' + ITEMS[q.reward].n : ''})`); addXp(q.xp);
    closeOverlay(); updateMarks(); saveGame(false);
  } else closeOverlay();
});
function updateMarks(){ for (const n of interact) if (n.type === 'npc'){ const info = npcQuest(n); n.mark.visible = aktMarke(n) || !!info && (info.state === 'new' || questDone(info.q)); n.mark.material.color.setHex(info && info.state === 'active' ? 0x9dffb0 : 0xffffff); } }
// ---------- Interaktion in der Nähe
let nearInt = null;
function findInteract(){
  if (mode !== 'over') return null;
  let best = null, bd = 99;
  for (const n of interact){ if (n.off) continue; if (Math.abs(n.x-player.pos.x) > 5 || Math.abs(n.z-player.pos.z) > 5) continue; const d = Math.hypot(n.x-player.pos.x, n.z-player.pos.z), lim = n.type === 'enter' ? (n.kind === 'home' ? 2.2 : 4) : 3.2; if (d < lim && d < bd){ bd = d; best = n; } }
  return best;
}
function doInteract(){
  if (mode === 'dun') return dunInteract();
  if (mode === 'int'){ const s = intNear(); if (s) s.fn(); return; }
  const n = nearInt; if (!n) return;
  if (n.type === 'npc') talkTo(n);
  else if (n.type === 'station'){ markBuilding(n.st, n.t, n.x, n.z); openStation(n.st, n.t); }
  else if (n.type === 'cave') caveGate(n.cave);
  else if (n.type === 'coach'){ markBuilding('coach', n.t, n.x, n.z); boardCoach(n.st); }
  else if (n.type === 'coachman'){ markBuilding('coach', n.t, n.x, n.z); coachmanTalk(n.st); }
  else if (n.type === 'enter' && n.hut) enterHut(n);
  else if (n.type === 'enter' && n.kind === 'civic') openCivic(n);
  else if (n.type === 'fish') startFishing(n);
  else if (n.type === 'labor'){ markBuilding('labor', n.t, n.x, n.z); openLab(); }
  else if (n.type === 'ruin') openRuinChest(n.ruin);
  else if (n.type === 'lager') openLager(n.lager);
  else if (n.type === 'fund') n.fund.fn ? n.fund.fn() : fundNehmen(n.fund);
  else if (n.type === 'enter'){ if (n.kind !== 'home' || n.inn) markBuilding(n.st || (n.inn ? 'inn' : n.kind), n.t, n.x, n.z); enterBuilding(n); }
}
const intLabel = n => n.type === 'labor' ? 'Labor öffnen' : n.hut ? 'Deine Hütte betreten' : n.type === 'ruin' ? 'Alte Vorräte durchsuchen' : n.type === 'fund' ? n.fund.tun : n.type === 'lager' ? lagerDa(n.lager) ? 'Am Lager rasten' : 'Platz für ein Lager' : n.kind === 'civic' ? `${CIV[n.civ].n} betreten` : n.type === 'fish' ? 'Angeln' : n.kind === 'smithy' ? 'Schmiede betreten' : n.kind === 'lab' ? 'Alchemielabor betreten' : n.type === 'coach' ? 'Auf den Pferdewagen steigen' : n.type === 'coachman' ? 'Mit dem Fuhrmann reden' : n.type === 'enter' ? (n.kind === 'guild' ? 'Gilde betreten' : n.kind === 'hall' ? 'Rathaus betreten' : n.kind === 'schlaf' ? 'Schlafhalle betreten' : n.inn ? 'Gasthaus betreten' : 'Haus betreten') : n.type === 'npc' ? `Mit ${n.name} reden` : n.type === 'station' ? `${STATIONS[n.st].n} öffnen` : `${n.cave.name} betreten (ab Lv ${n.cave.lvl}${waechterAb(n.cave, ', Wächter ab Lv ')})`;

// Besondere Beute benutzen: Masken anlegen, alte Waffe auspacken, Schatzkarte lesen
function useSpecial(k){
  const it = ITEMS[k]; if (!G.items[k]) return;
  if (it.use === 'gear'){
    let t = it.gear; if (t === 'random'){ const pool = Object.keys(GEAR).filter(x => GEAR[x].slot === 'weapon' && GEAR[x].st && (GEAR[x].lvl || 1) <= G.level + 3); t = pool[Math.floor(Math.random()*pool.length)]; }
    takeItems({[k]:1}); const g = makeGear(t, k === 'ritterschwert' ? 2 + (Math.random() < 0.3 ? 1 : 0) : 2); sys(`${GEAR[t].n} (${RARITIES[g.r][0]}) liegt jetzt bei deiner Ausrüstung.`); sfx('level');
  }
  if (it.use === 'map'){
    const open = (typeof RUINS !== 'undefined' ? RUINS : []).filter(r => r.chest && ruinChestReady(r) && r.id !== G.ruinMark);
    if (!open.length){ sys('Die Karte zeigt nichts Neues – alle Ruinen-Truhen sind geplündert.'); return; }
    takeItems({[k]:1}); const p = player.pos, r = open.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    G.ruinMark = r.id; const d = Math.round(Math.hypot(r.x - p.x, r.z - p.z));
    sys(`Das Ruinenfragment zeigt eine Truhe: etwa ${d} Schritte ${dirWord(r.x - p.x, r.z - p.z)}. Sie ist jetzt auf deiner Karte markiert.`); sfx('quest');
  }
  refreshInv(); saveGame(false);
}
