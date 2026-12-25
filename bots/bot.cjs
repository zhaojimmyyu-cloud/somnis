// Laufbots für Somnis: node bots/bot.cjs <Rolle> [Ordner mit index.html] [Teil] [Zufallszahl]
// Rollen: geschichte, wege, orte, hoehlen, kampf, klicker. Ergebnis als JSON auf der Konsole. Braucht Playwright und three.min.js (Pfad in THREE_JS)
const {chromium} = require('playwright'), fs = require('fs'), http = require('http'), path = require('path');
const [rolle, root = '.', teil = '0', saat = '1'] = process.argv.slice(2), lies = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), three = fs.readFileSync(process.env.THREE_JS);
const srv = http.createServer((q, r) => { const f = decodeURI(q.url.split('?')[0]); fs.readFile(path.join(root, f), (e, d) => { if (!e && f.endsWith('index.html')) d = String(d).replace('window.__fb = {', () => lies('spiel.js') + '\nwindow.__fb = {'); r.writeHead(e ? 404 : 200, {'content-type':/html/.test(f) ? 'text/html' : 'application/octet-stream'}); r.end(d || ''); }); }).listen(0, async () => {
  const b = await chromium.launch({args:['--use-gl=swiftshader', '--enable-unsafe-swiftshader']}), c = await b.newContext({viewport:{width:1180, height:820}, hasTouch:true});
  await c.addInitScript(s => { let a = s*7919 + 17; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; localStorage.setItem('forgebound_settings', '{"gfx":"niedrig","dev":true,"music":false,"sfx":false}'); const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function(t, ...q){ return t === 'webgl2' ? null : g.call(this, t, ...q); }; }, +saat);
  await c.addInitScript(lies('kern.js')); const p = await c.newPage(), err = {}; p.on('pageerror', e => err[e.message] = (err[e.message] || 0) + 1);
  await p.route('https://**/*', r => r.request().url().includes('three.min') ? r.fulfill({body:three, contentType:'application/javascript'}) : r.abort());
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForFunction(() => window.BOT && BOT.geh, null, {timeout:60000, polling:200});
  await p.evaluate(() => { BOT.leise(); BOT.schritt(5); document.querySelector('#sNew')?.click(); document.querySelector('#cYes')?.click(); BOT.schritt(5); });
  const t0 = Date.now(), aus = await p.evaluate(([src, teil]) => (0, eval)(src)(teil), [lies('rolle_' + rolle + '.js'), teil]).catch(e => ({abbruch:String(e).slice(0, 600)}));
  const r = await p.evaluate(() => ({funde:BOT.funde, log:BOT.log, stat:BOT.stat, spielmin:+(BOT.V.t/60000).toFixed(1)})); for (const k in err) r.funde.push({art:'Absturz', text:k, mal:err[k]});
  console.log(JSON.stringify(Object.assign({rolle, teil, saat, sek:Math.round((Date.now() - t0)/1000), aus}, r), null, 1)); await b.close(); srv.close();
});
