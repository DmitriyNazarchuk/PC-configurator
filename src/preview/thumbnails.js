// Small transparent pictures of products, made from the same models as the live 3D views.
import * as THREE from 'three';
import { caseStyle } from '../models/case-specs.js';
import { createAssets, createStudioEnvironment } from '../models/kit.js';
import { computeLayout } from '../models/layout.js';
import { buildPart } from '../models/parts.js';
import { disposePart } from '../models/stage.js';
import { createWarmUp } from './warm-up.js';

// Camera directions per category, chosen so each part shows its most recognisable face.
const THUMB_VIEWS = {
  case: [0.66, 0.34, 0.9],
  gpu: [0.32, -0.5, 1],
  motherboard: [0.22, 0.12, 1],
  cpu: [0.3, 0.38, 1],
  cooler: [0.85, 0.35, 0.85],
  ram: [1, -0.32, 0.55],
  storage: [0.18, 0.3, 1],
  psu: [0.75, 0.38, 1],
};

// Screen-up axis per category (RAM sticks stand upright in the case, so lay them flat).
const THUMB_UP = { ram: [0, 0, 1] };

function buildThumbnailPart(product, assets) {
  const style = caseStyle(product);
  const layout = computeLayout(style, product.category === 'motherboard' ? product : null);
  return buildPart(product.category, product, layout, style, assets);
}

const toBlob = (canvas) =>
  canvas.convertToBlob
    ? canvas.convertToBlob({ type: 'image/webp', quality: 0.9 })
    : new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.9));

/** Works in a page and in a worker. Fails when WebGL is not available. */
export async function createThumbnailStudio(canvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const warmUp = createWarmUp(renderer);
  const environment = createStudioEnvironment(renderer, await warmUp.reflections());
  warmUp.dispose();
  scene.environment = environment;
  scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight(0xeef2ff, 0x34363b, 0.7));
  const key = new THREE.DirectionalLight(0xfff8f0, 2.6);
  key.position.set(1.2, 1.6, 2.4);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc8d6ff, 0.8);
  rim.position.set(-1.8, 0.6, -2);
  scene.add(rim);
  const caseLamp = new THREE.PointLight(0xffffff, 0, 0.5, 2);
  scene.add(caseLamp);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.005, 20);
  const assets = createAssets(environment);

  return {
    /** Returns a picture as a blob, or null for a product without a model. */
    async render(product, size) {
      if (!THUMB_VIEWS[product.category]) return null;
      renderer.setSize(size, size, false);
      const part = buildThumbnailPart(product, assets);
      if (!part) return null;
      const bounds = new THREE.Box3().setFromObject(part);
      const center = bounds.getCenter(new THREE.Vector3());
      part.position.sub(center);
      scene.add(part);
      const { lamp } = part.userData;
      caseLamp.intensity = lamp?.intensity ?? 0;
      if (lamp) {
        caseLamp.color.set(lamp.color);
        caseLamp.position.set(...lamp.position).sub(center);
      }
      // Fit the projected bounding box (not a sphere) so long parts like GPUs fill the tile.
      const extent = bounds.getSize(new THREE.Vector3());
      const corners = [];
      for (const sx of [-0.5, 0.5])
        for (const sy of [-0.5, 0.5])
          for (const sz of [-0.5, 0.5])
            corners.push(new THREE.Vector3(sx * extent.x, sy * extent.y, sz * extent.z));
      const direction = new THREE.Vector3(...THUMB_VIEWS[product.category]).normalize();
      const reach = (distance) => {
        camera.position.copy(direction).multiplyScalar(distance);
        camera.up.set(...(THUMB_UP[product.category] || [0, 1, 0]));
        camera.near = distance / 50;
        camera.far = distance * 4;
        camera.lookAt(0, 0, 0);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        let max = 0;
        const p = new THREE.Vector3();
        for (const corner of corners) {
          p.copy(corner).project(camera);
          max = Math.max(max, Math.abs(p.x), Math.abs(p.y));
        }
        return max;
      };
      let near = extent.length() * 0.3;
      let far = extent.length() * 8;
      for (let i = 0; i < 18; i += 1) {
        const mid = (near + far) / 2;
        if (reach(mid) > 0.86) near = mid;
        else far = mid;
      }
      reach(far);
      // Live 3D views share the graphics card, so shaders are not compiled in one go.
      await renderer.compileAsync(scene, camera);
      renderer.render(scene, camera);
      scene.remove(part);
      disposePart(part);
      return toBlob(canvas);
    },
    dispose() {
      assets.dispose();
      environment.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
