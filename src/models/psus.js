// ATX power supplies: folded steel shell, fan grille of the product line, modular sockets, mains
// inlet and printed labels.
//
// Axes: x from the mains inlet to the modular sockets, y up (the fan looks down), z toward the
// side that carries the label.
import * as THREE from 'three';
import { PSU_SIZE } from './case-specs.js';
import { psuStyle } from './part-specs.js';
import { addFans } from './fans.js';
import { canvasMaterial, hex } from './kit.js';
import { PartBuilder } from './part-builder.js';

const SIDES = [-1, 1];
const SANS = '"Segoe UI", Arial, sans-serif';
const FAN = 0.0645; // radius of the fan opening
const BADGES = { Titanium: '#c9ccd2', Platinum: '#b8c3cf', Gold: '#d7b24a', Bronze: '#b0743d' };

export function buildPsu(psu, layout, assets) {
  const style = psuStyle(psu);
  const b = new PartBuilder();
  const { width: W, height: H } = PSU_SIZE;
  const c = {
    b,
    psu,
    style,
    assets,
    W,
    H,
    L: style.length,
    capacity: Number(psu.capacity) || 750,
    m: {
      shell: assets.coat(0x1b1c1f, { rough: 0.56, metal: 0.4, grain: 0.3 }),
      black: assets.std(0x0a0b0c, 0.7, 0.1),
      plastic: assets.std(0x1f2124, 0.5, 0.05),
      steel: assets.std(0xb4b8be, 0.3, 0.92),
      accent: assets.std(style.accent, 0.42, 0.3),
    },
  };
  const seat = layout.psu;
  // Upright units turn the fan to the right panel, or to the viewer in an open frame.
  const turn = seat.upright ? (seat.facing === 'glass' ? -Math.PI / 2 : Math.PI / 2) : 0;
  b.within({ x: seat.x, y: seat.y, z: seat.z, rx: turn }, () => {
    shell(c);
    grille(c);
    mainsSide(c);
    modularSide(c);
    labels(c);
  });
  return b.build();
}

function shell(c) {
  const { b, m, assets, L, W, H } = c;
  const wall = 0.03; // depth of the fan bay
  const low = -H / 2;
  // Upper tub, and the lower cover that wraps round the fan bay.
  b.span([0.0012, low + wall, -W / 2], [L - 0.0012, H / 2, W / 2], m.shell, { bevel: 0.0011 });
  b.plate(
    'y',
    low + wall + 0.0002,
    wall - 0.001,
    [0.0012, -W / 2, L - 0.0012, W / 2, 0.0006],
    [{ circle: [L / 2, 0, FAN + 0.0035] }],
    m.shell,
    { curve: 24 },
  );
  b.surface('y', low + wall - 0.004, { circle: [L / 2, 0, FAN + 0.0034] }, [], m.black, {
    curve: 24,
  });
  // Folded seam with its screws, and the feet of the cover.
  for (const s of SIDES) {
    b.span(
      [0.004, low + wall - 0.0006, (s * W) / 2 - s * 0.0002],
      [L - 0.004, low + wall + 0.0004, (s * W) / 2 + s * 0.0003],
      m.black,
      { bevel: 0, shadow: false },
    );
    for (const x of [0.009, L - 0.009]) {
      b.rod('z', 0.0026, 0.0009, m.steel, x, low + wall - 0.0065, s * (W / 2 + 0.0003), {
        sides: 14,
        shadow: false,
      });
      b.box(0.0032, 0.0006, 0.0003, m.black, x, low + wall - 0.0065, s * (W / 2 + 0.0008), {
        bevel: 0,
        shadow: false,
      });
    }
  }
  const turn = new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(L / 2, low + 0.0135, 0);
  addFans(b, FAN * 2, assets, [turn], {
    frame: 0x17181a,
    blade: 0x1d1f22,
    depth: 0.017,
    frameless: true,
    blades: c.style.grille === 'rings' ? 9 : 7,
    speed: 4,
  });
}

