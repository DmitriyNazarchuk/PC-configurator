import assert from 'node:assert/strict';
import test from 'node:test';
import { createPaceCheck } from '../src/preview/pace.js';
import { createPreviewMemory, firstPreview } from '../src/preview/policy.js';
import { MAX_LIVE, createPreviewQueue } from '../src/preview/queue.js';

const DESKTOP = { desktop: true, reduceMotion: false, saveData: false, weak: false };
const PHONE = { ...DESKTOP, desktop: false };
const NOTHING = { photo: false, items: [], slow: false };

/** A page of cards with a clock that only moves when told to. */
function createPage(count, { wish = 'auto', ...options } = {}) {
  let time = 0;
  let timers = [];
  const slow = [];
  const queue = createPreviewQueue({
    onSlow: (value) => slow.push(value),
    setTimer: (run, delay) => {
      const timer = { run, at: time + delay };
      timers.push(timer);
      return timer;
    },
    clearTimer: (timer) => {
      timers = timers.filter((entry) => entry !== timer);
    },
    ...options,
  });
  const live = new Map(); // index → quiet
  const cards = Array.from({ length: count }, (_, index) =>
    queue.add({
      wish,
      place: () => index,
      start: ({ quiet }) => live.set(index, quiet),
      stop: () => live.delete(index),
    }),
  );
  return {
    queue,
    cards,
    slow,
    live: () => [...live.keys()].sort((a, b) => a - b),
    isQuiet: (index) => live.get(index),
    wait(ms) {
      const end = time + ms;
      for (;;) {
        const [due] = timers.filter((timer) => timer.at <= end).sort((a, b) => a.at - b.at);
        if (!due) break;
        timers = timers.filter((timer) => timer !== due);
        time = due.at;
        due.run();
      }
      time = end;
    },
  };
}

test('only capable desktops start cards by themselves', () => {
  assert.equal(firstPreview('card', 'a', DESKTOP, NOTHING), 'auto');
  assert.equal(firstPreview('card', 'a', PHONE, NOTHING), 'photo');
  for (const limit of ['reduceMotion', 'saveData', 'weak'])
    assert.equal(firstPreview('card', 'a', { ...DESKTOP, [limit]: true }, NOTHING), 'photo', limit);
  assert.equal(firstPreview('card', 'a', DESKTOP, { ...NOTHING, slow: true }), 'photo');
});

test('the page of one item opens in 3D, also on a phone', () => {
  assert.equal(firstPreview('page', 'a', PHONE, NOTHING), '3d');
  assert.equal(firstPreview('page', 'a', { ...PHONE, saveData: true }, NOTHING), 'photo');
  assert.equal(firstPreview('page', 'a', DESKTOP, { ...NOTHING, slow: true }), 'photo');
});

test('the last choice of the visitor is remembered', () => {
  const saved = new Map();
  const storage = { getItem: (key) => saved.get(key) ?? null, setItem: (k, v) => saved.set(k, v) };
  let now = 1e12;
  const memory = createPreviewMemory(storage, () => now);

  memory.choose('mouse', '3d');
  assert.equal(firstPreview('card', 'mouse', PHONE, memory.read()), '3d');
  assert.equal(firstPreview('card', 'monitor', PHONE, memory.read()), 'photo');

  memory.choose('mouse', 'photo');
  assert.equal(firstPreview('card', 'monitor', DESKTOP, memory.read()), 'photo');
  assert.equal(firstPreview('page', 'mouse', DESKTOP, memory.read()), 'photo');

  memory.choose('mouse', '3d');
  assert.equal(firstPreview('card', 'monitor', DESKTOP, memory.read()), 'auto');

  memory.setSlow(true);
  assert.equal(firstPreview('card', 'monitor', DESKTOP, memory.read()), 'photo');
  now += 8 * 24 * 60 * 60 * 1000;
  assert.equal(firstPreview('card', 'monitor', DESKTOP, memory.read()), 'auto');
});

test('broken or missing storage counts as a first visit', () => {
  assert.deepEqual(createPreviewMemory({ getItem: () => '{oops' }).read(), NOTHING);
  assert.deepEqual(createPreviewMemory({ getItem: () => '{"items":5}' }).read(), NOTHING);
  const memory = createPreviewMemory(null);
  memory.choose('a', '3d');
  assert.deepEqual(memory.read(), NOTHING);
});

test('cards wait for the page, then start one after the other up to the limit', () => {
  const page = createPage(6, { open: false });
  page.cards.forEach((card) => card.setSight('in'));
  page.wait(1000);
  assert.deepEqual(page.live(), []);
  page.queue.open();
  page.wait(300);
  assert.deepEqual(page.live(), [0]);
  page.wait(5000);
  assert.deepEqual(page.live(), [0], 'the next one waits for the first');
  for (let index = 0; index < MAX_LIVE; index += 1) {
    assert.equal(page.isQuiet(index), true);
    page.cards[index].settle('fast');
    page.wait(300);
  }
  assert.deepEqual(page.live(), [0, 1, 2, 3]);
  assert.deepEqual(page.slow, [false]);
});

