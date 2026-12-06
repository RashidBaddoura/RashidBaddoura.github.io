export const BREAK_STRESS = 6.2;
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
export const angleDelta = (next, previous) => Math.atan2(Math.sin(next - previous), Math.cos(next - previous));

export function makeBody() {
  return { mode: 'attached', angle: 0, omega: 0, stress: 0, x: 0, y: 0, vx: 0, vy: 0, rotation: 0, spin: 0 };
}

export function placeAttached(body, anchor, length) {
  body.x = anchor.x + Math.cos(body.angle) * length;
  body.y = anchor.y + Math.sin(body.angle) * length;
}

export function swing(body, angle, seconds) {
  if (body.mode !== 'attached') return false;
  const delta = angleDelta(angle, body.angle);
  const speed = delta / Math.max(seconds, 1 / 120);
  body.omega = clamp(speed, -24, 24);
  body.angle += delta;
  // Slow repositioning is gentle. Several energetic swings fatigue the bar.
  body.stress += Math.abs(delta) * Math.min(1, Math.abs(speed) / 2);
  return body.stress >= BREAK_STRESS;
}

export function releaseBar(body, length) {
  body.mode = 'loose';
  body.vx = -Math.sin(body.angle) * length * body.omega;
  body.vy = Math.cos(body.angle) * length * body.omega;
  body.rotation = body.angle;
  body.spin = body.omega * .65;
}

export function stepBody(body, seconds, bounds, size) {
  // Substeps prevent large jumps after tab suspension and at low frame rates.
  let remaining = Math.min(Math.max(seconds, 0), .05);
  while (remaining > 0) {
    const dt = Math.min(remaining, 1 / 120);
    remaining -= dt;
    if (body.mode === 'attached') {
      body.omega += (-28 * Math.sin(body.angle) - 5 * body.omega) * dt;
      body.angle += body.omega * dt;
      body.stress = Math.max(0, body.stress - .12 * dt);
      continue;
    }
    if (body.mode !== 'loose') continue;
    body.vy += 1800 * dt;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    body.rotation += body.spin * dt;
    body.vx *= Math.exp(-.16 * dt);
    body.spin *= Math.exp(-.3 * dt);
    const radius = size / 2 * (Math.abs(Math.cos(body.rotation)) + Math.abs(Math.sin(body.rotation)));
    const left = radius + 4, right = Math.max(left, bounds.width - radius - 4);
    const top = radius + 4, bottom = Math.max(top, bounds.height - radius - 8);
    if (body.x < left) { body.x = left; body.vx = Math.abs(body.vx) * .65; body.spin *= .7; }
    if (body.x > right) { body.x = right; body.vx = -Math.abs(body.vx) * .65; body.spin *= .7; }
    if (body.y < top) { body.y = top; body.vy = Math.abs(body.vy) * .55; }
    if (body.y > bottom) {
      body.y = bottom;
      body.vy = Math.abs(body.vy) < 95 ? 0 : -Math.abs(body.vy) * .55;
      body.vx *= .94;
      body.spin *= .9;
      if (Math.abs(body.vx) < 4) body.vx = 0;
      if (Math.abs(body.spin) < .05) body.spin = 0;
    }
  }
}
