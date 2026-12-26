// ============================================================ Klang (alles mit Web Audio erzeugt)
let OUT = null, bat = 0, batStep = 0, batNext = 0, batOn = false, AC = null, master = null, sfxBus = null, musBus = null, noiseBuf = null, musicMode = null, musicTimer = null;
function audioInit(){
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = AC.createGain(); master.gain.value = 0.9; master.connect(AC.destination);
  const comp = AC.createDynamicsCompressor(); comp.connect(master);
  sfxBus = AC.createGain(); sfxBus.gain.value = settings.sfx === false ? 0 : 0.75; sfxBus.connect(comp);
  musBus = AC.createGain(); musBus.gain.value = settings.music === false ? 0 : 0.62; musBus.duck = AC.createGain(); musBus.connect(musBus.duck); musBus.duck.connect(master); musBus.jout = master;   // Musik am Kompressor vorbei: sie ist fertig gemischt
  // Hall für die Musik
  const conv = AC.createConvolver(), len = AC.sampleRate*2.4, ir = AC.createBuffer(2, len, AC.sampleRate);
  for (let c=0;c<2;c++){ const d = ir.getChannelData(c); for (let i=0;i<len;i++) d[i] = (Math.random()*2-1)*Math.pow(1-i/len, 2.6); }
  conv.buffer = ir; const wet = AC.createGain(); wet.gain.value = 0.5; conv.connect(wet); wet.connect(comp); musBus.reverb = conv;
  // zwei Musik-Spuren, die ineinander überblenden: normale Musik und Kampfmusik
  for (const k of ['normBus','batBus']){ const b = AC.createGain(); b.gain.value = k === 'normBus' ? 1 : 0; b.connect(musBus); const r = AC.createGain(); r.gain.value = k === 'normBus' ? 1 : 0; r.connect(conv); b.rev = r; window[k] = b; }
  OUT = normBus;
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const nd = noiseBuf.getChannelData(0); for (let i=0;i<nd.length;i++) nd[i] = Math.random()*2-1;
}
const musVol = () => settings.music === false ? 0 : 0.62*(settings.mv ?? 1), sfxVol = () => settings.sfx === false ? 0 : 0.75*(settings.sv ?? 1);
function setVolumes(){ if (!AC) return; sfxBus.gain.value = sfxVol(); musBus.gain.cancelScheduledValues(AC.currentTime); musBus.gain.value = musVol(); }
function tone(type, f0, f1, dur, vol, when=0, bus){
  const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20,f1), t+dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+0.008); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  o.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t+dur+0.05); return o;
}
function noise(dur, vol, fType, f0, f1, when=0, q=1){
  const t = AC.currentTime + when, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = fType; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t+dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+0.01); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t, Math.random()*0.5); s.stop(t+dur+0.05);
}
function bell(freq, when, vol, dur=1.2){ tone('sine', freq, 0, dur, vol, when); tone('sine', freq*2.76, 0, dur*0.5, vol*0.35, when); tone('triangle', freq*5.4, 0, dur*0.2, vol*0.12, when); }
const lastSfx = {};
const labTropfen = (w, v) => { const f = 260 + Math.random()*420; tone('sine', f, f*(1.7 + Math.random()*0.6), 0.06 + Math.random()*0.03, v, w); };   // eine Blase platzt: kurzer Ton, der nach oben rutscht
function sfx(name){
  if (!AC || settings.sfx === false) return;
  const now = AC.currentTime; if (lastSfx[name] && now - lastSfx[name] < 0.04) return; lastSfx[name] = now;
  switch (name){
    case 'chop': tone('square', 160, 90, 0.07, 0.18); noise(0.1, 0.45, 'bandpass', 1400, 500, 0, 2); break;
    case 'pick': tone('triangle', 1800, 900, 0.06, 0.2); bell(2400, 0, 0.08, 0.25); noise(0.06, 0.35, 'highpass', 3500, 0); break;
    case 'treefall': noise(0.9, 0.3, 'lowpass', 1800, 200, 0, 1); tone('sine', 80, 40, 0.5, 0.5, 0.75); noise(0.4, 0.4, 'lowpass', 500, 100, 0.75); break;
    case 'rockbreak': tone('sine', 110, 50, 0.35, 0.5); noise(0.45, 0.45, 'lowpass', 2200, 200); break;
    case 'horse': for (const w of [0, 0.12, 0.3, 0.42]) noise(0.05, 0.12, 'lowpass', 700, 300, w); break;
    case 'swing': noise(0.16, 0.35, 'bandpass', 2400, 700, 0, 1.2); break;
    case 'hit': tone('triangle', 180, 60, 0.12, 0.5); noise(0.07, 0.4, 'highpass', 3000, 0, 0); break;
    // Treffer: Waffe (tr_), Stoff des Gegners (st_), Wucht. Leicht wechselnde Tonhöhe, damit es nicht wie ein Automat klingt
    case 'tr_klinge': { const f = 0.9 + Math.random()*0.2; noise(0.07, 0.42, 'bandpass', 4200*f, 1500, 0, 1.1); tone('triangle', 210*f, 70, 0.1, 0.4); break; }
    case 'tr_stich': { const f = 0.9 + Math.random()*0.2; noise(0.045, 0.4, 'highpass', 3600*f, 0); tone('triangle', 290*f, 110, 0.07, 0.36); break; }
    case 'tr_axt': { const f = 0.9 + Math.random()*0.2; tone('sine', 150*f, 48, 0.17, 0.6); noise(0.09, 0.45, 'bandpass', 1500*f, 500, 0, 1.3); break; }
    case 'tr_pfeil': { const f = 0.9 + Math.random()*0.2; tone('triangle', 420*f, 150, 0.05, 0.4); noise(0.035, 0.4, 'bandpass', 2300*f, 900, 0, 1.6); tone('sine', 95*f, 78, 0.12, 0.16, 0.02); break; }
    case 'tr_magie': { const f = 0.9 + Math.random()*0.2; tone('sine', 880*f, 260, 0.16, 0.2); noise(0.12, 0.24, 'bandpass', 2600*f, 600, 0, 2); break; }
    case 'tr_wucht': tone('sine', 105, 34, 0.24, 0.75); noise(0.1, 0.3, 'lowpass', 700, 140); break;
    case 'st_fell': noise(0.09, 0.7, 'lowpass', 850, 240, 0.005); break;
    case 'st_blatt': noise(0.05, 0.5, 'bandpass', 1700, 900, 0.004, 1.6); noise(0.12, 0.12, 'highpass', 4200, 0, 0.03); break;
    case 'st_stein': tone('square', 330, 210, 0.035, 0.09); noise(0.09, 0.85, 'bandpass', 2900, 1100, 0, 2.2); noise(0.14, 0.12, 'lowpass', 1700, 400, 0.06); break;
    case 'st_panzer': bell(1750 + Math.random()*350, 0, 0.09, 0.22); noise(0.04, 0.3, 'highpass', 4600, 0); break;
    case 'st_knochen': noise(0.03, 0.95, 'bandpass', 1900, 1300, 0, 3); noise(0.03, 0.6, 'bandpass', 1400, 900, 0.045, 3); break;
    case 'st_schleim': tone('sine', 340, 120, 0.11, 0.26, 0.005); noise(0.09, 0.22, 'lowpass', 1300, 260, 0.01, 1.5); break;
    case 'st_licht': bell(1900 + Math.random()*500, 0, 0.05, 0.4); break;
    case 'ehit': noise(0.12, 0.3, 'lowpass', 900, 200); break;
    case 'hurt': tone('sawtooth', 220, 90, 0.22, 0.25); noise(0.15, 0.3, 'lowpass', 1200, 300); break;
    case 'kill': tone('square', 520, 120, 0.25, 0.12); noise(0.25, 0.2, 'bandpass', 800, 200, 0.02, 2); break;
    case 'dodge': noise(0.22, 0.25, 'bandpass', 600, 2400, 0, 0.8); break;
    case 'perfect': bell(1320, 0, 0.15, 0.5); bell(1760, 0.06, 0.12, 0.5); break;
    case 'step': noise(0.05, 0.05, 'lowpass', 500, 200); break;
    case 'slam': tone('sine', 90, 35, 0.5, 0.7); noise(0.4, 0.35, 'lowpass', 600, 80); break;
    case 'thud': tone('sine', 120, 50, 0.3, 0.5); break;
    case 'charge': noise(0.5, 0.25, 'bandpass', 300, 1200, 0, 1); tone('sawtooth', 110, 160, 0.4, 0.08); break;
    case 'beam': tone('sawtooth', 880, 220, 0.35, 0.12); tone('sine', 1760, 440, 0.35, 0.08); break;
    case 'eshot': tone('square', 600, 300, 0.15, 0.08); break;
    case 'bow': tone('triangle', 300, 900, 0.08, 0.2); noise(0.12, 0.2, 'highpass', 4000, 0); break;
    case 'magic': tone('sine', 660, 1320, 0.25, 0.2); tone('sine', 990, 1980, 0.25, 0.1, 0.03); break;
    case 'level': [523,659,784,1047].forEach((f,i) => bell(f, i*0.09, 0.18, 0.9)); break;
    case 'sys': bell(1046, 0, 0.1, 0.6); bell(1568, 0.07, 0.08, 0.7); break;
    case 'quest': [392,523,659,784,1047].forEach((f,i) => bell(f, i*0.07, 0.15, 1.0)); break;
    case 'pickup': tone('sine', 880, 1320, 0.09, 0.12); break;
    case 'coin': bell(1975, 0, 0.12, 0.35); bell(2637, 0.05, 0.1, 0.35); break;
    case 'anvil': for (const w of [0, 0.22, 0.44]){ tone('square', 1100, 0, 0.08, 0.06, w); bell(880, w, 0.22, 0.9); bell(1340, w, 0.1, 0.7); noise(0.05, 0.3, 'highpass', 5000, 0, w); } break;
    case 'brew': for (let i=0;i<6;i++) tone('sine', 300+Math.random()*500, 900, 0.08, 0.08, i*0.07); break;
    case 'drink': noise(0.05, 0.2, 'highpass', 2600, 1800, 0, 1); for (let i=0;i<4;i++){ const w = 0.1 + i*0.19; tone('sine', 190 + i*14, 95, 0.09, 0.3, w); tone('sine', 420 + i*30, 250, 0.05, 0.08, w + 0.05); noise(0.05, 0.12, 'lowpass', 900, 300, w); } noise(0.28, 0.07, 'bandpass', 900, 1500, 0.95, 0.8); break;   // Schlucke, dann Ausatmen
    // Labor
    case 'labflasche': bell(1500 + Math.random()*500, 0, 0.05, 0.25); labTropfen(0.07, 0.16); break;                                      // Probe fällt ins Glas
    case 'labkristall': for (let i=0;i<4;i++) bell(2100 + Math.random()*1600, i*0.045, 0.045, 0.3); labTropfen(0.16, 0.1); break;          // Kristall, Licht: feines Klirren
    case 'labhart': noise(0.05, 0.3, 'bandpass', 1500, 700, 0, 2); noise(0.05, 0.22, 'bandpass', 1200, 600, 0.09, 2); labTropfen(0.17, 0.14); break;   // Knochen, Panzer: Mörser
    case 'labweich': noise(0.14, 0.2, 'lowpass', 1100, 300, 0, 0.7); labTropfen(0.1, 0.12); break;                                          // Fell, Pflanzen: dumpf und weich
    case 'labgut': bell(880, 0.12, 0.09, 0.5); bell(1320, 0.2, 0.08, 0.6); break;
    case 'labvoll': [659, 880, 1109, 1319].forEach((f, i) => bell(f, 0.1 + i*0.08, 0.09, 0.8)); for (let i=0;i<8;i++) labTropfen(0.1 + i*0.06, 0.05); break;
    case 'labfalsch': tone('triangle', 210, 150, 0.16, 0.16, 0.08); tone('triangle', 160, 110, 0.2, 0.14, 0.24); break;
    case 'lableer': noise(0.5, 0.16, 'bandpass', 1500, 500, 0, 1.2); for (let i=0;i<5;i++) labTropfen(0.08 + i*0.08, 0.08); break;          // ausgießen
    case 'labstart': noise(0.35, 0.14, 'highpass', 1800, 4200, 0, 0.6); tone('sine', 90, 120, 0.7, 0.14, 0.15); for (let i=0;i<16;i++) labTropfen(0.3 + i*0.09 + Math.random()*0.05, 0.05 + i*0.004); break;   // Flamme an, es beginnt zu kochen
    case 'labblub': for (let i=0, n = 2 + Math.floor(Math.random()*4);i<n;i++) labTropfen(Math.random()*0.8, 0.035 + Math.random()*0.03); break;
    case 'labscan': noise(0.09, 0.12, 'highpass', 3200, 2400, 0, 1); bell(1760, 0.1, 0.05, 0.3); for (let i=0;i<4;i++) noise(0.05, 0.08, 'bandpass', 3000, 2200, 0.25 + i*0.11, 3); break;   // Glasplatte, dann Bleistift
    case 'labwissen': bell(988, 0, 0.09, 0.5); bell(1480, 0.1, 0.08, 0.7); break;
    case 'labfertig': tone('sine', 260, 780, 0.06, 0.34); noise(0.05, 0.3, 'bandpass', 900, 1800, 0, 2); [784, 988, 1175, 1568].forEach((f, i) => bell(f, 0.16 + i*0.08, 0.1, 1)); for (let i=0;i<6;i++) labTropfen(0.2 + i*0.09, 0.05); break;   // Korken, dann hell
    case 'labfehl': noise(0.7, 0.24, 'highpass', 5200, 1400, 0, 0.6); tone('sine', 150, 60, 0.4, 0.3, 0.05); break;                         // Zischen, verpufft
    case 'labbau': for (const w of [0, 0.2, 0.42]){ noise(0.05, 0.35, 'bandpass', 900, 500, w, 2); tone('triangle', 210, 120, 0.06, 0.25, w); } break;
    case 'equip': noise(0.08, 0.25, 'bandpass', 2000, 1000, 0, 2); tone('triangle', 400, 300, 0.1, 0.15, 0.04); break;
    case 'click': tone('sine', 1200, 0, 0.05, 0.08); break;
    case 'talk': tone('triangle', 520, 0, 0.08, 0.1); tone('triangle', 660, 0, 0.08, 0.08, 0.07); break;
    case 'death': tone('sawtooth', 300, 60, 1.2, 0.2); bell(220, 0.2, 0.15, 1.5); break;
    case 'stairs': tone('sine', 200, 80, 0.8, 0.3); noise(0.8, 0.2, 'lowpass', 400, 100); break;
  }
}
// ============================================================ Musik: der Somnis-Soundtrack (Dateien in music/), je nach Ort, Tageszeit und Gegner
// L = genaue Schleifenlänge in Sekunden (die MP3 haben vorn und hinten ein winziges Stück Stille, das übersprungen wird)
const TRACKS = {
  wiese:{f:'01-morgenwiese', L:145.454535}, wasser:{f:'02-stilles-wasser', L:165.517234}, abend:{f:'03-abendlicht', L:154.838707}, auftakt:{f:'04-kampf-uebergang', L:82.806893, from:52, to:76.4, next:'kampf'}, kampf:{f:'05-kampf-einfach', L:83.478254}, titel:{f:'06-titel-somnis', L:160},
  stadt:{f:'07-stadt-und-dorf', L:91.428571}, tiefe:{f:'08-dungeon', L:142.222222}, elite:{f:'09-kampf-elite', L:76.8}, boss:{f:'10-kampf-boss', L:106.666667},
  sieg:{f:'11-jingle-sieg', L:14.6, one:true}, level:{f:'12-jingle-level-up', L:5, one:true}, seele:{f:'13-jingle-seele', L:11.857143, one:true}, ende:{f:'14-game-over', L:26, one:true} };
