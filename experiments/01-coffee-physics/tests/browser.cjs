// Optional UI check: node tests/browser.cjs [URL | --offline] with Playwright and Chromium.
const { chromium } = require('playwright');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const base = process.argv[2] || 'http://127.0.0.1:3000/';

async function exercise(browser, mobile, day) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 };
  const page = await browser.newPage({ viewport, hasTouch: mobile, isMobile: mobile });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  const screen = mobile ? 'portrait' : 'desktop';
  const shot = async name => {
    if (process.env.SHOTS) await page.screenshot({
      path: path.join(process.env.SHOTS, screen + '-' + name + '.png'),
      animations: day === 2 ? 'disabled' : 'allow'
    });
  };
  if (base === '--offline') {
    await page.context().setOffline(true);
    const html = readFileSync(path.resolve(__dirname, '../dist/index.html'), 'utf8');
    await page.setContent(day === 1 ? html.replace('<html ', '<html data-day="1" ') : html);
  } else {
    const url = new URL(base);
    if (day === 1) url.searchParams.set('day', '1');
    else url.searchParams.delete('day');
    await page.goto(url.href);
  }
  const board = page.locator('#board');
  const check = async (phase, points) => {
    await page.locator('#board[data-phase="' + phase + '"]').waitFor({timeout:10000});
    assert.equal(await page.locator('#points').textContent(), String(points));
  };
  await check('ready',0);
  const client = await page.context().newCDPSession(page);
  const press = async (type,x,y) => {
    const touchPoints = type === 'touchEnd' ? [] : [{x,y}];
    await client.send('Input.dispatchTouchEvent', {type,touchPoints});
  };
  async function draw(x1,y1,x2,y2) {
    const box = await board.boundingBox();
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
  if (day === 1) await classic({ page, mobile, board, shot, check, draw, fail });
  else await compare({ page, mobile, shot, check, draw, fail });
  assert.deepEqual(errors,[]);
  console.log('Day',day,screen,'passed');
  await page.close();
}

async function classic({ page, mobile, board, shot, check, draw, fail }) {
  await shot('intro');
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
}

