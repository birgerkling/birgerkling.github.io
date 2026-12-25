import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url)).replace(/\/$/, '');
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css',
  '.json':'application/json', '.svg':'image/svg+xml', '.wasm':'application/wasm',
  '.webp':'image/webp', '.mp3':'audio/mpeg' };
const server = createServer(async (req, res) => {
  try {
    const path = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    if (!path.startsWith(root + sep)) throw Error('Invalid path');
    const data = await readFile(path);
    res.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = 'http://127.0.0.1:' + server.address().port + '/burgerchess.html';
let browser;
try {
  browser = await chromium.launch({ headless:true });
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      viewport: mobile ? { width:390, height:844 } : { width:1200, height:900 },
      hasTouch:mobile, isMobile:mobile, deviceScaleFactor:mobile ? 2 : 1
    });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(15000);
    await page.goto(url);
    await page.waitForFunction(() => document.querySelector('#rating').textContent.includes('BR ·'));
    const square = sq => page.locator('#board [data-square="' + sq + '"]');
    const tap = async sq => mobile ? square(sq).tap() : square(sq).click();
    const move = async (a,b) => { await tap(a); await tap(b); };
    const click = async id => page.locator(id).click();
    const back = async () => { await page.locator('#exitGame').click(); };
    const resign = async () => {
      await click('#resign');
      await page.locator('#modal').getByRole('button', { name:'Resign', exact:true }).click();
      await page.waitForFunction(() => document.querySelector('#status').textContent.includes(' BR'));
    };
    const local = async minutes => {
      await click('[data-go="local"]');
      await page.locator('#minutes').selectOption(String(minutes));
      await page.locator('#br2').fill('100');
      await click('#startLocal');
      assert.equal(await page.locator('#board [data-square]').count(), 64);
    };
    for (const minutes of [3,5,10,20]) {
      await local(minutes);
      if (!mobile && minutes === 3) {
        const a = await square('e2').boundingBox(), b = await square('e4').boundingBox();
        await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
        await page.mouse.down();
        await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:8});
        await page.mouse.up();
      } else await move('e2','e4');
      await page.waitForFunction(() => document.querySelector('#moves').textContent.includes('e4'));
      if(minutes===3){
        await page.locator('#liveBadge').waitFor({state:'visible',timeout:30000});
        assert.match(await page.locator('#liveLabel').textContent(),/e4 · /);
        assert.match(await page.locator('#liveBadge').getAttribute('src'),/icons\//);
      }

      assert.equal(await page.locator('.clock.active').count(),1);
      await resign(); await back();
    }
    if (!mobile) {
      for (const [label, type] of [['Queen','queen'],['Rook','rook'],['Bishop','bishop'],['Knight','knight']]) {
        await local(10);
        for (const [a,b] of [['a2','a4'],['h7','h5'],['a4','a5'],['h5','h4'],
          ['a5','a6'],['h4','h3'],['a6','b7'],['h3','g2'],['b7','a8']]) await move(a,b);
        await page.getByRole('button',{name:label,exact:true}).click();
        await page.waitForFunction(t => document.querySelector('[data-square="a8"]')?.getAttribute('aria-label')?.includes(t),type);
        assert.match(await square('a8').getAttribute('aria-label'), new RegExp(type));
        await resign(); await back();
      }
    }
    await click('[data-go="settings"]');
    assert.equal(await page.locator('#settingsList input').count(),7);
    await page.locator('#settingsList input').first().uncheck();
    await page.waitForFunction(async () => !(await (await import('/burgerchess-assets/storage.js')).getProfile()).settings.Music);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#rating').textContent.includes('BR ·'));
    await click('[data-go="settings"]');
    assert.equal(await page.locator('#settingsList input').first().isChecked(),false);
    await click('#settings [data-go="menu"]');
    await click('[data-go="history"]');
    await page.getByRole('button',{name:'Analyze Game'}).first().click();
    await page.waitForFunction(() => document.querySelector('#reviewSummary').textContent.includes('Quality'),null,{timeout:120000});
    assert.match(await page.locator('#reviewSummary').textContent(),/Performance/);
    await click('#last'); await click('#first'); await back();
    if (!mobile) {
      await page.evaluate(async () => {
        const s = await import('/burgerchess-assets/storage.js');
        for (let i=0;i<7;i++) await s.saveGame({id:'test-unlock-'+i,mode:'bot',
          playerColor:'w',winner:'w',botIndex:i,botBR:[50,100,200,350,500,650,800][i],
          date:new Date().toISOString(),moves:[]});
      });
      await page.reload();
      await page.waitForFunction(() => document.querySelector('#rating').textContent.includes('BR ·'));
      await click('[data-go="bots"]');
      await page.locator('#side').selectOption('b');
      for (let i=0;i<8;i++) {
        await click('#startBot');
        await page.locator('#game').waitFor({state:'visible',timeout:30000});
        const start = Date.now();
        await page.waitForFunction(() => document.querySelector('#moves button') !== null,null,{timeout:15000});
        const elapsed = Date.now()-start;
        assert.ok(elapsed>=1500 && elapsed<14000, 'Bot response time '+elapsed);
        await resign(); await back();
        if (i<7) { await click('[data-go="bots"]'); await click('#nextBot'); }
      }
    }
    assert.deepEqual(errors,[]);
    await context.close();
    console.log('PASS',mobile ? 'mobile touch' : 'desktop mouse, bots, promotion', 'clocks, storage, settings, review');
  }
} finally {
  await browser?.close();
  await new Promise(r => server.close(r));
}
