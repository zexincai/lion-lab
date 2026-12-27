// Screen coordinates: +y points down, positive angles rotate clockwise.
(() => {
  'use strict';

  const DT = 1 / 120;

  function create({ width, height, bean, cup, line, restitution = 0.24 }) {
    const { x, y, r } = bean;
    const lip = r * 0.15;
    const surfaces = [];
    if (line) surfaces.push({ ...line, isRamp: true });
    // The inside faces, not the centres of the rounded walls, define the opening.
    for (const side of [-1, 1]) {
      const wallX = cup.x + side * (cup.halfWidth + lip);
      surfaces.push({
        a: { x: wallX, y: cup.y },
        b: { x: wallX, y: cup.y + cup.depth },
        radius: lip
      });
    }
    return {
      x, y, r, vx: 0, vy: 0, angle: 0, spin: 0, time: 0, status: 'falling',
      width, height, cup, surfaces, gravity: height * 2.6, restitution,
      firstBounceHeight: null, firstPeak: null, risingFrom: null,
      anchorX: x, anchorY: y, anchorTime: 0
    };
  }

  function collide(s, { a, b, radius = 0 }) {
    // Clamping the projection includes both round end caps.
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const length2 = dx * dx + dy * dy;
    const u = length2 ? ((s.x - a.x) * dx + (s.y - a.y) * dy) / length2 : 0;
    const t = Math.min(1, Math.max(0, u));
    const ox = s.x - (a.x + t * dx);
    const oy = s.y - (a.y + t * dy);
    const dist = Math.hypot(ox, oy);
    const gap = s.r + radius - dist;
    if (gap <= 0) return;

    let nx, ny;
    if (dist > 1e-8) {
      nx = ox / dist;
      ny = oy / dist;
    } else {
      // If drawn through the exact centre, separate towards the upper side.
      const direction = Math.sign(dx || dy);
      nx = length2 ? direction * dy / Math.sqrt(length2) : 0;
      ny = length2 ? -direction * dx / Math.sqrt(length2) : -1;
    }
    s.x += nx * gap;
    s.y += ny * gap;

    const normalSpeed = s.vx * nx + s.vy * ny;
    if (normalSpeed >= 0) return;
    // Suppress tiny rebounds at rest. A rolling disc has inertia m*r²/2,
    // so one third of its contact slip cancels the slip via translation + spin.
    const bounce = -normalSpeed > 0.2 * Math.sqrt(s.gravity * s.r) ? s.restitution : 0;
    const impulse = -(1 + bounce) * normalSpeed;
    const slip = -ny * s.vx + nx * s.vy - s.spin * s.r;
    const friction = Math.max(-0.38 * impulse, Math.min(0.38 * impulse, -slip / 3));
    s.vx += nx * impulse - ny * friction;
    s.vy += ny * impulse + nx * friction;
    s.spin -= 2 * friction / s.r;
    return true;
  }

  // Measure the first uninterrupted rise of the centre after it hits the
  // drawn ramp. A later impulse (including a bank off the cup) ends the rise.
  function resolveContacts(s) {
    for (const surface of s.surfaces) {
      if (!collide(s, surface)) continue;
      s.risingFrom = null;
      if (surface.isRamp && s.firstBounceHeight === null) {
        s.firstBounceHeight = 0;
        s.firstPeak = { x: s.x, y: s.y };
        if (s.vy < 0) s.risingFrom = s.y;
      }
    }
    if (s.risingFrom === null) return;
    if (s.vy >= 0) {
      s.risingFrom = null;
    } else if (s.y < s.firstPeak.y) {
      s.firstBounceHeight = s.risingFrom - s.y;
      s.firstPeak = { x: s.x, y: s.y };
    }
  }

  function step(s) {
    if (s.status !== 'falling') return s;
    s.time += DT;
    // Subdivide fast motion so the bean cannot skip a thin line or a rim.
    const travel = (Math.hypot(s.vx, s.vy) + s.gravity * DT) * DT;
    const count = Math.max(1, Math.ceil(travel / (s.r * 0.25)));
    const dt = DT / count;
    for (let i = 0; i < count; i++) {
      const previousY = s.y;
      s.vy += s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.angle += s.spin * dt;
      resolveContacts(s);

      const { cup, r } = s;
      if (previousY < cup.y && s.y >= cup.y && s.vy > 0 &&
          Math.abs(s.x - cup.x) + r <= cup.halfWidth + 1e-8) {
        s.status = 'won';
        return s;
      }
      if (s.x < -r || s.x > s.width + r || s.y > s.height + r) {
        s.status = 'missed';
        return s;
      }
    }

    // Look at net progress, not a single slow frame at the top of a bounce.
    if (Math.hypot(s.x - s.anchorX, s.y - s.anchorY) > s.r * 0.15) {
      s.anchorX = s.x;
      s.anchorY = s.y;
      s.anchorTime = s.time;
    }
    if (s.time - s.anchorTime >= 0.4 || s.time >= 4.5) s.status = 'stuck';
    return s;
  }

  const CoffeePhysics = Object.freeze({ create, step, DT });
  if (typeof module === 'object' && module.exports) module.exports = CoffeePhysics;
  else globalThis.CoffeePhysics = CoffeePhysics;
})();
