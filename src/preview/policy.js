// Decides whether a preview opens as a photo or in 3D, from what the browser tells about the
// device, what an earlier visit measured and what the visitor chose.

const STORAGE_KEY = 'buildlab-preview';
// A slow result is tried again after a week: it may have been a busy or unplugged laptop.
const SLOW_FOR = 7 * 24 * 60 * 60 * 1000;

const media = (query) => typeof matchMedia === 'function' && matchMedia(query).matches;

export function readDevice() {
  return {
    // A mouse or trackpad as the main pointer: phones and tablets have neither.
    desktop: media('(hover: hover) and (pointer: fine)'),
    reduceMotion: media('(prefers-reduced-motion: reduce)'),
    saveData: Boolean(navigator.connection?.saveData) || media('(prefers-reduced-data: reduce)'),
    // Safari and Firefox do not tell the memory; speed is measured as well for that reason.
    weak: (navigator.deviceMemory ?? 8) < 4 || (navigator.hardwareConcurrency ?? 8) < 4,
  };
}

/**
 * What to remember between pages: `photo` – the visitor last chose photos, so nothing starts by
 * itself; `items` – previews switched to 3D by hand; `slowAt` – when 3D last proved too slow.
 */
export function createPreviewMemory(storage, now = Date.now) {
  const read = () => {
    let saved = null;
    try {
      saved = JSON.parse(storage?.getItem(STORAGE_KEY) || 'null');
    } catch {
      // Unreadable or blocked storage counts as a first visit.
    }
    return {
      photo: saved?.photo === true,
      items: Array.isArray(saved?.items) ? saved.items.filter((id) => typeof id === 'string') : [],
      slowAt: Number.isFinite(saved?.slowAt) ? saved.slowAt : 0,
    };
  };
  const write = (change) => {
    try {
      storage?.setItem(STORAGE_KEY, JSON.stringify({ ...read(), ...change }));
    } catch {
      // Without storage the choice lasts until the page is left.
    }
  };
  return {
    read: () => {
      const { photo, items, slowAt } = read();
      return { photo, items, slow: slowAt > 0 && now() - slowAt < SLOW_FOR };
    },
    choose(id, mode) {
      if (mode === 'photo') write({ photo: true, items: [] });
      else write({ photo: false, items: [...new Set([...read().items, id])] });
    },
    setSlow: (slow) => write({ slowAt: slow ? now() : 0 }),
  };
}

/**
 * How a preview starts: 'photo', '3d' (chosen earlier, or the one model of its page) or 'auto'
 * (a card that may come alive by itself when there is room for it).
 */
export function firstPreview(stage, id, device, memory) {
  if (memory.photo) return 'photo';
  if (memory.items.includes(id)) return '3d';
  if (device.saveData || memory.slow) return 'photo';
  if (stage === 'page') return '3d';
  return device.desktop && !device.reduceMotion && !device.weak ? 'auto' : 'photo';
}