test('scenes that left the screen make room, at once when needed', () => {
  const page = createPage(6);
  page.cards.slice(0, 4).forEach((card) => card.setSight('in'));
  for (let index = 0; index < 4; index += 1) {
    page.wait(300);
    page.cards[index].settle('fast');
  }
  page.cards[0].setSight('out');
  page.wait(1000);
  assert.deepEqual(page.live(), [0, 1, 2, 3], 'kept for a quick way back');
  page.cards[4].setSight('in');
  page.wait(300);
  assert.deepEqual(page.live(), [1, 2, 3, 4]);
  page.cards[1].setSight('out');
  page.wait(5000);
  assert.deepEqual(page.live(), [2, 3, 4]);
  page.cards[4].settle('fast');
  page.cards[1].setSight('in');
  page.wait(300);
  assert.deepEqual(page.live(), [1, 2, 3, 4], 'comes alive again');
});

test('a card in full view takes over from one of which only a strip is left', () => {
  const page = createPage(6);
  page.cards.slice(0, 4).forEach((card) => card.setSight('in'));
  for (let index = 0; index < 4; index += 1) {
    page.wait(300);
    page.cards[index].settle('fast');
  }
  page.cards[0].setSight('edge');
  page.wait(9000);
  assert.deepEqual(page.live(), [0, 1, 2, 3], 'nobody else needs the scene');
  page.cards[4].setSight('in');
  page.wait(300);
  assert.deepEqual(page.live(), [1, 2, 3, 4]);
  page.cards[4].settle('fast');
  page.wait(9000);
  assert.deepEqual(page.live(), [1, 2, 3, 4], 'and it is not taken back');
});

test('a card that leaves the screen while loading does not hold up the others', () => {
  const page = createPage(2);
  page.cards[0].setSight('in');
  page.wait(300);
  page.cards[0].setSight('out');
  page.cards[1].setSight('in');
  page.wait(300);
  assert.ok(page.live().includes(1));
});

test('a slow first scene goes back to its photo and the others stay photos', () => {
  const page = createPage(3);
  page.cards.forEach((card) => card.setSight('in'));
  page.wait(300);
  page.cards[0].settle('slow');
  page.wait(9000);
  assert.deepEqual(page.live(), []);
  assert.deepEqual(page.slow, [true]);
  page.cards[2].choose('3d');
  assert.deepEqual(page.live(), [2], 'a choice made by hand still counts');
  assert.equal(page.isQuiet(2), false);
  page.cards[2].settle('slow');
  assert.deepEqual(page.live(), [2]);
});

test('a device that manages one scene but not two keeps to one', () => {
  const page = createPage(3);
  page.cards.forEach((card) => card.setSight('in'));
  page.wait(300);
  page.cards[0].settle('fast');
  page.wait(300);
  page.cards[1].settle('slow');
  page.wait(9000);
  assert.deepEqual(page.live(), [0]);
  assert.deepEqual(page.slow, [false]);
});

test('a choice made by hand starts at once and never exceeds the limit', () => {
  const page = createPage(6);
  page.cards.forEach((card) => card.setSight('in'));
  for (let index = 0; index < 4; index += 1) {
    page.wait(300);
    page.cards[index].settle('fast');
  }
  page.cards[5].choose('3d');
  assert.deepEqual(page.live(), [1, 2, 3, 5]);
  page.cards[5].settle('fast');
  page.cards[2].choose('photo');
  page.wait(300);
  assert.deepEqual(page.live(), [0, 1, 3, 5]);

  const byHand = createPage(6, { wish: 'photo' });
  byHand.cards.forEach((card) => card.setSight('in'));
  byHand.cards.forEach((card) => {
    card.choose('3d');
    card.settle('fast');
  });
  byHand.wait(9000);
  assert.deepEqual(byHand.live(), [2, 3, 4, 5]);
});

test('without 3D a card that started by itself quietly stays a photo', () => {
  const page = createPage(3);
  page.cards.forEach((card) => card.setSight('in'));
  page.wait(300);
  assert.equal(page.cards[0].fail(), false);
  page.wait(9000);
  assert.deepEqual(page.live(), []);
  page.cards[1].choose('3d');
  assert.equal(page.cards[1].fail(), true, 'the visitor asked, so the visitor is told');
});

test('the pace check tells smooth, slow and sleeping scenes apart', () => {
  const run = (elapsed, frames = 400) => {
    const results = [];
    const check = createPaceCheck((pace) => results.push(pace));
    for (let i = 0; i < frames; i += 1) check(typeof elapsed === 'function' ? elapsed(i) : elapsed);
    return results;
  };
  assert.deepEqual(run(1 / 200), ['fast']);
  assert.deepEqual(run(1 / 30), ['fast'], 'battery saving limits displays to 30 Hz');
  assert.deepEqual(run(1 / 15), ['slow']);
  assert.deepEqual(run(0.5), ['slow']);
  assert.deepEqual(run(1.02), []);
  // Slow until the picture gets coarser.
  assert.deepEqual(
    run((i) => (i < 50 ? 1 / 20 : 1 / 60)),
    ['fast'],
  );
});
