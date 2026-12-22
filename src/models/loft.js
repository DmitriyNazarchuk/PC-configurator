// Curved surfaces for things that are not made of sheet metal: skins stretched over a row of
// outlines, and free-form sheets.
import * as THREE from 'three';

function finish(positions, index, uvs) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (uvs) geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Rounded rectangle lying flat, counter-clockwise from above, as [x, z] points. Every ring with
 * the same `steps` has the same number of points, so they can be joined to each other.
 */
export function roundedRing(w, d, r, steps = 4, cx = 0, cz = 0) {
  const radius = Math.max(0, Math.min(r, w / 2, d / 2));
  const points = [];
  for (let corner = 0; corner < 4; corner += 1) {
    const sx = corner === 0 || corner === 3 ? 1 : -1;
    const sz = corner < 2 ? -1 : 1;
    for (let i = 0; i <= steps; i += 1) {
      const angle = ((corner + i / steps) * Math.PI) / 2;
      points.push([
        cx + sx * (w / 2 - radius) + Math.cos(angle) * radius,
        cz + sz * (d / 2 - radius) - Math.sin(angle) * radius,
      ]);
    }
  }
  return points;
}

/**
 * Skin over rings of [x, y, z] points. Rings run counter-clockwise seen from the end the skin
 * grows to. A ring that is listed twice makes a hard edge; `end` and `start` close the ends.
 */
export function loftGeometry(rings, { start = false, end = false } = {}) {
  const all = [...rings];
  const centre = (ring) => {
    const middle = [0, 1, 2].map((k) => ring.reduce((sum, p) => sum + p[k], 0) / ring.length);
    return ring.map(() => middle);
  };
  if (start) all.unshift(centre(rings[0]), rings[0]);
  if (end) all.push(rings.at(-1), centre(rings.at(-1)));
  const count = rings[0].length;
  const positions = all.flat(2);
  const index = [];
  for (let i = 0; i + 1 < all.length; i += 1) {
    if (all[i] === all[i + 1]) continue;
    for (let j = 0; j < count; j += 1) {
      const next = (j + 1) % count;
      const [a, b, c, d] = [
        i * count + j,
        i * count + next,
        (i + 1) * count + next,
        (i + 1) * count + j,
      ];
      index.push(a, b, c, a, c, d);
    }
  }
  return finish(positions, index);
}

/**
 * Free-form sheet: `point(u, v)` gives [x, y, z] for u and v from 0 to 1. It faces the side from
 * which u runs right while v runs up. The texture is stretched over it once.
 */
export function sheetGeometry(nu, nv, point) {
  const positions = [];
  const uvs = [];
  const index = [];
  for (let j = 0; j <= nv; j += 1)
    for (let i = 0; i <= nu; i += 1) {
      positions.push(...point(i / nu, j / nv));
      uvs.push(i / nu, j / nv);
    }
  for (let j = 0; j < nv; j += 1)
    for (let i = 0; i < nu; i += 1) {
      const a = j * (nu + 1) + i;
      const d = a + nu + 1;
      index.push(a, a + 1, d + 1, a, d + 1, d);
    }
  return finish(positions, index, uvs);
}

/** Smooth curve through [position, value] pairs, for profiles that change along a body. */
export function profile(points) {
  return (x) => {
    if (x <= points[0][0]) return points[0][1];
    if (x >= points.at(-1)[0]) return points.at(-1)[1];
    const i = points.findIndex(([at]) => at > x) - 1;
    const [p0, p1, p2, p3] = [i - 1, i, i + 1, i + 2].map(
      (k) => points[Math.min(points.length - 1, Math.max(0, k))],
    );
    const slope = (a, b) => (b[0] === a[0] ? 0 : (b[1] - a[1]) / (b[0] - a[0]));
    const width = p2[0] - p1[0];
    const t = (x - p1[0]) / width;
    const m1 = slope(p0, p2) * width;
    const m2 = slope(p1, p3) * width;
    return (
      (2 * t ** 3 - 3 * t ** 2 + 1) * p1[1] +
      (t ** 3 - 2 * t ** 2 + t) * m1 +
      (3 * t ** 2 - 2 * t ** 3) * p2[1] +
      (t ** 3 - t ** 2) * m2
    );
  };
}

export const smooth = (x, from = 0, to = 1) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
