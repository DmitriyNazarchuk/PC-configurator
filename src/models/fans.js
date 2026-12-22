// Fans for cases, coolers, graphics cards and power supplies. Fans of one kind share their
// geometry and are drawn as instances, so nine fans cost as many draw calls as one.
import * as THREE from 'three';
import { PartBuilder } from './part-builder.js';

const SIDES = [-1, 1];
const TURN = Math.PI * 2;

/**
 * Swept, twisted blades as one geometry, spinning around z. UV.x runs from root to tip.
 * `sweep` bends the blades forward, `chord` is their width as a share of the spacing.
 */
function bladesGeometry(count, r0, r1, depth, { sweep = 0.42, chord = 0.78, spans = 6 } = {}) {
  const chords = 4;
  const positions = [];
  const uvs = [];
  const indices = [];
  const pitch = TURN / count;
  for (let blade = 0; blade < count; blade += 1) {
    const start = positions.length / 3;
    for (let i = 0; i <= spans; i += 1) {
      const t = i / spans;
      const r = r0 + (r1 - r0) * t;
      const width = pitch * (chord - 0.1 * t + 0.16 * Math.sin(t * Math.PI));
      const bend = sweep * t * t - 0.08 * t;
      const height = depth * (0.86 - 0.34 * t);
      for (let j = 0; j <= chords; j += 1) {
        const s = j / chords;
        // The corners at the tip are rounded off.
        const trim = 1 - 0.05 * t ** 6 * Math.abs(s * 2 - 1) ** 3;
        const angle = blade * pitch + bend + (s - 0.5) * width;
        const camber = Math.sin(s * Math.PI) * depth * 0.1;
        positions.push(
          Math.cos(angle) * r * trim,
          Math.sin(angle) * r * trim,
          (0.5 - s) * height + camber,
        );
        uvs.push(t, s);
      }
    }
    for (let i = 0; i < spans; i += 1) {
      for (let j = 0; j < chords; j += 1) {
        const a = start + i * (chords + 1) + j;
        const b = a + chords + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Square frame with screw holes, rubber corners, a venturi tube and stator struts.
function drawFrame(b, size, radius, assets, { frame, pads, ring, light, depth, round }) {
  const half = size / 2;
  const hubRadius = size * 0.17;
  const shell = assets.coat(frame, { rough: 0.6, metal: 0.05 });
  const flange = depth * 0.15;
  const screw = half - size * 0.0625;
  if (round) {
    // Round frames (Noctua's 140 mm fans) have ears instead of corners.
    for (const at of [depth / 2, -depth / 2 + flange])
      b.plate('z', at, flange, { circle: [0, 0, half] }, [{ circle: [0, 0, radius] }], shell, {
        bevel: 0.0004,
        curve: 20,
      });
  } else {
    const holes = [{ circle: [0, 0, radius] }];
    for (const sx of SIDES)
      for (const sy of SIDES) holes.push({ circle: [sx * screw, sy * screw, size * 0.018] });
    const outline = [-half, -half, half, half, size * 0.06];
    for (const at of [depth / 2, -depth / 2 + flange])
      b.plate('z', at, flange, outline, holes, shell, { bevel: 0.0004, curve: 18 });
  }
  const tube = depth / 2 - flange * 0.5;
  b.lathe(
    'z',
    [
      [radius + size * 0.014, -tube],
      [radius + size * 0.014, tube],
      [radius + 0.0002, tube],
      [radius + 0.0002, -tube],
    ],
    shell,
    0,
    0,
    0,
    { sides: 36 },
  );
  if (!round) {
    // Rubber anti-vibration pads wrap every corner.
    const rubber = assets.std(pads, 0.95, 0);
    const c = half - size * 0.062;
    const w = size * 0.052;
    for (const sx of SIDES)
      for (const sy of SIDES)
        for (const face of SIDES)
          b.plate(
            'z',
            face > 0 ? depth / 2 + 0.0007 : -depth / 2 + 0.0003,
            0.001,
            [sx * c - w, sy * c - w, sx * c + w, sy * c + w, size * 0.03],
            [{ circle: [sx * screw, sy * screw, size * 0.02] }],
            rubber,
            { shadow: false, curve: 4 },
          );
  }
  drawStator(b, radius, hubRadius, depth, shell, 4);
  if (ring !== null && light !== 'hub') {
    for (const face of light === 'halo' ? SIDES : [1])
      b.add(
        new THREE.TorusGeometry(radius + size * 0.006, size * 0.0085, 5, 48),
        assets.glow(ring, 1.9),
        { z: (face * depth) / 2, shadow: false },
      );
  }
}

// Motor mount and struts on the exhaust side.
function drawStator(b, radius, hubRadius, depth, material, struts) {
  b.rod('z', hubRadius * 1.02, depth * 0.12, material, 0, 0, -depth * 0.43, { sides: 24 });
  for (let i = 0; i < struts; i += 1)
    b.within({ rz: Math.PI / 5 + (i * TURN) / struts }, () =>
      b.box(
        radius - hubRadius * 0.8,
        radius * 0.06,
        depth * 0.12,
        material,
        (radius + hubRadius * 0.8) / 2,
        0,
        -depth * 0.43,
      ),
    );
}

function drawRotor(b, radius, assets, o) {
  const { depth, blade, blades, ring, light, hoop, links, hub: hubShare, cap } = o;
  const hubRadius = radius * hubShare;
  const lit = ring !== null;
  const material = lit
    ? assets.lit(ring, light === 'hub' ? 1.3 : 1.1, light === 'hub' ? 'hub' : 'rim', blade)
    : assets.std(blade, 0.42, 0.05, { side: THREE.DoubleSide });
  const tip = radius - 0.0014;
  b.add(bladesGeometry(blades, hubRadius * 0.94, tip, depth, o), material, { uv: 'keep' });
  const plain = assets.std(blade, 0.42, 0.05, { side: THREE.DoubleSide });
  if (hoop) {
    // Barrier ring that joins the blade tips.
    b.lathe(
      'z',
      [
        [tip - 0.0004, -depth * 0.28],
        [tip + 0.0006, -depth * 0.28],
        [tip + 0.0006, depth * 0.3],
        [tip - 0.0004, depth * 0.3],
      ],
      plain,
      0,
      0,
      0,
      { sides: 48 },
    );
  }
  if (links) {
    // Short arcs that tie neighbouring blades together in pairs.
    const pitch = TURN / blades;
    for (let i = 0; i < blades; i += 2)
      b.add(
        new THREE.RingGeometry(tip - 0.0052, tip, 10, 1, i * pitch + 0.1, pitch * 1.25),
        plain,
        {
          z: depth * 0.18,
        },
      );
  }
  b.lathe(
    'z',
    [
      [hubRadius, -depth * 0.36],
      [hubRadius, depth * 0.32],
      [hubRadius * 0.92, depth * 0.4],
      [hubRadius * 0.7, depth * 0.42],
      [0.0001, depth * 0.42],
    ],
    plain,
    0,
    0,
    0,
    { sides: 28 },
  );
  if (cap) {
    const label = new THREE.CircleGeometry(hubRadius * 0.86, 32);
    b.add(label, cap, { z: depth * 0.42 + 0.0002, uv: 'keep', shadow: false });
  } else {
    b.add(
      new THREE.RingGeometry(hubRadius * 0.6, hubRadius * 0.66, 28),
      assets.std(0x8d939b, 0.3, 0.9),
      { z: depth * 0.425, shadow: false },
    );
  }
  if (lit && light === 'hub')
    b.add(new THREE.RingGeometry(hubRadius * 0.74, hubRadius * 0.9, 32), assets.glow(ring, 1.6), {
      z: depth * 0.424,
      shadow: false,
    });
}

/**
 * Adds fans to a part; each matrix places one fan that faces its own +z.
 * `ring` is the light colour; `light` picks where it glows: 'rim', 'hub' or 'halo' (both faces).
 * `frameless` leaves only the struts and rotor, for fans that sit in a shroud.
 */
export function addFans(target, size, assets, matrices, options = {}) {
  const o = {
    frame: 0x1b1c1f,
    blade: 0x24262a,
    pads: 0x34363b,
    ring: null,
    light: 'rim',
    depth: 0.025,
    frameless: false,
    round: false,
    blades: 7,
    hub: 0.36,
    speed: 9,
    ...options,
  };
  const radius = (size / 2) * (o.frameless ? 0.98 : 0.945);
  const still = new PartBuilder();
  if (o.frameless)
    drawStator(still, radius, radius * o.hub, o.depth, assets.std(o.frame, 0.6, 0.1), 3);
  else drawFrame(still, size, radius, assets, o);
  target.array(still, matrices);

  const rotor = new PartBuilder();
  drawRotor(rotor, radius, assets, o);
  const outer = target.transforms.at(-1);
  const base = matrices.map((matrix) => outer.clone().multiply(matrix));
  // Every fan starts at its own angle, so a row of them does not look cloned.
  const phase = base.map((_, i) => i * 1.7);
  target.array(rotor, matrices).forEach((mesh) => {
    mesh.userData.rotor = { base, phase, speed: o.speed };
    turnRotor(mesh, 0);
  });
}

const spin = new THREE.Matrix4();
const placed = new THREE.Matrix4();

/** Turn the fans of an instanced rotor to the given time in seconds. */
export function turnRotor(mesh, time) {
  const { base, phase, speed } = mesh.userData.rotor;
  for (let i = 0; i < base.length; i += 1) {
    spin.makeRotationZ((time * speed + phase[i]) % TURN);
    mesh.setMatrixAt(i, placed.multiplyMatrices(base[i], spin));
  }
  mesh.instanceMatrix.needsUpdate = true;
}

export function findRotors(group) {
  const rotors = [];
  group.traverse((object) => {
    if (object.userData.rotor) rotors.push(object);
  });
  return rotors;
}
