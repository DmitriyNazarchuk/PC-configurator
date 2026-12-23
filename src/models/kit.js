import * as THREE from 'three';
import { newCanvas } from './device.js';

/* ------------------------------------------------------------------ assets */

// Small deterministic RNG so generated textures look the same on every load.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createAssets(environment = null) {
  const materials = new Map();
  const textures = new Map();

  const material = (key, create) => {
    if (!materials.has(key)) materials.set(key, create());
    return materials.get(key);
  };

  const canvasTexture = (key, width, height, draw, srgb = true) => {
    if (!textures.has(key)) {
      const c = newCanvas(width, height);
      draw(c.getContext('2d'), width, height);
      const texture = new THREE.CanvasTexture(c);
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.anisotropy = 8;
      if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
      textures.set(key, texture);
    }
    return textures.get(key);
  };

  const repeated = (base, rx, ry) => {
    const key = `${base.uuid}@${rx}x${ry}`;
    if (!textures.has(key)) {
      const texture = base.clone();
      texture.repeat.set(rx, ry);
      texture.needsUpdate = true;
      textures.set(key, texture);
    }
    return textures.get(key);
  };

  const braidTexture = canvasTexture('braid', 32, 32, (ctx, w, h) => {
    ctx.fillStyle = '#9c9c9c';
    ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#ffffff';
    for (let i = -2; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 16, 0);
      ctx.lineTo(i * 16 + 32, h);
      ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#6a6a6a';
    for (let i = -2; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * 16 + 32, 0);
      ctx.lineTo(i * 16, h);
      ctx.stroke();
    }
  });

  // A texture that covers `u` × `v` metres per tile, for parts with world-scale UVs.
  const tiled = (base, u, v) => repeated(base, 1 / u, 1 / v);

  // Orange-peel grain of powder coating, as a normal map.
  const grainTexture = () =>
    canvasTexture(
      'grain',
      256,
      256,
      (ctx, w, h) => {
        const rand = seeded(11);
        const noise = Float32Array.from({ length: w * h }, rand);
        const at = (x, y) => noise[((y + h) % h) * w + ((x + w) % w)];
        const soft = (x, y) =>
          (at(x, y) * 2 + at(x + 1, y) + at(x - 1, y) + at(x, y + 1) + at(x, y - 1)) / 6;
        const image = ctx.createImageData(w, h);
        for (let y = 0; y < h; y += 1) {
          for (let x = 0; x < w; x += 1) {
            const i = (y * w + x) * 4;
            image.data[i] = 128 + (soft(x - 1, y) - soft(x + 1, y)) * 150;
            image.data[i + 1] = 128 + (soft(x, y - 1) - soft(x, y + 1)) * 150;
            image.data[i + 2] = 255;
            image.data[i + 3] = 255;
          }
        }
        ctx.putImageData(image, 0, 0);
      },
      false,
    );

  // Fine vertical brush lines with little contrast, for anodised aluminium.
  const satinTexture = () =>
    canvasTexture('satin', 256, 256, (ctx, w, h) => {
      const rand = seeded(5);
      ctx.fillStyle = '#ececec';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i += 1) {
        const v = Math.round(200 + rand() * 55);
        ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
        const x = rand() * w;
        const y = rand() * h;
        const length = 40 + rand() * 180;
        // Lines that leave the tile re-enter at the top, so no seam shows.
        ctx.fillRect(x, y, 1, length);
        ctx.fillRect(x, y - h, 1, length);
      }
    });

  // Staggered holes, two per tile (tile = pitch × pitch·√3). White = metal, black = hole.
  const perforation = (pattern, hole) =>
    canvasTexture(
      `perforation-${pattern}-${hole}`,
      128,
      222,
      (ctx, w, h) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#000000';
        const radius = (w / 2) * hole;
        for (const [cx, cy] of [
          [w / 2, h / 2],
          [0, 0],
          [w, 0],
          [0, h],
          [w, h],
        ]) {
          ctx.beginPath();
          if (pattern === 'hex') {
            for (let k = 0; k < 6; k += 1) {
              const angle = Math.PI / 6 + (k * Math.PI) / 3;
              ctx.lineTo(
                cx + (Math.cos(angle) * radius * 2) / Math.sqrt(3),
                cy + (Math.sin(angle) * radius * 2) / Math.sqrt(3),
              );
            }
          } else ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      false,
    );

  // Oiled walnut: long wandering grain lines with darker figure and pores.
  const woodTexture = () =>
    canvasTexture('wood', 512, 1024, (ctx, w, h) => {
      const rand = seeded(29);
      ctx.fillStyle = '#5a3f2c';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i += 1) {
        const x = rand() * w;
        const band = 12 + rand() * 60;
        const gradient = ctx.createLinearGradient(x - band, 0, x + band, 0);
        const tone = rand() < 0.5 ? '38,24,15' : '128,96,68';
        gradient.addColorStop(0, `rgba(${tone},0)`);
        gradient.addColorStop(0.5, `rgba(${tone},${0.14 + rand() * 0.2})`);
        gradient.addColorStop(1, `rgba(${tone},0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(x - band, 0, band * 2, h);
      }
      for (let i = 0; i < 210; i += 1) {
        const x = rand() * w;
        const sway = 4 + rand() * 12;
        const phase = rand() * Math.PI * 2;
        ctx.strokeStyle = rand() < 0.75 ? '#24160d' : '#94724f';
        ctx.globalAlpha = 0.12 + rand() * 0.3;
        ctx.lineWidth = 0.6 + rand() * 1.8;
        ctx.beginPath();
        for (let y = 0; y <= h; y += 32)
          ctx.lineTo(x + Math.sin((y / h) * Math.PI * 2 + phase) * sway, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#21120a';
      for (let i = 0; i < 1500; i += 1) {
        ctx.globalAlpha = 0.18 + rand() * 0.25;
        ctx.fillRect(rand() * w, rand() * h, 1, 5 + rand() * 18);
      }
      ctx.globalAlpha = 1;
    });

  const drawCornerShade = (ctx, w, h) => {
    const image = ctx.createImageData(w, h);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const edge = (p) => Math.max(0, 1 - Math.min(p, 1 - p) / 0.22) ** 2;
        const a = edge((x + 0.5) / w);
        const b = edge((y + 0.5) / h);
        const v = Math.round((1 - (1 - a * 0.8) * (1 - b * 0.8)) * 255);
        image.data.set([v, v, v, 255], (y * w + x) * 4);
      }
    }
    ctx.putImageData(image, 0, 0);
  };

  return {
    std: (color, roughness = 0.5, metalness = 0.2, extra = {}) =>
      material(
        `std-${color}-${roughness}-${metalness}-${JSON.stringify(extra)}`,
        () => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }),
      ),
    glow: (color, intensity = 2.2) =>
      material(
        `glow-${color}-${intensity}`,
        () =>
          new THREE.MeshStandardMaterial({
            color: 0x111111,
            emissive: color,
            emissiveIntensity: intensity,
            roughness: 0.4,
          }),
      ),
    /** Powder-coated steel or moulded plastic: a fine grain breaks up the highlights. */
    coat: (color, { rough = 0.56, metal = 0.28, grain = 0.2 } = {}) =>
      material(
        `coat-${color}-${rough}-${metal}-${grain}`,
        () =>
          new THREE.MeshStandardMaterial({
            color,
            roughness: rough,
            metalness: metal,
            normalMap: tiled(grainTexture(), 0.03, 0.03),
            normalScale: new THREE.Vector2(grain, grain),
          }),
      ),
    /** Brushed aluminium on parts with world-scale UVs. */
    satin: (color, { rough = 0.34, metal = 0.9 } = {}) =>
      material(
        `satin-${color}-${rough}-${metal}`,
        () =>
          new THREE.MeshStandardMaterial({
            color,
            map: tiled(satinTexture(), 0.03, 0.16),
            roughness: rough,
            metalness: metal,
          }),
      ),
    /** Perforated sheet: the holes are really transparent, so parts show through. */
    mesh: (
      color,
      { pattern = 'round', pitch = 0.003, hole = 0.72, rough = 0.5, metal = 0.35 } = {},
    ) =>
      material(`mesh-${color}-${pattern}-${pitch}-${hole}`, () => {
        const mask = tiled(perforation(pattern, hole), pitch, pitch * Math.sqrt(3));
        const mesh = new THREE.MeshStandardMaterial({
          color,
          alphaMap: mask,
          bumpMap: mask,
          bumpScale: 0.6,
          roughness: rough,
          metalness: metal,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
          // A flat sheet needs no separate pass for its far side.
          forceSinglePass: true,
        });
        mesh.userData.order = 1;
        return mesh;
      }),
    wood: () =>
      material(
        'wood',
        () =>
          new THREE.MeshStandardMaterial({
            map: tiled(woodTexture(), 0.09, 0.42),
            roughness: 0.52,
            metalness: 0,
          }),
      ),
    /** Clear tint with full-strength reflections: highlights stay bright where the pane is clear. */
    pane: (tint = 0x10141a, opacity = 0.16) =>
      material(`pane-${tint}-${opacity}`, () => {
        const pane = new THREE.MeshPhysicalMaterial({
          color: tint,
          roughness: 0.03,
          metalness: 0,
          transparent: true,
          opacity,
          depthWrite: false,
          envMap: environment,
          envMapIntensity: 0.38,
        });
        pane.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `// Reflections stay visible but never fog over what is behind the glass.
            vec3 paneGlint = totalSpecular * 0.3 / (1.0 + totalSpecular);
            float paneShine = max(paneGlint.r, max(paneGlint.g, paneGlint.b));
            float paneAlpha = mix(diffuseColor.a, 1.0, paneShine);
            outgoingLight = (totalDiffuse * diffuseColor.a + paneGlint) / paneAlpha;
            diffuseColor.a = paneAlpha;
            #include <opaque_fragment>`,
          );
        };
        pane.userData.order = 3;
        return pane;
      }),
    /** Soft darkening toward the edges, laid over panels where two sheets meet. */
    corner: (strength = 0.5) =>
      material(`corner-${strength}`, () => {
        const card = new THREE.MeshBasicMaterial({
          color: 0x000000,
          alphaMap: canvasTexture('corner', 128, 128, drawCornerShade, false),
          opacity: strength,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        });
        return card;
      }),
    /** Fan blades and rings: milky plastic lit from the hub or the rim. */
    lit: (color, intensity = 0.9, from = 'rim', base = 0xd9dde2) =>
      material(
        `lit-${color}-${intensity}-${from}-${base}`,
        () =>
          new THREE.MeshStandardMaterial({
            color: base,
            emissive: color,
            emissiveMap: canvasTexture(`lit-${from}`, 64, 4, (ctx, w, h) => {
              const gradient = ctx.createLinearGradient(0, 0, w, 0);
              const stops =
                from === 'hub'
                  ? ['#ffffff', '#5a5a5a', '#1c1c1c']
                  : ['#1c1c1c', '#5a5a5a', '#ffffff'];
              stops.forEach((stop, i) => gradient.addColorStop(i / 2, stop));
              ctx.fillStyle = gradient;
              ctx.fillRect(0, 0, w, h);
            }),
            emissiveIntensity: intensity,
            roughness: 0.35,
            metalness: 0,
            side: THREE.DoubleSide,
          }),
      ),
    /** Folded radiator fins, on parts with world-scale UVs. */
    louvre: () =>
      material(
        'louvre',
        () =>
          new THREE.MeshStandardMaterial({
            map: tiled(
              canvasTexture('louvre', 64, 64, (ctx, w, h) => {
                ctx.fillStyle = '#0d0e10';
                ctx.fillRect(0, 0, w, h);
                ctx.strokeStyle = '#7d828a';
                ctx.lineWidth = 7;
                for (let x = -64; x <= 64; x += 32) {
                  ctx.beginPath();
                  ctx.moveTo(x, 0);
                  ctx.lineTo(x + 64, h);
                  ctx.stroke();
                }
              }),
              0.0042,
              0.0088,
            ),
            roughness: 0.42,
            metalness: 0.7,
          }),
      ),
    /** Opaque printed surface; every part that asks for the same key shares it. */
    printed: (key, width, height, draw, { rough = 0.55, metal = 0.15 } = {}) =>
      material(
        `printed-${key}`,
        () =>
          new THREE.MeshStandardMaterial({
            map: canvasTexture(`printed-${key}`, width, height, draw),
            roughness: rough,
            metalness: metal,
          }),
      ),
    /** Printed surface that lights itself, such as a diffuser with a colour gradient. */
    glowing: (key, width, height, draw, intensity = 0.95) =>
      material(`glowing-${key}`, () => {
        const map = canvasTexture(`glowing-${key}`, width, height, draw);
        return new THREE.MeshStandardMaterial({
          color: 0x8a8d92,
          map,
          emissive: 0xffffff,
          emissiveMap: map,
          emissiveIntensity: intensity,
          roughness: 0.3,
        });
      }),
    /** A display: black glass whose picture is its own light. */
    screen: (key, width, height, draw, { intensity = 1.05, rough = 0.34 } = {}) =>
      material(
        `screen-${key}`,
        () =>
          new THREE.MeshStandardMaterial({
            color: 0x040405,
            emissive: 0xffffff,
            emissiveMap: canvasTexture(`screen-${key}`, width, height, draw),
            emissiveIntensity: intensity,
            roughness: rough,
            metalness: 0,
          }),
      ),
    /** Moulded grip. The pattern is drawn once per tile of `u` × `v` metres; white is raised. */
    grip: (key, color, [u, v], draw, { rough = 0.82, relief = 2.4 } = {}) =>
      material(
        `grip-${key}-${color}`,
        () =>
          new THREE.MeshStandardMaterial({
            color,
            bumpMap: tiled(canvasTexture(`grip-${key}`, 128, 128, draw, false), u, v),
            bumpScale: relief,
            roughness: rough,
            metalness: 0.02,
          }),
      ),
    /** Artwork printed on one area, on a transparent background. */
    artwork: (key, width, height, draw, { glow = 0, rough = 0.45 } = {}) =>
      material(`artwork-${key}`, () => {
        const map = canvasTexture(`artwork-${key}`, width, height, draw);
        return new THREE.MeshStandardMaterial({
          map,
          ...(glow ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: glow } : {}),
          transparent: true,
          depthWrite: false,
          roughness: rough,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        });
      }),
    /** Any other material that is used by a single model and freed together with the rest. */
    custom: (key, create) => material(`custom-${key}`, () => create(canvasTexture)),
    /** Printed text on a transparent background. */
    decal: (text, color, { weight = 700, spacing = '0.12em' } = {}) =>
      material(`decal-${text}-${color}`, () => {
        const map = canvasTexture(`decal-${text}-${color}`, 512, 96, (ctx, w, h) => {
          ctx.fillStyle = color;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `${weight} 58px "JetBrains Mono", "Segoe UI", sans-serif`;
          ctx.letterSpacing = spacing;
          ctx.fillText(text, w / 2, h / 2, w * 0.96);
        });
        return new THREE.MeshStandardMaterial({
          map,
          transparent: true,
          depthWrite: false,
          roughness: 0.4,
          metalness: 0.3,
          polygonOffset: true,
          polygonOffsetFactor: -2,
        });
      }),
    sleeve: (color, rx = 70) =>
      material(
        `sleeve-${color}-${rx}`,
        () =>
          new THREE.MeshStandardMaterial({
            color,
            map: repeated(braidTexture, rx, 2),
            roughness: 0.75,
            metalness: 0.05,
          }),
      ),
    dispose() {
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      materials.clear();
      textures.clear();
    },
  };
}

