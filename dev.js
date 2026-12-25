
// ============================================================ Entwickler-Optionen (Startbildschirm → Optionen, dann im Spielmenü)
// Zum Testen: Level ändern, auf der Karte springen, Filme und Aufgaben der Geschichte auslösen.
// Vor der ersten Änderung wandert der echte Spielstand nach DEV_KEY. G.dev = 1 heißt: dieser Stand ist ein Teststand
const DEV = {gott:false, tab:'level'}, DEV_KEY = 'somnis_vor_test_';
const devAn = () => !!settings.dev;
const devTempo = () => devAn() ? DEV.tempo || 1 : 1, devFliegt = () => devAn() && DEV.flug && mode === 'over';
function devSichern(){ if (G.dev) return; try { if (STORAGE_OK) localStorage.setItem(DEV_KEY + (G.gid || ''), JSON.stringify(saveData())); } catch (e){ message('Dein Spielstand konnte nicht gesichert werden. Der Test wurde nicht gestartet.', '#ffb3a3'); throw e; } G.dev = 1; sys('Dein Spielstand ist gesichert. Du kannst ihn unter „Entwickler“ jederzeit zurückholen.'); }
const devAlt = () => { try { return JSON.parse(localStorage.getItem(DEV_KEY + (G.gid || ''))); } catch (e){ return null; } };
function devZurueck(){ const d = devAlt(); if (!d) return; d.at = Date.now(); started = false; try { localStorage.setItem(SAVE_KEY, JSON.stringify(d)); localStorage.removeItem(DEV_KEY + (G.gid || '')); } catch (e){} cloud.fallback = d; Promise.resolve(cloudPush('save', d, true)).catch(() => {}).then(() => setTimeout(() => location.reload(), 300)); }

// ---------- Level: Statuspunkte ziehen mit. Beim Senken werden erst freie, dann verteilte Punkte zurückgenommen
function devLevel(n){
  n = Math.max(1, Math.min(100, Math.round(n) || 1)); devSichern(); G.pts = (G.pts || 0) + n - G.level; G.level = n; G.xp = 0;
  while (G.pts < 0){ const k = Object.keys(STAT_NAMES).filter(k => G.stats[k] > 1).sort((a, b) => G.stats[b] - G.stats[a])[0]; if (!k){ G.pts = 0; break; } G.stats[k]--; G.pts++; }
  player.hp = maxHp(); player.st = maxSt(); if (mode === 'over') for (const e of [...enemies]) e.remove();   // Gegner kommen mit passender Stärke wieder
  refreshInv(); updateMarks(); saveGame(false);
}

// ---------- Springen: nächster freier, trockener Platz am Ziel
function devFrei(x, z){ const E = HALF - 20; for (let d = 0; d < 90; d += 1.5) for (let k = 0, n = Math.max(1, Math.round(d*2)); k < n; k++){ const a = k/n*6.283, p = {x:x + Math.cos(a)*d, z:z + Math.sin(a)*d}; if (Math.abs(p.x) > E || Math.abs(p.z) > E || inRiver(p.x, p.z, 1) || inLake(p.x, p.z, 1)) continue; const q = {x:p.x, z:p.z}; if (oldSolidAt(p.x, p.z)) continue; resolve(q, 0.6); if (Math.hypot(q.x - p.x, q.z - p.z) < 0.02) return p; } return {x, z}; }
function devHin(x, z, wo){
  if (CUT.on || riding || player.inCoach || player.dead){ message('Steig erst aus dem Pferdewagen aus.', '#ffd84d'); return false; }
  devSichern(); closeOverlay(); if (mode === 'dun') leaveDungeon(); if (mode === 'int') leaveBuilding(); if (player.mounted) setMounted(false);
  player.pos.set(x, 0, z); player.vx = player.vz = 0; streamChunks(49); const p = devFrei(x, z); player.pos.set(p.x, terrH(p.x, p.z), p.z); player.safe = null; player.inv = Math.max(player.inv, 2); camSnap = true; for (const e of [...enemies]) e.remove(); aktT = 0; tutT = 0;
  sfx('stairs'); message(wo ? `Gesprungen: ${wo}` : 'Gesprungen.', '#cfe8ff'); saveGame(false); return true;
}
// Tippen auf die große Karte setzt eine Fahne, ein zweiter Knopf springt dorthin. Ziehen und Zoomen bleiben wie immer
{ const box = document.createElement('div'); box.id = 'devFahne'; box.style.cssText = 'position:absolute;display:none;transform:translate(-50%,-100%);text-align:center;z-index:3;pointer-events:none';
  box.innerHTML = '<button class="btn small" style="pointer-events:auto;min-height:44px;white-space:nowrap">Hierher springen</button><div style="width:14px;height:14px;margin:4px auto -7px;border-radius:50%;background:#ffd84a;border:3px solid #20282b"></div>'; bigC.parentElement.appendChild(box);
  let ab = null, ziel = null; const weg = () => { box.style.display = 'none'; ziel = null; };
  bigC.addEventListener('pointerdown', e => { ab = e.isPrimary ? {x:e.clientX, y:e.clientY, t:performance.now()} : null; weg(); }); bigC.addEventListener('wheel', weg, {passive:true}); for (const id of ['mzIn', 'mzOut', 'mzMe', 'bMap', 'mm']) $(id).addEventListener('click', weg);
  bigC.addEventListener('pointerup', e => { if (!devAn() || !ab || !started || mode === 'dun' || Math.hypot(e.clientX - ab.x, e.clientY - ab.y) > 9 || performance.now() - ab.t > 700) return; const r = bigC.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top;
    ziel = {x:mv.cx + (sx - r.width/2)/r.width*mv.span, z:mv.cz + (sy - r.height/2)/r.width*mv.span}; box.style.left = Math.max(80, Math.min(r.width - 80, sx)) + 'px'; box.style.top = Math.max(70, sy) + 'px'; box.style.display = 'block'; });
  box.firstElementChild.onclick = e => { e.stopPropagation(); const z = ziel; weg(); if (z) devHin(z.x, z.z); }; }

