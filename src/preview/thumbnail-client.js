// The page side of thumbnail-worker.js.
import { device } from '../models/device.js';

const cache = new Map(); // product id → object URL, kept for the whole visit
const jobs = new Map(); // job → { onBlob, onFail }
let worker = null;
let nextJob = 0;
let supported = typeof Worker === 'function' && typeof OffscreenCanvas === 'function';

function failAll(reason) {
  if (!supported) return;
  supported = false;
  console.warn('Product pictures are drawn by the page itself:', reason);
  worker.terminate();
  const waiting = [...jobs.values()];
  jobs.clear();
  waiting.forEach((job) => job.onFail());
}

function connect() {
  worker = new Worker(new URL('./thumbnail-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.failed) failAll(data.failed);
    else jobs.get(data.job)?.onBlob(data.id, data.blob);
  };
  worker.onerror = (event) => failAll(event.message || 'the worker did not start');
}

const idle = () =>
  new Promise((resolve) =>
    'requestIdleCallback' in window
      ? window.requestIdleCallback(resolve, { timeout: 120 })
      : setTimeout(resolve, 16),
  );

async function drawHere(products, size, onBlob, isCancelled) {
  const { createThumbnailStudio } = await import('./thumbnails.js');
  const studio = await createThumbnailStudio(document.createElement('canvas'));
  for (const product of products) {
    await idle();
    if (isCancelled()) break;
    const blob = await studio.render(product, size);
    if (blob) onBlob(product.id, blob);
  }
  studio.dispose();
}

/**
 * Calls onThumbnail(id, url) for every product as soon as its picture is ready.
 * Returns a function that cancels the rest.
 */
export function renderProductThumbnails(products, onThumbnail, { size = 224 } = {}) {
  let cancelled = false;
  const pending = products.filter(({ id }) => {
    if (cache.has(id)) onThumbnail(id, cache.get(id));
    return !cache.has(id);
  });
  if (!pending.length) return () => {};

  const onBlob = (id, blob) => {
    if (!cache.has(id)) cache.set(id, URL.createObjectURL(blob));
    if (!cancelled) onThumbnail(id, cache.get(id));
  };
  const onFail = () => {
    const rest = pending.filter(({ id }) => !cache.has(id));
    if (!rest.length) return;
    drawHere(rest, size, onBlob, () => cancelled).catch((error) =>
      console.warn('Product pictures are not available:', error),
    );
  };

  if (!supported) {
    onFail();
    return () => {
      cancelled = true;
    };
  }
  if (!worker) connect();
  const job = (nextJob += 1);
  jobs.set(job, { onBlob, onFail });
  worker.postMessage({ job, products: pending, size, about: { ...device } });
  return () => {
    cancelled = true;
    if (jobs.delete(job)) worker.postMessage({ job, cancel: true });
  };
}
