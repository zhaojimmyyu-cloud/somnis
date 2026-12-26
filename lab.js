// ============================================================ Labor: Proben untersuchen, Experimente mit Wartezeit, Forscher, Weg zum Heilmittel
// Die Uhren laufen in echter Zeit weiter, auch wenn das Spiel geschlossen ist (wie bei Clash of Clans).
const WIRK = {wach:['Wach', '#e8c56e'], klar:['Klar', '#78b4e0'], stark:['Stark', '#d85a6e'], schutz:['Schutz', '#8ac07a']};
const WIRK_GRP = {alch:'klar', licht:'wach', essen:'stark', knochen:'stark', panzer:'schutz', leder:'schutz', faser:'schutz', kristall:'klar', tinte:'wach', kat:'wach'};
const WIRK_OVR = {glimmgelee:{wach:2}, sonnenkern:{wach:3, klar:1}, lichtknospe:{wach:1, klar:1}, lichtblase:{wach:2, klar:1}, sporen:{klar:1, wach:1}, pilzbaby:{klar:2, wach:1}, kraut:{klar:1}, wolle:{klar:2}, brecherhorn:{stark:2}, panzerbrocken:{schutz:2}, stachel:{stark:2}, schleimgel:{schutz:1, klar:1}};
const SECOND = ['wach', 'klar', 'stark', 'schutz'];
function sampleProps(k){   // Wirkstoffe einer Probe (oder null, wenn keine Probe)
  const it = ITEMS[k]; if (!it) return null;
  if (WIRK_OVR[k]) return WIRK_OVR[k]; if (!it.grp || it.wert) return null; const w = WIRK_GRP[it.grp]; if (!w) return null;
  const t = it.t || 1, r = it.rar || 1, o = {[w]:t + (r - 1)};
  if (r >= 2){ let h = 0; for (const ch of k) h = (h*31 + ch.charCodeAt(0)) >>> 0; const s = SECOND[h % 4]; if (s !== w) o[s] = Math.ceil(t/2); }
  return o;
}
const MEDS = [   // Weg zum Heilmittel
  {id:'linderung', n:'Linderung', d:'Beruhigt Schläfer – verkauft sich gut in jedem Dorf.', need:{wach:3, klar:2, stark:2}, gold:80, lvl:1, dur:600, p:60},
  {id:'weckmittel', n:'Weckmittel', d:'Weckt einen Schläfer. Er wird zu deinem Forscher.', need:{wach:8, klar:5, stark:4}, gold:250, lvl:2, dur:3600, p:400},
  {id:'schutzmittel', n:'Schutzmittel', d:'Schützt ein Dorf vor der Krankheit – dort werden wieder Kinder geboren. Du selbst wirst in den alten Städten nur noch halb so schnell müde.', need:{schutz:10, klar:6, wach:5}, gold:800, lvl:3, dur:2*3600, p:1500},
  {id:'heilmittel', n:'Heilmittel', d:'Heilt die Schlafkrankheit.', need:{wach:14, klar:12, stark:10, schutz:12}, gold:3000, lvl:5, dur:2*3600, p:5000},
];
for (const m of MEDS) ITEMS[m.id] = {n:m.n, d:m.d, c:['#b8d8a8', '#e8c56e', '#8ac07a', '#f4e08a'][MEDS.indexOf(m)], p:m.p, grp:'ausr', med:true};
if (typeof ITEM_ICON !== 'undefined') for (const m of MEDS) ITEM_ICON[m.id] = 'potion';
const LAB_UP = [null, null,   // Kosten für Ausbau auf Stufe 2..5. Kurz genug, dass die Geschichte nicht wartet
  {gold:300, items:{'@knochen1':3}, dur:5*60}, {gold:600, items:{'@panzer2':4, '@licht1':3}, dur:10*60},
  {gold:1500, items:{'@kristall3':4, '@alch3':6}, dur:15*60}, {gold:4000, items:{'@kristall4':4, '@panzer4':4}, dur:20*60}];
