"""Forgebound Test-Bot: spielt das Spiel automatisch und sammelt Probleme.
Aufruf: python3 bot.py [teil]   teil = hud | world | play | all (Standard all)
Ergebnis: /home/claude/fbtest/bot_report.json + Screenshots in /home/claude/fbtest/bot/"""
import asyncio, json, sys, time, random, os, math
from playwright.async_api import async_playwright
THREE = open('/home/claude/web/package/build/three.min.js', 'rb').read()
# über einen kleinen Webserver: bei direkt geöffneten Dateien verliert der Testbrowser manchmal den Speicher
import http.server, threading, functools, os
class _Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
_srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(_Q, directory=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')))
threading.Thread(target=_srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{_srv.server_port}/index.html'
OUT = '/home/claude/fbtest/bot'; os.makedirs(OUT, exist_ok=True)
PART = sys.argv[1] if len(sys.argv) > 1 else 'all'
R = {'issues': [], 'ok': [], 'info': {}}
def issue(area, text, sev='mittel', data=None): R['issues'].append({'bereich': area, 'problem': text, 'schwere': sev, 'daten': data}); print('!!', area, text, (json.dumps(data)[:200] if data else ''))
def ok(text): R['ok'].append(text); print('ok', text)

OLD_SAVE = """(()=>{ const G = {gid:'test', tut:99, level:23, xp:500, pts:0, stats:{STR:20,DEX:10,INT:5,VIT:12,LUK:5}, gold:1000, items:{heiltrank:5}, gear:[], equip:{}, nextUid:10, cls:'krieger', look:{name:'Alt'}, quests:{q2:{id:'q2', town:'kleeheim', title:'Bleibt'}}, done:{}, killsBy:{}, titles:[], homes:{}, bed:{t:'gruenau', x:5, z:5}, depth:{cave0:5}, day:9, clock:0.4, ep:100};
  localStorage.setItem('forgebound_save_v6', JSON.stringify({v:3, G, pos:[-1781, 1876], hp:200, respawn:'gruenau', discovered:{towns:{gruenau:1}, caves:{cave0:1}, bld:{}}, fog:'', at:Date.now()})); })()"""

async def open_page(b, w=1280, h=760, touch=False):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, has_touch=touch)
    # Testrechner ohne Grafikkarte: niedrige Stufe, sonst läuft das Spiel in Zeitlupe (GFX=hoch zum Prüfen der Effekte)
    import os; await ctx.add_init_script("try{const s=JSON.parse(localStorage.getItem('forgebound_settings')||'{}');s.gfx='%s';localStorage.setItem('forgebound_settings',JSON.stringify(s))}catch(e){}" % os.environ.get('GFX','niedrig'))
    page = await ctx.new_page(); errs = []
    page.on('pageerror', lambda e: errs.append(str(e)[:300]))
    page.on('console', lambda m: errs.append('console: ' + m.text[:300]) if m.type == 'error' and 'net::' not in m.text and '/music/' not in m.text and 'Failed to load resource' not in m.text else None)
    async def hnd(route):
        if 'three.min.js' in route.request.url: await route.fulfill(body=THREE, content_type='application/javascript')
        else: await route.abort()
    await page.route('https://**/*', hnd)
    await page.goto(URL, timeout=120000); await page.wait_for_selector('#sNew', timeout=90000)
    return page, errs

async def load_old(page):
    await page.evaluate(OLD_SAVE); await page.reload(); await page.wait_for_selector('#sCont', timeout=90000)
    await page.click('#sCont'); await page.wait_for_timeout(3500)
    await page.evaluate("window.__fb.G.clock = 500")

def check_errs(area, errs):
    if errs: issue(area, f'{len(errs)} JavaScript-Fehler', 'hoch', errs[:5]); errs.clear()

# ---------------- 1. Oberfläche ----------------
HUD_JS = """(()=>{ const ids = ['status','skills','side','gear','clock','msgs','prompt','tut','xpb'];
  const vis = el => { if (!el) return false; const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const out = {}; for (const id of ids){ const el = document.getElementById(id); if (id === 'msgs' && el && !el.children.length) continue; if (vis(el)){ const r = el.getBoundingClientRect(); out[id] = [r.left, r.top, r.right, r.bottom].map(Math.round); } }
  return {rects: out, W: innerWidth, H: innerHeight}; })()"""
async def hud_check(b):
    sizes = [(1920, 1080, False), (1366, 768, False), (1100, 640, False), (820, 600, False), (390, 844, True), (844, 390, True)]
    for w, h, touch in sizes:
        page, errs = await open_page(b, w, h, touch)
        await load_old(page)
        if touch: await page.evaluate("(()=>{ if (!document.body.classList.contains('tc')) document.getElementById('bTouch').click(); })()")
        await page.evaluate("(()=>{ const m = document.getElementById('msgs'); const d = document.createElement('div'); d.className = 'msg'; d.textContent = 'Testnachricht für die Überlappungsprüfung'; m.appendChild(d); })()")
        await page.wait_for_timeout(800)
        res = await page.evaluate(HUD_JS); rc = res['rects']; tag = f'{w}x{h}' + (' Touch' if touch else '')
        bad = []
        ks = list(rc)
        for i in range(len(ks)):
            for j in range(i + 1, len(ks)):
                a, c = rc[ks[i]], rc[ks[j]]
                if {ks[i], ks[j]} == {'xpb', 'status'} or 'xpb' in (ks[i], ks[j]) and 'skills' in (ks[i], ks[j]): continue
                ox = min(a[2], c[2]) - max(a[0], c[0]); oy = min(a[3], c[3]) - max(a[1], c[1])
                if ox > 3 and oy > 3: bad.append(f'{ks[i]} überdeckt {ks[j]} ({ox}x{oy}px)')
            a = rc[ks[i]]
            if a[0] < -2 or a[1] < -2 or a[2] > w + 2 or a[3] > h + 2: bad.append(f'{ks[i]} ragt aus dem Bild')
        if bad: issue('Oberfläche', f'{tag}: ' + '; '.join(bad), 'mittel', rc)
        else: ok(f'Oberfläche {tag}: nichts überdeckt sich')
        await page.screenshot(path=f'{OUT}/hud_{w}x{h}.png')
        # Zahnrad
        await page.click('#bGear'); await page.wait_for_timeout(300)
        op = await page.evaluate("getComputedStyle(document.getElementById('gearPop')).display")
        if op != 'flex': issue('Oberfläche', f'{tag}: Zahnrad öffnet das Menü nicht')
        await page.screenshot(path=f'{OUT}/gear_{w}x{h}.png')
        await page.click('#bMenu'); await page.wait_for_timeout(400)
        if await page.evaluate("window.__fb.overlay") != 'menu': issue('Oberfläche', f'{tag}: Menü-Knopf im Zahnrad öffnet das Menü nicht')
        await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
        # Hauptknöpfe
        for bid, want in [('bMap', 'map'), ('bChar', 'inv'), ('bStat', 'inv'), ('bLab', None)]:
            await page.click('#' + bid); await page.wait_for_timeout(600)
            ov = await page.evaluate("window.__fb.overlay")
            if want and ov != want: issue('Oberfläche', f'{tag}: Knopf {bid} öffnet nicht {want} (ist {ov})')
            if bid == 'bLab' and not ov: issue('Oberfläche', f'{tag}: Labor-Knopf öffnet nichts')
            if w == 1366: await page.screenshot(path=f'{OUT}/panel_{bid}.png')
            await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
        check_errs(f'Oberfläche {tag}', errs)
        await page.context.close()

# ---------------- 2. Welt-Daten ----------------
WORLD_JS = """(()=>{ const f = window.__fb, o = f.oldw, P = []; const add = (k, d) => P.push([k, d]);
  const water = (x, z) => o.inWater(x, z);
  for (const c of o.OLDC){ for (const l of o.LAKES) if (Math.hypot(l.x - c.x, l.z - c.z) < c.r*0.88) add('See mitten in Stadt', [c.name, Math.round(l.x), Math.round(l.z)]);
    for (const t of f.TOWNS) if (Math.hypot(t.x - c.x, t.z - c.z) < c.r + t.r) add('Dorf überlappt Ruinenstadt', [t.id, c.name]); }
  for (const t of f.TOWNS){ let n = 0; for (let a = 0; a < 24; a++) for (const rr of [0.2, 0.5, 0.8]){ const x = t.x + Math.cos(a/24*6.283)*t.r*rr, z = t.z + Math.sin(a/24*6.283)*t.r*rr; if (water(x, z)) n++; } if (n) add('Wasser im Dorf', [t.id, n]); }
  for (const cv of f.CAVES){ if (water(cv.x, cv.z)) add('Höhleneingang im Wasser', [cv.id || cv.name, Math.round(cv.x), Math.round(cv.z)]); if (o.oldBlockAt(cv.x, cv.z)) add('Höhleneingang in Stadt/Autobahn', [cv.id || cv.name, Math.round(cv.x), Math.round(cv.z)]); }
  for (const cp of f.camps){ if (water(cp.x, cp.z)) add('Gegnerlager im Wasser', [Math.round(cp.x), Math.round(cp.z)]); }
  for (const r of f.RUINS){ if (water(r.x, r.z)) add('Ruine im Wasser', [r.kind, Math.round(r.x), Math.round(r.z)]); }
  let rw = 0, rs = []; for (const s of f.roadPath){ const L = Math.hypot(s[2]-s[0], s[3]-s[1]); for (let k = 0; k <= L; k += 3){ const x = s[0] + (s[2]-s[0])*k/L, z = s[1] + (s[3]-s[1])*k/L; if (water(x, z) && !o.OLDC.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 15)){ rw++; if (rs.length < 6) rs.push([Math.round(x), Math.round(z)]); break; } } }
  if (rw) add('Landstraße führt durchs Wasser (ohne Brücke)', [rw, rs]);
  let ab = 0, abs = []; for (const s of o.ABSEG){ const L = Math.hypot(s[2]-s[0], s[3]-s[1]); for (let k = 0; k <= L; k += 4){ const x = s[0] + (s[2]-s[0])*k/L, z = s[1] + (s[3]-s[1])*k/L; if (water(x, z)){ ab++; if (abs.length < 6) abs.push([Math.round(x), Math.round(z)]); break; } } }
  if (ab) add('Autobahn führt durchs Wasser (ohne Brücke)', [ab, abs]);
  let st = 0; for (const c of o.OLDC) for (const s of c.streets){ const L = Math.hypot(s[2]-s[0], s[3]-s[1]); for (let k = 0; k <= L; k += 2){ const x = s[0] + (s[2]-s[0])*k/L, z = s[1] + (s[3]-s[1])*k/L; if (water(x, z) && !o.inRiver(x, z, -4) ) { st++; break; } } }
  const h = f.HOME; if (water(h.x, h.z)) add('Startpunkt im Wasser', [h.x, h.z]);
  // Items/Rezepte
  for (const [k, r] of Object.entries(f.POTION_RECIPES || {})) for (const m of Object.keys(r.need || r.in || {})) if (m[0] !== '@' && !f.ITEMS[m]) add('Rezept braucht unbekanntes Item', [k, m]);
  for (const [k, it] of Object.entries(f.ITEMS)) if (!it.n && !it.name) add('Item ohne Namen', k);
  // NaN
  const bad = []; for (const t of f.TOWNS) if (!isFinite(f.terrH(t.x, t.z))) bad.push(t.id); if (bad.length) add('Höhe ungültig', bad);
  return {P, n:{towns:f.TOWNS.length, caves:f.CAVES.length, camps:f.camps.length, ruins:f.RUINS.length, lakes:o.LAKES.length, rivers:o.RIVERS.length, cities:o.OLDC.length, ab:o.ABSEG.length}}; })()"""
WATER_JS = """(()=>{ const f=window.__fb,o=f.oldw; const hits={}; const ex=[];
 const test=(x,z,kind)=>{ for (const [ax,az] of [[0,0],[2.5,0],[-2.5,0],[0,2.5],[0,-2.5]]) if (o.oldDeckAt(x+ax,z+az)) return; const p={x,z}; f.resolve(p,0.45,false); const d=Math.hypot(p.x-x,p.z-z); if (d>0.05){ 
   const ci=Math.floor(x/f.GRID), cj=Math.floor(z/f.GRID); let what=[];
   for (let i=ci-1;i<=ci+1;i++) for (let j=cj-1;j<=cj+1;j++){ const k=i*10007+j; for (const [nm,g] of [['grid',f.grid],['tgrid',f.tgrid]]){ const l=g.get(k); if (l) for (const q of l){ const dd=Math.hypot(q.x-x,q.z-z); if (dd<q.r+1) what.push(nm+(q.box?' box '+q.hw.toFixed(1)+'x'+q.hd.toFixed(1):' r'+q.r.toFixed(1))); } } }
   for (const q of f.bigObs) if (Math.hypot(q.x-x,q.z-z)<q.r+1) what.push('big r'+q.r.toFixed(0));
   const key=kind+': '+[...new Set(what)].join(','); hits[key]=(hits[key]||0)+1; if (ex.length<30) ex.push([kind,Math.round(x),Math.round(z),[...new Set(what)].join(',')]); } };
 for (const R of o.RIVERS) for (const s of R){ const L=Math.hypot(s[2]-s[0],s[3]-s[1]); for (let k=0;k<L;k+=3){ const t=k/L; const x=s[0]+(s[2]-s[0])*t, z=s[1]+(s[3]-s[1])*t; for (const off of [-5,0,5]){ const nx=-(s[3]-s[1])/L, nz=(s[2]-s[0])/L; test(x+nx*off,z+nz*off,'Fluss'); } } }
 for (const l of o.LAKES){ for (let a=0;a<36;a++) for (const rr of [0,0.3,0.6,0.85]) test(l.x+Math.cos(a/36*6.283)*l.r*rr, l.z+Math.sin(a/36*6.283)*l.r*rr, 'See'); }
 return JSON.stringify({hits, big:0, ru:0, cv:0}); })()"""
async def world_check(b):
    page, errs = await open_page(b)
    await load_old(page)
    res = await page.evaluate(WORLD_JS)
    R['info']['welt'] = res['n']
    groups = {}
    for k, d in res['P']: groups.setdefault(k, []).append(d)
    for k, l in groups.items(): issue('Welt', f'{k} ({len(l)}×)', 'mittel', l[:6])
    if not groups: ok('Weltdaten: keine Widersprüche gefunden')
    wr = json.loads(await page.evaluate(WATER_JS))
    river = {k: v for k, v in wr['hits'].items() if k.startswith('Fluss')}
    if river: issue('Wasser', 'Hindernisse mitten im Fluss (man bleibt beim Schwimmen hängen)', 'hoch', river)
    else: ok('Keine Hindernisse in Flüssen')
    check_errs('Welt', errs)
    await page.context.close()

# ---------------- 3. Spielen ----------------
STEP_JS = """(()=>{ const f = window.__fb, p = f.player; return {x:p.pos.x, z:p.pos.z, y:p.pos.y, ov:f.overlay, mode:f.mode, hp:p.hp, dead:!!p.dead, swim:!!p.swim, xp:f.G.xp, lvl:f.G.level, en:f.enemies.filter(e=>!e.dead).length, nanE:f.enemies.some(e=>!isFinite(e.pos.x)||!isFinite(e.pos.z)), cam:[f.camera.position.x, f.camera.position.y, f.camera.position.z].every(isFinite)}; })()"""
async def walk(page, label, secs, attack=True, stuck_list=None):
    """Zufällige Bewegung; meldet Stellen, an denen man feststeckt."""
    t_end = time.time() + secs; keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD']; stuck = 0; last = await page.evaluate(STEP_JS); deaths = 0
    while time.time() < t_end:
        k = random.choice(keys); k2 = random.choice(keys + [None, None])
        await page.keyboard.down(k)
        if k2 and k2 != k: await page.keyboard.down(k2)
        for _ in range(3):
            await page.wait_for_timeout(350)
            if attack and random.random() < 0.5: await page.mouse.click(640 + random.randint(-80, 80), 380 + random.randint(-80, 80))
        await page.keyboard.up(k)
        if k2 and k2 != k: await page.keyboard.up(k2)
        s = await page.evaluate(STEP_JS)
        if not all(math.isfinite(v) for v in (s['x'], s['z'], s['y'])) or not s['cam'] or s['nanE']:
            issue('Spielen', f'{label}: ungültige Position (NaN)', 'hoch', s); break
        if s['ov'] and s['ov'] not in ('menu',): await page.keyboard.press('Escape')
        moved = math.hypot(s['x'] - last['x'], s['z'] - last['z'])
        if moved < 0.25 and not s['ov'] and not s['dead']:
            stuck += 1
            if stuck >= 3 and stuck_list is not None: stuck_list.append([label, round(s['x']), round(s['z'])]); stuck = 0
        else: stuck = 0
        if s['dead']: deaths += 1; await page.wait_for_timeout(3000)
        last = s
    return last, deaths

async def play_check(b):
    page, errs = await open_page(b)
    # Neues Spiel
    await page.evaluate("localStorage.clear()"); await page.reload(); await page.wait_for_selector('#sNew', timeout=90000)
    await page.click('#sNew'); await page.wait_for_selector('#lDone'); await page.click('#lDone'); await page.wait_for_timeout(2500)
    try: await page.evaluate("window.__fb.CUT.t = 90")
    except Exception: pass
    await page.wait_for_timeout(2500)
    check_errs('Neues Spiel', errs); ok('Neues Spiel startet')
    await page.screenshot(path=f'{OUT}/neu.png')
    await page.evaluate("(()=>{ const f = window.__fb; if (f.mode !== 'over') try { leaveBuilding(); } catch(e){} })()")
    await page.evaluate("(()=>{ const p = window.__fb.player.pos; p.set(0, 0, 2.4); })()"); await page.wait_for_timeout(500); await page.keyboard.press('f'); await page.wait_for_timeout(2500)
    stuck = []
    s, d = await walk(page, 'Startdorf', 20, True, stuck)
    R['info']['startdorf'] = s
    check_errs('Startdorf laufen', errs)
    # Spielstand speichern/laden
    await page.evaluate("window.__fb.saveGame(true)"); await page.wait_for_timeout(500)
    before = await page.evaluate("JSON.stringify({l:window.__fb.G.level, g:window.__fb.G.gold, x:Math.round(window.__fb.player.pos.x), z:Math.round(window.__fb.player.pos.z)})")
    await page.reload(); await page.wait_for_selector('#sCont', timeout=90000); await page.click('#sCont'); await page.wait_for_timeout(3500)
    after = await page.evaluate("JSON.stringify({l:window.__fb.G.level, g:window.__fb.G.gold, x:Math.round(window.__fb.player.pos.x), z:Math.round(window.__fb.player.pos.z)})")
    a, bb = json.loads(before), json.loads(after)
    if a['l'] != bb['l'] or a['g'] != bb['g'] or abs(a['x'] - bb['x']) > 3 or abs(a['z'] - bb['z']) > 3: issue('Speichern', 'Spielstand nach Neuladen anders', 'hoch', [a, bb])
    else: ok('Speichern und Laden stimmt')
    # Rundreise: Dörfer, Städte, Autobahn, Fluss, See, Lager
    await load_old(page)
    places = await page.evaluate("""(()=>{ const f = window.__fb, o = f.oldw, L = [];
      for (const t of f.TOWNS.slice(0, 6)) L.push(['Dorf ' + t.id, t.x + t.r*0.4, t.z]);
      for (const c of o.OLDC.slice(0, 5)) L.push(['Stadt ' + c.name, c.x + 6, c.z + 6]);
      for (const s of o.ABSEG.slice(0, 3)) L.push(['Autobahn', (s[0]+s[2])/2, (s[1]+s[3])/2]);
      for (const r of o.RIVERS.slice(0, 3)){ const s = r[Math.floor(r.length/2)]; L.push(['Fluss', s[0], s[1]]); }
      for (const l of o.LAKES.slice(0, 3)) L.push(['See', l.x, l.z]);
      const cs = f.camps.filter(c => c.lvl < 30); for (const c of cs.slice(0, 3)) L.push(['Gegnerlager Lv' + c.lvl, c.x + 8, c.z]);
      return L; })()""")
    for name, x, z in places:
        await page.evaluate(f"(()=>{{ const f = window.__fb; f.player.pos.set({x}, 0, {z}); f.player.hp = f.maxHp ? f.maxHp() : f.player.hp; }})()")
        await page.wait_for_timeout(1800)
        s0 = await page.evaluate(STEP_JS)
        t0 = time.time(); s, deaths = await walk(page, name, 7, True, stuck)
        await page.screenshot(path=f'{OUT}/ort_{name.replace(" ", "_")[:24]}.png')
        if name == 'See' and not s0['swim']: issue('Wasser', f'Mitten im See wird nicht geschwommen', 'mittel', [round(x), round(z)])
        if name == 'Fluss' and not s0['swim']: issue('Wasser', f'Mitten im Fluss wird nicht geschwommen', 'mittel', [round(x), round(z)])
        check_errs(name, errs)
    # Höhle
    try:
        await page.evaluate("(()=>{ const f = window.__fb; f.enterDungeon(f.CAVES[0], 1); })()"); await page.wait_for_timeout(3000)
        if await page.evaluate("window.__fb.mode") != 'dun': issue('Höhle', 'Betreten klappt nicht')
        s, d = await walk(page, 'Höhle', 10, True, stuck)
        await page.screenshot(path=f'{OUT}/hoehle.png')
        await page.evaluate("window.__fb.leaveDungeon()"); await page.wait_for_timeout(2500)
        if await page.evaluate("window.__fb.mode") != 'over': issue('Höhle', 'Verlassen klappt nicht')
        else: ok('Höhle betreten, laufen, verlassen')
    except Exception as e: issue('Höhle', 'Absturz: ' + str(e)[:200], 'hoch')
    check_errs('Höhle', errs)
    # Labor
    try:
        await page.keyboard.press('l'); await page.wait_for_timeout(800)
        await page.screenshot(path=f'{OUT}/labor.png')
        btns = await page.evaluate("[...document.querySelectorAll('#craft button, .card button')].filter(b=>b.offsetParent && !b.disabled).map(b=>b.textContent.trim()).slice(0,20)")
        R['info']['labor_knoepfe'] = btns
        await page.keyboard.press('Escape'); ok('Labor öffnet')
    except Exception as e: issue('Labor', str(e)[:200], 'hoch')
    check_errs('Labor', errs)
    # Nacht
    await page.evaluate("window.__fb.G.clock = 1300"); await page.wait_for_timeout(1500); await page.screenshot(path=f'{OUT}/nacht.png')
    await page.evaluate("window.__fb.G.clock = 500")
    # Speicher / Leistung
    perf = await page.evaluate("""new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res({fps: Math.round(n/3), geo: window.__fb.renderer.info.memory.geometries, tex: window.__fb.renderer.info.memory.textures, calls: window.__fb.renderer.info.render.calls, sceneKids: window.__fb.scene.children.length}); }; requestAnimationFrame(f); })""")
    R['info']['leistung'] = perf
    # Steckenbleiben auswerten
    if stuck:
        groups = {}
        for lab, x, z in stuck: groups.setdefault(lab, []).append([x, z])
        for lab, l in groups.items(): issue('Steckenbleiben', f'{lab}: Spieler kam {len(l)}× nicht weiter', 'niedrig' if len(l) < 2 else 'mittel', l[:5])
    else: ok('Nirgends steckengeblieben')
    check_errs('Ende', errs)
    await page.context.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        if PART in ('hud', 'all'): await hud_check(b)
        if PART in ('world', 'all'): await world_check(b)
        if PART in ('play', 'all'): await play_check(b)
        await b.close()
    fn = f'/home/claude/fbtest/bot_report_{PART}.json'
    json.dump(R, open(fn, 'w'), ensure_ascii=False, indent=1)
    print('PROBLEME', len(R['issues']), 'OK', len(R['ok']))
asyncio.run(main())
