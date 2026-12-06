import { makeBody, placeAttached, swing, releaseBar, stepBody, clamp } from './letter-physics.mjs?v=toy-1';

// The sixth letter lives in its own fixed layer. The five board cells never move.
export function createLetterToy(tile, anchorTile, { reducedMotion = false, announce = () => {} } = {}) {
  const body = makeBody();
  const layer = document.createElement('div'); layer.className = 'letter-toy';
  const bar = document.createElement('button');
  bar.className = 'letter-bar'; bar.type = 'button';
  bar.setAttribute('aria-label', 'Swing the bar connecting I and D');
  bar.title = 'Grab and swing';
  const carrier = document.createElement('div'); carrier.className = 'letter-carrier';
  carrier.dataset.motion = 'attached'; carrier.tabIndex = 0;
  carrier.setAttribute('role', 'group'); carrier.setAttribute('aria-label', 'D tile attached to I');
  carrier.append(tile); layer.append(bar, carrier); document.body.append(layer);

  let anchor = { x: 0, y: 0 }, size = 0, length = 0, gap = 16;
  let held = null, disposed = false, frame = 0, last = 0, flightStart = null;
  const viewport = () => ({ width: document.documentElement.clientWidth, height: window.innerHeight });

  function measure() {
    const rect = anchorTile.getBoundingClientRect();
    if (!rect.width || !rect.height) { layer.hidden = true; return false; }
    layer.hidden = false;
    size = rect.width; gap = Math.max(14, Math.min(20, size * .3)); length = gap + size / 2;
    anchor = { x: rect.right, y: rect.top + rect.height / 2 };
    carrier.style.width = `${size}px`; carrier.style.height = `${rect.height}px`;
    return true;
  }

  function paint(now) {
    if (body.mode === 'attached') {
      placeAttached(body, anchor, length);
      const progress = reducedMotion ? 1 : clamp((now - flightStart) / 600, 0, 1);
      const fly = (1 - progress) ** 3 * (viewport().width - body.x + size);
      carrier.style.transform = `translate(${body.x - size / 2 + fly}px,${body.y - size / 2}px) rotate(${body.angle}rad)`;
      bar.style.left = `${anchor.x}px`; bar.style.top = `${anchor.y}px`;
      bar.style.width = `${gap}px`;
      bar.style.transform = `translateY(-50%) rotate(${body.angle}rad)`;
      bar.style.opacity = String(progress);
      bar.style.setProperty('--bar-stress', String(clamp(body.stress / 6.2, 0, 1)));
      bar.dataset.stress = body.stress.toFixed(2);
    } else {
      carrier.style.transform = `translate(${body.x - size / 2}px,${body.y - size / 2}px) rotate(${body.rotation}rad)`;
    }
  }

  function snap() {
    placeAttached(body, anchor, length);
    releaseBar(body, length);
    held = null;
    bar.hidden = true;
    carrier.dataset.motion = 'loose';
    carrier.setAttribute('aria-label', 'Loose D tile. Drag and release to throw.');
    carrier.title = 'Pick up and throw';
    announce('The bar broke. You can pick up and throw the D.');
  }

  function tick(now) {
    if (disposed) return;
    const dt = last ? (now - last) / 1000 : 0; last = now;
    if (measure()) {
      if (flightStart === null) flightStart = now;
      if (!held) stepBody(body, dt, viewport(), size);
      paint(now);
    }
    frame = requestAnimationFrame(tick);
  }

  function begin(event, target) {
    if (event.button !== 0 || held || !measure()) return;
    if (target === 'bar' && body.mode !== 'attached') return;
    if (target === 'tile' && body.mode === 'attached') return;
    event.preventDefault(); event.stopPropagation();
    flightStart = -Infinity;
    const now = performance.now();
    held = { id: event.pointerId, target, x: event.clientX, y: event.clientY, time: now,
      offsetX: event.clientX - body.x, offsetY: event.clientY - body.y,
      angleOffset: Math.atan2(event.clientY - anchor.y, event.clientX - anchor.x) - body.angle };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    if (target === 'tile') {
      body.mode = 'dragging'; body.vx = body.vy = body.spin = 0;
      carrier.dataset.motion = 'dragging';
    }
  }

  function move(event) {
    if (!held || held.id !== event.pointerId) return;
    event.preventDefault(); event.stopPropagation();
    const now = performance.now(), dt = Math.max((now - held.time) / 1000, 1 / 120);
    if (held.target === 'bar') {
      const angle = Math.atan2(event.clientY - anchor.y, event.clientX - anchor.x) - held.angleOffset;
      if (swing(body, angle, dt)) { snap(); paint(now); return; }
    } else {
      const bounds = viewport();
      const x = clamp(event.clientX - held.offsetX, size / 2, bounds.width - size / 2);
      const y = clamp(event.clientY - held.offsetY, size / 2, bounds.height - size / 2);
      body.vx = body.vx * .25 + clamp((x - body.x) / dt, -2200, 2200) * .75;
      body.vy = body.vy * .25 + clamp((y - body.y) / dt, -2200, 2200) * .75;
      body.x = x; body.y = y;
      body.rotation += body.vx * dt / 500;
    }
    held.time = now; held.x = event.clientX; held.y = event.clientY;
    paint(now);
  }

  function end(event) {
    if (!held || (event?.pointerId !== undefined && held.id !== event.pointerId)) return;
    if (held.target === 'tile') {
      body.mode = 'loose';
      if (!event || event.type === 'pointercancel' || performance.now() - held.time > 120) body.vx = body.vy = 0;
      body.spin = body.vx / 160;
      carrier.dataset.motion = 'loose';
    }
    held = null;
  }

  bar.addEventListener('pointerdown', event => begin(event, 'bar'));
  carrier.addEventListener('pointerdown', event => begin(event, 'tile'));
  for (const element of [bar, carrier]) {
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', end);
    element.addEventListener('pointercancel', end);
    element.addEventListener('lostpointercapture', end);
    element.addEventListener('dragstart', event => event.preventDefault());
  }
  // Keyboard users can also swing the bar and toss the loose letter.
  bar.addEventListener('keydown', event => {
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    const direction = ['ArrowUp', 'ArrowLeft'].includes(event.key) ? -1 : 1;
    if (swing(body, body.angle + direction * .7, .08)) snap();
  });
  carrier.addEventListener('keydown', event => {
    if (body.mode === 'attached' || !event.key.startsWith('Arrow')) return;
    event.preventDefault(); event.stopPropagation();
    body.vx += event.key === 'ArrowLeft' ? -500 : event.key === 'ArrowRight' ? 500 : 0;
    body.vy = event.key === 'ArrowUp' ? -950 : event.key === 'ArrowDown' ? 500 : -650;
    body.spin = body.vx / 160;
  });
  window.addEventListener('blur', end);
  frame = requestAnimationFrame(tick);
  return {
    destroy() {
      disposed = true; cancelAnimationFrame(frame); window.removeEventListener('blur', end);
      layer.remove(); held = null;
    }
  };
}
