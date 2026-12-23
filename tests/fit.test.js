import assert from 'node:assert/strict';
import test from 'node:test';
import { boxCorners, fitDistance } from '../src/preview/fit.js';

const corners = boxCorners([-0.23, -0.24, -0.14], [0.23, 0.24, 0.14]);
const pitch = 0.16;

/** The largest part of the picture any corner reaches at this distance; 1 is its edge. */
function reach(distance, { across, up }) {
  let most = 0;
  for (let step = 0; step < 24; step += 1) {
    const yaw = (step * Math.PI) / 12;
    for (const { x, y, z } of corners) {
      const toward = x * Math.sin(yaw) + z * Math.cos(yaw);
      const depth = distance - (y * Math.sin(pitch) + toward * Math.cos(pitch));
      const side = Math.abs(x * Math.cos(yaw) - z * Math.sin(yaw));
      const high = Math.abs(y * Math.cos(pitch) - toward * Math.sin(pitch));
      most = Math.max(most, side / depth / across, high / depth / up);
    }
  }
  return most;
}

test('a case fills a window of any shape and never leaves it while it turns', () => {
  for (const [across, up] of [
    [0.5, 0.28],
    [0.28, 0.28],
    [0.12, 0.28],
    [0.9, 0.1],
  ]) {
    const distance = fitDistance(corners, { pitch, across, up });
    assert.ok(Math.abs(reach(distance, { across, up }) - 1) < 1e-9);
  }
});

test('a smaller window moves the camera further away', () => {
  const near = fitDistance(corners, { pitch, across: 0.4, up: 0.28 });
  const far = fitDistance(corners, { pitch, across: 0.2, up: 0.14 });
  assert.ok(far > near);
});
