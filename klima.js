// ============================================================ Müdigkeit in den Schlafzonen und Geräusche der Orte
// Müdigkeit: Das rote Gen schützt vor dem Schlaf ohne Erwachen, nicht vor jeder Müdigkeit. Wo der Staub dicht liegt, muss der Körper dagegen ankämpfen. Nie Ohnmacht, nie Schaden
const MUEDE_VOLL = 420, MUEDE_WEG = 75, MUEDE_LAGER = 25;   // Sekunden bis voll (mitten in der Stadt), bis erholt draußen, bis erholt am eigenen Lager
let muedeZu = 0, muedeBlinzelT = 6, muedeStufe = 0, muedeDicht = 0;
const muedeWert = () => G && G.muede || 0, muedeKraft = () => csm(cseg(muedeWert(), 45, 100));   // 0 = nichts zu merken, 1 = kaum noch wach
const muedeTempo = () => player.mounted ? 1 : 1 - 0.28*csm(cseg(muedeWert(), 60, 100));
const muedeSchutz = () => !!(G.lab && G.lab.done && G.lab.done.schutzmittel);
const muedeLid = document.createElement('div'), muedeBar = document.createElement('div'); let muedeLidA = -1;
muedeLid.id = 'lid'; muedeLid.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;opacity:0;background:linear-gradient(#000 0,rgba(0,0,0,.92) 26%,transparent 52%) top/100% 100% no-repeat,linear-gradient(transparent 48%,rgba(0,0,0,.92) 74%,#000 100%) bottom/100% 100% no-repeat;'; $('game').after(muedeLid);
muedeBar.className = 'bar'; muedeBar.id = 'mub'; muedeBar.style.display = 'none'; muedeBar.innerHTML = '<i></i><b></b>'; $('stb').after(muedeBar);
function muedeAus(){ if (G) G.muede = 0; muedeStufe = 0; }
function muedeTick(dt){
  if (!G || !started) return; let m = muedeWert(); const P = player.pos, rz = mode === 'over' && !devFliegt() ? redZone(P.x, P.z) : 0, lager = mode === 'over' && LAGER.some(l => lagerDa(l) && Math.hypot(l.x - P.x, l.z - P.z) < 14); muedeDicht = cseg(rz, 0.08, 0.5);
  if (player.dead) m = 0; else if (lager) m -= dt*100/MUEDE_LAGER; else if (muedeDicht > 0) m += dt*100/MUEDE_VOLL*muedeDicht*(muedeSchutz() ? 0.5 : 1); else m -= dt*100/MUEDE_WEG;
  G.muede = m = Math.max(0, Math.min(100, m));
  if (m > 6 && muedeDicht > 0 && !G.muedeText){ G.muedeText = 1; sys('Hier liegt der Blütenstaub so dicht, dass sogar du müde wirst. Dein Gen lässt dich nie für immer einschlafen. Draußen oder an deinem Lager wirst du wieder wach.'); }
  const st = m >= 99.5 ? 3 : m >= 70 ? 2 : m >= 45 ? 1 : 0; if (st > muedeStufe && muedeDicht > 0) message(['', 'Deine Augen werden schwer.', 'Du gähnst. Raus aus dem Staub oder ans Lager!', 'Du hältst dich nur noch mit Mühe wach.'][st], '#d8c8ec'); if (st > muedeStufe || m < [0, 35, 60, 90][muedeStufe]) muedeStufe = st;
  // Schwere Lider: langsames Blinzeln, im Kampf nie
  const k = muedeKraft(); muedeBlinzelT -= dt; if (k > 0.05 && muedeBlinzelT <= 0){ muedeBlinzelT = 11 - k*6 + Math.random()*2; if (!lagerGefahr()) muedeZu = 1.1; } muedeZu = Math.max(0, muedeZu - dt);
  const a = Math.round((k*0.16 + Math.sin(Math.min(1, muedeZu/1.1)*Math.PI)*(0.35 + k*0.4))*50)/50; if (a !== muedeLidA){ muedeLidA = a; muedeLid.style.opacity = a; }
  const an = m >= 1; if ((muedeBar.style.display === 'none') === an) { muedeBar.style.display = an ? '' : 'none'; $('hud').classList.toggle('mued', an); } if (an){ muedeBar.firstElementChild.style.width = Math.round(m) + '%'; hudText(muedeBar.lastElementChild, `Müdigkeit ${Math.floor(m)} %`); }
}

// ---------- Geräusche der Orte: ein Rauschen durch vier Filter, dazu einzelne Klänge. Alles erzeugt, hängt am Regler „Effekte“
let UMG = null, umgT = 0, umgN = 0, umgArt = '';
function umgBau(){
  if (UMG || !AC || !sfxBus) return UMG; const n = AC.sampleRate*7, B = AC.createBuffer(1, n, AC.sampleRate), d = B.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random()*2 - 1; const w = Math.floor(AC.sampleRate*0.4); for (let i = 0; i < w; i++) d[i] = d[i]*Math.sqrt(i/w) + (d[n - w + i])*Math.sqrt(1 - i/w); 
  const bus = AC.createGain(); bus.gain.value = 2.6; bus.connect(sfxBus); const src = AC.createBufferSource(); src.buffer = B; src.loop = true; src.loopEnd = 6.6; const spur = (typ, f, q) => { const F = AC.createBiquadFilter(), g = AC.createGain(); F.type = typ; F.frequency.value = f; F.Q.value = q; g.gain.value = 0; src.connect(F); F.connect(g); g.connect(bus); return {F, g}; };
  UMG = {bus, wind:spur('bandpass', 320, 0.8), laub:spur('highpass', 3200, 0.3), wasser:spur('bandpass', 850, 0.5), tief:spur('lowpass', 110, 0.6)}; src.start();
  // Echo der Höhlen: alle Geräusche laufen zusätzlich durch eine Schleife, draußen ist sie zu
  const e = AC.createGain(), D = AC.createDelay(0.6), L = AC.createBiquadFilter(), fb = AC.createGain(), aus = AC.createGain(); e.gain.value = 0; D.delayTime.value = 0.21; L.type = 'lowpass'; L.frequency.value = 1500; fb.gain.value = 0.42; aus.gain.value = 0.5; sfxBus.connect(e); e.connect(D); D.connect(L); L.connect(fb); fb.connect(D); L.connect(aus); aus.connect(master); UMG.echo = e; return UMG;
}
const umgTon = (typ, a, b, len, v, w = 0) => tone(typ, a, b, len, v, w, UMG.bus);
function umgRausch(len, v, typ, a, b, w = 0, q = 1, an = 0.3){ const t = AC.currentTime + w, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = typ; f.Q.value = q; f.frequency.setValueAtTime(a, t); f.frequency.linearRampToValueAtTime(b, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + len*an); g.gain.linearRampToValueAtTime(0.0001, t + len); s.connect(f); f.connect(g); g.connect(UMG.bus); s.start(t, Math.random()*0.6); s.stop(t + len + 0.05); }
const UMG_KLANG = {
  vogel(){ const f = 2300 + Math.random()*1900, n = 2 + Math.floor(Math.random()*4), v = 0.012 + Math.random()*0.014; for (let i = 0; i < n; i++) umgTon('sine', f*(1 + Math.random()*0.12), f*(0.78 + Math.random()*0.5), 0.07 + Math.random()*0.07, v, i*(0.11 + Math.random()*0.05)); },
  grille(){ const f = 4100 + Math.random()*500; for (let i = 0; i < 7; i++) umgTon('triangle', f, f*0.985, 0.032, 0.006, i*0.058); },
  eule(){ for (const [w, l] of [[0, 0.32], [0.62, 0.16], [0.84, 0.5]]) umgTon('sine', 395, 340, l, 0.026, w); },
  ast(){ const n = 7 + Math.floor(Math.random()*6), f = 170 + Math.random()*140; for (let i = 0; i < n; i++) umgRausch(0.03, 0.05 + Math.random()*0.04, 'bandpass', f + i*14, f + i*18, i*(0.045 + Math.random()*0.035), 9); },
  tropfen(){ const f = 850 + Math.random()*900; umgTon('sine', f, f*1.55, 0.07, 0.05); if (Math.random() < 0.35) umgTon('sine', f*0.8, f*1.2, 0.06, 0.03, 0.19); },
  metall(){ const f = 62 + Math.random()*40; umgTon('sawtooth', f, f*0.82, 1.5, 0.012); umgTon('sine', f*3.02, f*2.6, 1.7, 0.014, 0.05); umgRausch(1.2, 0.02, 'bandpass', 500, 260, 0, 12); },
  stein(){ for (let i = 0; i < 5; i++) umgRausch(0.04, 0.05*(1 - i*0.15), 'bandpass', 900 - i*90, 600, i*(0.07 + Math.random()*0.07), 4, 0.1); },
  hammer(){ for (let i = 0; i < 3; i++){ umgTon('triangle', 1250, 1180, 0.22, 0.01, i*0.62); umgTon('sine', 2870, 2800, 0.16, 0.006, i*0.62); } },
  boee(){ umgRausch(3.6, 0.05, 'bandpass', 300, 620, 0, 2.2, 0.5); },
  feuer(){ for (let i = 0; i < 3; i++) umgRausch(0.02 + Math.random()*0.02, 0.035 + Math.random()*0.03, 'highpass', 1300 + Math.random()*1500, 1000, Math.random()*0.7, 1, 0.1); },
  atem(){ const f = 420 + Math.random()*260, v = 0.022 + Math.random()*0.014; umgRausch(1.5, v, 'bandpass', f, f*1.35, 0, 1.4, 0.6); umgRausch(1.9, v*0.8, 'bandpass', f*1.1, f*0.7, 1.75, 1.4, 0.3); },
};
// Ort → Pegel der vier Spuren und Klänge [Name, Abstand von, bis in Sekunden]
const UMG_ORT = {
  aus:[0, 0, 0, 0, []], wiese:[0.035, 0.006, 0, 0, [['vogel', 2.5, 7]]], wiesen:[0.03, 0.003, 0, 0, [['grille', 0.9, 2.6]]], wald:[0.04, 0.016, 0, 0, [['ast', 6, 15], ['vogel', 3, 8]]], waldn:[0.035, 0.01, 0, 0.02, [['ast', 6, 14], ['eule', 12, 28], ['grille', 2, 5]]],
  berg:[0.11, 0.004, 0, 0.03, [['boee', 5, 11]]], wasser:[0.02, 0.004, 0.05, 0, [['vogel', 5, 12]]], dorf:[0.02, 0.004, 0, 0, [['vogel', 3, 8], ['hammer', 14, 32]]], dorfn:[0.02, 0.002, 0, 0, [['grille', 1.5, 4]]],
  stadt:[0.055, 0.003, 0, 0.11, [['metall', 8, 19], ['stein', 7, 17], ['boee', 6, 14]]], lager:[0.03, 0.002, 0, 0.05, [['feuer', 0.25, 0.7]]],
  ubahn:[0.012, 0, 0, 0.2, [['tropfen', 1.4, 5], ['metall', 11, 25]]], bunker:[0.008, 0, 0, 0.17, [['tropfen', 3, 8], ['stein', 8, 18]]], labor:[0.012, 0.001, 0, 0.13, [['tropfen', 2, 6], ['stein', 12, 24]]], turm:[0.12, 0.003, 0, 0.05, [['boee', 4, 9], ['metall', 9, 20]]], schiff:[0.02, 0, 0.03, 0.17, [['metall', 6, 14], ['tropfen', 3, 8]]],
  schlaf:[0.006, 0, 0, 0.02, [['atem', 1.1, 2.2], ['feuer', 1.5, 4]]], haus:[0.006, 0, 0, 0.01, [['feuer', 0.4, 1.6]]],
};
function umgOrt(){
  if (!started || CUT.on || overlay === 'look' || !G) return 'aus'; if (mode === 'dun') return dun.cave.schiff ? 'schiff' : dun.cave.hoch ? 'turm' : UMG_ORT[dun.cave.art] ? dun.cave.art : 'bunker'; if (mode === 'int') return inside.kind === 'schlaf' ? 'schlaf' : 'haus'; if (mode !== 'over') return 'aus';
  const {x, z} = player.pos, n = isNight(); if (LAGER.some(l => lagerDa(l) && Math.hypot(l.x - x, l.z - z) < 9)) return 'lager'; if (redZone(x, z) > 0.06) return 'stadt'; if (TOWNS.some(t => Math.hypot(t.x - x, t.z - z) < t.r + 6)) return n ? 'dorfn' : 'dorf'; if (inLake(x, z, 14) || inRiver(x, z, 12)) return 'wasser'; const b = biomeAt(x, z); return b === 'hoch' || b === 'mount' ? 'berg' : b === 'forest' || b === 'titan' ? n ? 'waldn' : 'wald' : n ? 'wiesen' : 'wiese';
}
const umgNaechst = [];
function umgTick(dt){
  if (!AC || AC.state !== 'running' || !sfxBus) return; umgT -= dt; if (umgT <= 0){ umgT = 0.4; const a = umgOrt(); if (a === 'aus' && !UMG) return; umgBau(); if (a !== umgArt){ umgArt = a; umgNaechst.length = 0; UMG.echo.gain.setTargetAtTime(mode === 'dun' && a !== 'turm' ? 0.34 : 0, AC.currentTime, 0.4); } umgN += 0.4; const O = UMG_ORT[a], T = AC.currentTime, w = 0.72 + 0.28*Math.sin(umgN*0.37) + 0.16*Math.sin(umgN*0.91);
    UMG.wind.g.gain.setTargetAtTime(O[0]*w, T, 0.9); UMG.wind.F.frequency.setTargetAtTime(230 + 190*w, T, 1.2); UMG.laub.g.gain.setTargetAtTime(O[1]*w*w, T, 0.8); UMG.wasser.g.gain.setTargetAtTime(O[2]*(0.9 + 0.1*Math.sin(umgN*2.3)), T, 0.8); UMG.tief.g.gain.setTargetAtTime(O[3], T, 1.4); }
  if (!UMG || settings.sfx === false) return; UMG_ORT[umgArt || 'aus'][4].forEach(([k, a, b], i) => { if (umgNaechst[i] === undefined) umgNaechst[i] = Math.random()*b*0.7; if ((umgNaechst[i] -= dt) > 0) return; umgNaechst[i] = a + Math.random()*(b - a); UMG_KLANG[k](); });
}
