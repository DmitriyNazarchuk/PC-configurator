import assert from 'node:assert/strict';
import test from 'node:test';

const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
  },
  addEventListener() {},
  removeEventListener() {},
};

const saved = await import('../src/savedBuilds.js');
const name = (number) => `Build ${number}`;

test('saving, renaming, deleting and restoring a build', () => {
  const first = saved.saveUserBuild(['case-cabinet-mid-tower', 'cpu-ryzen-5-7600'], name);
  assert.equal(first.name, 'Build 1');
  // The same parts in another order are the same build.
  assert.equal(
    saved.saveUserBuild(['cpu-ryzen-5-7600', 'case-cabinet-mid-tower'], name).id,
    first.id,
  );
  saved.renameUserBuild(first.id, '  Office PC  ');
  assert.equal(saved.readSavedBuilds()[0].name, 'Office PC');

  const [entry] = saved.readSavedBuilds();
  saved.deleteUserBuild(first.id);
  assert.equal(saved.readSavedBuilds().length, 0);
  saved.restoreUserBuild(entry, 0);
  assert.equal(saved.readSavedBuilds()[0].name, 'Office PC');
});

test('a saved build survives broken storage and unknown parts', () => {
  const described = saved.describeSavedBuild({
    id: 'x',
    name: 'Old',
    parts: ['case-cabinet-mid-tower', 'gone-from-catalog'],
  });
  assert.equal(described.count, 1);
  assert.match(described.builderHref, /^\/builder#build=BL-/);

  store.set(saved.SAVED_BUILDS_KEY, 'not json');
  assert.deepEqual(saved.readSavedBuilds(), []);
});
