// Three mice: Logitech G PRO X3 SUPERSTRIKE, Razer DeathAdder V4 Pro and SteelSeries Rival 3.
// Each body is one smooth mathematical shape; the shell and the buttons are pieces cut out of that
// surface, with real gaps between them and a dark core underneath.
import * as THREE from 'three';
import { usbEnd } from './keyboards.js';
import { profile, smooth } from './loft.js';
import { PartBuilder } from './part-builder.js';

const MM = 0.001;
const add = (p, n, k) => p.map((v, i) => v + n[i] * k);
const gap3 = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);

/* ------------------------------------------------------------------ body shape */

/**
 * Surface of a mouse. `l` runs from -1 (heel) to 1 (nose) along z, `a` from 0 at the foot of the
 * thumb side (+x) over the top to π at the foot of the other side. Measures are millimetres.
 */
function createShape(o) {
  const point = (l, a) => {
    const end = Math.min(0.99999, Math.abs(l));
    const n = l < 0 ? o.heel : o.nose;
    const round = (1 - end ** n) ** (1 / n);
    const drop =
      l < 0 ? (1 - end ** o.heelTop) ** (1 / o.heelTop) : (1 - end ** o.noseTop) ** (1 / o.noseTop);
    const thumb = Math.cos(a) >= 0;
    const power = 2 / o.section;
    const across = Math.abs(Math.cos(a)) ** power;
    const up = Math.max(0, Math.sin(a)) ** power;
    const side = thumb ? 1 : -1;
    let x = (thumb ? o.thumb : o.outer)(l) * round * across;
    // The sides lean inward toward the desk and are pinched where the fingers hold.
    x *= 1 - o.lean * (1 - up) ** 2;
    x -= o.pinch(l) * Math.sin(Math.PI * Math.min(1, up / 0.85)) * across * round;
    if (thumb && o.shelf) x += o.shelf(l) * (1 - smooth(up, 0.02, 0.42)) * round;
    let y = o.base + o.height(l) * drop * up;
    y += o.tilt * side * x * up * round;
    // Shallow channels for the two fingers.
    const channel = o.channel * smooth(l, 0.05, 0.75) * up;
    for (const c of [-1, 1]) y -= channel * Math.exp(-(((side * x - c * 15.5) / 8) ** 2));
    // A raised spine runs between the buttons.
    if (o.spine) y += o.spine * smooth(l, -0.1, 0.35) * up * (1 - smooth(Math.abs(x), 5.6, 9.5));
    // At the nose the corners are swept back and the lower lip recedes under the buttons.
    let z = (l * o.length) / 2;
    const front = smooth(l, 0.55, 1);
    if (o.rake) z -= o.rake * front * (Math.abs(x) / 30) ** 1.7;
    if (o.under) z -= o.under * front * (1 - Math.min(1, (y - o.base) / o.height(l)));
    return [side * x * MM, y * MM, z * MM];
  };
  const normal = (l, a) => {
    const e = 0.004;
    const [l0, l1] = [Math.max(-0.9999, l - e), Math.min(0.9999, l + e)];
    const [a0, a1] = [Math.max(0, a - e), Math.min(Math.PI, a + e)];
    const u = new THREE.Vector3(...point(l1, a)).sub(new THREE.Vector3(...point(l0, a)));
    const v = new THREE.Vector3(...point(l, a1)).sub(new THREE.Vector3(...point(l, a0)));
    const n = v.cross(u);
    return n.lengthSq() > 0 ? n.normalize().toArray() : [0, 1, 0];
  };
  const search = (from, to, below) => {
    let [low, high] = [from, to];
    for (let i = 0; i < 26; i += 1) {
      const middle = (low + high) / 2;
      if (below(middle)) low = middle;
      else high = middle;
    }
    return (low + high) / 2;
  };
  return {
    ...o,
    point,
    normal,
    /** Angle at which the surface is x mm from the middle. */
    atX: (x) => remember((l) => search(0, Math.PI, (a) => point(l, a)[0] > x * MM)),
    /**
     * Angle at which the thumb side (side = 1) or outer side (-1) is y mm high; `exact` looks it
     * up every time, for lines that close around the heel.
     */
    atY: (side, y, exact) =>
      (exact ? (find) => find : remember)((l) => {
        const wanted = (typeof y === 'function' ? y(l) : y) * MM;
        const a = search(
          0,
          Math.PI / 2,
          (angle) => point(l, side > 0 ? angle : Math.PI - angle)[1] < wanted,
        );
        return side > 0 ? a : Math.PI - a;
      }),
  };
}

// Values of t from 0 to 1 that are evenly spaced along a curve, with a narrow band at each end.
function evenly(count, curve, edge) {
  const fine = 160;
  const lengths = [0];
  let before = curve(0);
  for (let i = 1; i <= fine; i += 1) {
    const next = curve(i / fine);
    lengths.push(lengths[i - 1] + gap3(before, next));
    before = next;
  }
  const total = lengths[fine];
  const band = Math.min(0.2, edge / total);
  const stops = Array.from({ length: count + 1 }, (_, i) => band + (1 - 2 * band) * (i / count));
  const all = edge ? [0, ...stops, 1] : stops;
  let i = 0;
  const values = all.map((share) => {
    while (i < fine - 1 && lengths[i + 1] < share * total) i += 1;
    const step = lengths[i + 1] - lengths[i];
    return Math.min(1, (i + (step ? (share * total - lengths[i]) / step : 0)) / fine);
  });
  return { values, total };
}

// The limits of a panel are needed at thousands of points but each takes a search to find, so
// they are worked out at fixed stops, which lie closer together near the ends, and blended.
const STOPS = 220;
const remember = (find) => {
  const known = [];
  const stop = (i) => (known[i] ??= find(Math.sin((i / STOPS - 0.5) * Math.PI)));
  return (l) => {
    const at = (Math.asin(Math.max(-1, Math.min(1, l))) / Math.PI + 0.5) * STOPS;
    const i = Math.min(STOPS - 1, Math.floor(at));
    return stop(i) + (stop(i + 1) - stop(i)) * (at - i);
  };
};

const value = (v, ...at) => (typeof v === 'function' ? v(...at) : v);

/**
 * Piece of the surface between l = [from, to] and a = [from, to]; the limits may be functions of
 * the other coordinate. It is `lift` above the surface and its edges turn down by `depth`.
 */
