'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { create, step, DT } = require('../physics.js');

const desktop = {
  width: 1000, height: 560, bean: { x: 240, y: 125, r: 30 },
  cup: { x: 730, y: 423, halfWidth: 74, depth: 98 }
};
const mobile = {
  width: 520, height: 660, bean: { x: 110, y: 140, r: 28 },
  cup: { x: 362, y: 514, halfWidth: 65, depth: 88 }
};

function slope(x1, y1, x2, y2) {
  return { a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, radius: 4 };
}

function finish(s) {
  for (let ticks = 0; ticks < 5 / DT && s.status === 'falling'; ticks++) step(s);
  assert.notEqual(s.status, 'falling');
  const end = structuredClone(s);
  for (let i = 0; i < 120; i++) step(s);
  assert.deepEqual(s, end, 'terminal state must not change or score again');
  return s;
}

for (const [name, board, hit, miss] of [
  ['desktop', desktop, slope(160, 240, 600, 370), slope(160, 300, 580, 200)],
  ['mobile', mobile, slope(60, 240, 240, 400), slope(60, 300, 320, 180)]
]) {
  test(name + ' rolls into the cup in either drawing direction', () => {
    for (const line of [hit, { ...hit, a: hit.b, b: hit.a }]) {
      const s = create({ ...board, line });
      assert.equal(s.angle, 0);
      step(s);
      assert.equal(s.time, DT);
      finish(s);
      assert.equal(s.status, 'won');
      assert.ok(s.angle > 0 && s.vy > 0 && s.y >= board.cup.y);
      assert.ok(Math.abs(s.x - board.cup.x) + s.r <= board.cup.halfWidth);
    }
  });

  test(name + ' misses on a reversed slope and starts a fresh round', () => {
    assert.equal(finish(create({ ...board, line: miss })).status, 'missed');
    const retry = create({ ...board, line: hit });
    assert.equal(retry.time, 0);
    assert.equal(retry.status, 'falling');
    assert.equal(finish(retry).status, 'won');
  });

  test(name + ' settles on a horizontal line after a short bounce', () => {
    const s = create({ ...board, line: slope(60, 300, 400, 300) });
    let bounced = false;
    while (s.time < 1.5 && s.status === 'falling') {
      step(s);
      if (s.vy < -1) bounced = true;
      assert.ok(s.y + s.r <= 296 + 1e-8);
    }
    assert.ok(bounced);
    assert.equal(s.status, 'stuck');
  });
}

test('the round end can deflect the bean, the extended straight line cannot', () => {
  const near = finish(create({ ...desktop, line: slope(120, 260, 220, 260) }));
  const far = finish(create({ ...desktop, line: slope(120, 260, 180, 260) }));
  assert.ok(near.x > desktop.bean.x);
  assert.equal(far.x, desktop.bean.x);
});

test('a fast bean cannot tunnel through a thin line', () => {
  const s = create({ ...desktop, line: slope(0, 200, 400, 200) });
  s.vy = 20000;
  step(s);
  assert.ok(s.y < 200 - s.r && s.vy < 0);
});

test('the outer rim deflects away, the inner rim can bank a shot', () => {
  const drop = x => finish(create({ ...desktop, bean: { ...desktop.bean, x } }));
  const outside = drop(640);
  assert.equal(outside.status, 'missed');
  assert.ok(outside.x < 640);
  assert.equal(drop(665).status, 'won');
});

test('the cup wall blocks a sideways entry below the rim', () => {
  const s = create({ ...desktop, bean: { x: 610, y: 460, r: 30 } });
  s.vx = 800;
  assert.equal(finish(s).status, 'missed');
  assert.ok(s.x < 610);
});

test('starting inside or crossing upwards does not score', () => {
  const start = () => create({ ...desktop, bean: { x: 730, y: 425, r: 30 } });
  assert.equal(finish(start()).status, 'missed');
  const s = start();
  s.vy = -500;
  step(s);
  assert.ok(s.y < desktop.cup.y);
  assert.equal(s.status, 'falling');
  assert.equal(finish(s).status, 'won');
});

function trace(config) {
  const s = create(config);
  const path = [];
  let hit = -1;
  while (s.status === 'falling' && s.time < 5) {
    step(s);
    if (hit === -1 && s.firstBounceHeight !== null) hit = path.length;
    path.push({ x: s.x, y: s.y });
  }
  return { s, path, hit };
}

for (const [name, board, line] of [
  ['desktop', desktop, slope(160, 260, 600, 370)],
  ['mobile', mobile, slope(60, 300, 220, 360)]
]) {
  test(name + ' repeats each trajectory three times and diverges only after contact', () => {
    const trials = [0.24, 0.78].map(restitution => {
      const config = { ...board, line, restitution };
      const run = trace(config);
      assert.deepEqual(trace(config), run);
      assert.deepEqual(trace(config), run);
      assert.equal(run.s.status, 'won');
      assert.ok(run.hit > 0);

      // Independently locate the first local maximum on the sampled path.
      let peak = run.hit;
      while (run.path[peak + 1]?.y < run.path[peak].y) peak++;
      assert.deepEqual(run.s.firstPeak, run.path[peak]);
      assert.equal(run.s.firstBounceHeight, run.path[run.hit].y - run.path[peak].y);
      const reverse = finish(create({ ...config, line: { ...line, a: line.b, b: line.a } }));
      assert.ok(Math.abs(reverse.firstBounceHeight - run.s.firstBounceHeight) < 1e-8);
      return run;
    });
    const [soft, hard] = trials;
    assert.equal(soft.hit, hard.hit);
    assert.deepEqual(soft.path.slice(0, soft.hit + 1), hard.path.slice(0, hard.hit + 1));
    assert.ok(hard.s.firstBounceHeight - soft.s.firstBounceHeight > 40);
  });
}

test('Day 1 guide shots still follow the default 0.24 trajectory', () => {
  for (const [board, line, ticks] of [
    [desktop, slope(160, 240, 600, 370), 236],
    [mobile, slope(60, 240, 240, 400), 122]
  ]) {
    const run = trace({ ...board, line });
    assert.equal(run.s.status, 'won');
    assert.equal(run.path.length, ticks);
    assert.deepEqual(trace({ ...board, line, restitution: 0.24 }), run);
  }
});

test('zero restitution counts a contact with no lift, distinct from missing the ramp', () => {
  const flat = slope(60, 300, 400, 300);
  const s = finish(create({ ...desktop, line: flat, restitution: 0 }));
  assert.equal(s.firstBounceHeight, 0);
  assert.deepEqual(s.firstPeak, { x: desktop.bean.x, y: 300 - 4 - desktop.bean.r });
  const steep = finish(create({ ...mobile, line: slope(60, 240, 240, 400) }));
  assert.equal(steep.firstBounceHeight, 0);
  assert.equal(steep.status, 'won');
});

test('a rounded endpoint counts, an untouched line and a bank off the cup do not', () => {
  const endpoint = slope(120, 260, 220, 260);
  const hit = finish(create({ ...desktop, line: endpoint, restitution: 0.78 }));
  assert.ok(hit.firstBounceHeight > 0);
  const short = slope(120, 260, 180, 260);
  for (const x of [240, 665]) {
    const s = finish(create({ ...desktop, line: short, bean: { ...desktop.bean, x } }));
    assert.equal(s.firstBounceHeight, null);
    assert.equal(s.firstPeak, null);
  }
});