const RS_NAMES = ['Mira', 'Bruno', 'Lio', 'Tessa', 'Jaro', 'Nora', 'Oskar', 'Wenke', 'Ilja', 'Runa', 'Fiete', 'Alma'];
const RS_SKILL = {analyse:['Analyse', 'untersucht schneller'], brauen:['Brauen', 'höhere Erfolgschance'], garten:['Garten', 'zieht Pflanzenproben']};
const RS_COL = ['#e8b86a', '#b88ae0', '#8ac07a', '#78b4e0', '#e8707a', '#f4e08a'];
function lab(){
  const L = G.lab = G.lab || {};
  if (!L.lvl){ Object.assign(L, {lvl:1, slots:[], known:{}, done:{}, fails:{}, sparks:3, sleepers:3, gardenT:Date.now(),
    staff:[{name:'Mira', skill:'analyse', st:2, job:'labor', col:0}]}); }
  L.slots = L.slots || []; L.known = L.known || {}; L.done = L.done || {}; L.fails = L.fails || {}; L.staff = L.staff || [];
  return L;
}
const labSlots = () => { const l = lab().lvl; return 1 + (l >= 2) + (l >= 3) + (l >= 5); };
const labCap = () => lab().lvl*2;
const staffAt = job => lab().staff.filter(s => s.job === job);
const starsOf = (job, skill) => staffAt(job).filter(s => s.skill === skill).reduce((a, s) => a + s.st, 0);
function expTimeFactor(){ return Math.max(0.4, 1 - 0.15*staffAt('labor').length)*(1 - buchBonus()); }
function scanTime(k){ return Math.round(60*((ITEMS[k] && ITEMS[k].t) || 1)*Math.max(0.3, 1 - 0.15*starsOf('labor', 'analyse'))*(1 - buchBonus())); }
// Der erste Versuch je Mittel gelingt immer und dauert höchstens 5, 15, 30 oder 60 Minuten, damit die Geschichte weitergeht. Danach gelten die normalen Regeln
const MED_ERST = {linderung:300, weckmittel:900, schutzmittel:1800, heilmittel:1800};
function medChance(m){ return lab().done[m.id] ? Math.min(99, 95 + starsOf('labor', 'brauen')) : 100; }
function medTime(m){ return Math.round((lab().done[m.id] ? m.dur*0.5 : Math.min(m.dur, MED_ERST[m.id]))*expTimeFactor()); }
const fmtT = s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s/3600), m = Math.floor(s % 3600/60), x = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}` : `${m}:${String(x).padStart(2, '0')}`; };
const fmtDur = s => s >= 3600 ? `${+(s/3600).toFixed(1)} Std` : `${Math.max(1, Math.round(s/60))} Min`;
const nowS = () => Date.now()/1000;
function upgrading(){ return lab().slots.find(s => s.kind === 'up'); }
// ---------- Auswahl für ein neues Experiment
let labPick = {}, labTarget = null, labTimer = null, labNote = null, labInfo = null;
const labTon = k => ({kristall:'labkristall', licht:'labkristall', knochen:'labhart', panzer:'labhart', alch:'labflasche', tinte:'labflasche', essen:'labflasche'})[ITEMS[k].grp] || 'labweich';
// Rückmeldung beim Einfüllen: Hilft diese Probe dem gewählten Mittel?
function labFuell(k){
  const M = MEDS.find(m => m.id === labTarget), vor = pickSum(), p = sampleProps(k) || {}, w = n => `${WIRK[n][0]} ${p[n]}`; labPick[k] = (labPick[k] || 0) + 1; const nach = pickSum(), gut = Object.keys(p).filter(n => M.need[n] && vor[n] < M.need[n]), fertig = Object.entries(M.need).every(([n, z]) => nach[n] >= z), war = Object.entries(M.need).every(([n, z]) => vor[n] >= z), voll = gut.filter(n => nach[n] >= M.need[n]); sfx(labTon(k));
  if (fertig && !war){ labNote = {gut:2, t:`Die Mischung für ${M.n} stimmt. Du kannst starten.`}; sfx('labvoll'); }
  else if (gut.length){ labNote = {gut:1, t:`Richtige Probe: ${ITEMS[k].n} bringt ${gut.map(w).join(' und ')}.${voll.length ? ` ${voll.map(n => WIRK[n][0]).join(' und ')} ist jetzt voll.` : ''}`}; if (voll.length) sfx('labgut'); }
  else { const da = Object.keys(p).filter(n => M.need[n]); labNote = {gut:0, t:da.length ? `${ITEMS[k].n} bringt nur ${da.map(n => WIRK[n][0]).join(' und ')}. Davon hast du schon genug.` : `${ITEMS[k].n} hilft hier nicht. ${M.n} braucht ${Object.keys(M.need).map(n => WIRK[n][0]).join(', ')}.`}; sfx('labfalsch'); }
}
// Erklärungen zum Antippen
const labQuelle = (k, max = 6) => { const s = new Set(), L = somQuelle(k).filter(q => !s.has(q.m) && s.add(q.m)).slice(0, max); return `<div class="l-quell">${L.map(q => `<div class="l-q">${mobImg(q.m)}<div><b>${esc(MON[q.m].n)}</b><div>${esc(ITEMS[q.item].n)} <span class="dim">(${q.oft})</span></div><div class="dim">${somOrt(q.m)}, ab Lv ${MON[q.m].lv[0]}</div></div></div>`).join('')}</div>`; };
function labErklaer(){
  const L = lab(), i = labInfo; if (!i) return ''; let t = '', h = '';
  if (i === 'funken'){ t = 'Funken'; h = 'Ein Funke überspringt bis zu <b>30 Minuten</b> Wartezeit. Tippe dafür bei einem laufenden Experiment auf „sofort“. Du hast mit 3 Funken angefangen. Jeder besiegte <b>Wächter</b> (die großen Gegner unter der Erde) gibt dir einen weiteren.'; }
  if (i === 'proben'){ t = 'Proben'; h = 'So viele Dinge in deinem Rucksack kann das Labor verwenden: Pflanzen, Kristalle und alles, was <b>Somniden</b> fallen lassen. Sie leben seit 80 Jahren im Staub und schlafen nicht ein. In ihrem Gewebe steckt, was dagegen hilft. Eine neue Probe musst du erst <b>untersuchen</b>. Dabei wird nichts verbraucht, und danach kennst du ihre Wirkstoffe.'; }
  if (i === 'schlaefer'){ t = 'Schläfer in Morgenrot'; h = `So viele Menschen kannst du hier noch als Helfer aufwecken. Sie liegen in der <b>Schlafhalle</b> neben Jona. Dafür brauchst du je ein <b>Weckmittel</b>. Wer aufwacht, wird dein <b>Forscher</b>.`; }
  if (i === 'forscher'){ t = 'Forscher'; h = `Forscher arbeiten von selbst, auch wenn das Spiel geschlossen ist. Du gibst ihnen nur einen Ort: Im <b>Labor</b> geht jede Wartezeit 15 % schneller. Im <b>Garten</b> ziehen sie Pflanzenproben, die von selbst in deinen Rucksack kommen. Du hast ${L.staff.length} von höchstens ${labCap()} (mehr mit jeder Labor-Stufe). Mira aus Morgenrot hilft dir von Anfang an. Weitere bekommst du, wenn du Schläfer weckst.`; }
  if (i === 'bau'){ const u = LAB_UP[L.lvl + 1]; if (!u) return ''; t = `Material für Stufe ${L.lvl + 1}`; h = Object.entries(u.items).map(([k, n]) => `<div><b>${n} × ${needName(k)}</b> (du hast ${have(k)}). Der Stern ist die Stufe des Materials, „+“ heißt: höhere gehen auch.</div>${labQuelle(k)}`).join(''); }
  if (i[0] === 'w' && i[1] === ':'){ const w = i.slice(2), hab = Object.keys(G.items).filter(k => G.items[k] > 0 && L.known[k] && (sampleProps(k) || {})[w]); t = WIRK[w][0]; const alle = Object.keys(ITEMS).filter(k => (sampleProps(k) || {})[w] && !ITEMS[k].med && somQuelle(k).length), M = [...new Set(alle.flatMap(k => somQuelle(k).filter(q => q.i < 2).map(q => q.m)))].sort((a, b) => MON[a].lv[0] - MON[b].lv[0]).slice(0, 6);
    h = `${{wach:'<b>Wach</b> hält das Bewusstsein oben. Das steckt vor allem in Dingen, die leuchten.', klar:'<b>Klar</b> vertreibt den Nebel im Kopf. Das steckt vor allem in Kräutern, Pilzen und Kristallen.', stark:'<b>Stark</b> bringt Muskeln und Herz in Gang. Das steckt vor allem in Fleisch, Knochen und Horn.', schutz:'<b>Schutz</b> hält neuen Staub ab. Das steckt vor allem in Fell, Leder, Panzern und Fasern.'}[w]}${hab.length ? ` Du hast dabei: <b>${hab.map(k => esc(ITEMS[k].n)).join(', ')}</b>.` : ''}<div style="margin-top:6px">Diese Somniden tragen es in sich:</div><div class="l-quell">${M.map(m => { const it = ['drop', 'drop2'].map(d => MON[m][d]).find(k => (sampleProps(k) || {})[w]); return `<div class="l-q">${mobImg(m)}<div><b>${esc(MON[m].n)}</b><div>${esc(ITEMS[it].n)}</div><div class="dim">${somOrt(m)}, ab Lv ${MON[m].lv[0]}</div></div></div>`; }).join('')}</div>`; }
  return `<div class="l-info"><button class="btn small" data-info="" aria-label="Erklärung schließen" style="float:right">✕</button><b class="l-it">${t}</b><div>${h}</div></div>`;
}
function pickSum(){ const o = {wach:0, klar:0, stark:0, schutz:0}; for (const [k, n] of Object.entries(labPick)){ const p = sampleProps(k) || {}; for (const w in p) o[w] += p[w]*n; } return o; }
function nextMed(){ const L = lab(); return MEDS.find(m => !L.done[m.id]); }
function medsAvail(){ const L = lab(); return MEDS.filter(m => L.done[m.id] || m === nextMed()); }
function labFinish(s){
  const L = lab();
  if (s.kind === 'scan'){ L.known[s.item] = true; sfx('labwissen'); sys(`Labor: ${ITEMS[s.item].n} untersucht – ${Object.entries(sampleProps(s.item) || {}).map(([w, n]) => WIRK[w][0] + ' ' + n).join(', ')}.`); }
  if (s.kind === 'up'){ L.lvl = s.to; sys(`Labor auf Stufe ${s.to} ausgebaut!`); sfx('level'); }
  if (s.kind === 'exp'){ const m = MEDS.find(x => x.id === s.med);
    if (s.ok){ sfx('labfertig'); const zwei = m.id === 'linderung' && !L.done.linderung; addItem(m.id, zwei ? 2 : 1, true); if (zwei) sys('Es reicht für zwei Dosen Linderung.'); if (!L.done[m.id]){ L.done[m.id] = true; sys(`Durchbruch! Du hast ${m.n} erforscht.`); sfx('level'); } else sys(`Labor: ${m.n} hergestellt.`); }
    else { sfx('labfehl'); L.fails[m.id] = (L.fails[m.id] || 0) + 1; sys(`Labor: Der Versuch für ${m.n} ist gescheitert.`, '#ffb08a'); } }
}
const gartenTakt = () => 3600/Math.max(0.01, starsOf('garten', 'garten') + staffAt('garten').filter(s => s.skill !== 'garten').length*0.5);   // Sekunden je Pflanze
let labTickT = 0;
function labTick(dt){
  labTickT -= dt; if (labTickT > 0 || !G) return; labTickT = 1;
  const L = lab(), t = nowS(); let changed = false;
  for (let i=L.slots.length-1;i>=0;i--){ const s = L.slots[i]; if (t >= s.end){ L.slots.splice(i, 1); labFinish(s); changed = true; } }
  // Garten: Forscher im Garten ziehen Pflanzenproben (eine pro Stunde und Stern)
  const gs = starsOf('garten', 'garten') + staffAt('garten').filter(s => s.skill !== 'garten').length*0.5;
  if (gs > 0){ const per = 3600/gs; while (Date.now() - L.gardenT >= per*1000){ L.gardenT += per*1000; const k = ['kraut', 'lichtknospe', 'moosbueschel', 'sporen'][Math.floor(Math.random()*4)]; if (ITEMS[k]){ addItem(k, 1, false); changed = true; } } }
  else L.gardenT = Date.now();
  if (changed){ if (typeof saveGame === 'function') try { saveGame(false); } catch (e){} if (overlay === 'craft' && craftEl.dataset.mode === 'lab') openLab(); }
}
// ---------- Fenster
function openLab(){
  const keepScroll = overlay === 'craft' && craftEl.dataset.mode === 'lab' ? craftEl.scrollTop : 0;
  const L = lab(), t = nowS(), free = labSlots() - L.slots.filter(s => s.kind !== 'up').length, up = upgrading();
  const samples = Object.keys(G.items).filter(k => G.items[k] > 0 && sampleProps(k)).sort((a, b) => (ITEMS[a].t || 1) - (ITEMS[b].t || 1));
  const known = samples.filter(k => L.known[k]), unknown = samples.filter(k => !L.known[k]);
  for (const k in labPick) if (!L.known[k] || (G.items[k] || 0) < labPick[k]) delete labPick[k];
  const avail = medsAvail(); if (!labTarget || !avail.find(m => m.id === labTarget)) labTarget = (avail.find(m => !L.done[m.id]) || avail[0] || MEDS[0]).id;
  const M = MEDS.find(m => m.id === labTarget), sum = pickSum(), meets = Object.entries(M.need).every(([w, n]) => sum[w] >= n), lvlOk = L.lvl >= M.lvl;
  const chip = (w, n) => `<span class="l-e ${w}">${sym('wirk_' + w)}${WIRK[w][0]} ${n}</span>`;
  const props = k => L.known[k] ? Object.entries(sampleProps(k)).map(([w, n]) => chip(w, n)).join('') : '<span class="l-e unk">neu</span>';
  const slotCard = s => { const tot = s.end - s.start, left = s.end - t, pct = Math.min(100, 100*(1 - left/tot)), cost = Math.ceil(left/1800);
    const title = s.kind === 'scan' ? `Probe untersuchen · ${ITEMS[s.item].n}` : s.kind === 'up' ? `Ausbau auf Stufe ${s.to}` : `${MEDS.find(m => m.id === s.med).n}${L.done[s.med] ? ' herstellen' : ' · Versuch'}`;
    return `<div class="l-slot"><div class="t"><span>${title}</span><span class="l-time" data-end="${s.end}">${fmtT(left)}</span></div><div class="l-bar"><i data-bar="${s.start},${s.end}" style="width:${pct}%"></i></div>
      ${s.kind === 'exp' ? `<div class="s">Erfolgschance <b>${s.ch} %</b></div>` : ''}<div class="s" style="text-align:right"><button class="btn small" data-rush="${s.id}" ${L.sparks < cost ? 'disabled' : ''}>✨ ${cost} Funken: sofort</button></div></div>`; };
  const locked = []; for (let i = labSlots(); i < 4; i++) locked.push(`<div class="l-slot lock">🔒 ${['', '', 'Zweiter', 'Dritter', 'Vierter'][i + 1]} Platz ab Labor-Stufe ${[1, 2, 3, 5][i]}</div>`);
  const nextUp = LAB_UP[L.lvl + 1];
  const upBox = up ? `<div class="l-up">🔨 Ausbau auf <b>Stufe ${up.to}</b> läuft …</div>` : nextUp ? `<div class="l-up">🔨 Ausbau auf <b>Stufe ${L.lvl + 1}</b>: ${['', '', 'zweiter Experiment-Platz, Weckmittel', 'dritter Platz, Schutzmittel', 'mehr Forscher, stärkere Proben', 'vierter Platz, Heilmittel'][L.lvl + 1]} · Kosten <b>${nextUp.gold} Gold · ${Object.entries(nextUp.items).map(([k, n]) => `${n} ${needName(k)}`).join(' · ')}</b> · Dauer <b>${fmtDur(nextUp.dur)}</b><button class="btn small" data-info="bau">Wo finde ich das?</button><button class="btn small" style="margin-left:0" data-up ${G.gold >= nextUp.gold && canPay(nextUp.items) ? '' : 'disabled'}>Ausbauen</button></div>` : `<div class="l-up">Das Labor ist voll ausgebaut.</div>`;
  const person = (s, i) => `<div class="l-person"><div class="l-av" style="background:${RS_COL[s.col % RS_COL.length]}">${s.name[0]}</div><div><div class="n">${esc(s.name)}</div><div class="r">${RS_SKILL[s.skill][0]} ${'★'.repeat(s.st)} · ${RS_SKILL[s.skill][1]}</div></div><div class="l-jobs">${[['labor', 'Labor'], ['garten', 'Garten'], ['frei', 'Pause']].map(([j, n]) => `<button class="l-job${s.job === j ? ' on' : ''}" data-job="${i},${j}">${n}</button>`).join('')}</div><div class="l-tut">${s.job === 'labor' ? `Alle Experimente 15 % schneller${s.skill === 'analyse' ? `, Untersuchen noch einmal ${s.st*15} %` : s.skill === 'brauen' ? `, +${s.st} % Erfolg` : ''}.` : s.job === 'garten' ? `Zieht Pflanzenproben. Nächste in <span data-end="${L.gardenT/1000 + gartenTakt()}">${fmtT(L.gardenT/1000 + gartenTakt() - t)}</span>.` : 'Macht gerade nichts. Gib eine Aufgabe.'}</div></div>`;
  const braucht = k => L.known[k] && Object.keys(sampleProps(k)).some(w => M.need[w] && sum[w] < M.need[w]);
  const pick = Object.entries(labPick).map(([k, n]) => `<div class="l-pk"><div class="l-ic">${itemIcon(k)}</div><div><div class="l-nm">${esc(ITEMS[k].n)} ×${n}</div><div class="l-eff">${Object.entries(sampleProps(k)).map(([w, v]) => chip(w, v*n)).join('')}</div></div><button class="btn small" data-unpick="${k}">−</button></div>`).join('') || '<div class="dim">Tippe unten auf Proben, um sie hinzuzufügen.</div>';
  const needRows = Object.entries(M.need).map(([w, n]) => `<button class="l-e ${w}" data-info="w:${w}" title="Was ist das und wo finde ich es?">${sym('wirk_' + w)}${WIRK[w][0]} ?</button><div class="l-nb"><i style="width:${Math.min(100, 100*sum[w]/n)}%;background:${WIRK[w][1]}"></i></div><span class="${sum[w] >= n ? 'l-ok' : 'l-no'}">${sum[w]} / ${n}</span>`).join('');
  const missing = Object.entries(M.need).filter(([w, n]) => sum[w] < n).map(([w]) => WIRK[w][0]);
  const why = M.id === 'heilmittel' && !L.done.heilmittel && !have('bluete') ? 'Eine Zutat fehlt. Dr. Brandt hat sie nie gefunden.' : !lvlOk ? `Braucht Labor-Stufe ${M.lvl}.` : free <= 0 ? 'Alle Plätze sind belegt.' : missing.length ? `Fehlt noch: ${missing.join(', ')}. Tippe oben auf das Wort, dann siehst du, wo du es findest.` : G.gold < M.gold ? 'Zu wenig Gold.' : '';
  const path = MEDS.map((m, i) => `${i ? '<span class="l-arr">→</span>' : ''}<div class="l-step ${L.done[m.id] ? 'done' : m === nextMed() ? 'cur' : 'off'}"><span class="l-dot">${L.done[m.id] ? '✓' : i + 1}</span><div><b>${m.n}</b><div class="d">${L.done[m.id] ? 'erforscht' : 'Labor-Stufe ' + m.lvl}</div></div></div>`).join('');
  const wake = (G.items.weckmittel || 0) > 0 && L.sleepers > 0 && L.staff.length < labCap() && !aktBrauchtWeck();
  civDialog(`⚗️ Labor <span class="dim" style="font-size:15px">Stufe ${L.lvl}</span>`, `<div class="lab">
    <div class="l-res"><button class="l-chip" data-info="funken">✨ <b>${L.sparks}</b> ${L.sparks === 1 ? 'Funke' : 'Funken'} <i>?</i></button><button class="l-chip" data-info="proben">🧪 <b>${samples.reduce((a, k) => a + G.items[k], 0)}</b> Proben <i>?</i></button><button class="l-chip" data-info="schlaefer">😴 <b>${L.sleepers}</b> Schläfer in Morgenrot <i>?</i></button></div>${labErklaer()}
    ${upBox}
    <div class="l-cols">
      <div class="l-box"><h4>Laufend · ${L.slots.filter(s => s.kind !== 'up').length} von ${labSlots()} Plätzen</h4>${L.slots.map(slotCard).join('')}${free > 0 ? '<div class="l-slot lock">Freier Platz</div>' : ''}${locked.join('')}</div>
      <div class="l-box"><h4>Neues Experiment</h4>
        ${avail.length > 1 ? `<div class="dim">Welches Mittel?</div><div class="l-tg">${avail.map(m => `<button class="btn small${m.id === labTarget ? ' on' : ''}" data-tg="${m.id}">${m.n}${L.done[m.id] ? ' ✓' : ' (neu)'}</button>`).join('')}</div>` : ''}<div class="l-ziel">${M.n}${L.done[M.id] ? '' : ' <span class="dim">· noch nicht erforscht</span>'}</div>
        <div class="dim">${esc(M.d)}</div><div class="l-schritt"><b>1</b> Proben unten antippen <b>2</b> alle Balken füllen <b>3</b> starten</div>
        <div class="l-pick">${pick}</div>
        <div class="l-need">${needRows}</div>
        <div class="l-cost">Kosten <b>${M.gold} Gold</b> · Dauer <b>${fmtDur(medTime(M))}</b> · Erfolg <b>${medChance(M)} %</b></div>
        ${labNote ? `<div class="l-note ${labNote.gut ? 'gut' : 'nix'}">${labNote.gut ? '✓' : '✗'} ${esc(labNote.t)}</div>` : ''}${why ? `<div class="l-no">${why}</div>` : ''}<div><button class="btn go" data-start ${why ? 'disabled' : ''}>${L.done[M.id] ? M.n + ' herstellen' : M.n + ' erforschen'}</button> <button class="btn small" data-clear>Leeren</button></div>
        <h4>Deine Proben</h4><div class="l-samples">${known.map(k => `<button class="l-smp${braucht(k) ? ' passt' : ''}" data-pick="${k}"><div class="l-ic">${itemIcon(k)}</div><div><div class="l-nm">${esc(ITEMS[k].n)} <span class="dim">×${G.items[k] - (labPick[k] || 0)}</span></div><div class="l-eff">${props(k)}</div></div></button>`).join('') || '<div class="dim">Noch keine untersuchten Proben.</div>'}</div>
        ${unknown.length ? `<h4>Noch nicht untersucht</h4><div class="l-samples">${unknown.map(k => `<div class="l-smp"><div class="l-ic">${itemIcon(k)}</div><div><div class="l-nm">${esc(ITEMS[k].n)}</div><div class="l-eff">${props(k)} <span class="dim">${fmtDur(scanTime(k))}</span></div></div><button class="btn small" data-scan="${k}" ${free > 0 && !L.slots.find(s => s.item === k) ? '' : 'disabled'}>Untersuchen</button></div>`).join('')}</div>` : ''}
      </div>
      <div class="l-box"><h4>Forscher · ${L.staff.length} von ${labCap()} <button class="l-frag" data-info="forscher" aria-label="Was machen Forscher?">?</button></h4>${L.staff.map(person).join('')}
        <div class="l-sleep">😴 <span><b>${L.sleepers} Schläfer</b> liegen in der Halle von Morgenrot. ${aktBrauchtWeck() ? 'Diese Dosis ist für Jona bestimmt.' : 'Ein Weckmittel holt einen zurück. Er wird dein Forscher.'}</span></div>
        ${L.sleepers > 0 ? `<button class="btn${wake ? ' go' : ''}" data-wake ${wake ? '' : 'disabled'}>Schläfer wecken (1 Weckmittel)</button>` : ''}
        </div>
    </div>
    <div class="l-path"><b>Weg zum Heilmittel</b>${path}</div></div>`, {
    '[data-tg]':b => { labTarget = b.dataset.tg; labNote = null; sfx('click'); openLab(); },
    '[data-info]':b => { labInfo = labInfo === b.dataset.info ? null : b.dataset.info || null; sfx('click'); if (labInfo) craftEl.scrollTop = 0; openLab(); },
    '[data-pick]':b => { const k = b.dataset.pick; if ((labPick[k] || 0) < G.items[k]) labFuell(k); else { labNote = {gut:0, t:`Mehr ${ITEMS[k].n} hast du nicht dabei.`}; sfx('labfalsch'); } openLab(); },
    '[data-unpick]':b => { const k = b.dataset.unpick; if (--labPick[k] <= 0) delete labPick[k]; labNote = null; sfx('labflasche'); openLab(); },
    '[data-clear]':() => { if (Object.keys(labPick).length) sfx('lableer'); labPick = {}; labNote = null; openLab(); },
    '[data-scan]':b => { const k = b.dataset.scan, d = scanTime(k), s = nowS(); L.slots.push({id:Date.now(), kind:'scan', item:k, start:s, end:s + d}); sfx('labscan'); openLab(); },
    '[data-start]':() => { if (why) return; const s = nowS(), d = medTime(M), ch = medChance(M); G.gold -= M.gold; takeItems(Object.assign({}, labPick)); if (M.id === 'heilmittel' && !L.done.heilmittel) takeItems({bluete:1});
      L.slots.push({id:Date.now(), kind:'exp', med:M.id, start:s, end:s + d, ch, ok:Math.random()*100 < ch}); labPick = {}; labNote = null; sfx('labstart'); saveGame(false); openLab(); },
    '[data-rush]':b => { const sl = L.slots.find(x => x.id === +b.dataset.rush); if (!sl) return; const c = Math.ceil((sl.end - nowS())/1800); if (L.sparks < c) return; L.sparks -= c; sl.end = nowS(); labTickT = 0; labTick(0); openLab(); },
    '[data-up]':() => { const u = LAB_UP[L.lvl + 1]; if (!u || up || G.gold < u.gold || !canPay(u.items)) return; G.gold -= u.gold; takeItems(Object.assign({}, u.items)); const s = nowS(); L.slots.push({id:Date.now(), kind:'up', to:L.lvl + 1, start:s, end:s + u.dur}); sfx('labbau'); labInfo = null; saveGame(false); openLab(); },
    '[data-job]':b => { const [i, j] = b.dataset.job.split(','), s = L.staff[+i]; if (s.job === j) return; if (j === 'garten' && !staffAt('garten').length) L.gardenT = Date.now(); s.job = j; sfx('equip'); openLab(); },
    '[data-wake]':() => { if (!wake) return; takeItems({weckmittel:1}); L.sleepers--; const used = L.staff.map(s => s.name), name = RS_NAMES.find(n => !used.includes(n)) || 'Ada', sk = Object.keys(RS_SKILL)[Math.floor(Math.random()*3)];
      L.staff.push({name, skill:sk, st:1 + (Math.random() < 0.3), job:'frei', col:L.staff.length}); sys(`${name} ist aufgewacht und hilft dir jetzt (${RS_SKILL[sk][0]}).`); sfx('level'); saveGame(false); openLab(); },
  });
  craftEl.dataset.mode = 'lab'; craftEl.scrollTop = labInfo && labInfo !== openLab.info ? 0 : keepScroll; openLab.info = labInfo; mobStart();
  clearInterval(labTimer); labTimer = setInterval(() => { if (overlay !== 'craft' || craftEl.dataset.mode !== 'lab'){ clearInterval(labTimer); return; } const n = nowS(); if (lab().slots.some(s => s.kind === 'exp') && Math.random() < 0.55) sfx('labblub');
    craftEl.querySelectorAll('[data-end]').forEach(e => e.textContent = fmtT(+e.dataset.end - n));
    craftEl.querySelectorAll('[data-bar]').forEach(e => { const [a, z] = e.dataset.bar.split(',').map(Number); e.style.width = Math.min(100, 100*(n - a)/(z - a)) + '%'; }); }, 1000);
}
// ---------- Knopf und Taste L
$('bLab').onclick = () => { if (overlay === 'craft' && craftEl.dataset.mode === 'lab') closeOverlay(); else if (!CUT.on && mode !== 'start') openLab(); };
addEventListener('keydown', e => { if (e.code !== 'KeyL' || e.repeat || CUT.on || (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) return;
  if (overlay === 'craft' && craftEl.dataset.mode === 'lab') closeOverlay(); else if (!overlay && G) openLab(); });