function patchGeometry(
  shape,
  { l, a, nu = 24, nv = 12, lift = 0, depth = 0.0016, edge = 0.0007, corner = 0, stretch = false },
) {
  const trim = (v) => {
    if (!corner) return 0;
    const k = Math.min(0.49, corner);
    const past = Math.max(0, Math.abs(2 * v - 1) - (1 - k)) / k;
    return 1 - Math.sqrt(Math.max(0, 1 - past ** 2));
  };
  const at = (u, v) => {
    const [l0, l1] = [value(l[0], v), value(l[1], v)];
    const r = corner ? (l1 - l0) * corner * 0.5 * trim(v) : 0;
    const along = l0 + r + (l1 - l0 - 2 * r) * u;
    return [along, value(a[0], along) + (value(a[1], along) - value(a[0], along)) * v];
  };
  const us = evenly(nu, (t) => shape.point(...at(t, 0.5)), depth ? edge : 0);
  const vs = evenly(nv, (t) => shape.point(...at(0.5, t)), depth ? edge : 0);
  const [cu, cv] = [us.values.length, vs.values.length];
  const positions = [];
  const uvs = [];
  const index = [];
  const normals = [];
  vs.values.forEach((v, j) =>
    us.values.forEach((u, i) => {
      const place = at(u, v);
      const n = shape.normal(...place);
      const rim = depth && (i === 0 || j === 0 || i === cu - 1 || j === cv - 1);
      const rise = value(lift, ...place) - (rim ? edge * 0.5 : 0);
      positions.push(...add(shape.point(...place), n, rise));
      normals.push(n);
      const [x, y, z] = shape.point(...place);
      // Prints are stretched once over the piece; grips keep one scale over the whole body.
      const turned = { thumb: [1 - u, v], outer: [u, 1 - v] }[stretch] || [v, u];
      uvs.push(...(stretch ? turned : [z, y - Math.abs(x)]));
    }),
  );
  const id = (i, j) => j * cu + i;
  for (let j = 0; j + 1 < cv; j += 1)
    for (let i = 0; i + 1 < cu; i += 1)
      index.push(
        id(i, j),
        id(i, j + 1),
        id(i + 1, j + 1),
        id(i, j),
        id(i + 1, j + 1),
        id(i + 1, j),
      );
  if (depth) {
    const loop = [];
    for (let j = 0; j < cv - 1; j += 1) loop.push(id(0, j));
    for (let i = 0; i < cu - 1; i += 1) loop.push(id(i, cv - 1));
    for (let j = cv - 1; j > 0; j -= 1) loop.push(id(cu - 1, j));
    for (let i = cu - 1; i > 0; i -= 1) loop.push(id(i, 0));
    const first = positions.length / 3;
    loop.forEach((k) => {
      const p = positions.slice(k * 3, k * 3 + 3);
      positions.push(...p, ...add(p, normals[k], -depth));
      uvs.push(uvs[k * 2], uvs[k * 2 + 1], uvs[k * 2], uvs[k * 2 + 1]);
    });
    loop.forEach((_, k) => {
      const p = first + k * 2;
      const q = first + ((k + 1) % loop.length) * 2;
      index.push(p, p + 1, q + 1, p, q + 1, q);
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/* ------------------------------------------------------------------ shared parts */

function createMouse(assets, options) {
  const b = new PartBuilder();
  const shape = createShape(options);
  const patch = (material, limits, extra = {}) =>
    b.add(patchGeometry(shape, limits), material, { uv: 'keep', ...extra });
  // Print on the surface: centred at l and x (mm), `w` × `h` mm, upright as seen from the heel.
  const print = (material, l, x, w, h, lift = 0.00012) => {
    const half = h / options.length;
    patch(
      material,
      {
        l: [l - half, l + half],
        a: [shape.atX(x + w / 2), shape.atX(x - w / 2)],
        nu: 8,
        nv: 8,
        lift,
        depth: 0,
        stretch: true,
      },
      { shadow: false },
    );
  };
  return { b, shape, patch, print, assets };
}

/** Dark inner body that shows in the gaps, sunk deeper around the wheel. */
function core({ shape, patch }, material, depth, wheel) {
  patch(material, {
    l: [-0.9995, 0.962],
    a: [0, Math.PI],
    nu: 56,
    nv: 36,
    depth: 0,
    lift: (l, a) => {
      const beside = Math.abs(shape.point(l, a)[0]) / MM;
      return -depth - 0.004 * smooth(l, wheel - 0.24, wheel - 0.16) * (1 - smooth(beside, 5, 8));
    },
  });
}

/** Scroll wheel with a ribbed tyre; the rings on both sides can glow. */
function wheel(
  { b, shape, assets },
  { l, radius = 11.6, width = 7, out = 3.6, tyre, rim, ring, ribs = 30 },
) {
  const top = shape.point(l, shape.atX(0)(l));
  const y = top[1] + (out - radius) * MM;
  const r = radius * MM;
  const w = width * MM;
  b.lathe(
    'x',
    [
      [r * 0.72, -w / 2],
      [r * 0.93, -w / 2],
      [r, -w * 0.34],
      [r, w * 0.34],
      [r * 0.93, w / 2],
      [r * 0.72, w / 2],
    ].flatMap((p) => [p, p]),
    tyre,
    0,
    y,
    top[2],
    { sides: 48 },
  );
  for (let i = 0; i < ribs; i += 1) {
    const angle = (i / ribs) * Math.PI * 2;
    b.box(
      w * 0.6,
      0.0007,
      r * 0.11,
      tyre,
      0,
      y + Math.sin(angle) * r,
      top[2] + Math.cos(angle) * r,
      {
        rx: Math.PI / 2 - angle,
        bevel: 0.0002,
      },
    );
  }
  for (const s of [-1, 1]) {
    b.rod('x', r * 0.73, 0.0006, rim, s * (w / 2 - 0.0008), y, top[2], { sides: 32 });
    if (ring)
      b.add(new THREE.TorusGeometry(r * 0.83, r * 0.055, 6, 48), ring, {
        ry: Math.PI / 2,
        x: s * (w / 2),
        y,
        z: top[2],
        shadow: false,
      });
  }
}

/** Underside: base plate, glide feet, sensor window, label and screws. */
function underside({ b, shape, assets }, material, { feet = 0xe9ecef, label }) {
  const outline = [];
  const stops = bow(HEEL, 0.972, 44);
  stops.forEach((l) => outline.push(shape.point(l, 0)));
  stops.reverse().forEach((l) => outline.push(shape.point(l, Math.PI)));
  const scaled = (k) => ({ points: outline.map(([x, , z]) => [x * k, z * k]) });
  const y = shape.base * MM;
  b.plate('y', y + 0.0006, 0.0018, scaled(0.985), [], material, { bevel: 0.0005 });
  const glide = assets.std(feet, 0.35, 0);
  const half = (shape.length * MM) / 2;
  for (const [z, w, d] of [
    [half * 0.8 - ((shape.under || 0) + (shape.rake || 0) * 0.3) * MM, 0.026, 0.0075],
    [-half * 0.78, 0.032, 0.0095],
  ])
    b.plate('y', y - 0.0011, 0.0008, [-w / 2, z - d / 2, w / 2, z + d / 2, d * 0.48], [], glide, {
      bevel: 0.0002,
      curve: 6,
    });
  const dark = assets.std(0x060708, 0.3, 0.1);
  b.rod('y', 0.0068, 0.0004, dark, 0, y - 0.0013, 0.004, { sides: 30 });
  b.rod('y', 0.0024, 0.0006, assets.glow(0xff2a1a, 0.7), 0.0012, y - 0.0014, 0.004, {
    sides: 18,
    shadow: false,
  });
  const steel = assets.std(0x8d939b, 0.35, 0.9);
  for (const [x, z] of [
    [-0.017, half * 0.52],
    [0.017, half * 0.52],
    [-0.017, -half * 0.5],
    [0.017, -half * 0.5],
  ])
    b.rod('y', 0.0021, 0.0004, steel, x, y - 0.0013, z, { sides: 16 });
  b.box(0.011, 0.0012, 0.005, dark, 0, y - 0.0014, 0.02, { bevel: 0.0003 });
  b.box(0.004, 0.0016, 0.0036, steel, 0.0024, y - 0.0018, 0.02, { bevel: 0.0004 });
  b.within({ y: y - 0.00125, z: -0.016, rx: Math.PI }, () =>
    b.card(
      'y',
      0,
      [-0.013, -0.0065, 0.013, 0.0065],
      assets.printed(`label-${label}`, 256, 128, (ctx, w, h) => {
        ctx.fillStyle = '#d5d9de';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#23262b';
        ctx.font = '700 32px "Segoe UI", sans-serif';
        ctx.fillText(label, 16, 42, w - 32);
        ctx.font = '500 17px "Segoe UI", sans-serif';
        ctx.fillText('5 V  ⎓  100 mA', 16, 70);
        for (let i = 0; i < 46; i += 1) ctx.fillRect(16 + i * 4.8, 84, (i * 7) % 3 ? 1.6 : 3.2, 28);
      }),
      { shadow: false },
    ),
  );
}

// Cable from the nose, looping back beside the mouse to its plug.
function cable({ b, assets }, z, body, sleeve) {
  b.rod('z', 0.0035, 0.013, body, 0, 0.0088, z + 0.0045, { sides: 18, top: 0.0026 });
  for (let i = 0; i < 3; i += 1)
    b.rod('z', 0.0036, 0.0012, body, 0, 0.0088, z + 0.003 + i * 0.0026, { sides: 18 });
  b.tube(
    [
      [0, 0.0088, z + 0.009],
      [0, 0.0066, z + 0.015],
      [-0.005, 0.0026, z + 0.023],
      [-0.02, 0.002, z + 0.028],
      [-0.036, 0.002, z + 0.019],
      [-0.0445, 0.002, z],
      [-0.046, 0.003, z - 0.02],
      [-0.046, 0.0046, z - 0.032],
    ],
    0.0018,
    sleeve,
    { segments: 72, sides: 9 },
  );
  usbEnd(b, assets, body, -0.046, z - 0.031, Math.PI / 2);
}

// Wireless receiver lying beside the mouse.
function receiver({ b, assets }, body, light, [x, z]) {
  b.within({ x, y: 0.0042, z, ry: 0.5 }, () => {
    b.box(0.0142, 0.0068, 0.0082, body, 0, 0, 0, { bevel: 0.0012 });
    b.box(0.012, 0.0045, 0.0125, assets.std(0xc4c9d0, 0.3, 0.9), 0, 0, 0.01, { bevel: 0.0004 });
    b.box(0.0046, 0.0003, 0.0008, light, 0, 0.0034, -0.001, { bevel: 0, shadow: false });
    for (const s of [-1, 1])
      b.box(0.002, 0.0002, 0.0022, assets.std(0x15171a, 0.6, 0.1), s * 0.0028, 0.0023, 0.0122, {
        bevel: 0,
        shadow: false,
      });
  });
}

/* ------------------------------------------------------------------ split bodies */

const HEEL = -0.99999;

/** Stops from one l to another that crowd together toward the heel and the nose. */
const bow = (from, to, count) =>
  Array.from({ length: count + 1 }, (_, i) =>
    Math.sin(Math.asin(from) + ((Math.asin(to) - Math.asin(from)) * i) / count),
  );

/**
 * Piece of the surface given by rows [l, a from, a to, open]. Its rim is rounded by `edge` and
 * then drops by `depth`; where neighbouring rows are open the piece simply ends, so that two
 * halves of one shell meet without a line.
 */
function regionGeometry(shape, { rows, nv = 16, lift = 0, depth = 0.0016, edge = 0.0004 }) {
  const positions = [];
  const normals = [];
  const index = [];
  const push = (p, n) => {
    positions.push(...p);
    normals.push(...n);
    return positions.length / 3 - 1;
  };
  const grid = rows.map(([l, from, to, open]) =>
    Array.from({ length: nv + 1 }, (_, j) => {
      const a = from + ((to - from) * j) / nv;
      const n = shape.normal(l, a);
      const p = add(shape.point(l, a), n, lift);
      return { p, n, id: push(p, n), open: Boolean(open) && j === nv };
    }),
  );
  const flipped = rows.reduce((sum, [, from, to]) => sum + to - from, 0) < 0;
  const triangle = (i, j, k) => index.push(...(flipped ? [i, k, j] : [i, j, k]));
  for (let i = 0; i + 1 < grid.length; i += 1)
    for (let j = 0; j < nv; j += 1) {
      const [p, q, r, s] = [grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]];
      triangle(p.id, q.id, r.id);
      triangle(p.id, r.id, s.id);
    }

  // Walk around the piece once, leaving out points that fall together.
  const last = grid.length - 1;
  const loop = [
    ...grid.map((row) => row[0]),
    ...grid[last].slice(1),
    ...grid
      .slice(0, last)
      .reverse()
      .map((row) => row[nv]),
    ...grid[0].slice(1, nv).reverse(),
  ].filter((point, i, all) => gap3(point.p, all[(i + all.length - 1) % all.length].p) > 2e-6);
  const closed = (p, q) => !(p.open && q.open);
  const rings = loop.map((point, i) => {
    const before = loop[(i + loop.length - 1) % loop.length];
    const after = loop[(i + 1) % loop.length];
    const out = new THREE.Vector3();
    const n = new THREE.Vector3(...point.n);
    for (const [p, q] of [
      [before, point],
      [point, after],
    ])
      if (closed(p, q))
        out.add(
          n
            .clone()
            .cross(new THREE.Vector3(...add(q.p, p.p, -1)))
            .normalize(),
        );
    const o = out
      .normalize()
      .multiplyScalar(flipped ? -1 : 1)
      .toArray();
    return [
      [0, 0, 0],
      [0.7, 0.3, Math.PI / 4],
      [1, 1, Math.PI / 2],
      [1, depth / edge, Math.PI / 2],
    ].map(([along, down, turn]) =>
      push(
        add(add(point.p, o, along * edge), point.n, -down * edge),
        add(
          o.map((v) => v * Math.sin(turn)),
          point.n,
          Math.cos(turn),
        ),
      ),
    );
  });
  loop.forEach((point, i) => {
    const k = (i + 1) % loop.length;
    if (!closed(point, loop[k])) return;
    for (let r = 0; r < 3; r += 1) {
      triangle(rings[i][r], rings[k][r], rings[k][r + 1]);
      triangle(rings[i][r], rings[k][r + 1], rings[i][r + 1]);
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return geometry;
}

/**
 * Line that parts a main button from the shell: across the back at l = rear(x), around a corner
 * and forward along the side at the height side(l). `inset` (mm) moves it toward the button.
 */
function seamLine({ shape }, s, { rear, side, nose, corner = 5 }, inset, start) {
  const half = shape.length / 2;
  const back = (x) => rear(x) + inset / half;
  const flank = shape.atY(s, (l) => side(l) + inset);
  let meet = back(20);
  let across = 20;
  for (let i = 0; i < 8; i += 1) {
    across = Math.abs(shape.point(meet, flank(meet))[0]) / MM;
    meet = back(across);
  }
  const line = [];
  for (let i = 0; i <= 12; i += 1) {
    const x = start + ((across - corner * 0.7 - start) * i) / 12;
    line.push([back(x), shape.atX(s * x)(back(x))]);
  }
  const [from, to] = [line.at(-1), meet + corner / half];
  for (let i = 1; i <= 8; i += 1) {
    const t = i / 8;
    const blend = (p, q, r) => (1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * r;
    line.push([blend(from[0], meet, to), blend(from[1], flank(meet), flank(to))]);
  }
  bow(to, nose, 20)
    .slice(1)
    .forEach((l) => line.push([l, flank(l)]));
  return line;
}

/** Opening between the main buttons: `from` to `to` along l, `w` mm to each side of the middle. */
const slot = (from, to, w, gap, r = 0.035) => {
  const turn = (t) => [r * (1 - Math.cos(t)), (w - gap) * (0.45 + 0.55 * Math.sin(t))];
  const steps = [0, 0.3, 0.6, 0.9, 1.2, Math.PI / 2].map(turn);
  return [
    [from, gap],
    ...steps.map(([l, x]) => [from + l, gap + x]),
    ...(to < 1
      ? [...[...steps].reverse().map(([l, x]) => [to - l, gap + x]), [to, gap]]
      : [[1, w]]),
  ];
};

/** How far back the surface still reaches `y` mm up: lines at that height meet there. */
function closing(shape, y) {
  let [low, high] = [-1, -0.8];
  for (let i = 0; i < 40; i += 1) {
    const l = (low + high) / 2;
    if (shape.point(l, Math.PI / 2)[1] < y * MM) low = l;
    else high = l;
  }
  return high;
}

/** Band around the back between the base and the height `top` (mm), as far forward as `end`. */
function band({ b, shape }, material, top, end) {
  const count = 64;
  const upper = bow(closing(shape, top), end, count);
  const [positions, uvs, index] = [[], [], []];
  for (const s of [1, -1]) {
    const high = shape.atY(s, top, true);
    const first = positions.length / 3;
    bow(HEEL, end, count).forEach((l, i) => {
      const [p, q] = [
        [l, s > 0 ? 0 : Math.PI],
        [upper[i], i ? high(upper[i]) : Math.PI / 2],
      ].map((place) => add(shape.point(...place), shape.normal(...place), -0.0002));
      // Both halves meet exactly in the middle of the back.
      if (!i) p[0] = 0;
      positions.push(...p, ...q);
      const along = 0.01 + (0.98 * i) / count;
      uvs.push(0.5, along, 0.5, along);
      if (i < count) {
        const k = first + i * 2;
        index.push(
          ...(s > 0 ? [k, k + 1, k + 3, k, k + 3, k + 2] : [k, k + 3, k + 1, k, k + 2, k + 3]),
        );
      }
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  b.add(geometry, material, { uv: 'keep', shadow: false });
}

/**
 * Shell and the two main buttons, cut from one surface. `slots` lists the openings between the
 * buttons, from the back to the front.
 */
function body(mouse, { shell, keys, foot, gap = 0.3, slots, seam, thumbLift = 0 }) {
  const { b, shape } = mouse;
  const middle = [[-1, gap], ...slots.flat(), [1, slots.at(-1).at(-1)[1]]];
  const inner = (l) => {
    const i = Math.max(
      1,
      middle.findIndex(([at]) => at >= l),
    );
    const [[l0, x0], [l1, x1]] = [middle[i - 1], middle[i]];
    return l1 > l0 ? x0 + ((x1 - x0) * (l - l0)) / (l1 - l0) : x1;
  };
  const heel = closing(shape, foot);
  for (const s of [1, -1]) {
    const cut = s > 0 ? { ...seam, side: (l) => seam.side(l) + thumbLift } : seam;
    const base = shape.atY(s, foot, true);
    const edge = seamLine(mouse, s, cut, -0.4, 0);
    const rows = [
      ...bow(heel, edge[0][0], 34).map((l) => [l, base(l), Math.PI / 2, true]),
      ...edge.map(([l, a], i) => [l, base(l), a, i === 0]),
    ];
    b.add(regionGeometry(shape, { rows, nv: 20 }), shell);

    const rim = seamLine(
      mouse,
      s,
      { ...cut, nose: cut.nose + 0.008 },
      0.85,
      inner(cut.rear(0)) + 0.5,
    );
    const sideAt = (l) => {
      const i = Math.max(
        1,
        rim.findIndex(([at]) => at >= l),
      );
      const [[l0, a0], [l1, a1]] = [rim[i - 1], rim[i]];
      return l1 > l0 ? a0 + ((a1 - a0) * (l - l0)) / (l1 - l0) : a1;
    };
    const near = (x) => shape.atX(s * (x + 0.5));
    const panel = [
      ...rim.map(([l, a]) => [l, near(inner(l))(l), a]),
      ...middle
        .filter(([l]) => l > rim[0][0] && l < rim.at(-1)[0])
        .map(([l, x]) => [l, near(x)(l), sideAt(l)]),
    ].sort((p, q) => p[0] - q[0]);
    b.add(regionGeometry(shape, { rows: panel, nv: 14, lift: 0.0001, edge: 0.0005 }), keys);
  }
}

/** Two buttons under the thumb, each in a dark slot: [from, to] along l, `y` is their middle. */
function thumbKeys({ shape, patch }, material, dark, { keys, y, tall, lift = 0.0011 }) {
  const limits = (grow) => [
    shape.atY(1, (l) => y(l) - value(tall, l) / 2 - grow),
    shape.atY(1, (l) => y(l) + value(tall, l) / 2 + grow),
  ];
  const slack = 0.9 / shape.length;
  const [first, last] = [keys[0], keys.at(-1)];
  patch(
    dark,
    {
      l: [first[0] - slack, last[1] + slack],
      a: limits(0.45),
      nu: 36,
      nv: 6,
      lift: 0.00012,
      depth: 0,
      corner: 0.08,
    },
    { shadow: false },
  );
  for (const l of keys)
    patch(material, { l, a: limits(0), nu: 16, nv: 7, lift, depth: 0.0014, corner: 0.14 });
}

/** Print on a side: centred at l and y (mm), `w` × `h` mm, upright as seen from that side. */
function sidePrint({ shape, patch }, material, s, l, y, w, h) {
  const half = w / shape.length;
  const [low, high] = [shape.atY(s, y - h / 2), shape.atY(s, y + h / 2)];
  patch(
    material,
    {
      l: [l - half, l + half],
      a: s > 0 ? [low, high] : [high, low],
      nu: 14,
      nv: 6,
      lift: 0.00012,
      depth: 0,
      stretch: s > 0 ? 'thumb' : 'outer',
    },
    { shadow: false },
  );
}

/** Slanted front wall between the button edges and the base; returns the way to parts on it. */
function front({ b, shape }, material) {
  const wide = 40;
  const deep = 6;
  const [positions, index] = [[], []];
  const foot = shape.point(0.972, 0)[2];
  const low = shape.base * MM;
  for (let i = 0; i <= wide; i += 1) {
    const a = (i / wide) * Math.PI;
    const [x, y, z] = add(shape.point(0.972, a), shape.normal(0.95, a), -0.0009);
    for (let k = 0; k <= deep; k += 1) {
      const t = k / deep;
      positions.push(x, y + (low - y) * t, z + (foot - z) * t);
      if (i < wide && k < deep) {
        const p = i * (deep + 1) + k;
        index.push(p, p + deep + 2, p + 1, p, p + deep + 1, p + deep + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  b.add(geometry, material);
  const [, top, reach] = shape.point(0.972, Math.PI / 2);
  // Where the wall is `y` mm above the desk, turned to lie flat on it.
  return (y) => ({
    y: y * MM,
    z: foot + ((reach - foot) * (y * MM - low)) / (top - low),
    rx: Math.atan2(reach - foot, top - low),
  });
}

/** USB-C socket at a place on the front wall. */
function socket({ b, assets }, place) {
  const outline = (w, h) => [-w / 2, -h / 2, w / 2, h / 2, h / 2];
  b.within(place, () => {
    const rim = assets.std(0x2a2c30, 0.4, 0.5);
    b.plate('z', 0.0003, 0.002, outline(0.0104, 0.0042), [], rim, { curve: 6 });
    b.plate('z', 0.0004, 0.001, outline(0.0088, 0.0028), [], assets.std(0x030304, 0.9, 0));
    b.box(0.006, 0.0007, 0.0002, assets.std(0x767b82, 0.4, 0.8), 0, 0, 0.0004, { bevel: 0 });
  });
}

/** Lettering on a transparent background, turned by quarter turns. */
const lettering = (assets, key, text, color, [w, h], { turn = 0, size = 0.9, weight = 800 } = {}) =>
  assets.artwork(key, w, h, (ctx) => {
    ctx.translate(w / 2, h / 2);
    ctx.rotate((turn * Math.PI) / 2);
    const [long, tall] = turn % 2 ? [h, w] : [w, h];
    ctx.fillStyle = color;
    ctx.font = `${weight} ${tall * size}px "Segoe UI", "Helvetica Neue", Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, tall * 0.05, long);
  });

/* ------------------------------------------------------------------ Logitech G PRO X3 */

export function buildSuperstrikeMouse(assets) {
  const width = profile([
    [-1, 31],
    [-0.45, 31.8],
    [0.15, 30.4],
    [0.6, 30.6],
    [1, 30.8],
  ]);
  const mouse = createMouse(assets, {
    length: 125,
    base: 2,
    heel: 2.7,
    heelTop: 2.25,
    nose: 3.6,
    noseTop: 13,
    section: 2.35,
    lean: 0.12,
    tilt: 0,
    channel: 0.7,
    under: 5,
    thumb: width,
    outer: width,
    height: profile([
      [-1, 34],
      [-0.5, 37],
      [-0.12, 38],
      [0.3, 34],
      [0.7, 24.5],
      [1, 15.5],
    ]),
    pinch: (l) => 2.2 * Math.exp(-(((l - 0.2) / 0.45) ** 2)),
  });
  const { b, shape, print } = mouse;
  const pink = 0xd3125f;
  const shell = assets.coat(pink, { rough: 0.46, metal: 0.06, grain: 0.07 });
  const black = assets.coat(0x17181b, { rough: 0.42, metal: 0.1, grain: 0.05 });
  const dark = assets.std(0x08080a, 0.7, 0.05);
  const print1 = '#ff2f85';
  core(mouse, dark, 0.0015, 0.61);
  body(mouse, {
    shell,
    keys: black,
    foot: 3.2,
    slots: [slot(0.42, 0.79, 4.9, 0.3, 0.05)],
    seam: {
      rear: (x) => 0.09 + 0.02 * (x / 25) ** 2,
      side: profile([
        [0, 31],
        [0.3, 27.6],
        [0.7, 19.8],
        [1, 13.5],
      ]),
      nose: 0.975,
    },
  });
  wheel(mouse, {
    l: 0.605,
    radius: 12,
    width: 7.4,
    out: 4,
    ribs: 44,
    tyre: assets.std(0x111215, 0.85, 0),
    rim: assets.std(0x1b1c20, 0.4, 0.3),
    ring: assets.std(0xe21a6c, 0.32, 0.35),
  });
  thumbKeys(mouse, shell, dark, {
    keys: [
      [-0.2, 0.105],
      [0.135, 0.44],
    ],
    y: (l) => 24.2 - 4.6 * smooth(l, 0, 0.5),
    tall: (l) => 5.6 + 1.2 * smooth(l, 0.1, 0.45),
  });

  // Marks on the buttons, the badge on the back and the names on the sides.
  for (const s of [1, -1]) {
    print(
      lettering(assets, `x3-key-${s}`, 'PRO X3', print1, [48, 256], { turn: -s, size: 1.02 }),
      0.29,
      s * 3.2,
      3.3,
      17,
      0.00026,
    );
    print(
      assets.artwork(`x3-plus`, 64, 64, (ctx, w, h) => {
        ctx.fillStyle = print1;
        ctx.fillRect(0, h * 0.44, w, h * 0.12);
        ctx.fillRect(w * 0.44, 0, w * 0.12, h);
      }),
      0.2,
      s * 17.5,
      4.4,
      4.4,
      0.00026,
    );
  }
  print(assets.artwork('logitech-g', 256, 256, drawG), -0.46, 0, 17.5, 17.5);
  sidePrint(
    mouse,
    lettering(assets, 'x3-side', 'X3', '#111114', [192, 112]),
    1,
    0.62,
    10.4,
    14.5,
    8.6,
  );
  sidePrint(
    mouse,
    lettering(assets, 'x3-name', 'SUPERSTRIKE', '#111114', [512, 72], { weight: 700 }),
    -1,
    0.48,
    7.4,
    30,
    4.2,
  );
  const led = shape.point(-0.03, Math.PI / 2);
  b.rod('y', 0.0006, 0.0004, assets.glow(0x1fd548, 1), 0, led[1], led[2], {
    sides: 12,
    shadow: false,
  });
  socket(mouse, front(mouse, assets.std(0x0b0b0d, 0.85, 0))(7.4));
  underside(mouse, assets.coat(0x141518, { rough: 0.6, metal: 0.1 }), {
    label: 'PRO X3 SUPERSTRIKE',
  });
  receiver(mouse, assets.std(0x15161a, 0.5, 0.2), assets.glow(0xff2f85, 1.4), [-0.054, 0.036]);
  return b.build();
}

// The "G": an open ring with a hook reaching in from the right.
function drawG(ctx, w, h) {
  ctx.fillStyle = '#0d0d10';
  const [cx, cy, r, inner] = [w * 0.5, h * 0.5, w * 0.48, w * 0.25];
  ctx.beginPath();
  ctx.moveTo(cx + w * 0.06, cy - r);
  ctx.lineTo(cx, cy - r);
  ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(cx + w * 0.06, cy + r);
  ctx.lineTo(cx + w * 0.06, cy + inner);
  ctx.lineTo(cx, cy + inner);
  ctx.arc(cx, cy, inner, Math.PI / 2, -Math.PI / 2, false);
  ctx.lineTo(cx + w * 0.06, cy - inner);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(cx + w * 0.02, cy - h * 0.1, w * 0.46, h * 0.22);
  ctx.fillRect(cx + w * 0.26, cy - h * 0.1, w * 0.22, h * 0.5);
}

/* ------------------------------------------------------------------ Razer DeathAdder V4 Pro */

export function buildDeathAdderMouse(assets) {
  const mouse = createMouse(assets, {
    length: 128,
    base: 2,
    heel: 2.6,
    heelTop: 2.1,
    nose: 11,
    noseTop: 18,
    section: 2.2,
    lean: 0.05,
    tilt: 0.17,
    channel: 2.4,
    rake: 6.5,
    under: 9,
    thumb: profile([
      [-1, 33],
      [-0.5, 33.5],
      [0.1, 29],
      [0.55, 29.5],
      [1, 32],
    ]),
    outer: profile([
      [-1, 34],
      [-0.5, 35.5],
      [0.1, 33],
      [0.55, 31.5],
      [1, 32],
    ]),
    height: profile([
      [-1, 34],
      [-0.55, 39.5],
      [-0.15, 41],
      [0.25, 36],
      [0.65, 26.5],
      [1, 17.5],
    ]),
    pinch: (l) => 3.4 * Math.exp(-(((l - 0.15) / 0.42) ** 2)),
    shelf: (l) => 3 * Math.exp(-(((l + 0.1) / 0.5) ** 2)),
  });
  const { b, shape, patch, print } = mouse;
  const shell = assets.coat(0x222428, { rough: 0.46, metal: 0.12, grain: 0.05 });
  const gloss = assets.std(0x101114, 0.3, 0.2);
  const dark = assets.std(0x070708, 0.75, 0.05);
  const green = assets.glow(0x44e02c, 2);
  core(mouse, dark, 0.0015, 0.67);
  body(mouse, {
    shell,
    keys: shell,
    foot: 2.9,
    slots: [slot(0.46, 1, 5.2, 0.3, 0.05)],
    thumbLift: 3.4,
    seam: {
      rear: (x) => 0.005 + 0.012 * (x / 25) ** 2,
      side: profile([
        [-0.1, 28.6],
        [0.25, 25.2],
        [0.65, 18.6],
        [1, 13],
      ]),
      nose: 0.975,
      corner: 4,
    },
  });
  wheel(mouse, {
    l: 0.665,
    radius: 11.8,
    width: 7.6,
    out: 4.2,
    ribs: 26,
    tyre: assets.std(0x15161a, 0.88, 0),
    rim: gloss,
  });
  // Bridge in front of the wheel with the status light.
  patch(gloss, {
    l: [0.87, 0.965],
    a: [shape.atX(3.9), shape.atX(-3.9)],
    nu: 6,
    nv: 6,
    lift: -0.0009,
  });
  patch(
    green,
    {
      l: [0.905, 0.925],
      a: [shape.atX(0.9), shape.atX(-0.9)],
      nu: 2,
      nv: 3,
      lift: -0.0006,
      depth: 0.0004,
      edge: 0.0001,
    },
    { shadow: false },
  );
  thumbKeys(mouse, gloss, dark, {
    keys: [
      [-0.17, 0.155],
      [0.185, 0.5],
    ],
    y: (l) => 26.2 - 5.2 * smooth(l, 0, 0.6),
    tall: 4.9,
    lift: 0.0013,
  });
  const badge = assets.artwork('razer', 256, 256, drawSnakes, { rough: 0.2 });
  print(badge, -0.5, 0, 23, 23);
  socket(mouse, front(mouse, shell)(7.6));
  underside(mouse, shell, { label: 'DEATHADDER V4 PRO', feet: 0xdfe3e6 });

  // The receiver is a small dome with three status lights.
  b.within({ x: -0.0625, z: 0.026, ry: 0.35 }, () => {
    const dome = Array.from({ length: 13 }, (_, i) => {
      const t = (i / 12) * (Math.PI / 2);
      return [0.0205 * Math.cos(t), 0.0026 + 0.0145 * Math.sin(t)];
    });
    b.lathe('y', [[0.0196, 0.0012], [0.0204, 0.0018], ...dome], shell, 0, 0, 0, { sides: 56 });
    b.rod('y', 0.017, 0.0012, dark, 0, 0.0006, 0, { sides: 40 });
    for (const i of [-1, 0, 1])
      b.within({ ry: i * 0.17 }, () =>
        b.box(0.0016, 0.0005, 0.0006, green, 0, 0.0056, 0.02005, { bevel: 0, shadow: false }),
      );
    b.card('y', 0.01712, [-0.0052, -0.0052, 0.0052, 0.0052], badge, { shadow: false });
  });
  return b.build();
}

// Three snakes wound around each other.
function drawSnakes(ctx, w, h) {
  ctx.strokeStyle = '#4a4d52';
  ctx.fillStyle = '#4a4d52';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 3; i += 1) {
    ctx.save();
    ctx.translate(w / 2, h * 0.53);
    ctx.rotate((i * Math.PI * 2) / 3);
    ctx.scale(w / 100, h / 100);
    // The body gets thinner toward the tail.
    const curve = [
      [3, 5],
      [-7, 7],
      [-12, -4],
      [-4, -13],
      [8, -18],
      [4, -30],
      [-8, -34],
    ];
    const at = (t) => {
      const k = Math.min(curve.length - 2, Math.floor(t * (curve.length - 1)));
      const f = t * (curve.length - 1) - k;
      const [p, q, r, s] = [-1, 0, 1, 2].map(
        (d) => curve[Math.max(0, Math.min(curve.length - 1, k + d))],
      );
      return [0, 1].map(
        (c) =>
          0.5 *
          (2 * q[c] +
            (r[c] - p[c]) * f +
            (2 * p[c] - 5 * q[c] + 4 * r[c] - s[c]) * f * f +
            (3 * q[c] - p[c] - 3 * r[c] + s[c]) * f ** 3),
      );
    };
    for (let n = 0; n < 48; n += 1) {
      ctx.lineWidth = 1.6 + 5.4 * Math.sin((Math.PI * (n + 6)) / 60);
      ctx.beginPath();
      ctx.moveTo(...at(n / 48));
      ctx.lineTo(...at((n + 1) / 48));
      ctx.stroke();
    }
    // Head with an open mouth.
    ctx.beginPath();
    ctx.moveTo(-5, -37);
    ctx.lineTo(-13, -40);
    ctx.lineTo(-19, -37);
    ctx.lineTo(-12, -36);
    ctx.lineTo(-17, -32);
    ctx.lineTo(-7, -31);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

/* ------------------------------------------------------------------ SteelSeries Rival 3 */

const GLOW = ['#ffd21f', '#ff8a1c', '#ff3d6e', '#b43cff', '#7a4bff'];

export function buildRivalMouse(assets) {
  const width = profile([
    [-1, 32],
    [-0.5, 33.5],
    [0.05, 30],
    [0.5, 29.6],
    [1, 29],
  ]);
  const mouse = createMouse(assets, {
    length: 120.6,
    base: 2,
    heel: 2.6,
    heelTop: 2.2,
    nose: 11,
    noseTop: 11,
    section: 2.5,
    lean: 0.13,
    tilt: 0,
    channel: 0.5,
    spine: 0.9,
    rake: 11,
    under: 3,
    thumb: width,
    outer: width,
    height: profile([
      [-1, 32],
      [-0.5, 35.4],
      [-0.12, 36],
      [0.3, 32],
      [0.7, 24],
      [1, 17],
    ]),
    pinch: (l) => 2.8 * Math.exp(-(((l - 0.1) / 0.42) ** 2)),
  });
  const { b, shape, patch, print } = mouse;
  const white = assets.coat(0xe2e4e8, { rough: 0.38, metal: 0.03, grain: 0.05 });
  const grey = assets.std(0x85888e, 0.45, 0.2);
  const dark = assets.std(0x2b2d33, 0.7, 0.05);
  const violet = assets.glow(0x9a2cff, 1.5);
  core(mouse, dark, 0.0015, 0.71);
  body(mouse, {
    shell: white,
    keys: white,
    foot: 4.3,
    slots: [slot(0.195, 0.375, 2.6, 0.35, 0.02), slot(0.565, 0.86, 4.9, 0.35, 0.03)],
    seam: {
      rear: (x) => 0.185 + 0.02 * smooth(x, 5, 10) + 0.02 * (x / 25) ** 2,
      side: profile([
        [0, 28.5],
        [0.3, 25.6],
        [0.7, 19.6],
        [1, 14.5],
      ]),
      nose: 0.97,
    },
  });
  // Light from inside: along the split, around the wheel and out of the foot.
  const inside = { nu: 14, nv: 4, depth: 0 };
  patch(
    violet,
    { ...inside, l: [0.38, 0.965], a: [shape.atX(0.9), shape.atX(-0.9)], lift: -0.0012 },
    { shadow: false },
  );
  patch(
    violet,
    { ...inside, l: [0.55, 0.87], a: [shape.atX(5.4), shape.atX(-5.4)], lift: -0.0018 },
    { shadow: false },
  );
  wheel(mouse, {
    l: 0.71,
    radius: 11.4,
    width: 7,
    out: 3.8,
    ribs: 40,
    tyre: assets.std(0x6d7076, 0.8, 0),
    rim: grey,
    ring: violet,
  });
  patch(grey, {
    l: [0.205, 0.36],
    a: [shape.atX(1.8), shape.atX(-1.8)],
    nu: 8,
    nv: 5,
    lift: 0.0007,
    depth: 0.002,
    corner: 0.12,
  });
  thumbKeys(mouse, grey, dark, {
    keys: [
      [-0.19, 0.115],
      [0.14, 0.46],
    ],
    y: (l) => 22.6 - 4.2 * smooth(l, 0, 0.6),
    tall: (l) => 4.8 - 1.2 * smooth(l, 0.15, 0.5),
    lift: 0.0009,
  });
  print(assets.artwork('steelseries', 256, 256, drawSteel), -0.62, 1.2, 15, 15);

  const strip = assets.glowing(
    'rival-strip',
    8,
    256,
    (ctx, w, h) => {
      const colors = ctx.createLinearGradient(0, h, 0, 0);
      GLOW.forEach((color, i) => colors.addColorStop(i / (GLOW.length - 1), color));
      ctx.fillStyle = colors;
      ctx.fillRect(0, 0, w, h);
    },
    1.25,
  );
  band(mouse, strip, 4, 0.4);
  for (const s of [1, -1]) {
    const [low, high] = [s > 0 ? 0 : Math.PI, shape.atY(s, 3.9)];
    patch(white, {
      l: [0.41, 0.955],
      a: s > 0 ? [low, high] : [high, low],
      nu: 16,
      nv: 3,
      lift: -0.0003,
    });
  }
  halo(mouse, 0.016, 0.42);

  const { z: noseZ } = front(mouse, white)(8.8);
  underside(mouse, white, { label: 'RIVAL 3 GEN 2' });
  cable(mouse, noseZ, white, assets.sleeve(0xc9ccd1, 60));
  return b.build();
}

/** Coloured light that the strip throws on the desk around the back of the mouse. */
function halo({ b, shape, assets }, reach, front) {
  const steps = 72;
  const at = (t) => {
    // Once around the heel, from the front of one side to the front of the other.
    const l = -0.9999 + (front + 0.9999) * Math.abs(2 * t - 1) ** 1.6;
    return shape.point(l, t < 0.5 ? 0 : Math.PI);
  };
  const [positions, uvs, index] = [[], [], []];
  for (let i = 0; i <= steps; i += 1) {
    const [p, q] = [at(Math.max(0, (i - 1) / steps)), at(Math.min(1, (i + 1) / steps))];
    const [x, , z] = at(i / steps);
    const long = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1;
    const out = [(p[2] - q[2]) / long, (q[0] - p[0]) / long];
    const along = 0.01 + (0.98 * i) / steps;
    [-0.004, reach * 0.35, reach].forEach((k, j) => {
      positions.push(x + out[0] * k, 0.0005, z + out[1] * k);
      uvs.push(along, [0.98, 0.62, 0.02][j]);
    });
    if (i < steps)
      for (const j of [0, 1]) {
        const k = i * 3 + j;
        index.push(k, k + 1, k + 4, k, k + 4, k + 3);
      }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  const light = assets.artwork(
    'rival-halo',
    256,
    64,
    (ctx, w, h) => {
      const colors = ctx.createLinearGradient(0, 0, w, 0);
      [...GLOW].reverse().forEach((color, i, all) => {
        colors.addColorStop((i / (all.length - 1)) * 0.5, color);
        colors.addColorStop(1 - (i / (all.length - 1)) * 0.5, color);
      });
      ctx.fillStyle = colors;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'destination-in';
      const fade = ctx.createLinearGradient(0, 0, 0, h);
      for (let i = 0; i <= 8; i += 1)
        fade.addColorStop(i / 8, `rgba(0,0,0,${(0.62 * (i / 8) ** 2.2).toFixed(3)})`);
      // The canvas is drawn from the top, the far end of the light is at v = 0.
      ctx.save();
      ctx.translate(0, h);
      ctx.scale(1, -1);
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      const ends = ctx.createLinearGradient(0, 0, w, 0);
      [0, 1, 1, 0].forEach((k, i) => ends.addColorStop([0, 0.16, 0.84, 1][i], `rgba(0,0,0,${k})`));
      ctx.fillStyle = ends;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
    },
    { glow: 0.9 },
  );
  b.add(geometry, light, { uv: 'keep', shadow: false });
}

// Ring with a pupil and three studs.
function drawSteel(ctx, w, h) {
  ctx.fillStyle = '#83868d';
  ctx.strokeStyle = '#83868d';
  ctx.lineCap = 'round';
  const [x, y] = [w * 0.58, h * 0.6];
  ctx.lineWidth = w * 0.13;
  ctx.beginPath();
  ctx.arc(x, y, w * 0.27, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = w * 0.075;
  ctx.beginPath();
  ctx.arc(x, y, w * 0.1, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = w * 0.13;
  for (const [dx, dy] of [
    [0, -0.47],
    [-0.47, 0],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * w * 0.6, y + dy * h * 0.6);
    ctx.lineTo(x + dx * w, y + dy * h);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x - w * 0.36, y - h * 0.34, w * 0.075, 0, Math.PI * 2);
  ctx.fill();
}