const NOTE = n => 440*Math.pow(2, (n-69)/12);
let theme = null, combatLvl = 0, pendingTheme = null, musicHold = false, musicHoldMode = null;
function env(g, t, a, peak, d){ g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t+a); g.gain.exponentialRampToValueAtTime(0.0001, t+a+d); }
const trackBuf = new Map(), trackUse = new Map(); let curTrack = null, curNode = null, duckT = 0, fightT = 0, fightKind = '', waterT = 0, wantT = 0, wantKey = '';
// Laden erst, wenn ein Stück gebraucht wird; höchstens drei lange Stücke bleiben im Speicher
async function loadTrack(k){ if (trackBuf.has(k)) return trackBuf.get(k); const T = TRACKS[k], p = (async () => { try { const r = await fetch('music/' + T.f + '.mp3'); if (!r.ok) throw 0; const raw = await r.arrayBuffer(); const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, dec = T.one ? AC : new OC(2, 1, 32000); return await new Promise((ok, no) => { const q = dec.decodeAudioData(raw, ok, no); if (q && q.then) q.then(ok, no); }); } catch (e){ trackBuf.delete(k); return null; } })(); trackBuf.set(k, p);
  p.then(() => { trackUse.set(k, performance.now()); const long = [...trackBuf.keys()].filter(q => !TRACKS[q].one && q !== k && q !== curTrack).sort((a, b) => (trackUse.get(a) || 0) - (trackUse.get(b) || 0)); while (long.length > 2) trackBuf.delete(long.shift()); }); return p; }
