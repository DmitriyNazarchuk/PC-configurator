// Prepares the graphics card for a model bit by bit. Left to the first picture, all shaders would
// be compiled and all shapes and textures uploaded in one go, and the whole browser would wait.
import * as THREE from 'three';

const MAPS = ['map', 'alphaMap', 'bumpMap', 'normalMap', 'emissiveMap'];
// The shadow map draws the far side of a surface.
const SHADOW_SIDE = {
  [THREE.FrontSide]: THREE.BackSide,
  [THREE.BackSide]: THREE.FrontSide,
  [THREE.DoubleSide]: THREE.DoubleSide,
};

export function createWarmUp(renderer) {
  const target = new THREE.WebGLRenderTarget(1, 1);
  const flat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const wide = new THREE.OrthographicCamera(-5, 5, 5, -5, -5, 5);
  const depth = new Map();

  const depthMaterial = ({ side, map, alphaMap }) => {
    // The shader depends on whether there is a texture, not on which one it is.
    const key = [side, Boolean(map), Boolean(alphaMap)].join();
    if (!depth.has(key)) depth.set(key, new THREE.MeshDepthMaterial({ side: SHADOW_SIDE[side] }));
    return Object.assign(depth.get(key), { map, alphaMap });
  };
  /** The shadow map draws every mesh with a material of its own kind. */
  const compileShadows = (part, scene, camera) => {
    const real = new Map();
    part.traverse((mesh) => {
      if (!mesh.isMesh || !mesh.castShadow) return;
      real.set(mesh, mesh.material);
      mesh.material = depthMaterial(mesh.material);
    });
    const done = renderer.compileAsync(part, camera, scene);
    real.forEach((material, mesh) => Object.assign(mesh, { material }));
    return done;
  };
  const intoTarget = (work) => {
    renderer.setRenderTarget(target);
    const result = work();
    renderer.setRenderTarget(null);
    return result;
  };

  return {
    flat,

    /** The plain material that is used for uploads has to be there before the first of them. */
    start() {
      const shape = new THREE.PlaneGeometry();
      return intoTarget(() =>
        Promise.all([
          renderer.compileAsync(new THREE.Mesh(shape, flat), wide),
          renderer.compileAsync(new THREE.InstancedMesh(shape, flat, 1), wide),
        ]),
      );
    },

    /**
     * A generator of reflections with its filters compiled. Three has no public call for that; if
     * these two ever go away, the filters just compile on first use again.
     */
    async reflections() {
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem._setSize?.(256);
      pmrem._allocateTargets?.().dispose();
      const filters = [pmrem._blurMaterial, pmrem._ggxMaterial].filter(Boolean);
      // Without normals, like the shapes three uses here: they would make it another shader.
      const shape = new THREE.PlaneGeometry().deleteAttribute('normal');
      const group = new THREE.Group();
      group.add(...filters.map((filter) => new THREE.Mesh(shape, filter)));
      await intoTarget(() => renderer.compileAsync(group, wide));
      return pmrem;
    },

    /** Starts compiling the shaders of a part; resolves when they are ready to use. */
    compile(part, scene, camera) {
      return Promise.all([
        renderer.compileAsync(part, camera, scene),
        intoTarget(() => compileShadows(part, scene, camera)),
      ]);
    },

    /** Sends the shapes and textures of a part to the graphics card. */
    upload(part) {
      part.traverse(({ material }) => {
        MAPS.forEach((name) => material?.[name] && renderer.initTexture(material[name]));
      });
      const scene = new THREE.Scene();
      scene.overrideMaterial = flat;
      const { parent } = part;
      scene.add(part);
      intoTarget(() => renderer.render(scene, wide));
      parent.add(part);
    },

    dispose() {
      target.dispose();
      flat.dispose();
      depth.forEach((material) => material.dispose());
    },
  };
}