// Materials owned by one part (labels with their own canvas texture) are disposed with it.
export function canvasMaterial(
  width,
  height,
  draw,
  { emissive = false, roughness = 0.55, metalness = 0.1, transparent = false } = {},
) {
  const c = newCanvas(width, height);
  draw(c.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const material = new THREE.MeshStandardMaterial({
    map: texture,
    roughness,
    metalness,
    transparent,
    ...(emissive ? { emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.9 } : {}),
  });
  material.userData.owned = true;
  return material;
}

export function hex(color) {
  return `#${new THREE.Color(color).getHexString()}`;
}

export function shade(color, factor) {
  return new THREE.Color(color).multiplyScalar(factor).getHex();
}

/**
 * A photo studio to reflect: dark room, large softbox overhead, strip lights at the sides and a
 * low bounce card. Long rectangular lights are what make painted steel and glass read as such.
 */
export function createStudioEnvironment(renderer, pmrem = new THREE.PMREMGenerator(renderer)) {
  const room = new THREE.Scene();
  const panels = [];
  const panel = (w, h, position, intensity, tint = 0xffffff, roll = 0) => {
    const material = new THREE.MeshBasicMaterial({
      color: new THREE.Color(tint).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    mesh.rotateZ(roll);
    room.add(mesh);
    panels.push(mesh);
  };
  const walls = new THREE.Mesh(
    new THREE.SphereGeometry(10, 24, 16),
    new THREE.MeshBasicMaterial({ color: 0x3a3d42, side: THREE.BackSide }),
  );
  room.add(walls);
  panels.push(walls);
  panel(7, 4, [0.5, 6, 0.5], 9);
  panel(1.6, 7, [6, 1.5, 2.2], 11, 0xfff4e6);
  panel(1.2, 7, [-6, 1.2, 2.4], 7, 0xe6efff);
  // Two slanted strips that glint diagonally across the glass.
  panel(0.55, 6, [-2.6, 1.4, 6.4], 5, 0xffffff, 0.35);
  panel(0.18, 6, [-1.7, 1.4, 6.8], 5, 0xffffff, 0.35);
  panel(8, 4, [0, 2.5, -7], 6, 0xdfe8ff);
  panel(9, 9, [0, -6, 0], 1.5);
  const target = pmrem.fromScene(room, 0.02);
  panels.forEach((mesh) => {
    mesh.geometry.dispose();
    mesh.material.dispose();
  });
  pmrem.dispose();
  return target.texture;
}