/** Fan guard: wire rings, or a pattern punched into the bottom sheet. */
function grille(c) {
  const { b, m, L, W, H, style } = c;
  const low = -H / 2;
  const cx = L / 2;
  const R = FAN;
  const sheet = (holes) =>
    b.plate('y', low + 0.001, 0.001, [0.0012, -W / 2, L - 0.0012, W / 2, 0.0006], holes, m.shell, {
      curve: 12,
    });
  const inside = (x, z, r) => Math.hypot(x, z) + r < R;
  if (style.grille === 'rings') {
    sheet([{ circle: [cx, 0, R] }]);
    const wire = c.assets.std(0x2a2c30, 0.35, 0.85);
    for (let i = 0; i < 9; i += 1)
      b.add(new THREE.TorusGeometry(0.0105 + i * 0.0068, 0.00085, 5, 44), wire, {
        x: cx,
        y: low - 0.0002,
        rx: Math.PI / 2,
      });
    for (let i = 0; i < 4; i += 1)
      b.within({ x: cx, y: low + 0.0008, ry: Math.PI / 4 + (i * Math.PI) / 2 }, () =>
        b.rod('x', 0.0011, R - 0.006, wire, (R + 0.006) / 2, 0, 0, { sides: 6 }),
      );
    b.rod('y', 0.0125, 0.0012, m.shell, cx, low - 0.0006, 0, { sides: 32 });
    b.rod('y', 0.0085, 0.0004, m.accent, cx, low - 0.0014, 0, { sides: 32, shadow: false });
    return;
  }
  const holes = [];
  if (style.grille === 'hex') {
    const pitch = 0.0106;
    for (let row = -7; row <= 7; row += 1)
      for (let col = -7; col <= 7; col += 1) {
        const x = (col + (row % 2 ? 0.5 : 0)) * pitch;
        const z = row * pitch * 0.866;
        if (inside(x, z, 0.0045))
          holes.push({
            points: Array.from({ length: 6 }, (_, k) => [
              cx + x + Math.sin((k * Math.PI) / 3) * 0.0053,
              z + Math.cos((k * Math.PI) / 3) * 0.0053,
            ]),
          });
      }
  } else if (style.grille === 'slats') {
    // Long parallel slots, broken by two diagonal ribs.
    for (let i = -8; i <= 8; i += 1) {
      const z = i * 0.0072;
      const reach = Math.sqrt(Math.max(0, R * R - (Math.abs(z) + 0.0023) ** 2));
      const cuts = [-reach, -0.021 + z * 0.35, 0.021 + z * 0.35, reach];
      for (let k = 0; k < 3; k += 1) {
        const [x0, x1] = [
          Math.max(-reach, cuts[k]) + 0.0013,
          Math.min(reach, cuts[k + 1]) - 0.0013,
        ];
        if (x1 - x0 > 0.006) holes.push([cx + x0, z - 0.0023, cx + x1, z + 0.0023, 0.0022]);
      }
    }
  } else {
    // Rings of triangles that point outward.
    for (let ring = 0; ring < 5; ring += 1) {
      const count = 10 + ring * 6;
      const [r0, r1] = [0.0125 + ring * 0.0104, 0.0215 + ring * 0.0104];
      for (let i = 0; i < count; i += 1) {
        const a = ((i + (ring % 2) / 2) * Math.PI * 2) / count;
        const spread = (Math.PI / count) * 0.8;
        const p = (angle, r) => [cx + Math.cos(angle) * r, Math.sin(angle) * r];
        holes.push({
          points:
            i % 2
              ? [p(a - spread * 1.25, r0), p(a + spread * 1.25, r0), p(a, r1)]
              : [p(a, r0), p(a + spread * 1.25, r1), p(a - spread * 1.25, r1)],
        });
      }
    }
  }
  sheet(holes);
}