async function compare({ page, mobile, shot, check, draw, fail }) {
  // CSS transitions use the real clock and can move tap targets between frames.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Advance every animation frame, including all fixed physics steps. Install on the
  // loaded page so this works identically with goto() and the offline setContent().
  await page.clock.install({ time: new Date('2026-01-01T00:00:00Z') });
  await page.clock.pauseAt(new Date('2026-01-01T00:01:00Z'));
  const press = id => mobile ? page.locator('#' + id).tap() : page.locator('#' + id).click();
  const modes = ['soft', 'hard'];
  const demo = mobile ? [60,300,220,360] : [160,260,600,370];
  const heights = mobile ? { soft: '2.0', hard: '50.0' } : { soft: '3.8', hard: '56.9' };
  const ramp = () => page.locator('#ramp #ink').evaluate(el =>
    ['x1','y1','x2','y2'].map(key => Number(el.getAttribute(key))));
  const result = mode => page.evaluate(name => {
    const node = key => document.getElementById(name + '-' + key);
    return {
      count: node('count').textContent.trim(),
      height: node('height').textContent.trim(),
      path: node('trail').getAttribute('d') || ''
    };
  }, mode);
  async function selected(mode, prefix = '') {
    for (const name of modes) {
      assert.equal(await page.locator('#' + prefix + name).getAttribute('aria-pressed'), String(mode === name));
    }
  }
  let points = 0;
  async function finish(mode, phase, line) {
    await check('falling', points);
    await selected(mode);
    await page.clock.runFor(5120); // Beyond the 4.5 second limit, an exact multiple of 16 ms.
    if (phase === 'won') points++;
    await check(phase, points);
    assert.ok(await page.locator('#ramp #ink').isVisible());
    assert.deepEqual(await ramp(), line);
  }

  const empty = { count: '0/3', height: '—', path: '' };
  for (const mode of modes) assert.deepEqual(await result(mode), empty);
  for (const mode of ['hard', 'soft']) {
    await press(mode);
    await selected(mode);
    await check('ready', 0);
    assert.ok(await page.locator('#ramp #ink').isHidden());
  }

  // The first replay supplies a slope. Re-selecting a mode also launches a bean.
  const counts = { soft: 0, hard: 0 };
  const paths = {};
  for (const [button, mode] of [
    ['replay','soft'], ['soft','soft'], ['hard','hard'],
    ['replay','hard'], ['soft','soft'], ['hard','hard']
  ]) {
    await press(button);
    await finish(mode, 'won', demo);
    counts[mode]++;
    assert.equal(await page.locator('#vote').isVisible(), points === 6);
    for (const name of modes) {
      const current = await result(name);
      assert.equal(current.count, counts[name] + '/3');
      if (!counts[name]) {
        assert.deepEqual(current, empty);
        continue;
      }
      assert.equal(current.height, heights[name]);
      assert.match(current.path, /^M/i);
      paths[name] ??= current.path;
      assert.equal(current.path, paths[name], name + ' trajectory changed on the same slope');
    }
  }
  assert.notEqual(paths.soft, paths.hard);
  for (const mode of modes) {
    const trail = page.locator('#' + mode + '-trail');
    assert.ok(await trail.isVisible());
    assert.ok(await page.locator('#' + mode + '-height').isVisible());
    const dashed = await trail.evaluate(el => getComputedStyle(el).strokeDasharray !== 'none');
    assert.equal(dashed, mode === 'hard');
  }
  await shot('compare');
  await press('prefer-soft');
  await selected('soft', 'prefer-');
  await selected('hard');
  await check('won', points);
  // Viewing a guide and a cancelled stroke must not lose the comparison.
  for (const visible of [true, false]) {
    await press('hint');
    assert.equal(await page.locator('#ghost').isVisible(), visible);
    await check('won', points);
  }
  await draw(80,130,81,131);
  await check('ready', points);
  assert.deepEqual(await ramp(), demo);
  await selected('soft', 'prefer-');
  assert.ok(await page.locator('#vote').isVisible());
  for (const mode of modes) {
    assert.deepEqual(await result(mode), { count:'3/3', height:heights[mode], path:paths[mode] });
  }
  await press('hard');
  await finish('hard', 'won', demo);
  assert.equal((await result('hard')).count, '3/3');

  // Redrawing discards both old results. Replay must now reuse the hand-drawn slope.
  await draw(...fail);
  const line = await ramp();
  assert.notDeepEqual(line, demo);
  await finish('hard', 'missed', line);
  assert.ok(await page.locator('#vote').isHidden());
  await selected(null, 'prefer-');
  assert.deepEqual(await result('soft'), empty);
  const miss = await result('hard');
  assert.equal(miss.count, '1/3');
  assert.notEqual(miss.path, paths.hard);
  await press('replay');
  await finish('hard', 'missed', line);
  assert.deepEqual(await result('hard'), { ...miss, count: '2/3' });
  await press('soft');
  await finish('soft', 'missed', line);
  await press('retry');
  await check('ready', points);
  assert.ok(await page.locator('#ramp #ink').isHidden());
  for (const mode of modes) assert.deepEqual(await result(mode), empty);

  // A slope far to the right never contacts the bean and cannot count as a trial.
  await draw(400, 250, 480, 350);
  await finish('soft', 'missed', await ramp());
  assert.equal((await result('soft')).count, '0/3');
  assert.equal((await result('soft')).height, empty.height);
  assert.ok(await page.locator('#results').isHidden());
  await press('retry');
  await press('replay');
  await check('falling',points);
  await press('retry');
  await page.clock.runFor(5120);
  await check('ready',points);
  for (const mode of modes) assert.deepEqual(await result(mode), empty);
}

(async () => {
  const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH });
  try {
    await Promise.all([1, 2].flatMap(day => [false, true].map(mobile => exercise(browser, mobile, day))));
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
