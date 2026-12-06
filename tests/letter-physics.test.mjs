import test from 'node:test';
import assert from 'node:assert/strict';
import { makeBody, placeAttached, swing, releaseBar, stepBody, angleDelta } from '../wordle/lib/letter-physics.mjs';

test('the tile rests outside the I with room for a connecting bar', () => {
  const body = makeBody();
  placeAttached(body, { x: 300, y: 100 }, 46);
  assert.equal(body.x, 346);
  assert.equal(body.y, 100);
  for (let i = 0; i < 600; i++) stepBody(body, 1 / 60, { width: 800, height: 600 }, 60);
  assert.equal(body.mode, 'attached');
  assert.equal(body.angle, 0);
  assert.equal(body.stress, 0);
});

test('gentle repositioning does not snap the bar, repeated fast swings do', () => {
  const gentle = makeBody();
  for (let i = 0; i < 10; i++) assert.equal(swing(gentle, i % 2 ? .3 : -.3, 2), false);
  const active = makeBody();
  let broken = false;
  for (let i = 0; i < 6; i++) broken ||= swing(active, i % 2 ? 1.2 : -1.2, .1);
  assert.equal(broken, true);
  placeAttached(active, { x: 300, y: 100 }, 46);
  releaseBar(active, 46);
  assert.equal(active.mode, 'loose');
  assert.ok(Math.hypot(active.vx, active.vy) > 100);
});

test('crossing the angle wrap does not cause a false violent swing', () => {
  assert.ok(Math.abs(angleDelta(-Math.PI + .01, Math.PI - .01) - .02) < 1e-10);
});

test('a released tile falls, bounces and remains reachable inside a phone viewport', () => {
  const body = makeBody();
  body.x = 240; body.y = 150;
  releaseBar(body, 40);
  stepBody(body, .05, { width: 320, height: 568 }, 48);
  assert.ok(body.y > 150);
  body.vx = 2000; body.vy = -1200; body.spin = 15;
  let bounced = false;
  for (let i = 0; i < 1200; i++) {
    const vy = body.vy;
    stepBody(body, 1 / 60, { width: 320, height: 568 }, 48);
    if (vy > 100 && body.vy < 0) bounced = true;
    assert.ok(body.x >= 24 && body.x <= 296);
    assert.ok(body.y >= 24 && body.y <= 544);
    assert.ok(Number.isFinite(body.rotation));
  }
  assert.equal(bounced, true);
  assert.equal(body.mode, 'loose');
});

test('suspension and resize do not fling a tile offscreen', () => {
  const body = makeBody(); body.x = 1500; body.y = 900;
  releaseBar(body, 40);
  stepBody(body, 500, { width: 320, height: 568 }, 48);
  assert.ok(body.x <= 296 && body.y <= 544);
  assert.ok(Number.isFinite(body.x));
});
