// Optional UI check: node tests/browser.cjs [URL] with Playwright and Chromium.
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = process.argv[2] || 'http://127.0.0.1:3000/';

async function exercise(browser, mobile) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 };
  const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  const screen = mobile ? 'portrait' : 'desktop';
  const shot = async name => {
    if (process.env.SHOTS) await page.screenshot({path:path.join(process.env.SHOTS,screen + '-' + name + '.png')});
  };
  if (base === '--offline') {
    await page.context().setOffline(true);
    await page.setContent(readFileSync(path.resolve(__dirname, '../dist/index.html'), 'utf8'));
  } else {
    await page.goto(base);
  }
  const board = page.locator('#board');
  const check = async (phase, points) => {
    await page.locator('#board[data-phase="' + phase + '"]').waitFor({timeout:10000});
    assert.equal(await page.locator('#points').textContent(), String(points));
  };
  await check('ready',0);
  await shot('intro');
  const box = await board.boundingBox();
  const client = await page.context().newCDPSession(page);
  const press = async (type,x,y) => {
    const touchPoints = type === 'touchEnd' ? [] : [{x,y}];
    await client.send('Input.dispatchTouchEvent', {type,touchPoints});
  };
  async function draw(x1,y1,x2,y2) {
    const W = mobile ? 520 : 1000, H = mobile ? 660 : 560;
    const a = [box.x + x1 * box.width / W, box.y + y1 * box.height / H];
    const b = [box.x + x2 * box.width / W, box.y + y2 * box.height / H];
    if (mobile) {
      await press('touchStart',...a);
      await press('touchMove',...b);
      await press('touchEnd');
    } else {
      await page.mouse.move(...a);
      await page.mouse.down();
      await page.mouse.move(...b,{steps:5});
      await page.mouse.up();
    }
  }
  const fail = mobile ? [60,300,320,180] : [160,300,580,200];
  const win = mobile ? [60,240,240,400] : [160,240,600,370];
  const trace = () => page.locator('#ghost').evaluate(el =>
    ['x1','y1','x2','y2'].map(key=>Number(el.getAttribute(key))));
  await draw(...await trace());
  await check('won',1);
  await page.waitForTimeout(350);
  await shot('win');
  await check('won',1);
  await draw(...fail);
  await check('missed',1);
  await shot('miss');
  await page.locator('#retry').click();
  await check('ready',1);
  await draw(60,300,400,300);
  await check('stuck',1);
  await page.locator('#hint').click();
  await check('ready',1);
  assert.deepEqual(await trace(), win);
  await shot('hint');
  await draw(...win);
  await check('won',2);
  await page.locator('#retry').click();
  await draw(80,130,81,131);
  await check('ready',2);
  await draw(...win);
  await check('falling',2);
  await page.locator('#retry').click();
  await check('ready',2);
  await page.locator('#sound').click();
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'false');
  await page.locator('#help').click();
  await page.locator('dialog[open]').waitFor();
  await page.locator('dialog').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  await shot('help');
  await page.locator('dialog .primary').click();
  if (!mobile) {
    await board.focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Space');
    await check('won',3);
    await page.keyboard.press('r');
    await check('ready',3);
  }
  assert.deepEqual(errors,[]);
  console.log(screen,'passed');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH });
  try {
    await Promise.all([exercise(browser,false),exercise(browser,true)]);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
