// Draws the small product pictures away from the page, so the live 3D model keeps moving smoothly.
import { device } from '../models/device.js';
import { createThumbnailStudio } from './thumbnails.js';
import { loadWorkerFonts } from './worker-fonts.js';

const cancelled = new Set();
const fonts = loadWorkerFonts();
let studio = null;
let previous = fonts; // jobs run one after another

async function draw({ job, products, size, about }) {
  Object.assign(device, about);
  for (const product of products) {
    // A pause between the pictures lets a cancel message in.
    await new Promise((resolve) => setTimeout(resolve));
    if (cancelled.has(job)) break;
    let blob = null;
    try {
      studio ||= await createThumbnailStudio(new OffscreenCanvas(size, size));
      blob = await studio.render(product, size);
    } catch (error) {
      postMessage({ job, failed: String(error?.message || error) });
      break;
    }
    if (blob) postMessage({ job, id: product.id, blob });
  }
  cancelled.delete(job);
}

self.onmessage = ({ data }) => {
  if (data.cancel) cancelled.add(data.job);
  else previous = previous.then(() => draw(data));
};
