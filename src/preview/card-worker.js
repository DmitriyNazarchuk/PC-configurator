// Builds and draws the 3D models of all cards on a page, away from the page itself, so scrolling
// and animations go on while a model is made. The cards share one renderer: shaders, reflections
// and textures are prepared once, and every finished picture is handed to the canvas of its card.
import { createAssets, createStudioEnvironment } from '../models/kit.js';
import { device } from '../models/device.js';
import { createQualityWatcher, createStageRenderer } from '../models/stage.js';
import { createItemScene } from './item-scene.js';
import { createPaceCheck } from './pace.js';
import { createWarmUp } from './warm-up.js';
import { loadWorkerFonts } from './worker-fonts.js';

const cards = new Map(); // id → card
let studio = null;
let opening = null; // the promise of the studio
let running = false;
let last = 0;

async function createStudio() {
  if (typeof requestAnimationFrame !== 'function') throw new Error('No animation in workers.');
  const canvas = new OffscreenCanvas(1, 1);
  const renderer = createStageRenderer(canvas);
  canvas.addEventListener('webglcontextlost', () => {
    opening = null; // the next card gets a new studio
    cards.forEach((card) => card.fail(new Error('The browser closed the 3D scene.')));
  });
  const warmUp = createWarmUp(renderer);
  await warmUp.start();
  const environment = createStudioEnvironment(renderer);
  return {
    canvas,
    renderer,
    warmUp,
    environment,
    exposure: renderer.toneMappingExposure,
    assets: createAssets(environment),
    watchFrameRate: createQualityWatcher(renderer),
    width: 0,
    height: 0,
  };
}

function draw({ stage, output, width, height, exposure }) {
  const { renderer, canvas } = studio;
  if (studio.width !== width || studio.height !== height) {
    Object.assign(studio, { width, height });
    renderer.setSize(width, height, false);
  }
  renderer.toneMappingExposure = studio.exposure * exposure;
  renderer.render(stage.scene, stage.camera);
  output.transferFromImageBitmap(canvas.transferToImageBitmap());
}

async function finish(card) {
  card.state = 'finishing';
  await card.stage.finish();
  if (!cards.has(card.id)) return;
  studio.renderer.shadowMap.needsUpdate = true;
  draw(card);
  card.state = 'ready';
  postMessage({ type: 'ready', id: card.id });
}

function frame(now) {
  if (!cards.size) {
    running = false;
    return;
  }
  requestAnimationFrame(frame);
  const elapsed = (now - last) / 1000;
  const delta = Math.min(0.05, elapsed);
  last = now;

  const all = [...cards.values()].filter((card) => card.active);
  const shown = all.filter((card) => card.state === 'ready');
  studio.watchFrameRate(elapsed, shown.length > 0 && shown.length === all.length);
  shown.forEach((card) => {
    card.checkPace(elapsed);
    card.stage.update(delta, true);
    draw(card);
  });

  // One piece of one model per frame.
  const next = all.find((card) => card.state === 'building');
  if (!next) return;
  try {
    if (!next.stage.buildNext()) finish(next).catch(next.fail);
  } catch (error) {
    next.fail(error);
  }
}

const fonts = loadWorkerFonts();

const handlers = {
  async add({ id, item, canvas, width, height, fill, about }) {
    Object.assign(device, about);
    const card = { id, width, height, active: true, state: 'waiting' };
    card.exposure = item.view?.exposure ?? 1;
    card.fail = (error) => {
      if (cards.has(id))
        postMessage({ type: 'error', id, message: String(error?.message || error) });
      handlers.remove({ id });
    };
    cards.set(id, card);
    await fonts;
    if (!cards.has(id)) return;
    try {
      card.output = canvas.getContext('bitmaprenderer');
      opening ||= createStudio();
      studio = await opening;
    } catch (error) {
      postMessage({ type: 'unsupported', message: String(error?.message || error) });
      return;
    }
    if (!cards.has(id)) return;
    card.checkPace = createPaceCheck((pace) => postMessage({ type: 'pace', id, pace }));
    card.stage = createItemScene({ ...studio, item, fill });
    card.stage.resize(card.width, card.height);
    card.state = 'building';
    if (running) return;
    running = true;
    last = performance.now();
    requestAnimationFrame(frame);
  },
  resize({ id, width, height }) {
    const card = cards.get(id);
    if (!card) return;
    Object.assign(card, { width, height });
    card.stage?.resize(width, height);
  },
  active({ id, value }) {
    const card = cards.get(id);
    if (card) card.active = value;
  },
  remove({ id }) {
    const card = cards.get(id);
    cards.delete(id);
    card?.stage?.dispose();
  },
};

self.onmessage = ({ data }) => handlers[data.type](data);