// ---------- Fliegen und Tempo: ohne Hindernisse über die Karte. Gegner bemerken dich dabei nicht
function devFlug(an){
  if (an && (mode !== 'over' || CUT.on || riding || player.inCoach || player.dead)){ message('Fliegen geht nur draußen.', '#ffd84d'); return; }
  if (an){ devSichern(); if (player.mounted) setMounted(false); DEV.flug = true; DEV.hoch = DEV.hoch || 14; if ((DEV.tempo || 1) < 3) DEV.tempo = 3; message('Du fliegst. Mit der Leiste oben (oder Bild auf / Bild ab) änderst du die Höhe.', '#cfe8ff'); }
  else if (DEV.flug){ DEV.flug = false; DEV.hoch = 0; DEV.h = 0; const p = devFrei(player.pos.x, player.pos.z); player.pos.set(p.x, terrH(p.x, p.z), p.z); player.inv = Math.max(player.inv, 2); sfx('thud'); } devLeiste();
}
const devBar = document.createElement('div'); devBar.id = 'devBar'; devBar.style.cssText = 'position:fixed;left:50%;top:132px;transform:translateX(-50%);display:none;gap:6px;z-index:6;padding:6px;border-radius:12px;background:rgba(24,32,30,.82)'; document.body.appendChild(devBar);
function devLeiste(){ const an = devAn() && (DEV.flug || (DEV.tempo || 1) > 1); devBar.style.display = an ? 'flex' : 'none'; if (!an) return; const b = (a, n) => `<button class="btn small" data-fl="${a}" style="min-width:48px;min-height:44px">${n}</button>`; devBar.innerHTML = (DEV.flug ? b('hoch', 'Höher') + b('tief', 'Tiefer') : b('flug', 'Fliegen')) + b('tempo', `Tempo ×${DEV.tempo || 1}`) + (DEV.flug ? b('land', 'Landen') : b('aus', 'Aus')); }
devBar.addEventListener('pointerdown', e => { const b = e.target.closest('[data-fl]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const a = b.dataset.fl, S = [1, 3, 8, 15]; if (a === 'hoch') DEV.hoch = Math.min(70, DEV.hoch + 8); if (a === 'tief') DEV.hoch = Math.max(2, DEV.hoch - 8); if (a === 'tempo') DEV.tempo = S[(S.indexOf(DEV.tempo || 1) + 1) % 4]; if (a === 'aus') DEV.tempo = 1; if (a === 'flug') return devFlug(true); if (a === 'land') return devFlug(false); sfx('click'); devLeiste(); });
addEventListener('keydown', e => { if (!devFliegt() || overlay || !/^Page(Up|Down)$/.test(e.code)) return; e.preventDefault(); DEV.hoch = Math.max(2, Math.min(70, DEV.hoch + (e.code === 'PageUp' ? 4 : -4))); });
// ---------- Geschichte: an den Anfang einer Aufgabe springen, mit allem, was man bis dahin hätte
function devAkt(n, s){
  devSichern(); const L = lab(), A = G.akt = {n, schritt:s, wahl:null}, ab = (N, S) => n > N || n === N && s >= S; G.film = G.film || {}; if (G.tut < 99) G.tut = 99;
  // Was erst später kommt, zurücknehmen, sonst gilt die Aufgabe sofort als erledigt
  if (!ab(1, 4)){ delete L.done.linderung; delete G.items.linderung; L.slots = L.slots.filter(q => q.med !== 'linderung'); } if (!ab(2, 4)){ delete L.done.weckmittel; delete G.items.weckmittel; L.slots = L.slots.filter(q => q.med !== 'weckmittel'); } if (!ab(2, 2)) G.lager = {}; if (n === 2 && s === 0) delete G.film.schlafzone;
  const gib = (k, z = 1) => { if (have(k) < z) addItem(k, z - have(k), true); };
  if (ab(1, 1)) G.done.gruenau_0_0 = G.done.gruenau_0_0 || 1; if (ab(1, 2)) A.mira = 1; if (ab(1, 4)){ L.done.linderung = true; if (n === 1) gib('linderung', 1); } if (ab(2, 0)){ A.gerd = A.buch = 1; gib('notizbuch'); }
  if (n === 2 && s === 1) for (const k in LAGER_NEED) gib(k, LAGER_NEED[k]);
  if (ab(2, 2)) G.lager = Object.assign({Lunavelle:1}, G.lager); if (ab(2, 3)) L.lvl = Math.max(2, L.lvl); if (ab(2, 4)){ A.m2 = A.nele = 1; L.done.weckmittel = true; if (n === 2) gib('weckmittel'); } if (ab(3, 0)) A.wach = 1;
  if (!ab(4, 0)){ delete L.done.schutzmittel; delete G.items.schutzmittel; L.slots = L.slots.filter(q => q.med !== 'schutzmittel'); if (G.schutz) G.schutz = {}; } if (ab(3, 2)) A.teile = {0:1, 1:1, 2:1}; if (ab(3, 3)) (G.depth = G.depth || {}).turm = Math.max(G.depth.turm || 0, TURM.tief + 1); else if (G.depth) delete G.depth.turm; if (n === 3 && s === 4) L.lvl = Math.max(3, L.lvl);
  if (n > 3) A.wahl = 'gruenau'; if (ab(4, 0)){ L.done.schutzmittel = true; G.schutz = Object.assign({gruenau:1}, G.schutz); } if (ab(4, 2)) A.foto = 1; else delete A.foto; if (ab(4, 3)){ L.lvl = 5; if (n === 4 && !L.done.heilmittel) gib('bluete'); } if (n < 5){ delete G.geheilt; if (!ab(4, 4)){ delete L.done.heilmittel; delete G.items.heilmittel; L.slots = L.slots.filter(q => q.med !== 'heilmittel'); } } if (!ab(4, 3)) delete G.items.bluete; if (n === 4 && s === 4){ L.done.heilmittel = true; delete G.items.bluete; gib('heilmittel'); } if (ab(4, 3)) (G.depth = G.depth || {}).schiff = Math.max(G.depth.schiff || 0, SCHIFF.tief + 1); else if (G.depth) delete G.depth.schiff;
  if (n === 1 && s === 0) delete G.done.gruenau_0_0;
  aktStart(); aktT = 0; tutT = 0; updateMarks(); saveGame(false);
}
// Auslöser je Film: bringt dich dorthin, wo er im Spiel von selbst startet
const DEV_FILM = {
  ankunft:() => devHin(TOWNS[0].x, TOWNS[0].z + 6, 'Morgenrot'),
  schlafhalle:() => { devAkt(1, 1); G.akt.mira = 1; devHalle(); },
  atemzug:() => { devAkt(1, 3); lab().done.linderung = true; if (have('linderung') < 2) addItem('linderung', 2, true); G.film.schlafhalle = 1; devHalle(); },
  schlafzone:() => devHin(LUNA.x, LUNA.z, 'Lunavelle'),
  erwachen:() => { devAkt(2, 4); G.film.schlafhalle = 1; devHalle(); },
};
Object.assign(DEV_FILM, {
  funker:() => { devAkt(3, 0); const e = aktNpc('seewinkel', 'emil'); devHin(e.x, e.z + 2, 'Funker Emil'); },
  funkspruch:() => { devAkt(3, 3); if (!devHin(TURM.x, TURM.z + 5)) return; enterDungeon(TURM, TURM.tief); for (const e of [...enemies]) e.remove(); dun.bossDead = true; player.pos.set(dun.stairs.x, 0, dun.stairs.z + 1.6); message('Schließe das Antennenkabel an, dann startet der Film.', '#cfe8ff'); },
});
DEV_FILM.somniden = () => { devAkt(1, 2); const K = lab().known; for (const k of ['schleimgel', 'wurzel', 'kraut']) K[k] = 1; };   // drei Proben sind untersucht, der Film startet nach dem Schließen
Object.assign(DEV_FILM, {morgen:() => { devAkt(4, 4); G.film.schlafhalle = 1; devHalle(); }});
function devHalle(){ if (!devHin(HALLE.x, HALLE.z + 2)) return; enterBuilding(HALLE); player.pos.set(0, 0, -1.4); player.face.set(0, 0, -1); message('Setz dich zu Jona, dann startet der Film.', '#cfe8ff'); }

function openDev(){
  if (!started || CUT.on) return; const T = DEV.tab, tab = (k, n) => `<button class="tab ${T === k ? 'on' : ''}" data-dtab="${k}">${n}</button>`, b = (a, n, x = '') => `<button class="btn small" data-dev="${a}" ${x}>${n}</button>`, reihe = h => `<div class="menu row" style="flex-wrap:wrap;gap:8px;margin:8px 0;justify-content:flex-start">${h}</div>`; let h = '';
  if (T === 'level') h = `<p>Level <b style="font-size:26px">${G.level}</b> <span class="dim">· ${G.pts || 0} freie Statuspunkte · ${maxHp()} Leben</span></p>${reihe(b('lv-10', '−10') + b('lv-1', '−1') + b('lv+1', '+1') + b('lv+10', '+10') + [1, 5, 10, 15, 20, 30, 50, 100].map(n => b('lv=' + n, 'Level ' + n)).join(''))}<p class="dim">Beim Senken gehen erst freie, dann verteilte Statuspunkte weg.</p>${reihe(b('gold', '+1000 Gold') + b('heil', 'Leben voll') + b('gott', `Unverwundbar: ${DEV.gott ? 'an' : 'aus'}`) + b('lab', 'Labor sofort fertig') + b('labup', `Labor-Stufe +1 (jetzt ${lab().lvl})`, lab().lvl >= 5 ? 'disabled' : '') + b('mat', 'Proben für alle Mittel') + b('zeit', isNight() ? 'Es wird Tag' : 'Es wird Nacht'))}`;
  if (T === 'karte') h = `<p>Tippe auf der großen Karte auf eine Stelle, dann auf „Hierher springen“.</p>${reihe(b('map', 'Karte öffnen') + (aktPunkt() ? b('ziel', 'Zum Ziel der Geschichte') : ''))}<p class="dim">Fliegen und Tempo: Oben im Bild erscheint eine Leiste mit Höher, Tiefer, Tempo und Landen.</p>${reihe(b('flug', DEV.flug ? 'Landen' : 'Fliegen') + [1, 3, 8, 15].map(n => b('tempo' + n, `Tempo ×${n}`, (DEV.tempo || 1) === n ? 'style="outline:2px solid #ffd84a"' : '')).join(''))}<p class="dim">Dörfer und Städte</p>${reihe(TOWNS.map((t, i) => b('t' + i, t.name)).join(''))}<p class="dim">Alte Städte</p>${reihe(OLDC.map((c, i) => b('o' + i, c.name)).join(''))}<p class="dim">Unter der Erde (Eingang)</p>${reihe(TIEFEN.map((c, i) => b('c' + i, `${c.name} (Lv ${c.lvl})`)).join(''))}`;
  if (T === 'film') h = `<p><b>Abspielen</b> zeigt den Film sofort. <b>Zum Auslöser</b> bringt dich dorthin, wo er im Spiel startet, und setzt ihn auf „noch nicht gesehen“.</p>${FILME.map(f => `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 0;border-top:1px solid rgba(135,151,123,.35)"><span style="flex:1;min-width:210px"><b>${f.n}</b> <span class="dim">${filmSeen(f.id) ? '· gesehen' : ''}</span><br><small class="dim">Startet: ${f.wann || f.d}</small></span>${b('p:' + f.id, 'Abspielen')}${DEV_FILM[f.id] ? b('a:' + f.id, 'Zum Auslöser') : ''}</div>`).join('')}`;
  if (T === 'story') h = `<p>Springe an den Anfang einer Aufgabe. Was du bis dahin brauchst, bekommst du dazu.</p>${Object.keys(AKT_N).map(n => `<p class="dim">${AKT_TITEL[n]}</p>${reihe(AKT_N[n].map((a, s) => b(`s${n}.${s}`, `${s + 1}. ${a}`, G.akt && G.akt.n === +n && G.akt.schritt === s ? 'style="outline:2px solid #ffd84a"' : '')).join(''))}`).join('')}`;
  const alt = devAlt(); craftEl.dataset.mode = 'dev'; openOverlay('craft');
  craftEl.innerHTML = `<button class="btn x" data-dev="zu" aria-label="Schließen">✕</button><h2>Entwickler</h2><div class="tabs">${tab('level', 'Level')}${tab('karte', 'Karte')}${tab('film', 'Filme')}${tab('story', 'Geschichte')}</div>${h}${G.dev && alt ? `<hr><p class="dim">Du spielst gerade auf einem Teststand. Dein echter Stand (Level ${alt.G.level}, ${alt.G.gold} Gold) ist gesichert.</p>${reihe(b('zurueck', DEV.arm ? 'Wirklich zurück? Teststand geht verloren' : 'Echten Spielstand zurückholen'))}` : ''}`; DEV.arm = false;
}
craftEl.addEventListener('click', e => {
  const t = e.target.closest('[data-dtab]'), k = e.target.closest('[data-dev]'); if (!t && !k) return; e.stopPropagation(); if (t){ DEV.tab = t.dataset.dtab; sfx('click'); craftEl.scrollTop = 0; return openDev(); }
  const a = k.dataset.dev, m = a.slice(1), num = +m; if (a === 'zu') return closeOverlay(); if (a === 'zurueck'){ if (DEV.arm2 && Date.now() - DEV.arm2 < 5000) return devZurueck(); DEV.arm2 = Date.now(); DEV.arm = true; return openDev(); }
  if (a === 'map') return openOverlay('map'); if (a === 'ziel'){ const z = aktPunkt(); return z && devHin(z.x, z.z + 2, 'Ziel der Geschichte'); }
  if (a === 'flug'){ devFlug(!DEV.flug); return closeOverlay(); } if (/^tempo/.test(a)){ DEV.tempo = +a.slice(5); devLeiste(); sfx('click'); return openDev(); }
  if (/^t\d/.test(a)) return devHin(TOWNS[num].x, TOWNS[num].z + 8, TOWNS[num].name); if (/^o\d/.test(a)) return devHin(OLDC[num].x, OLDC[num].z, OLDC[num].name); if (/^c\d/.test(a)) return devHin(TIEFEN[num].x, TIEFEN[num].z + 6, TIEFEN[num].name);
  if (/^p:/.test(a)){ const id = a.slice(2), F = FILME.find(f => f.id === id), alt = filmSeen(id); if (mode !== 'over' && !F.innen) return message('Diesen Film kannst du nur draußen ansehen.', '#ffd84d'); return playFilm(id, () => { if (!alt && G.film) delete G.film[id]; }); }
  if (/^a:/.test(a)){ const id = a.slice(2); devSichern(); closeOverlay(); DEV_FILM[id](); if (id !== 'somniden') G.film.somniden = 1; delete G.film[id]; filmRuhe = 0; saveGame(false); return; }
  if (/^s\d/.test(a)){ const [n, s] = m.split('.').map(Number); devAkt(n, s); closeOverlay(); sys(`Geschichte: ${AKT_TITEL[n]}, Aufgabe ${s + 1}`); return; }
  if (/^lv/.test(a)){ const v = +a.slice(3); devLevel(a[2] === '+' ? G.level + v : a[2] === '-' ? G.level - v : v); return openDev(); }
  devSichern();
  if (a === 'gold') G.gold += 1000; if (a === 'heil'){ player.hp = maxHp(); player.st = maxSt(); } if (a === 'gott') DEV.gott = !DEV.gott; if (a === 'lab'){ for (const s of lab().slots) s.end = 1; } if (a === 'labup') lab().lvl = Math.min(5, lab().lvl + 1);
  if (a === 'mat'){ const da = {}; for (const w of Object.keys(WIRK)){ const l = Object.keys(ITEMS).map(k => [k, sampleProps(k)]).filter(q => q[1] && q[1][w] && !ITEMS[q[0]].med && !ITEMS[q[0]].use).sort((x, y) => y[1][w] - x[1][w])[0]; if (l) da[l[0]] = 1; } for (const k in da){ addItem(k, 10, true); lab().known[k] = lab().known[k] || 1; } message('Je 10 Proben: ' + Object.keys(da).map(k => ITEMS[k].n).join(', '), '#d8ffd0'); }
  if (a === 'zeit') G.clock = isNight() ? DAYLEN*0.15 : DAYLEN + 20;
  sfx('click'); saveGame(false); openDev();
});
$('mDev').onclick = () => { closeOverlay(); openDev(); };
