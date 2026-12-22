import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalog } from '../lib/catalog.js';
import {
  BOARD_HEIGHTS,
  BOARD_WIDTH,
  CASE_STYLES,
  FAN_DEPTH,
  PSU_SIZE,
  RADIATOR,
  caseSeats,
  caseStyle,
  radiatorSeat,
} from '../src/models/case-specs.js';

const byCategory = (category) => catalog.items.filter((item) => item.category === category);
const cases = byCategory('case');

/** Axis-aligned box of a fan, as [min, max] per axis. */
function fanBox({ size, position, normal }) {
  return position.map((centre, axis) => {
    const along = Math.abs(normal[axis]);
    const half = (along * FAN_DEPTH + Math.sqrt(1 - along ** 2) * size) / 2;
    return [centre - half, centre + half];
  });
}
const overlaps = (a, b) => a.every(([min, max], axis) => min < b[axis][1] && max > b[axis][0]);

test('every catalog case has its own model', () => {
  cases.forEach((item) => assert.ok(CASE_STYLES[item.id], item.id));
  const models = cases.map((item) => caseStyle(item).model);
  assert.equal(new Set(models).size, models.length);
});

for (const item of cases) {
  const style = caseStyle(item);
  const seats = caseSeats(style);

  test(`${item.id}: the largest listed graphics card and cooler fit`, () => {
    assert.ok(seats.maxGpu * 1000 >= item.maxGpuLength, `GPU ${seats.maxGpu}`);
    assert.ok(seats.maxCooler * 1000 >= item.maxCoolerHeight, `cooler ${seats.maxCooler}`);
  });

  test(`${item.id}: the board clears the floor, shroud and fans`, () => {
    const form = item.supportedFormFactors.includes('ATX') ? 'ATX' : 'mATX';
    const bottom = seats.y0 - BOARD_HEIGHTS[form];
    assert.ok(bottom > seats.shroudTop, `${bottom} > ${seats.shroudTop}`);
    const board = [
      [seats.x0, seats.x0 + BOARD_WIDTH],
      [bottom, seats.y0],
      [seats.trayZ, seats.zb],
    ];
    seats.fans.forEach((fan) => assert.ok(!overlaps(board, fanBox(fan)), fan.id));
  });

  test(`${item.id}: the longest power supply fits its bay`, () => {
    const { psu } = seats;
    const [halfY, halfZ] = psu.upright
      ? [PSU_SIZE.width / 2, PSU_SIZE.height / 2]
      : [PSU_SIZE.height / 2, PSU_SIZE.width / 2];
    assert.ok(psu.y - halfY >= seats.floorY);
    assert.ok(psu.z - halfZ >= -seats.W / 2);
    if (psu.facing === 'glass') {
      // An open frame carries it on the front of the wall, below the card's shelf.
      assert.ok(psu.z - halfZ >= seats.trayZ);
      assert.ok(psu.y + halfY <= seats.verticalGpu.y - 0.0145);
      assert.ok(psu.x + 0.18 + 0.02 <= seats.psuPort.x);
    } else if (psu.upright) assert.ok(psu.z + halfZ <= seats.trayZ - 0.0012);
    else assert.ok(psu.y + halfY <= seats.shroudTop - 0.0012);
    const body = [
      [psu.x, psu.x + 0.18],
      [psu.y - halfY, psu.y + halfY],
      [psu.z - halfZ, psu.z + halfZ],
    ];
    seats.fans.forEach((fan) => assert.ok(!overlaps(body, fanBox(fan)), fan.id));
  });

  test(`${item.id}: every catalog radiator has a seat`, () => {
    for (const size of byCategory('cooler').flatMap((cooler) => cooler.radiator || [])) {
      const seat = radiatorSeat(seats, size);
      assert.ok(seat.sizes.includes(size), `${size}`);
      const length = RADIATOR.lengths[size];
      if (seat.side === 'top') assert.ok(seat.start + length <= seats.D / 2 - 0.004);
      else if (seat.side === 'panel') {
        assert.ok(length <= seats.topY - seats.floorY);
        const edge = seat.x - RADIATOR.width / 2;
        assert.ok((edge - seats.gpuX) * 1000 >= item.maxGpuLength);
        assert.ok(seat.x + RADIATOR.width / 2 <= seats.D / 2);
      } else {
        assert.ok(length <= seats.topY - seats.floorY);
        // The card must still fit behind the radiator, and the shroud must stop short of it.
        const back = seat.x - RADIATOR.thickness / 2;
        assert.ok((back - seats.gpuX) * 1000 >= item.maxGpuLength, `${back - seats.gpuX}`);
        assert.ok(style.shroudEnd <= back);
      }
    }
  });
}