// Honeycomb exhaust, mains inlet and rocker switch.
function mainsSide(c) {
  const { b, m, W, H } = c;
  const inlet = [0.0325, -0.0235, 0.0625, -0.0025];
  const holes = [];
  const pitch = 0.0077;
  for (let row = 0; row < 12; row += 1)
    for (let col = 0; col < 19; col += 1) {
      const z = -W / 2 + 0.0095 + (col + (row % 2) / 2) * pitch;
      const y = -H / 2 + 0.0085 + row * pitch * 0.866;
      if (z > W / 2 - 0.009 || y > H / 2 - 0.007 || (z > 0.024 && y < 0.032)) continue;
      holes.push({
        points: Array.from({ length: 6 }, (_, k) => [
          z + Math.sin((k * Math.PI) / 3) * 0.0038,
          y + Math.cos((k * Math.PI) / 3) * 0.0038,
        ]),
      });
    }
  b.plate('x', 0.0014, 0.0014, [-W / 2, -H / 2, W / 2, H / 2, 0.0012], holes, m.shell);
  b.surface(
    'x',
    0.0018,
    [-W / 2 + 0.003, -H / 2 + 0.003, W / 2 - 0.003, H / 2 - 0.003],
    [],
    m.black,
  );
  // Seen from behind: everything here stands out along -x.
  b.plate(
    'x',
    0.0004,
    0.0026,
    [...inlet, 0.0022],
    [[inlet[0] + 0.0035, inlet[1] + 0.0032, inlet[2] - 0.0035, inlet[3] - 0.0032, 0.0025]],
    m.plastic,
    { bevel: 0.0005 },
  );
  b.box(0.0006, 0.0145, 0.023, m.black, -0.0004, -0.013, 0.0475, { bevel: 0, shadow: false });
  for (const [z, y] of [
    [0.0405, -0.0155],
    [0.0475, -0.0105],
    [0.0545, -0.0155],
  ])
    b.box(0.0024, 0.0045, 0.0016, m.steel, -0.0009, y, z, { bevel: 0.0002, shadow: false });
  b.plate('x', 0.0004, 0.0022, [0.0375, 0.0065, 0.0575, 0.0195, 0.0014], [], m.plastic, {
    bevel: 0.0004,
  });
  b.within({ x: -0.0022, y: 0.013, z: 0.0475, ry: 0.12 }, () => {
    b.box(0.0022, 0.0098, 0.0165, m.black, 0, 0, 0, { bevel: 0.0008 });
    b.box(0.0003, 0.0048, 0.0008, c.assets.std(0xe8eaed, 0.5, 0), -0.0011, 0, 0.0045, {
      bevel: 0,
      shadow: false,
    });
  });
}

