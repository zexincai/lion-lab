(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const board = $('board');
  const physics = window.CoffeePhysics;
  const portrait = matchMedia('(max-aspect-ratio: 1/1)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const intro = '拖动画一条斜坡，松手让咖啡豆落进杯里';
  const layouts = {
    wide: {
      width: 1000, height: 560, bean: { x: 240, y: 125, r: 30 },
      cup: { x: 730, y: 423, halfWidth: 74, depth: 98 },
      firstTip: { x: 555, y: 336 },
      guide: { a: { x: 160, y: 240 }, b: { x: 600, y: 370 } }
    },
    tall: {
      width: 520, height: 660, bean: { x: 110, y: 140, r: 28 },
      cup: { x: 362, y: 514, halfWidth: 65, depth: 88 },
      firstTip: { x: 196, y: 348 },
      guide: { a: { x: 60, y: 240 }, b: { x: 240, y: 400 } }
    }
  };
  let layout, round, line, pointer, prevTime, frame, elapsed;
  let phase = 'ready', hits = 0, hint = false;
  const clamp = (n, max) => Math.max(0, Math.min(n, max));
  const move = (node, x, y, scale = 1, angle = 0) =>
    node.setAttribute('transform', 'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + scale + ')');

  function message(next, text) {
    phase = board.dataset.phase = next;
    $('message').textContent = text;
  }

  // Short effects are synthesized only in response to a gesture or collision.
  let ctx;
  let audible = true;
  try { audible = localStorage.getItem('coffee.sound') !== 'off'; } catch {}
  function soundButton() {
    $('sound').setAttribute('aria-pressed', audible);
    $('sound').title = audible ? '关闭音效' : '打开音效';
  }
  function unlock() {
    if (!audible || !window.AudioContext) return;
    try {
      ctx ??= new AudioContext();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch { /* Gameplay works without audio. */ }
  }
  function pop(from, to, duration, volume = .07) {
    if (!audible || !ctx) return;
    const t = ctx.currentTime;
    const tone = ctx.createOscillator(), gain = ctx.createGain();
    tone.frequency.setValueAtTime(from, t);
    tone.frequency.exponentialRampToValueAtTime(to, t + duration);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    tone.connect(gain).connect(ctx.destination);
    tone.start(t);
    tone.stop(t + duration);
  }
  $('sound').onclick = () => {
    audible = !audible;
    try { localStorage.setItem('coffee.sound', audible ? 'on' : 'off'); } catch {}
    unlock();
    soundButton();
    pop(540, 830, .1);
  };
  soundButton();

  function placeBean({x, y, angle = 0}) {
    move($('bean'), x, y, layout.bean.r / 30, angle * 180 / Math.PI);
  }
  function endpoints(node, a, b) {
    node.setAttribute('x1', a.x);
    node.setAttribute('y1', a.y);
    node.setAttribute('x2', b.x);
    node.setAttribute('y2', b.y);
  }
  function paintLine() {
    const { a, b } = line;
    endpoints($('edge'), a, b);
    endpoints($('ink'), a, b);
    move($('start'), a.x, a.y);
    move($('end'), b.x, b.y);
    $('ramp').setAttribute('visibility', 'visible');
  }
  function guide() {
    const { a, b } = layout.guide;
    // Both the introductory gesture and the explicit hint are playable lines.
    const tip = hint ? b : layout.firstTip;
    endpoints($('ghost'), a, tip);
    move($('from'), a.x, a.y);
    move($('pen'), tip.x, tip.y);
    $('guide').setAttribute('visibility', hint || hits === 0 ? 'visible' : 'hidden');
    board.toggleAttribute('data-hint', hint);
    $('hint').setAttribute('aria-pressed', hint);
    $('hint').querySelector('span').textContent = hint ? '收起' : '提示';
  }
  function reset(showHint = false) {
    cancelAnimationFrame(frame);
    if (pointer != null && board.hasPointerCapture(pointer)) board.releasePointerCapture(pointer);
    pointer = round = line = null;
    hint = showHint;
    $('outcome').textContent = '';
    $('confetti').replaceChildren();
    $('ramp').setAttribute('visibility', 'hidden');
    $('bean').setAttribute('visibility', 'visible');
    placeBean(layout.bean);
    guide();
    message('ready', hint ? '从圆点画到铅笔尖，沿虚线试试看' : intro);
  }
  function sizeBoard() {
    layout = portrait.matches ? layouts.tall : layouts.wide;
    const { width, height, bean, cup } = layout;
    $('world').setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    move($('cup'), cup.x, cup.y, cup.halfWidth / 74);
    move($('accents'), bean.x, bean.y, bean.r / 30);
    reset();
  }
  portrait.addEventListener('change', sizeBoard);
  sizeBoard();

  function celebrate() {
    if (reduced.matches) return;
    const {x, y} = layout.cup;
    for (let i = 0; i < 16; i++) {
      const spark = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      spark.setAttribute('href', '#spark');
      spark.setAttribute('x', x);
      spark.setAttribute('y', y);
      spark.style.transformOrigin = x + 'px ' + y + 'px';
      $('confetti').append(spark);
      const dx = (i % 2 ? 1 : -1) * (30 + i * 7);
      const dy = -(80 + (i * 41) % 104);
      const anim = spark.animate([
        {transform: 'scale(.15)', opacity: 0},
        {transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + (.4 + i % 4 * .18) + ')', opacity: 1, offset: .48},
        {transform: 'translate(' + dx * 1.3 + 'px,' + (dy + 60) + 'px) scale(.1)', opacity: 0}
      ], {duration: 690 + i * 20, easing: 'ease-out'});
      anim.onfinish = () => spark.remove();
    }
  }
  function finish() {
    // Scoring happens once, on exit from the running animation.
    if (round.status === 'won') {
      $('points').textContent = ++hits;
      $('bean').setAttribute('visibility', 'hidden');
      $('outcome').textContent = '接住啦！ +1';
      message('won', '成功入杯！再画一笔，挑战下一颗');
      pop(590, 1540, .24);
      celebrate();
    } else {
      const stuck = round.status === 'stuck';
      if (!stuck) $('bean').setAttribute('visibility', 'hidden');
      $('outcome').textContent = stuck ? '卡住啦！' : '再试一次！';
      message(round.status, stuck ? '让斜坡再陡一点，直接画一条新的吧' : '没接住，调整一下斜坡再画一笔');
      pop(240, 95, .17);
    }
  }
  function advance(now) {
    elapsed += Math.min((now - prevTime) / 1000, .08);
    prevTime = now;
    if (!$('guidebook').open && !document.hidden) {
      while (elapsed >= physics.DT && round.status === 'falling') {
        const vy = round.vy;
        physics.step(round);
        if (vy - round.vy > 135) pop(330, 160, .09, .045);
        elapsed -= physics.DT;
      }
      placeBean(round);
      if (round.status !== 'falling') return finish();
    } else elapsed = 0;
    frame = requestAnimationFrame(advance);
  }
  function release() {
    if (Math.hypot(line.b.x - line.a.x, line.b.y - line.a.y) < 24) {
      reset(hint);
      $('message').textContent = '线太短啦，按住再拖远一点';
      return;
    }
    hint = false;
    guide();
    $('guide').setAttribute('visibility', 'hidden');
    message('falling', '咖啡豆出发啦…');
    pop(520, 320, .08);
    round = physics.create({ ...layout, line });
    elapsed = 0;
    prevTime = performance.now();
    frame = requestAnimationFrame(advance);
  }
  function draw() {
    message('drawing', '松开手，让咖啡豆顺着斜坡滚下去');
    if (!hint) $('guide').setAttribute('visibility', 'hidden');
    paintLine();
  }
  function point(event) {
    const r = board.getBoundingClientRect();
    return { x: clamp((event.clientX - r.left) * layout.width / r.width, layout.width),
             y: clamp((event.clientY - r.top) * layout.height / r.height, layout.height) };
  }
  board.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0 || phase === 'falling' || pointer != null) return;
    unlock();
    reset(hint);
    pointer = e.pointerId;
    board.setPointerCapture(pointer);
    line = { a: point(e), b: point(e), radius: 4 };
    draw();
  };
  board.onpointermove = e => {
    if (e.pointerId !== pointer) return;
    line.b = point(e);
    paintLine();
  };
  board.onpointerup = e => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    line.b = point(e);
    paintLine();
    release();
  };
  board.onlostpointercapture = board.onpointercancel = e => {
    if (e.pointerId === pointer) reset(hint);
  };
  board.oncontextmenu = e => e.preventDefault();

  function retry() {
    unlock();
    reset();
    pop(270, 490, .09);
    if (!reduced.matches) $('bean').animate([{opacity: 0}, {opacity: 1}], {duration: 260});
  }
  $('retry').onclick = retry;
  $('hint').onclick = () => reset(!hint);
  $('help').onclick = () => $('guidebook').showModal();
  $('guidebook').onclick = e => { if (e.target === $('guidebook')) $('guidebook').close(); };
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || $('guidebook').open || pointer != null) return;
    if (e.key.toLowerCase() === 'r' || e.key === 'Escape') return retry();
    if (e.target !== board || phase === 'falling') return;
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (phase === 'drawing' && !e.repeat) { unlock(); release(); }
      else if (!e.repeat) $('message').textContent = '用方向键移动斜坡，再按空格落豆';
      return;
    }
    const directions = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] };
    if (!Object.hasOwn(directions, e.key)) return;
    e.preventDefault();
    if (phase !== 'drawing') {
      reset(hint);
      line = { a: {...layout.guide.a}, b: {...layout.guide.b}, radius: 4 };
      draw();
      $('message').textContent = '方向键移动，Shift 调末端，空格落豆';
    }
    const [dx, dy] = directions[e.key];
    for (const p of e.shiftKey ? [line.b] : [line.a, line.b]) {
      p.x = clamp(p.x + 5 * dx, layout.width);
      p.y = clamp(p.y + 5 * dy, layout.height);
    }
    paintLine();
  });
})();
