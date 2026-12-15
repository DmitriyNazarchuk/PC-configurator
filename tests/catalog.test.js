import { test } from 'node:test';
import assert from 'node:assert/strict';
import { catalog, checkCompatibility } from '../lib/catalog.js';
import { createSharedBuild, getSharedBuild } from '../lib/share-build.js';

const pcCase = catalog.items.find((item) => item.category === 'case');
const codes = (parts) => checkCompatibility(parts).warnings.map((w) => w.code);

test('requires a case', () => {
  assert.deepEqual(codes([]), ['NO_CASE']);
});

test('detects a socket mismatch', () => {
  const parts = [
    { category: 'cpu', socket: 'AM5' },
    { category: 'motherboard', socket: 'LGA1700', formFactor: 'ATX' },
  ];
  assert.ok(codes(parts).includes('SOCKET_MISMATCH'));
});

test('allows a GPU exactly at the case limit, rejects a longer one', () => {
  const box = { category: 'case', maxGpuLength: 300 };
  assert.deepEqual(codes([box, { category: 'gpu', length: 300 }]), []);
  assert.deepEqual(codes([box, { category: 'gpu', length: 301 }]), ['GPU_TOO_LONG']);
});

test('a shared build survives a round trip', () => {
  const { id } = createSharedBuild([pcCase.id]);
  assert.deepEqual(getSharedBuild(id).components, [pcCase.id]);
});

test('rejects a broken share ID', () => {
  assert.throws(() => getSharedBuild('BL-broken'), { status: 400 });
});