// Modular panel: labelled groups of sockets with their individual cells.
function modularSide(c) {
  const { b, m, assets, L, W, H, style, capacity } = c;
  const face = L - 0.0004;
  const groups = [
    { name: 'CPU / PCIe', y: 0.0215, z: 0.0335, cols: 4, count: capacity >= 1000 ? 4 : 3 },
    { name: '12V-2x6', y: 0.0215, z: -0.0505, cols: 6, count: 1, small: true },
    { name: 'MB 24-PIN', y: -0.0145, z: 0.0505, cols: 5, count: 1 },
    { name: 'MB', y: -0.0145, z: 0.0195, cols: 9, count: 1, hide: true },
    { name: 'SATA / PATA', y: -0.0145, z: -0.0385, cols: 5, count: 2, single: true },
  ];
  const print = assets.printed(
    `psu-panel-${style.model}-${capacity}`,
    512,
    Math.round((512 * H) / W),
    (ctx, w, h) => {
      ctx.fillStyle = '#15161a';
      ctx.fillRect(0, 0, w, h);
      const px = (z, y) => [w * (0.5 - z / W), h * (0.5 - y / H)];
      ctx.strokeStyle = hex(style.accent);
      ctx.lineWidth = 2;
      ctx.fillStyle = '#cfd4da';
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      groups.forEach(({ name, y, z, hide }) => {
        if (hide) return;
        const [x, top] = px(z, y + 0.0125);
        ctx.fillText(name, x, top);
      });
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(w * 0.04, h * 0.42);
      ctx.lineTo(w * 0.96, h * 0.42);
      ctx.stroke();
    },
  );
  // The panel faces the case front, so its print is mirrored back into reading direction.
  b.card(
    'x',
    face + 0.0002,
    [-W / 2 + 0.003, -H / 2 + 0.003, W / 2 - 0.003, H / 2 - 0.003],
    print,
    { shadow: false },
  );
  b.span([L - 0.0016, -H / 2, -W / 2], [face, H / 2, W / 2], m.shell);
  const pitch = 0.0042;
  const holesOf = (cols, rows, z, y, size) => {
    const cells = [];
    for (let i = 0; i < cols; i += 1)
      for (let k = 0; k < rows; k += 1) {
        const cz = z + (i - (cols - 1) / 2) * size;
        const cy = y + (k - (rows - 1) / 2) * size;
        cells.push([cz - size * 0.4, cy - size * 0.4, cz + size * 0.4, cy + size * 0.4, 0.0003]);
      }
    return cells;
  };
  for (const { y, z, cols, count, small, single } of groups) {
    const size = small ? 0.0031 : pitch;
    const rows = single ? 1 : 2;
    const w = cols * size + 0.0018;
    const h = rows * size + 0.0018;
    for (let i = 0; i < count; i += 1) {
      const cz = z - (i - (count - 1) / 2) * (single ? 0.0245 : 0.0222);
      b.plate(
        'x',
        face + 0.0024,
        0.0024,
        [cz - w / 2, y - h / 2, cz + w / 2, y + h / 2, 0.0006],
        holesOf(cols, rows, cz, y, size),
        m.plastic,
        { bevel: 0.0002, curve: 2 },
      );
      b.box(0.0004, h - 0.001, w - 0.001, m.black, face + 0.0005, y, cz, {
        bevel: 0,
        shadow: false,
      });
      b.box(0.0022, 0.0014, w * 0.32, m.plastic, face + 0.0012, y + h / 2 + 0.0006, cz, {
        bevel: 0.0003,
      });
    }
  }
  // Screws at the corners of the panel.
  for (const y of SIDES)
    for (const z of SIDES)
      b.rod(
        'x',
        0.0021,
        0.0008,
        m.steel,
        face + 0.0004,
        y * (H / 2 - 0.0055),
        z * (W / 2 - 0.0055),
        { sides: 12, shadow: false },
      );
}

