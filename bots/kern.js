// Läuft im Spiel selbst (siehe bot.cjs). Eigene Uhr, kein Bild, Wegsuche, Kampf und eine Liste der Funde
window.BOT = (() => {
  const V = {t:1000, raf:[], tim:new Map(), id:1}, D0 = Date.now(), B = {V, funde:[], log:[]};
  const echt = performance.now; performance.now = () => V.t; const DN = Date; Date.now = () => D0 + V.t; window.Date = class extends DN { constructor(...a){ if (a.length) super(...a); else super(D0 + V.t); } static now(){ return D0 + V.t; } };
  window.requestAnimationFrame = f => { V.raf.push(f); return V.id++; }; window.cancelAnimationFrame = () => {};
  const st0 = window.setTimeout; B.echt = ms => new Promise(r => st0(r, ms));
  window.setTimeout = (f, ms = 0, ...a) => { const id = V.id++; if (typeof f === 'function') V.tim.set(id, {t:V.t + ms, f:() => f(...a)}); return id; };
  window.setInterval = (f, ms = 1, ...a) => { const id = V.id++; V.tim.set(id, {t:V.t + ms, iv:Math.max(4, ms), f:() => f(...a)}); return id; };
  window.clearTimeout = window.clearInterval = id => V.tim.delete(id);
  DT = 40; B.echtZeit = () => echt.call(performance);
  B.dt = DT; B.schritt = (n = 1) => { for (let i = 0; i < n; i++){ V.t += B.dt; for (const [id, q] of [...V.tim]) if (q.t <= V.t && V.tim.has(id)){ if (q.iv) q.t = V.t + q.iv; else V.tim.delete(id); try { q.f(); } catch (e){ B.fehler(e); } } const L = V.raf; V.raf = []; for (const f of L) try { f(V.t); } catch (e){ B.fehler(e); } } };
  B.fehler = e => B.fund('Absturz', String(e && e.message || e) + ' ' + String(e && e.stack || '').split('\n').slice(1, 3).map(q => q.trim()).join(' < '));
  B.fund = (art, text, wo) => { const f = B.funde.find(q => q.art === art && q.text === text); if (f) f.mal++; else B.funde.push(Object.assign({art, text, mal:1, min:+(V.t/60000).toFixed(1)}, wo ? {wo} : {})); };
  return B;
})();
