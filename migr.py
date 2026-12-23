import asyncio, json
from playwright.async_api import async_playwright
THREE = open('/home/claude/web/package/build/three.min.js','rb').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':1100,'height':640})).new_page(); errs=[]
        page.on('pageerror', lambda e: errs.append(str(e)[:400]))
        async def h(route):
            if 'three.min.js' in route.request.url: await route.fulfill(body=THREE, content_type='application/javascript')
            else: await route.abort()
        await page.route('https://**/*', h)
        await page.goto('file:///home/claude/fb70/Forgebound-v78/index.html', timeout=120000); await page.wait_for_selector('#sNew', timeout=90000)
        # Spielstand aus der alten Welt
        await page.evaluate("""(()=>{ const G = {gid:'test', tut:99, level:23, xp:500, pts:0, stats:{STR:20,DEX:10,INT:5,VIT:12,LUK:5}, gold:1000, items:{heiltrank:5}, gear:[], equip:{}, nextUid:10, cls:'krieger', look:{name:'Alt'}, quests:{q1:{id:'q1', town:'dornhag', title:'Alt'}, q2:{id:'q2', town:'kleeheim', title:'Bleibt'}}, done:{}, killsBy:{}, titles:[], homes:{'eichtal_123':true}, bed:{t:'eichtal', x:5, z:5}, depth:{cave0:5}, day:9, clock:0.4, ep:100};
          localStorage.setItem('forgebound_save_v6', JSON.stringify({v:3, G, pos:[-190, 1651], hp:200, respawn:'gruenau', discovered:{towns:{gruenau:1, dornhag:1}, caves:{cave0:1}, bld:{}}, fog:'', at:Date.now()})); })()""")
        await page.reload(); await page.wait_for_selector('#sCont', timeout=90000); await page.click('#sCont'); await page.wait_for_timeout(4000)
        print(await page.evaluate("JSON.stringify({gold: window.__fb.G.gold, quests: Object.keys(window.__fb.G.quests), bed: window.__fb.G.bed, pos:[Math.round(window.__fb.player.pos.x), Math.round(window.__fb.player.pos.z)], home:[Math.round(window.__fb.HOME.x), Math.round(window.__fb.HOME.z)], depth: window.__fb.G.depth, lvl: window.__fb.G.level, mode: window.__fb.mode})"))
        await page.screenshot(path='migr.png')
        print(errs[:4]); await b.close()
asyncio.run(main())