function labels(c) {
  const { b, L, W, H, psu, style, capacity } = c;
  const rating = (psu.specs || '').match(/80\+\s*(\w+)/)?.[1] || 'Gold';
  const brand = psu.brand || '';
  const model = (psu.name || '')
    .replace(brand, '')
    .replace(/\d+\s*W$/, '')
    .trim();
  const width = 1024;
  const side = canvasMaterial(
    width,
    Math.round((width * (H - 0.008)) / (L - 0.008)),
    (ctx, w, h) => {
      LABELS[style.model](ctx, w, h, { brand, model, capacity, accent: hex(style.accent) });
      // Efficiency badge, kept inside the shroud window on long units.
      const across = Math.min(L - 0.03, 0.11) - 0.004;
      const [x, y, r] = [(w * across) / (L - 0.008), h * 0.74, h * 0.14];
      ctx.fillStyle = BADGES[rating] || BADGES.Gold;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15161a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(r * 0.62)}px ${SANS}`;
      ctx.fillText('80+', x, y - r * 0.22);
      ctx.font = `700 ${Math.round(r * 0.32)}px ${SANS}`;
      ctx.fillText(rating.toUpperCase(), x, y + r * 0.36, r * 1.7);
    },
    { roughness: 0.68, metalness: 0 },
  );
  b.card('z', W / 2 + 0.0008, [0.004, -H / 2 + 0.004, L - 0.004, H / 2 - 0.004], side, {
    shadow: false,
  });
  // Rating table on the upper side.
  const table = canvasMaterial(512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#b9bdc3';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#17181b';
    ctx.fillRect(0, 0, w, h * 0.2);
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.font = `700 32px ${SANS}`;
    ctx.fillText(`${brand} ${model}`, 18, h * 0.105, w - 36);
    ctx.strokeStyle = '#5b6067';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#17181b';
    ctx.font = `600 22px "JetBrains Mono", monospace`;
    const rows = [
      ['DC OUTPUT', '+3.3V', '+5V', '+12V', '+5Vsb'],
      ['MAX', '20A', '20A', `${(capacity / 12).toFixed(1)}A`, '3A'],
      ['TOTAL', `${capacity} W`, '', '', ''],
    ];
    rows.forEach((cells, row) => {
      const y = h * (0.32 + row * 0.16);
      cells.forEach((cell, i) => ctx.fillText(cell, 18 + (i ? 60 + i * 92 : 0), y, i ? 86 : 134));
      ctx.beginPath();
      ctx.moveTo(14, y + h * 0.08);
      ctx.lineTo(w - 14, y + h * 0.08);
      ctx.stroke();
    });
    ctx.font = `500 17px ${SANS}`;
    ctx.fillText('AC INPUT 100-240V~  50/60 Hz', 18, h * 0.84);
    ctx.fillText('CAUTION: no user-serviceable parts inside', 18, h * 0.92);
  });
  b.card('y', H / 2 + 0.0004, [L * 0.12, -0.034, L * 0.12 + 0.108, 0.0335], table, {
    shadow: false,
  });
}

const LABELS = (() => {
  const base = (ctx, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
  };
  const text = (ctx, value, x, y, size, color, weight = 800, limit) => {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${Math.round(size)}px ${SANS}`;
    ctx.fillText(value, x, y, limit);
  };
  const corsair = (ctx, w, h, { brand, model, accent }, stripes) => {
    base(ctx, w, h, '#17181b');
    ctx.fillStyle = '#212327';
    for (let i = 0; i < stripes; i += 1) {
      ctx.beginPath();
      ctx.moveTo(w * (0.52 + i * 0.09), 0);
      ctx.lineTo(w * (0.57 + i * 0.09), 0);
      ctx.lineTo(w * (0.45 + i * 0.09), h);
      ctx.lineTo(w * (0.4 + i * 0.09), h);
      ctx.fill();
    }
    text(ctx, model, w * 0.05, h * 0.4, h * 0.36, '#f3f5f7', 800, w * 0.7);
    text(ctx, brand.toUpperCase(), w * 0.055, h * 0.76, h * 0.12, '#aeb4bc', 700);
    ctx.fillStyle = accent;
    ctx.fillRect(w * 0.055, h * 0.62, w * 0.16, h * 0.02);
  };
  const quiet = (ctx, w, h, { model, capacity, accent }, color) => {
    base(ctx, w, h, color);
    text(ctx, 'be quiet!', w * 0.05, h * 0.27, h * 0.24, '#f3f5f7', 800);
    text(ctx, model, w * 0.055, h * 0.55, h * 0.115, accent, 600, w * 0.6);
    text(ctx, `${capacity}W`, w * 0.055, h * 0.8, h * 0.19, '#f3f5f7', 700);
  };
  return {
    rme: (ctx, w, h, o) => corsair(ctx, w, h, o, 2),
    rmx: (ctx, w, h, o) => corsair(ctx, w, h, o, 5),
    pure: (ctx, w, h, o) => {
      quiet(ctx, w, h, o, '#151618');
      ctx.fillStyle = o.accent;
      ctx.fillRect(0, h * 0.95, w, h * 0.05);
    },
    dark: (ctx, w, h, o) => {
      quiet(ctx, w, h, o, '#0e0f11');
      ctx.strokeStyle = '#2b2e33';
      ctx.lineWidth = 5;
      for (let i = 0; i < 12; i += 1) {
        ctx.beginPath();
        ctx.moveTo(w * 0.62 + i * w * 0.034, 0);
        ctx.lineTo(w * 0.62 + i * w * 0.034, h * 0.52);
        ctx.stroke();
      }
    },
    mag: (ctx, w, h, { brand, model, capacity }) => {
      base(ctx, w, h, '#17191c');
      ctx.fillStyle = '#2a2d32';
      ctx.beginPath();
      ctx.moveTo(w * 0.62, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(w * 0.44, h);
      ctx.fill();
      text(ctx, brand.toUpperCase(), w * 0.05, h * 0.27, h * 0.26, '#f3f5f7', 900);
      text(ctx, model, w * 0.055, h * 0.55, h * 0.12, '#c3c8cf', 600, w * 0.56);
      text(ctx, `${capacity}W`, w * 0.055, h * 0.8, h * 0.17, '#f3f5f7', 800);
    },
  };
})();
