// Fresh headlines for /guides from the public RSS feeds of hardware sites. Only the title, the
// source, the date and a link are used: the articles themselves stay on their own sites.
const FEEDS = [
  { source: 'TechPowerUp', url: 'https://www.techpowerup.com/rss/reviews' },
  { source: 'TechPowerUp', url: 'https://www.techpowerup.com/rss/news' },
  { source: "Tom's Hardware", url: 'https://www.tomshardware.com/feeds/all' },
  { source: 'Gamers Nexus', url: 'https://gamersnexus.net/rss.xml' },
  { source: "igor'sLAB", url: 'https://www.igorslab.de/en/feed/' },
];

const TIMEOUT_MS = 6000;
const MAX_BYTES = 4 * 1024 * 1024;
const FRESH_MS = 30 * 60 * 1000;
const RETRY_MS = 60 * 1000;
const MAX_AGE_DAYS = 60;
const MAX_PER_TOPIC = 6;
const MAX_PER_SOURCE_AND_TOPIC = 3;

// The topics are the catalog categories. The feed's own labels are checked first, then the title.
const TOPICS = [
  ['case', /\b(cases?|pc cases)\b/i, /\b(pc case|case review|mid-tower|full-tower|chassis)\b/i],
  [
    'cooler',
    /\b(cpu coolers?|aircooling|watercooling|aio)\b/i,
    /\b(cpu cooler|air cooler|aio|liquid cooler)\b/i,
  ],
  ['psu', /\b(psu|power supplies)\b/i, /\b(psu|power suppl(y|ies))\b/i],
  ['storage', /\b(ssds?|storage)\b/i, /\b(ssds?|nvme)\b/i],
  ['ram', /\b(ram|memory|ddr5)\b/i, /\b(ram|ddr5|memory (prices?|kits?|shortage))\b/i],
  ['motherboard', /\bmotherboards?\b/i, /\b(motherboards?|[xbz][89][5-9]0[ei]?)\b/i],
  [
    'cpu',
    /\b(cpus?|processors?)\b/i,
    /\b(ryzen \d|core ultra|nova lake|zen [67]|desktop cpus?)\b/i,
  ],
  [
    'gpu',
    /\b(gpus?|graphics cards?)\b/i,
    /\b(geforce|radeon|rtx \d{4}|rx \d{4}|arc b\d{3}|graphics cards?)\b/i,
  ],
];

// Paid posts and shop offers, and things that do not go into a home PC.
const OFF_TOPIC =
  /^\s*(\(pr\)|score\b|grab\b|snag\b)|\bcheaper than buying|\b(deals?|save|saving|savings|discount|coupon|giveaway|gift guide|for (only|just) \$|is only \$|laptops?|notebooks?|handhelds?|mini[- ]pcs?|servers?|data cent(er|re)s?|enterprise|workstations?|nas|das|external|portable|epyc|xeon|ai|rtx spark|china|chinese|congress|lawsuits?|theft|exploits?|consoles?|playstation|ps5|xbox|gaming pc for)\b/i;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function toCharacter(code, fallback) {
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : fallback;
}

function plainText(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#x([\da-f]+);/gi, (match, code) => toCharacter(parseInt(code, 16), match))
    .replace(/&#(\d+);/g, (match, code) => toCharacter(Number(code), match))
    .replace(/&([a-z]+);/gi, (match, name) => ENTITIES[name.toLowerCase()] ?? match)
    .replace(/\s+/g, ' ')
    .trim();
}

function readTags(item, name) {
  const pattern = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'g');
  return [...item.matchAll(pattern)].map((match) => plainText(match[1]));
}

/** An https link to the site the feed belongs to, or null. */
function safeLink(value, feedUrl) {
  try {
    const link = new URL(value);
    const site = new URL(feedUrl).hostname.replace(/^www\./, '');
    if (link.protocol === 'http:') link.protocol = 'https:';
    if (link.protocol !== 'https:') return null;
    if (link.hostname !== site && !link.hostname.endsWith(`.${site}`)) return null;
    return link.href;
  } catch {
    return null;
  }
}

export function findTopic(title, labels = '') {
  if (OFF_TOPIC.test(title)) return null;
  const byLabel = TOPICS.find(([, pattern]) => pattern.test(labels));
  const topic = byLabel || TOPICS.find(([, , pattern]) => pattern.test(title));
  return topic ? topic[0] : null;
}

export function parseFeed(xml, { source, url: feedUrl }) {
  return xml
    .split(/<item[\s>]/)
    .slice(1)
    .flatMap((item) => {
      const title = readTags(item, 'title')[0];
      const url = safeLink(readTags(item, 'link')[0], feedUrl);
      const date = new Date(readTags(item, 'pubDate')[0] ?? NaN);
      if (!title || !url || Number.isNaN(date.getTime())) return [];
      // Gamers Nexus has no labels, but the first part of its address is the section.
      const labels = [...readTags(item, 'category'), new URL(url).pathname.split('/')[1]];
      const topic = findTopic(title, labels.join(', '));
      return topic
        ? [{ title: title.slice(0, 180), url, source, date: date.toISOString(), topic }]
        : [];
    });
}

/** Newest first, without repeats, and without one topic or site taking all the places. */
export function pickNews(items, now = Date.now()) {
  const seen = new Set();
  const counts = new Map();
  const oldest = now - MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  return [...items]
    .sort((left, right) => right.date.localeCompare(left.date))
    .filter((item) => {
      const pair = `${item.topic} ${item.source}`;
      const ofTopic = counts.get(item.topic) || 0;
      const ofPair = counts.get(pair) || 0;
      if (seen.has(item.url) || Date.parse(item.date) < oldest) return false;
      if (ofTopic >= MAX_PER_TOPIC || ofPair >= MAX_PER_SOURCE_AND_TOPIC) return false;
      seen.add(item.url);
      counts.set(item.topic, ofTopic + 1);
      counts.set(pair, ofPair + 1);
      return true;
    });
}

async function readFeed(feed, fetchFeed) {
  const response = await fetchFeed(feed.url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FeedReader/1.0)' },
  });
  if (!response.ok) throw new Error(`${feed.url} answered ${response.status}`);
  const decoder = new TextDecoder();
  let xml = '';
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Error(`${feed.url} is too large`);
    xml += decoder.decode(chunk, { stream: true });
  }
  return parseFeed(xml, feed);
}

/** Reads the feeds at most every half an hour; if they all fail, the last good answer is used. */
export function createNewsReader({ fetchFeed = fetch, now = Date.now } = {}) {
  let items = [];
  let nextRead = 0;
  let reading = null;

  async function read() {
    const results = await Promise.allSettled(FEEDS.map((feed) => readFeed(feed, fetchFeed)));
    for (const { reason } of results) if (reason) console.warn('News feed failed:', reason.message);
    const found = pickNews(
      results.flatMap(({ value }) => value || []),
      now(),
    );
    if (found.length) items = found;
    nextRead = now() + (found.length ? FRESH_MS : RETRY_MS);
    return items;
  }

  return () => {
    if (now() < nextRead) return Promise.resolve(items);
    reading ||= read().finally(() => {
      reading = null;
    });
    return reading;
  };
}

export const getNews = createNewsReader();