function stopNode(n, fade){ if (!n) return; const now = AC.currentTime; n.dead = true; clearTimeout(n.timer); n.g.gain.cancelScheduledValues(now); n.g.gain.setValueAtTime(Math.max(0.0001, n.g.gain.value), now); n.g.gain.exponentialRampToValueAtTime(0.0001, now + fade); for (const s of n.src) try { s.stop(now + fade + 0.05); } catch (e){} }
async function playTrack(k, fade = 2.2){ if (!AC || curTrack === k) return; curTrack = k; const T = TRACKS[k], buf = await loadTrack(k); if (curTrack !== k) return; if (!buf){ curTrack = null; wantT = performance.now() + 15000; return; } trackUse.set(k, performance.now());
  const old = curNode, now = AC.currentTime, n = curNode = {g:AC.createGain(), src:[], k}; n.g.connect(musBus); n.g.gain.setValueAtTime(0.0001, now); n.g.gain.exponentialRampToValueAtTime(1, now + fade); stopNode(old, fade);
  const pad = Math.min(0.0251, Math.max(0, buf.duration - T.L)), end = T.to || T.L; let at = now + 0.05, off = T.from || 0;
  const queue = () => { if (n.dead) return; const s = AC.createBufferSource(); s.buffer = buf; s.connect(n.g); s.start(at, pad + off, end - off); n.src.push(s); if (n.src.length > 3) n.src.shift(); at += end - off; off = T.from || 0; if (T.next){ loadTrack(T.next); n.timer = setTimeout(() => { if (!n.dead && curTrack === k) playTrack(T.next, 1.6); }, Math.max(0, (at - AC.currentTime - 1.7)*1000)); } else n.timer = setTimeout(queue, Math.max(200, (at - AC.currentTime - 8)*1000)); };
  queue(); }
