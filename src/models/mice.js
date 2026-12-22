// Three mice. Each body is one smooth mathematical shape; the buttons, grips and covers are
// pieces cut out of that surface, with real gaps between them and a dark core underneath.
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
    const drop = l < 0 ? round : (1 - end ** o.noseTop) ** (1 / o.noseTop);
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
    return [side * x * MM, y * MM, (l * o.length * MM) / 2];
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
    /** Angle at which the thumb side (side = 1) or outer side (-1) is y mm high. */
    atY: (side, y) =>
      remember((l) => {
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

const value = (v, at) => (typeof v === 'function' ? v(at) : v);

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
      const rise = value(lift, place[0]) - (rim ? edge * 0.5 : 0);
      positions.push(...add(shape.point(...place), n, rise));
      normals.push(n);
      const [x, y, z] = shape.point(...place);
      // Prints are stretched once over the piece; grips keep one scale over the whole body.
      uvs.push(...(stretch ? [v, u] : [z, y - Math.abs(x)]));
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
function core({ patch }, material, depth, wheel) {
  patch(material, {
    l: [-0.9995, 0.9995],
    a: [0, Math.PI],
    nu: 56,
    nv: 36,
    depth: 0,
    lift: (l) => -depth - (wheel ? 0.0016 * (1 - smooth(Math.abs(l - wheel), 0.12, 0.2)) : 0),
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
  for (let i = 0; i <= 40; i += 1) outline.push(shape.point(-0.985 + (1.97 * i) / 40, 0));
  for (let i = 40; i >= 0; i -= 1) outline.push(shape.point(-0.985 + (1.97 * i) / 40, Math.PI));
  const scaled = (k) => ({ points: outline.map(([x, , z]) => [x * k, z * k]) });
  const y = shape.base * MM;
  b.plate('y', y + 0.0006, 0.0018, scaled(0.985), [], material, { bevel: 0.0005 });
  const glide = assets.std(feet, 0.35, 0);
  const half = (shape.length * MM) / 2;
  for (const [z, w, d] of [
    [half * 0.8, 0.026, 0.0075],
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

const triangleTile = (ctx, w, h) => {
  ctx.fillStyle = '#777';
  ctx.fillRect(0, 0, w, h);
  for (const [points, tone] of [
    [
      [
        [0, 0],
        [w, 0],
        [w / 2, h / 2],
      ],
      '#ffffff',
    ],
    [
      [
        [0, h],
        [w, h],
        [w / 2, h / 2],
      ],
      '#1e1e1e',
    ],
    [
      [
        [0, 0],
        [w / 2, h / 2],
        [0, h],
      ],
      '#a8a8a8',
    ],
    [
      [
        [w, 0],
        [w / 2, h / 2],
        [w, h],
      ],
      '#555555',
    ],
  ]) {
    ctx.fillStyle = tone;
    ctx.beginPath();
    points.forEach((p) => ctx.lineTo(...p));
    ctx.fill();
  }
};
const hexTile = (ctx, w, h) => {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff';
  const r = w * 0.3;
  for (const [x, y] of [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
    [w / 2, h / 2],
  ]) {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3 + Math.PI / 6;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 1.0);
    }
    ctx.fill();
  }
};

/* ------------------------------------------------------------------ A4Tech Bloody V7 */

export function buildBloodyMouse(assets) {
  const mouse = createMouse(assets, {
    length: 125,
    base: 2.4,
    heel: 2.35,
    nose: 6,
    noseTop: 9,
    section: 2.55,
    lean: 0.13,
    tilt: 0.03,
    channel: 2.2,
    thumb: profile([
      [-1, 34],
      [-0.5, 34.5],
      [0.1, 30.5],
      [0.55, 31],
      [1, 33],
    ]),
    outer: profile([
      [-1, 34],
      [-0.5, 35],
      [0.1, 32.5],
      [0.55, 32.5],
      [1, 33.5],
    ]),
    height: profile([
      [-1, 34],
      [-0.35, 37],
      [0.15, 33],
      [0.6, 24.5],
      [1, 16.5],
    ]),
    pinch: (l) => 3.2 * Math.exp(-(((l - 0.15) / 0.4) ** 2)),
  });
  const { b, shape, patch, print } = mouse;
  const black = assets.coat(0x232529, { rough: 0.44, metal: 0.12, grain: 0.1 });
  const gloss = assets.std(0x0d0e10, 0.16, 0.25);
  const dark = assets.std(0x08090a, 0.8, 0);
  const red = assets.glow(0xff0a04, 1.5);
  const rubber = assets.grip('hex', 0x202124, [0.0036, 0.0062], hexTile, { relief: 2.2 });
  core(mouse, dark, 0.0013, 0.62);

  const seam = profile([
    [-1, 11],
    [-0.5, 17],
    [0, 18.5],
    [0.5, 15.5],
    [1, 11.5],
  ]);
  const line = 0.07;
  // Palm rest, split from the buttons by a line of light shaped like a fang.
  const fang = (v) =>
    0.075 - 0.12 * Math.max(0, 1 - Math.abs(v - 0.5) * 5) + 0.05 * Math.abs(2 * v - 1) ** 2;
  patch(black, { l: [-0.988, fang], a: [shape.atY(1, seam), shape.atY(-1, seam)], nu: 34, nv: 34 });
  patch(
    red,
    {
      l: [(v) => fang(v) + 0.003, (v) => fang(v) + 0.019],
      a: [shape.atY(1, seam), shape.atY(-1, seam)],
      nu: 2,
      nv: 34,
      lift: -0.0005,
      depth: 0.0006,
      edge: 0.0001,
    },
    { shadow: false },
  );
  const front = 0.985;
  for (const s of [1, -1]) {
    const inner = shape.atX(s * 5.6);
    const outer = shape.atY(s, (l) => seam(l) + 0.35);
    patch(black, {
      l: [(v) => fang(s > 0 ? v * 0.42 : 0.58 + v * 0.42) + line * 0.36, front],
      a: s > 0 ? [outer, inner] : [inner, outer],
      nu: 28,
      nv: 13,
      lift: 0.0002,
    });
  }
  // Spine with the fire keys that made this series known.
  patch(gloss, { l: [0.8, front], a: [shape.atX(5), shape.atX(-5)], nu: 8, nv: 6 });
  patch(gloss, { l: [0.015, 0.44], a: [shape.atX(5), shape.atX(-5)], nu: 10, nv: 6 });
  [0.1, 0.21, 0.32].forEach((l, i) => {
    patch(black, {
      l: [l - 0.045, l + 0.045],
      a: [shape.atX(3.9), shape.atX(-3.9)],
      nu: 5,
      nv: 5,
      lift: 0.0013,
      corner: 0.35,
    });
    print(
      assets.artwork(
        `fire-${i}`,
        64,
        64,
        (ctx, w, h) => {
          ctx.fillStyle = '#ff1206';
          for (let k = 0; k <= i; k += 1) {
            ctx.beginPath();
            ctx.arc(w / 2 + (k - i / 2) * 18, h / 2, 7, 0, Math.PI * 2);
            ctx.fill();
          }
        },
        { glow: 1.6 },
      ),
      l,
      0,
      5.4,
      5.4,
      0.00145,
    );
  });
  wheel(mouse, { l: 0.62, tyre: assets.std(0x131416, 0.9, 0), rim: gloss, ring: red, out: 3.8 });

  // Sides: hexagonal rubber, a glossy keel and two thumb buttons.
  for (const s of [1, -1]) {
    const span = (from, to) =>
      s > 0 ? [shape.atY(1, from), shape.atY(1, to)] : [shape.atY(-1, to), shape.atY(-1, from)];
    patch(rubber, {
      l: [-0.955, 0.965],
      a: span(6.4, (l) =>
        s > 0
          ? Math.min(
              seam(l) - 0.5,
              seam(l) - 0.5 - 6.6 * smooth(l, -0.42, -0.34) * (1 - smooth(l, 0.56, 0.64)),
            )
          : seam(l) - 0.5,
      ),
      nu: 44,
      nv: 8,
    });
    patch(gloss, { l: [-0.93, 0.95], a: span(3, 6), nu: 36, nv: 3 });
  }
  for (const [from, to] of [
    [-0.33, 0.1],
    [0.12, 0.55],
  ])
    patch(gloss, {
      l: [from, to],
      a: [shape.atY(1, (l) => seam(l) - 6.2), shape.atY(1, (l) => seam(l) - 0.7)],
      nu: 14,
      nv: 6,
      lift: 0.0013,
      depth: 0.0026,
      corner: 0.16,
    });

  print(assets.artwork('palm', 256, 256, drawPalm, { glow: 1 }), -0.52, 0, 25, 27);
  // Metal glide armour at the nose.
  const metal = assets.std(0xb4bac2, 0.28, 0.95);
  const noseZ = (shape.length * MM) / 2;
  for (const s of [-1, 1]) {
    b.box(0.0155, 0.0024, 0.0085, metal, s * 0.0165, 0.0021, noseZ * 0.915, { bevel: 0.0007 });
    b.rod('y', 0.0015, 0.0004, assets.std(0x33363b, 0.4, 0.9), s * 0.0205, 0.0034, noseZ * 0.945, {
      sides: 12,
    });
  }
  underside(mouse, black, { label: 'V7' });
  cable(mouse, noseZ, black, assets.sleeve(0x3a1614, 60));
  return b.build();
}

// Cable from the nose, looping back beside the mouse to its plug.
function cable({ b, assets }, z, body, sleeve) {
  b.rod('z', 0.0035, 0.013, body, 0, 0.0088, z + 0.0045, { sides: 18, top: 0.0026 });
  for (let i = 0; i < 3; i += 1)
    b.rod('z', 0.0036, 0.0012, body, 0, 0.0088, z + 0.003 + i * 0.0026, { sides: 18 });
  b.tube(
    [
      [0, 0.0088, z + 0.009],
      [0.0005, 0.0068, z + 0.02],
      [-0.004, 0.0026, z + 0.036],
      [-0.024, 0.002, z + 0.047],
      [-0.049, 0.002, z + 0.036],
      [-0.06, 0.002, z + 0.004],
      [-0.0605, 0.003, z - 0.03],
      [-0.0605, 0.0046, z - 0.044],
    ],
    0.0018,
    sleeve,
    { segments: 72, sides: 9 },
  );
  usbEnd(b, assets, body, -0.0605, z - 0.043, Math.PI / 2);
}

function drawPalm(ctx, w, h) {
  ctx.fillStyle = '#ff1206';
  const finger = (x, y, rx, ry, turn) => {
    ctx.beginPath();
    ctx.ellipse(x * w, y * h, rx * w, ry * h, turn, 0, Math.PI * 2);
    ctx.fill();
  };
  finger(0.5, 0.68, 0.2, 0.19, 0);
  finger(0.31, 0.34, 0.052, 0.155, -0.22);
  finger(0.44, 0.25, 0.055, 0.18, -0.06);
  finger(0.575, 0.26, 0.055, 0.175, 0.08);
  finger(0.7, 0.35, 0.05, 0.145, 0.26);
  finger(0.2, 0.58, 0.052, 0.14, -0.85);
  // Worn like a hand print.
  ctx.globalCompositeOperation = 'destination-out';
  ctx.lineWidth = w * 0.016;
  for (let i = 0; i < 9; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, h * (0.1 + i * 0.105));
    ctx.quadraticCurveTo(w * 0.5, h * (0.02 + i * 0.115), w, h * (0.13 + i * 0.1));
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
}

/* ------------------------------------------------------------------ Stealth Black */

export function buildStealthMouse(assets) {
  const mouse = createMouse(assets, {
    length: 122,
    base: 2.2,
    heel: 2.7,
    nose: 5,
    noseTop: 8,
    section: 2.2,
    lean: 0.16,
    tilt: 0,
    channel: 1.4,
    thumb: profile([
      [-1, 32],
      [-0.4, 32.5],
      [0.15, 28.5],
      [0.6, 30],
      [1, 31],
    ]),
    outer: profile([
      [-1, 32],
      [-0.4, 32.5],
      [0.15, 28.5],
      [0.6, 30],
      [1, 31],
    ]),
    height: profile([
      [-1, 33],
      [-0.3, 36.5],
      [0.2, 31.5],
      [0.65, 23],
      [1, 15.5],
    ]),
    pinch: (l) => 2.4 * Math.exp(-(((l - 0.2) / 0.4) ** 2)),
  });
  const { b, shape, patch, print } = mouse;
  // Flat facets like the skin of a stealth aircraft.
  const facet = (color, rough, metal) => assets.std(color, rough, metal, { flatShading: true });
  const shell = facet(0x2a2d33, 0.5, 0.12);
  const panel = facet(0x191a1e, 0.55, 0.1);
  const dark = assets.std(0x060708, 0.85, 0);
  const cyan = assets.glow(0x35d3f5, 2.4);
  const grip = assets.grip('triangles', 0x1a1b1f, [0.0056, 0.0056], triangleTile, { relief: 3.4 });
  core(mouse, dark, 0.0032, 0.64);
  const seam = profile([
    [-1, 9],
    [-0.55, 14],
    [0, 18.5],
    [0.5, 15],
    [1, 10.5],
  ]);

  // Delta-shaped back, two tail panels and long blade-like buttons.
  const delta = (v) => 0.1 - 0.5 * Math.abs(2 * v - 1);
  const over = [shape.atY(1, seam), shape.atY(-1, seam)];
  const coarse = { nu: 6, nv: 6, depth: 0.0026, edge: 0.0009 };
  patch(shell, { ...coarse, l: [-0.985, (v) => delta(v) - 0.022], a: over, nu: 5, nv: 6 });
  for (const s of [1, -1]) {
    const inner = shape.atX(s * 5.2);
    const outer = shape.atY(s, (l) => seam(l) + 0.35);
    const start = (v) => delta(s > 0 ? v * 0.42 : 0.58 + v * 0.42) + 0.012;
    patch(shell, {
      ...coarse,
      l: [start, 0.985],
      a: s > 0 ? [outer, inner] : [inner, outer],
      nu: 7,
      nv: 3,
      lift: 0.0003,
    });
    // Hairline of light along the delta.
    patch(
      cyan,
      {
        l: [(v) => start(v) - 0.03, (v) => start(v) - 0.006],
        a: s > 0 ? [outer, inner] : [inner, outer],
        nu: 2,
        nv: 10,
        lift: -0.0007,
        depth: 0.0004,
        edge: 0.0001,
      },
      { shadow: false },
    );
  }
  patch(panel, { ...coarse, l: [0.82, 0.985], a: [shape.atX(4.7), shape.atX(-4.7)], nu: 2, nv: 2 });
  patch(panel, { ...coarse, l: [0.09, 0.47], a: [shape.atX(4.7), shape.atX(-4.7)], nu: 3, nv: 2 });
  patch(shell, {
    l: [0.2, 0.36],
    a: [shape.atX(3), shape.atX(-3)],
    nu: 2,
    nv: 2,
    lift: 0.0015,
    depth: 0.0024,
    edge: 0.0006,
  });
  print(
    assets.artwork(
      'dpi-line',
      32,
      64,
      (ctx, w, h) => {
        ctx.fillStyle = '#4fdcff';
        ctx.fillRect(w * 0.3, h * 0.1, w * 0.4, h * 0.8);
      },
      { glow: 2 },
    ),
    0.42,
    0,
    1.6,
    3.4,
    0.0002,
  );
  wheel(mouse, {
    l: 0.64,
    tyre: assets.std(0x101113, 0.92, 0),
    rim: panel,
    ring: cyan,
    out: 3.5,
    ribs: 22,
    width: 6.4,
  });

  for (const s of [1, -1]) {
    const span = (from, to) =>
      s > 0 ? [shape.atY(1, from), shape.atY(1, to)] : [shape.atY(-1, to), shape.atY(-1, from)];
    const top = (l) =>
      seam(l) - 0.5 - (s > 0 ? 6.2 * smooth(l, -0.4, -0.32) * (1 - smooth(l, 0.5, 0.58)) : 0);
    patch(grip, { l: [-0.94, 0.955], a: span(3.4, top), nu: 34, nv: 7, depth: 0.0022 });
  }
  for (const [from, to] of [
    [-0.31, 0.07],
    [0.09, 0.49],
  ])
    patch(shell, {
      l: [from, to],
      a: [shape.atY(1, (l) => seam(l) - 5.8), shape.atY(1, (l) => seam(l) - 0.7)],
      nu: 4,
      nv: 2,
      lift: 0.0014,
      depth: 0.0032,
      edge: 0.0008,
    });
  // Raised arrowhead on the back.
  patch(facet(0x50565f, 0.4, 0.3), {
    l: [
      (v) => -0.66 + 0.09 * (1 - Math.abs(2 * v - 1)),
      (v) => -0.62 + 0.3 * (1 - Math.abs(2 * v - 1)),
    ],
    a: [shape.atX(11), shape.atX(-11)],
    nu: 2,
    nv: 2,
    lift: 0.0021,
    depth: 0.0034,
    edge: 0.0006,
  });
  underside(mouse, assets.coat(0x1a1b1e, { rough: 0.6, metal: 0.1 }), { label: 'STEALTH 63 g' });
  receiver(mouse, assets.std(0x15161a, 0.5, 0.2), cyan, [-0.052, 0.036]);
  return b.build();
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

/* ------------------------------------------------------------------ Type-R */

export function buildTypeRMouse(assets) {
  const mouse = createMouse(assets, {
    length: 126,
    base: 2.4,
    heel: 2.3,
    nose: 5,
    noseTop: 8,
    section: 2.35,
    lean: 0.1,
    tilt: 0.13,
    channel: 2.4,
    thumb: profile([
      [-1, 35],
      [-0.4, 35],
      [0.15, 31],
      [0.6, 32],
      [1, 33],
    ]),
    outer: profile([
      [-1, 36],
      [-0.4, 37],
      [0.15, 35.5],
      [0.6, 34],
      [1, 33],
    ]),
    height: profile([
      [-1, 38],
      [-0.3, 41],
      [0.2, 35.5],
      [0.65, 25.5],
      [1, 17],
    ]),
    pinch: (l) => 4.2 * Math.exp(-(((l - 0.05) / 0.42) ** 2)),
    shelf: (l) => 11 * Math.exp(-(((l + 0.12) / 0.46) ** 2)),
  });
  const { b, shape, patch, print } = mouse;
  const white = assets.coat(0xe4e7ea, { rough: 0.34, metal: 0.05, grain: 0.06 });
  const graphite = assets.coat(0x2b2e33, { rough: 0.5, metal: 0.2, grain: 0.15 });
  const dark = assets.std(0x0b0c0e, 0.8, 0);
  const green = assets.glow(0x5fe02a, 2.2);
  const lime = assets.std(0x7fd63f, 0.4, 0.05);
  const rubber = assets.grip(
    'ridges',
    0x2a2d31,
    [0.0042, 0.0042],
    (ctx, w, h) => {
      const wave = ctx.createLinearGradient(0, 0, w, h);
      ['#000', '#fff', '#000', '#fff', '#000'].forEach((tone, i) => wave.addColorStop(i / 4, tone));
      ctx.fillStyle = wave;
      ctx.fillRect(0, 0, w, h);
    },
    { relief: 2.6 },
  );
  core(mouse, dark, 0.0013, 0.62);
  const left = profile([
    [-1, 13],
    [-0.5, 24],
    [0, 25],
    [0.5, 18],
    [1, 12],
  ]);
  const right = profile([
    [-1, 11],
    [-0.5, 16],
    [0, 17],
    [0.5, 14],
    [1, 11],
  ]);

  // One white hood runs from the heel into both buttons, parted by a graphite spine.
  patch(white, {
    l: [-0.988, 0.045],
    a: [shape.atY(1, left), shape.atY(-1, right)],
    nu: 34,
    nv: 34,
  });
  for (const s of [1, -1]) {
    const inner = shape.atX(s * 6.4);
    const outer = shape.atY(s, (l) => (s > 0 ? left : right)(l) + 0.35);
    patch(white, {
      l: [0.058, 0.985],
      a: s > 0 ? [outer, inner] : [inner, outer],
      nu: 28,
      nv: 13,
      lift: 0.0002,
    });
  }
  patch(graphite, { l: [0.8, 0.985], a: [shape.atX(5.8), shape.atX(-5.8)], nu: 8, nv: 6 });
  patch(graphite, { l: [0.058, 0.44], a: [shape.atX(5.8), shape.atX(-5.8)], nu: 12, nv: 6 });
  patch(lime, {
    l: [0.24, 0.35],
    a: [shape.atX(3), shape.atX(-3)],
    nu: 5,
    nv: 5,
    lift: 0.0014,
    depth: 0.0022,
    corner: 0.6,
  });
  patch(
    green,
    {
      l: [0.12, 0.165],
      a: [shape.atX(1.1), shape.atX(-1.1)],
      nu: 3,
      nv: 3,
      lift: 0.0004,
      depth: 0.0005,
      edge: 0.0002,
    },
    { shadow: false },
  );
  wheel(mouse, {
    l: 0.62,
    tyre: assets.std(0x1b1d20, 0.9, 0),
    rim: lime,
    ring: green,
    out: 4,
    width: 8,
  });

  const thumb = (from, to) => [shape.atY(1, from), shape.atY(1, to)];
  const buttons = (l) => 7.4 * smooth(l, -0.36, -0.28) * (1 - smooth(l, 0.44, 0.52));
  patch(rubber, {
    l: [-0.955, 0.965],
    a: thumb(3, (l) => left(l) - 0.5 - buttons(l)),
    nu: 44,
    nv: 14,
  });
  patch(graphite, {
    l: [-0.955, 0.965],
    a: [shape.atY(-1, (l) => right(l) - 0.5), shape.atY(-1, 3)],
    nu: 40,
    nv: 9,
  });
  for (const [from, to] of [
    [-0.27, 0.07],
    [0.09, 0.43],
  ])
    patch(white, {
      l: [from, to],
      a: thumb(
        (l) => left(l) - 7,
        (l) => left(l) - 0.7,
      ),
      nu: 14,
      nv: 6,
      lift: 0.0013,
      depth: 0.0026,
      corner: 0.24,
    });
  // Green pinstripe between hood and grip.
  patch(
    green,
    {
      l: [-0.93, -0.38],
      a: thumb(
        (l) => left(l) - 0.42,
        (l) => left(l) - 0.02,
      ),
      nu: 20,
      nv: 1,
      lift: -0.0002,
      depth: 0.0003,
      edge: 0.0001,
    },
    { shadow: false },
  );
  print(
    assets.artwork(
      'type-r',
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#58c927';
        ctx.font = `italic 900 ${h * 0.86}px "Segoe UI", Arial, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('R', w * 0.47, h * 0.55);
        // Speed lines through the letter.
        ctx.globalCompositeOperation = 'destination-out';
        for (const y of [0.44, 0.56, 0.68]) ctx.fillRect(0, h * y, w * (0.36 + y * 0.2), h * 0.035);
      },
      { glow: 0.5 },
    ),
    -0.5,
    0,
    21,
    21,
  );
  underside(mouse, graphite, { label: 'TYPE-R 2.4G / BT' });
  receiver(mouse, white, green, [-0.057, 0.034]);
  return b.build();
}
