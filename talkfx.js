// ============================================================ Sprechblasen-Text wie in „Tierdorf“-Spielen
// Buchstaben ploppen nacheinander auf, dazu eine Fantasie-Plappersprache. Tippen = sofort alles zeigen.
const TW = {timer:null, done:null, last:'', chars:[], i:0, base:420, busy:false};
function twHash(s){ let h = 7; for (const c of s) h = (h*31 + c.charCodeAt(0)) >>> 0; return h; }
function twBlip(ch){
  if (!AC || !sfxBus || settings.sfx === false) return;
  const t = AC.currentTime, vow = 'aeiouäöüy'.includes(ch.toLowerCase());
  const f = TW.base*(vow ? 1.15 : 0.9)*(0.9 + Math.random()*0.25);
  const o = AC.createOscillator(), g = AC.createGain(), bp = AC.createBiquadFilter();
  o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f*(vow ? 1.25 : 0.8), t + 0.06);
  bp.type = 'bandpass'; bp.frequency.value = vow ? 1400 : 900; bp.Q.value = 0.9;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
  o.connect(bp); bp.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.09);
}
function twFinish(){
  if (TW.timer){ clearInterval(TW.timer); TW.timer = null; }
  talkEl.classList.add('twdone'); talkEl.classList.remove('typing');
}
const TW_STEP = 24;   // ms pro Buchstabe
function twAnimate(){
  const who = talkEl.querySelector('.who'), whoTxt = who ? who.textContent : '';
  const targets = [...talkEl.querySelectorAll(':scope > p, :scope > div:not(.still):not(.who):not(.btns):not(.menu)')].filter(el => !el.querySelector('button, input, select, canvas'));
  const txt = targets.map(t => t.textContent).join('|');
  if (!txt.trim() || txt === TW.last){ TW.last = txt; twFinish(); return; }
  TW.t0 = performance.now(); TW.last = txt; TW.base = 260 + (twHash(whoTxt.split('·')[0]) % 360);
  if (TW.timer) clearInterval(TW.timer);
  talkEl.classList.remove('twdone'); talkEl.classList.add('typing');
  let idx = 0; const chars = [];
  for (const el of targets){
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    while (walker.nextNode()){ const n = walker.currentNode, pe = n.parentElement; if (pe.closest('.qbox, button')) continue; const ds = getComputedStyle(pe).display; if (ds.includes('flex') || ds.includes('grid')) continue; nodes.push(n); }
    for (const node of nodes){
      if (idx > 700) break;
      const frag = document.createDocumentFragment();
      for (const part of node.textContent.split(/(\s+)/)){
        if (!part) continue;
        if (/^\s+$/.test(part)){ frag.appendChild(document.createTextNode(part)); idx++; chars.push(' '); continue; }
        const w = document.createElement('span'); w.className = 'tw-w';
        for (const ch of part){ const c = document.createElement('span'); c.className = 'tw-c'; c.textContent = ch; w.appendChild(c); idx++; chars.push(ch); }
        frag.appendChild(w);
      }
      node.parentNode.replaceChild(frag, node);
    }
  }
  const els = talkEl.querySelectorAll('.tw-c'); let shown = 0;
  TW.chars = chars; TW.i = 0;
  clearTimeout(TW.safety); TW.safety = setTimeout(twFinish, chars.length*TW_STEP + 600);   // Sicherheitsnetz: Text wird immer sichtbar
  const t0 = performance.now();
  TW.timer = setInterval(() => {
    const k = Math.floor((performance.now() - t0)/TW_STEP);
    while (TW.i < Math.min(k, chars.length)){ const ch = chars[TW.i++]; if (ch !== ' ' && els[shown]) els[shown++].classList.add('da'); if (TW.i % 2 === 0 && /[\p{L}\p{N}]/u.test(ch)) twBlip(ch); }
    if (TW.i >= chars.length) twFinish();
  }, 30);
}
new MutationObserver(() => { if (overlay === 'talk' || $('talk').style.display !== 'none') twAnimate(); }).observe(talkEl, {childList:true});
// Tippen während des Schreibens: alles sofort zeigen (Knöpfe erst danach anklickbar)
// Auf dem Tablet öffnet schon das Berühren den Dialog; das Loslassen desselben Fingers zählt nicht als Tippen
talkEl.addEventListener('click', e => { if (talkEl.classList.contains('typing')){ if (e.target.closest('[data-film]')) return;   // im Filmarchiv zählt schon der erste Tipp
  e.stopPropagation(); e.preventDefault(); if (performance.now() - TW.t0 > 450) twFinish(); } }, true);
document.addEventListener('keydown', e => { if (talkEl.classList.contains('typing') && (e.code === 'Space' || e.code === 'KeyF' || e.code === 'Enter')){ e.preventDefault(); e.stopPropagation(); twFinish(); } }, true);