// Kurze Stücke (Sieg, Level-Up, Seele, Game Over): die laufende Musik tritt kurz zurück
async function jingle(k, wait = 0){ if (!AC || settings.music === false) return; const b = await loadTrack(k); if (!b) return; const T = TRACKS[k], t = AC.currentTime + wait, s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = 1.15; s.buffer = b; s.connect(g); g.connect(jingBus()); s.start(t); duckT = Math.max(duckT, performance.now() + (wait + Math.min(T.L, T.L*0.8))*1000); }
let jb = null; const jingBus = () => { if (!jb){ jb = AC.createGain(); jb.connect(musBus.jout); } jb.gain.value = musVol(); return jb; };
// Welches Stück passt gerade?
function pickTrack(){ const m = musicMode; if (m === 'title') return 'titel'; if (player.dead) return curTrack && !['kampf', 'elite', 'boss', 'auftakt'].includes(curTrack) ? curTrack : 'abend';
  const now = performance.now(); if (m === 'over' || m === 'dun'){ let kind = ''; for (const e of enemies) if (!e.dead && ['chase', 'windup', 'cast', 'dash', 'leap', 'spin', 'recover', 'stunned'].includes(e.state) && Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z) < 24){ if (e.boss){ kind = 'boss'; break; } if (e.tier >= 2 || e.lvl >= G.level + 5) kind = 'elite'; else if (!kind) kind = 'kampf'; }
    if (kind){ fightT = now + 5500; if (kind === 'boss' || !fightKind || (kind === 'elite' && fightKind === 'kampf')) fightKind = kind; } else if (now > fightT) fightKind = '';   // erst nach 5,5 s Ruhe zurück zur Ortsmusik
    if (fightKind) return fightKind !== 'kampf' ? fightKind : curTrack === 'kampf' || curTrack === 'auftakt' ? curTrack : 'auftakt'; }
  else fightKind = '';
  if (m === 'dun') return 'tiefe'; if (m === 'town' || m === 'tavern') return 'stadt';
  if (mode === 'over'){ const {x, z} = player.pos; if (typeof redZone === 'function' && redZone(x, z) > 0.1) return 'tiefe'; if (inLake(x, z, 26) || inRiver(x, z, 22)) waterT = now + 9000; if (now < waterT) return 'wasser'; }
  const h = hourOf(G.clock); return h >= 17.5 || h < 5.5 ? 'abend' : 'wiese'; }
function musicTick(){ if (!AC || !musicMode) return; if (jb) jb.gain.value = musVol(); const duck = performance.now() < duckT ? 0.22 : 1; if (musBus.duck) musBus.duck.gain.setTargetAtTime(duck, AC.currentTime, 0.35);
  if (musicHold || settings.music === false || AC.state !== 'running') return; const k = pickTrack(), now = performance.now(), hot = ['auftakt', 'kampf', 'elite', 'boss'].includes(k); if (k !== wantKey){ wantKey = k; wantT = now + (hot || !curTrack ? 0 : 1200); } if (k !== curTrack && now >= wantT) playTrack(k, hot ? 1.1 : 3); }
function playMusic(m){ if (!AC) return; if (musicHold){ musicHoldMode = m; return; } musicMode = m; theme = m; if (!musicTimer) musicTimer = setInterval(musicTick, 200); musicTick(); }
