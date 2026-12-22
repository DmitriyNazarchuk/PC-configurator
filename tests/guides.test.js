import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { catalog, checkCompatibility, resolveProducts } from '../lib/catalog.js';
import en from '../src/guides/en.js';
import { GUIDES, getGuide } from '../src/guides/index.js';
import sl from '../src/guides/sl.js';

// The shape of an article without its words: both languages must have the same one.
const shape = (article) => ({
  short: article.short.length,
  sections: article.sections.map(({ id, body }) => [
    id,
    body.map((block) => {
      if (typeof block === 'string') return 'text';
      if (block.list) return `list ${block.list.length}`;
      if (block.table) return [block.table.head.length, ...block.table.rows.map((r) => r.length)];
      return Object.keys(block).join();
    }),
  ]),
});

const allText = (value) =>
  typeof value === 'string' ? [value] : Object.values(value).flatMap((part) => allText(part));

test('every guide has a full text in both languages', () => {
  const slugs = GUIDES.map(({ slug }) => slug).sort();
  assert.equal(new Set(slugs).size, slugs.length);
  assert.deepEqual(Object.keys(en).sort(), slugs);
  assert.deepEqual(Object.keys(sl).sort(), slugs);
  for (const guide of GUIDES) {
    assert.deepEqual(shape(sl[guide.slug]), shape(en[guide.slug]), guide.slug);
    for (const field of ['title', 'summary']) assert.ok(guide[field].en && guide[field].sl);
  }
});

test('guides point to things that exist', () => {
  const categories = new Set(catalog.items.map(({ category }) => category));
  for (const guide of GUIDES) {
    assert.ok(guide.type === 'start' || categories.has(guide.type), guide.type);
    assert.ok(existsSync(new URL(`../public${guide.image}`, import.meta.url)), guide.image);
    assert.ok(!Number.isNaN(Date.parse(guide.updated)));
    for (const slug of guide.related) assert.ok(getGuide(slug) && slug !== guide.slug, slug);
    for (const [, url] of guide.sources || []) assert.equal(new URL(url).protocol, 'https:');
  }
});

test('section addresses are unique and do not open a shared build', () => {
  for (const { slug } of GUIDES) {
    const ids = en[slug].sections.map(({ id }) => id);
    assert.equal(new Set(ids).size, ids.length, slug);
    // main.jsx reads "#build=…" as a shared build and opens the builder.
    assert.ok(!ids.includes('build'), slug);
  }
});

test('numbers in the guides match the catalog', () => {
  const byId = (id) => catalog.items.find((item) => item.id === id);
  const table = (slug, section) =>
    en[slug].sections.find(({ id }) => id === section).body.find((block) => block.table).table.rows;

  const cases = [
    'case-basic-mesh',
    'case-cabinet-mid-tower',
    'case-panoramic-gaming',
    'case-showcase-tower',
    'case-lian-li-o11-style',
  ].map(byId);
  assert.deepEqual(
    table('case', 'size').map((row) => row.slice(1)),
    cases.map((item) => [item.formFactor, `${item.maxGpuLength} mm`, `${item.maxCoolerHeight} mm`]),
  );

  const rest = [
    'board-msi-b650-tomahawk',
    'ram-gskill-flare-32-6000',
    'ssd-samsung-990-evo-1tb',
    'cooler-thermalright-pa120',
    'case-showcase-tower',
  ];
  const builds = [
    ['cpu-ryzen-5-7600', 'gpu-rtx-4060-dual'],
    ['cpu-ryzen-5-7600', 'gpu-rtx-5070'],
    ['cpu-ryzen-7-9800x3d', 'gpu-rtx-5080'],
  ];
  assert.deepEqual(
    table('power-supply', 'watts').map((row) => row.slice(1, 3)),
    builds.map((ids) => {
      const { powerDraw, recommendedPsu } = checkCompatibility(resolveProducts([...ids, ...rest]));
      return [`${powerDraw} W`, `${recommendedPsu} W`];
    }),
  );

  const heights = catalog.items.filter((item) => item.category === 'cooler' && item.height);
  assert.deepEqual(heights.map((item) => item.height).sort(), [157, 160, 165]);
  assert.equal(byId('gpu-rtx-4060-dual').length, 227);
  assert.equal(byId('gpu-rtx-5080').length, 360);
});

test('Slovenian texts use a decimal comma and a space before the percent sign', () => {
  for (const line of allText(sl)) assert.doesNotMatch(line, /\d%|\d\.\d{1,2} ?(%|€)/, line);
});
