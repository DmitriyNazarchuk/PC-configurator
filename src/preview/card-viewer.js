// The page side of card-worker.js: one canvas per card, whose pictures come from the worker.
import { device } from '../models/device.js';

const views = new Map(); // id → callbacks of the card
let worker = null;
let nextId = 0;
let supported =
  typeof Worker === 'function' &&
  typeof OffscreenCanvas === 'function' &&
  'transferControlToOffscreen' in HTMLCanvasElement.prototype;

/** The worker cannot draw here: from now on every card draws itself, as the detail page does. */
function giveUp(reason) {
  if (!supported) return;
  supported = false;
  console.warn('3D cards are drawn by the page itself:', reason);
  worker.terminate();
  const waiting = [...views.values()];
  views.clear();
  waiting.forEach((view) => view.drawHere());
}

function connect() {
  worker = new Worker(new URL('./card-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.type === 'unsupported') giveUp(data.message);
    else views.get(data.id)?.[data.type]?.(data);
  };
  worker.onerror = (event) => giveUp(event.message || 'the worker did not start');
}

/** Puts a card on screen from the worker. Returns a function that takes it off again. */
function drawInWorker(host, item, fill, callbacks) {
  if (!worker) connect();
  const id = (nextId += 1);
  const canvas = document.createElement('canvas');
  host.append(canvas);
  const surface = canvas.transferControlToOffscreen();
  const size = () => ({ width: canvas.clientWidth || 1, height: canvas.clientHeight || 1 });
  const { view, products } = item;
  worker.postMessage(
    {
      type: 'add',
      id,
      item: { id: item.id, view, products },
      canvas: surface,
      fill,
      about: { ...device, pixelRatio: window.devicePixelRatio || 1 },
      ...size(),
    },
    [surface],
  );
  const observer = new ResizeObserver(() => worker.postMessage({ type: 'resize', id, ...size() }));
  observer.observe(canvas);
  views.set(id, callbacks);
  return {
    setActive: (value) => worker.postMessage({ type: 'active', id, value }),
    dispose() {
      views.delete(id);
      observer.disconnect();
      canvas.remove();
      worker.postMessage({ type: 'remove', id });
    },
  };
}

export function mountCardViewer(host, item, { fill, onReady, onPace, onError } = {}) {
  let viewer = null;
  let active = true;
  let disposed = false;

  const drawHere = async () => {
    viewer?.dispose();
    viewer = null;
    try {
      const { mountBuildViewer } = await import('../build-viewer.js');
      if (disposed) return;
      viewer = mountBuildViewer(host, item, { fill, onReady, onPace, onError });
      viewer.setActive(active);
    } catch (error) {
      onError?.(error);
    }
  };

  if (supported) {
    viewer = drawInWorker(host, item, fill, {
      drawHere,
      ready: () => onReady?.(),
      pace: ({ pace }) => onPace?.(pace),
      error: ({ message }) => onError?.(new Error(message)),
    });
  } else drawHere();

  return {
    setActive(value) {
      active = value;
      viewer?.setActive(value);
    },
    dispose() {
      disposed = true;
      viewer?.dispose();
    },
  };
}
