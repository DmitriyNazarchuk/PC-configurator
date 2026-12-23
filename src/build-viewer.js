// One live 3D view with a canvas and a renderer of its own: the detail page, where the visitor can
// turn the model. Cards use it too when the browser cannot draw in a worker (preview/card-viewer.js).
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createAssets, createStudioEnvironment } from './models/kit.js';
import { createQualityWatcher, createStageRenderer, reduceMotion } from './models/stage.js';
import { createItemScene } from './preview/item-scene.js';
import { createPaceCheck } from './preview/pace.js';
import { createWarmUp } from './preview/warm-up.js';

/**
 * Mounts an item in `host`. interactive: orbit controls; otherwise a slow turntable.
 * onPace hears 'fast' or 'slow' once the model has run for a moment.
 */
export function mountBuildViewer(host, item, options = {}) {
  const { interactive = false, fill, onReady, onPace, onError } = options;
  const canvas = document.createElement('canvas');
  host.append(canvas);
  let renderer;
  try {
    renderer = createStageRenderer(canvas);
  } catch (error) {
    canvas.remove();
    onError?.(error);
    return { dispose() {}, setActive() {}, resetView() {} };
  }
  renderer.toneMappingExposure *= item.view?.exposure ?? 1;

  const warmUp = createWarmUp(renderer);
  const environment = createStudioEnvironment(renderer);
  const assets = createAssets(environment);
  const stage = createItemScene({ renderer, warmUp, environment, assets, item, fill });
  const { scene, camera, model } = stage;
  const watchFrameRate = createQualityWatcher(renderer);
  const checkPace = createPaceCheck((pace) => onPace?.(pace));

  const controls = interactive ? new OrbitControls(camera, canvas) : null;
  if (controls) {
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 0.6;
    controls.addEventListener('start', () => {
      controls.autoRotate = false;
    });
  }

  let building = true;
  let ready = false;
  let failed = false;
  let disposed = false;
  let active = true;
  let frame = 0;
  let last = performance.now();

  const resize = () => {
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    stage.resize(width, height);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function resetView() {
    const distance = stage.frameModel();
    if (!controls) return;
    controls.autoRotate = !reduceMotion;
    controls.target.set(0, 0, 0);
    controls.minDistance = distance * 0.35;
    controls.maxDistance = distance * 1.8;
    controls.update();
  }

  function fail(error) {
    if (disposed || failed) return;
    failed = true;
    onError?.(error);
  }

  async function finish() {
    await stage.finish();
    if (disposed) return;
    resetView();
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    ready = true;
    onReady?.();
  }

  const render = (now) => {
    frame = requestAnimationFrame(render);
    const elapsed = (now - last) / 1000;
    const delta = Math.min(0.05, elapsed);
    last = now;
    if (!active || failed || document.hidden) return;
    if (building) {
      try {
        building = stage.buildNext();
        if (!building) finish().catch(fail);
      } catch (error) {
        fail(error);
      }
      return;
    }
    if (!ready) return;
    watchFrameRate(elapsed, true);
    checkPace(elapsed);
    stage.update(delta, !controls);
    controls?.update(delta);
    renderer.render(scene, camera);
  };
  frame = requestAnimationFrame(render);

  // Browsers take scenes away when a device runs short of them.
  canvas.addEventListener('webglcontextlost', () =>
    fail(new Error('The browser closed the 3D scene.')),
  );

  if (import.meta.env?.DEV)
    (window.__buildViewers ||= []).push({ scene, camera, controls, renderer, model, canvas });

  return {
    setActive(value) {
      active = value;
    },
    // Still frame from the starting angle, used to make the static photos for the cards.
    snapshot(type = 'image/png', quality) {
      resetView();
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      return canvas.toDataURL(type, quality);
    },
    resetView,
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls?.dispose();
      stage.dispose();
      warmUp.dispose();
      assets.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
