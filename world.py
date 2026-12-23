import asyncio
from playwright.async_api import async_playwright
THREE = open('/home/claude/web/package/build/three.min.js','rb').read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/opt/pw-browsers/chromium', args=['--use-gl=swiftshader','--enable-unsafe-swiftshader'])
        page = await (await b.new_context(viewport={'width':1280,'height':760})).new_page(); errs=[]
        page.on('pageerror', lambda e: errs.append(str(e)[:400]))
        async def h(route):
            if 'three.min.js' in route.request.url: await route.fulfill(body=THREE, content_type='application/javascript')
            else: await route.abort()
        await page.route('https://**/*', h)
        await page.goto('file:///home/claude/fb70/Forgebound-v78/index.html'); await page.wait_for_selector('#sNew', timeout=90000)
        print('load errs', errs[:3])
        await page.evaluate("localStorage.clear()"); await page.reload(); await page.wait_for_selector('#sNew', timeout=90000)
        await page.click('#sNew'); await page.wait_for_selector('#lDone'); await page.click('#lDone'); await page.wait_for_timeout(1500)
        await page.evaluate("window.__fb.CUT.t = 90"); await page.wait_for_timeout(3500)
        print(await page.evaluate("JSON.stringify({mode: window.__fb.mode, towns: window.__fb.TOWNS.map(t=>[t.id, t.x, t.z]), caves: window.__fb.CAVES.length})"))
        await page.screenshot(path='w_hut_in.png')
        await page.evaluate("window.__fb.doInteract && 0"); 
        await page.evaluate("leaveBuilding()") if False else None
        await page.evaluate("(()=>{ const f = window.__fb; f.player.pos.set(0,0,2.4); })()"); await page.wait_for_timeout(600)
        await page.keyboard.press('f'); await page.wait_for_timeout(2500)
        print('mode after exit', await page.evaluate("window.__fb.mode"))
        await page.evaluate("window.__camLook=[9,6,-9]"); await page.wait_for_timeout(1500); await page.screenshot(path='w_hut_out.png')
        await page.evaluate("window.__camLook=null"); await page.wait_for_timeout(800); await page.screenshot(path='w_hut_tut.png')
        await page.keyboard.press('m'); await page.wait_for_timeout(1500); await page.screenshot(path='w_map.png')
        print(errs[:4]); await b.close()
asyncio.run(main())
