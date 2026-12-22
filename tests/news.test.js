import assert from 'node:assert/strict';
import test from 'node:test';
import { createNewsReader, findTopic, parseFeed, pickNews } from '../lib/news.js';

const NOW = Date.parse('2026-12-22T12:00:00Z');
const FEED = { source: 'TechPowerUp', url: 'https://www.techpowerup.com/rss/reviews' };

const item = ({
  title = 'Some SSD Review',
  link = 'https://www.techpowerup.com/review/some-ssd/',
  date = 'Mon, 21 Dec 2026 10:00:00 +0000',
  category = 'SSD',
} = {}) =>
  `<item><title>${title}</title><link>${link}</link><pubDate>${date}</pubDate><category>${category}</category></item>`;
const feed = (...items) => `<rss><channel><title>Site</title>${items.join('')}</channel></rss>`;

test('reads a title, a link, a date and a topic', () => {
  assert.deepEqual(
    parseFeed(feed(item({ title: '<![CDATA[ Fast &amp; <b>quiet</b> ]]>' })), FEED),
    [
      {
        title: 'Fast & quiet',
        url: 'https://www.techpowerup.com/review/some-ssd/',
        source: 'TechPowerUp',
        date: '2026-12-21T10:00:00.000Z',
        topic: 'storage',
      },
    ],
  );
});

test('keeps only https links to the site of the feed', () => {
  const links = [
    'javascript:alert(1)',
    'https://example.com/ssd',
    'https://eviltechpowerup.com/ssd',
    'not a link',
    '',
  ];
  assert.deepEqual(parseFeed(feed(...links.map((link) => item({ link }))), FEED), []);
  const [http] = parseFeed(feed(item({ link: 'http://techpowerup.com/a' })), FEED);
  assert.equal(http.url, 'https://techpowerup.com/a');
});

test('survives broken items', () => {
  assert.deepEqual(parseFeed('', FEED), []);
  assert.deepEqual(parseFeed('<html>Error</html>', FEED), []);
  const broken = feed(
    '<item></item>',
    item({ date: 'soon' }),
    item({ title: 'A &#99999999; &no; SSD' }),
  );
  assert.equal(parseFeed(broken, FEED).length, 1);
});

test('sorts headlines by part and drops adverts and other devices', () => {
  assert.equal(findTopic('Cougar LQX PRO 360 ARGB Review', 'CPU Coolers'), 'cooler');
  assert.equal(findTopic("MSI's Doctor Doom RTX 5070 Listed in the US"), 'gpu');
  assert.equal(findTopic('MSI Readies the MEG Z990 ACE for Intel Nova Lake-S'), 'motherboard');
  assert.equal(findTopic('Torrent 2 Review', 'Aircooling, Case, Reviews'), 'case');
  assert.equal(findTopic('(PR) New GeForce RTX cards', 'GPUs'), null);
  assert.equal(findTopic('Save $300 on this RTX 5060', 'GPUs'), null);
  assert.equal(findTopic('New gaming laptop with RTX 5070'), null);
  assert.equal(findTopic('Star Wars game announced', 'Game Testing'), null);
});

test('newest first, no repeats, no old posts, no topic takes everything', () => {
  const make = (index, extra) => ({
    title: `T${index}`,
    url: `https://a.com/${index}`,
    source: `S${index % 4}`,
    topic: 'gpu',
    date: new Date(NOW - index * 3600000).toISOString(),
    ...extra,
  });
  const many = Array.from({ length: 20 }, (_, index) => make(index));
  const picked = pickNews([...many].reverse().concat(many), NOW);
  assert.deepEqual(
    picked.map(({ title }) => title),
    ['T0', 'T1', 'T2', 'T3', 'T4', 'T5'],
  );
  assert.deepEqual(pickNews([make(24 * 90)], NOW), []);
});

test('caches the answer, shares one read, and keeps old headlines when the feeds fail', async () => {
  let time = NOW;
  let calls = 0;
  let online = true;
  const read = createNewsReader({
    now: () => time,
    fetchFeed: async (url) => {
      calls += 1;
      // One site being down must not matter to the others.
      if (!online || url.includes('igorslab')) throw new Error('offline');
      return new Response(feed(item({ link: new URL('/one-ssd', url).href })));
    },
  });
  const warn = console.warn;
  console.warn = () => {};
  try {
    const [first, second] = await Promise.all([read(), read()]);
    assert.equal(first, second);
    assert.ok(first.length > 0);
    assert.equal(calls, 5);
    await read();
    assert.equal(calls, 5);
    online = false;
    time += 31 * 60 * 1000;
    assert.deepEqual(await read(), first);
    assert.equal(calls, 10);
    time += 61 * 1000;
    await read();
    assert.equal(calls, 15);
  } finally {
    console.warn = warn;
  }
});
