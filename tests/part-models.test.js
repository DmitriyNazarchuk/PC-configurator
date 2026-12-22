import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { Box3, Vector3 } from 'three';
import { catalog } from '../lib/catalog.js';
import { BOARD_HEIGHTS, FAN_DEPTH, caseSeats, caseStyle } from '../src/models/case-specs.js';
import {
  AIR_COOLERS,
  BOARD_STYLES,
  COOLER_SEAT,
  DIMM_U,
  GPU_STYLES,
  PSU_STYLES,
  RAM_LIFT,
  RAM_STYLES,
  SOCKET,
  airCoolerGeometry,
  gpuStyle,
  isLiquidCooler,
  psuStyle,
  ramStyle,
} from '../src/models/part-specs.js';
import { createAssets } from '../src/models/kit.js';
import { computeLayout } from '../src/models/layout.js';
import { buildCables, buildPart } from '../src/models/parts.js';
import { PERIPHERAL_MODELS, buildPeripheral } from '../src/models/peripherals.js';
import { getCuratedBuilds } from '../src/curatedBuilds.js';
import { PERIPHERALS } from '../src/peripherals.js';

// The models only need a canvas to paint labels on; the paint itself is not under test.
const paint = new Proxy(
  {},
  {
    get: (target, key) => {
      if (key in target) return target[key];
      if (key === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
      if (String(key).startsWith('create')) return () => ({ addColorStop() {} });
      return () => {};
    },
  },
);
globalThis.document = { createElement: () => ({ getContext: () => paint }) };

const byCategory = (category) => catalog.items.filter((item) => item.category === category);
const cases = byCategory('case');
const forms = (item) => item.supportedFormFactors.filter((form) => BOARD_HEIGHTS[form]);

test('every catalog part has its own model', () => {
  const styles = {
    gpu: GPU_STYLES,
    motherboard: BOARD_STYLES,
    psu: PSU_STYLES,
    ram: RAM_STYLES,
  };
  for (const [category, known] of Object.entries(styles))
    byCategory(category).forEach((item) => assert.ok(known[item.id], item.id));
  byCategory('cooler')
    .filter((item) => !isLiquidCooler(item))
    .forEach((item) => assert.ok(AIR_COOLERS[item.id], item.id));
});

test('unknown parts fall back to a similar model', () => {
  assert.equal(gpuStyle({ id: 'x', name: 'Radeon RX 7600', length: 200 }).model, 'pulse');
  assert.equal(gpuStyle({ id: 'x', name: 'GeForce RTX 5060', length: 200 }).model, 'dual');
  assert.ok(psuStyle({ id: 'x', capacity: 550 }).length);
  assert.ok(ramStyle({ id: 'x', name: 'Memory', specs: '' }).height);
});

for (const item of cases) {
  const style = caseStyle(item);
  const seats = caseSeats(style);

  test(`${item.id}: every graphics card hangs clear of the shroud, fans and glass`, () => {
    for (const form of forms(item)) {
      const layout = computeLayout(style, { formFactor: form });
      const below = seats.fans.filter((fan) => fan.id.startsWith('bottom'));
      const floor = Math.max(
        seats.shroudTop,
        ...below.map((fan) => fan.position[1] + FAN_DEPTH / 2),
      );
      for (const gpu of byCategory('gpu').filter((card) => card.length <= item.maxGpuLength)) {
        const g = layout.gpu(gpu);
        assert.ok(g.bottom > floor, `${gpu.id} ${form}: ${g.bottom}`);
        // The cable plug and its bend need 25 mm in front of the card; upright cards need air.
        const gap = g.upright ? 0.03 : 0.025;
        assert.ok(g.edgeZ + gap < seats.glassZ, `${gpu.id}: ${seats.glassZ - g.edgeZ}`);
        if (g.upright) {
          // Their plug stays below the memory, and the back clears the slots on the board.
          const memory = Math.max(...byCategory('ram').map((ram) => ramStyle(ram).height));
          const dimmBottom = seats.y0 - 0.1605;
          assert.ok(g.top + 0.016 < dimmBottom || g.z0 > seats.zb + memory + RAM_LIFT + 0.012);
          assert.ok(g.z0 > seats.zb + 0.022, `${gpu.id}: riser`);
        }
        assert.ok(g.x0 + g.length <= seats.gpuX + seats.maxGpu + 1e-9);
      }
    }
  });

  test(`${item.id}: tower coolers clear the memory, graphics card, rear fan and glass`, () => {
    const layouts = forms(item).map((form) => computeLayout(style, { formFactor: form }));
    for (const cooler of byCategory('cooler').filter((c) => !isLiquidCooler(c))) {
      if (cooler.height > item.maxCoolerHeight) continue;
      const g = airCoolerGeometry(cooler, seats.maxCooler);
      const tallest = Math.max(...byCategory('ram').map((ram) => ramStyle(ram).height)) + RAM_LIFT;
      for (const fan of g.fans) {
        const reach = SOCKET[0] + fan.x + FAN_DEPTH / 2;
        const bottom = COOLER_SEAT + fan.z - fan.size / 2;
        if (reach > DIMM_U[1] - 0.004)
          assert.ok(bottom > tallest, `${cooler.id}: ${bottom} > ${tallest}`);
        assert.ok(seats.zb + COOLER_SEAT + fan.z + fan.size / 2 <= seats.glassZ - 0.0005);
      }
      // An open frame has no fan behind the cooler, only the edge of the wall.
      const fan = seats.fans.find(({ id }) => id === 'rear');
      const rear = fan ? fan.position[0] + FAN_DEPTH / 2 : seats.rearX;
      const [thickness, width] = g.style.tower;
      assert.ok(seats.x0 + SOCKET[0] + g.towers[0] - thickness / 2 > rear, cooler.id);
      for (const layout of layouts)
        for (const gpu of byCategory('gpu'))
          assert.ok(seats.y0 - SOCKET[1] - width / 2 > layout.gpu(gpu).top, cooler.id);
    }
  });
}

/** Fails on broken vertices or normals; returns the number of draw calls. */
function checkGeometry(group, id) {
  let draws = 0;
  group.traverse((object) => {
    if (!object.isMesh) return;
    draws += 1;
    const { position, normal } = object.geometry.attributes;
    assert.equal(position.count, normal.count, id);
    assert.ok(position.array.every(Number.isFinite), `${id}: broken vertex`);
    assert.ok(normal.array.every(Number.isFinite), `${id}: broken normal`);
  });
  return draws;
}

test('models have sound geometry and stay cheap to draw', () => {
  const assets = createAssets();
  const style = caseStyle(cases[0]);
  const budget = {
    case: 45,
    motherboard: 48,
    gpu: 28,
    cooler: 24,
    psu: 16,
    ram: 10,
    storage: 9,
    cpu: 6,
  };
  for (const product of catalog.items.filter((item) => budget[item.category])) {
    const own = product.category === 'case' ? caseStyle(product) : style;
    const layout = computeLayout(own, product.category === 'motherboard' ? product : null);
    const group = buildPart(product.category, product, layout, own, assets);
    const draws = checkGeometry(group, product.id);
    assert.ok(draws <= budget[product.category], `${product.id}: ${draws} draw calls`);
  }
  const layout = computeLayout(style, { formFactor: 'ATX' });
  const cables = buildCables(true, byCategory('gpu')[0], layout, style, assets);
  assert.ok(cables.children.length <= 4);
});

test('every peripheral has a model of its real size, standing on the desk', () => {
  // Largest side in metres: from, to.
  const sizes = { keyboard: [0.3, 0.42], mouse: [0.11, 0.2], monitor: [0.5, 0.85] };
  assert.deepEqual(PERIPHERAL_MODELS.toSorted(), PERIPHERALS.map((item) => item.id).toSorted());
  for (const { id, type } of PERIPHERALS) {
    const assets = createAssets();
    const group = buildPeripheral(id, assets);
    const draws = checkGeometry(group, id);
    assert.ok(draws <= 45, `${id}: ${draws} draw calls`);
    const bounds = new Box3().setFromObject(group);
    const longest = Math.max(...bounds.getSize(new Vector3()).toArray());
    assert.ok(longest > sizes[type][0] && longest < sizes[type][1], `${id}: ${longest}`);
    assert.ok(Math.abs(bounds.min.y) < 0.002, `${id} stands at ${bounds.min.y}`);
    assets.dispose();
  }
});

test('ready-made builds are compatible, and everything on show has its photo', () => {
  const builds = getCuratedBuilds();
  for (const build of builds) {
    assert.equal(build.compatibility.compatible, true, build.id);
    assert.ok(caseStyle(build.byCategory.case).model, build.id);
  }
  for (const { poster } of [...builds, ...PERIPHERALS])
    assert.ok(existsSync(new URL(`../public${poster}`, import.meta.url)), poster);
});
