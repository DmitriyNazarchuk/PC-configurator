// Sleeved power cables between the motherboard, the graphics card and the case's cable ports.
import * as THREE from 'three';
import { PartBuilder } from './part-builder.js';
import { psuStyle } from './part-specs.js';

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const SEGMENTS = 40;

/** Wires that follow one path side by side, held by combs, with a plug at the start. */
function bundle(
  b,
  points,
  { cols, rows = 2, pitch = 0.0042, spread, sleeve, combs = [], comb, plug },
) {
  const radius = pitch * 0.465;
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  const frames = [];
  for (let i = 0; i <= SEGMENTS; i += 1) {
    const point = curve.getPointAt(i / SEGMENTS);
    const tangent = curve.getTangentAt(i / SEGMENTS);
    const side = spread.clone().addScaledVector(tangent, -spread.dot(tangent)).normalize();
    const depth = new THREE.Vector3().crossVectors(tangent, side).normalize();
    frames.push({ point, tangent, side, depth });
  }
  // One wire is swept along the frames for every place in the comb.
  const sides = 6;
  const wires = cols * rows;
  const ring = Array.from({ length: sides + 1 }, (_, k) => {
    const angle = (k * Math.PI * 2) / sides;
    return [Math.cos(angle), Math.sin(angle)];
  });
  const count = wires * (SEGMENTS + 1) * (sides + 1);
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const index = [];
  let at = 0;
  for (let wire = 0; wire < wires; wire += 1) {
    const a = ((wire % cols) - (cols - 1) / 2) * pitch;
    const d = (Math.floor(wire / cols) - (rows - 1) / 2) * pitch;
    frames.forEach(({ point, side, depth }, i) => {
      ring.forEach(([cos, sin], k) => {
        for (const [axis, name] of ['x', 'y', 'z'].entries()) {
          const normal = side[name] * cos + depth[name] * sin;
          positions[at * 3 + axis] =
            point[name] + side[name] * a + depth[name] * d + normal * radius;
          normals[at * 3 + axis] = normal;
        }
        uvs[at * 2] = i / SEGMENTS;
        uvs[at * 2 + 1] = k / sides;
        if (i < SEGMENTS && k < sides) {
          const next = at + sides + 1;
          index.push(at, at + 1, next, at + 1, next + 1, next);
        }
        at += 1;
      });
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(index);
  b.add(geometry, sleeve, { uv: 'keep' });

  const clip = (frame, length, back, material) => {
    const turn = new THREE.Euler().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(frame.side, frame.depth, frame.tangent),
    );
    const { x, y, z } = frame.point;
    b.within({ x, y, z, rx: turn.x, ry: turn.y, rz: turn.z }, () =>
      b.box(cols * pitch + 0.0016, rows * pitch + 0.0016, length, material, 0, 0, back, {
        bevel: 0.0005,
      }),
    );
  };
  combs.forEach((t) => clip(frames[Math.round(t * SEGMENTS)], 0.0042, 0, comb));
  if (plug) clip(frames[0], 0.013, -0.0045, plug);
}

export function buildCables(hasBoard, gpu, layout, style, assets, psu = null) {
  const b = new PartBuilder();
  const light = new THREE.Color(style.body).getHSL({}).l > 0.5;
  const common = {
    sleeve: assets.sleeve(light ? 0xd8dbe0 : 0x2b2c30, 60),
    comb: assets.std(light ? 0xf2f3f5 : 0x0f1012, 0.45, 0.1),
    plug: assets.std(0x101113, 0.55, 0.1),
  };
  const { trayZ, atxPort, epsPort, gpuPort } = layout;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  if (hasBoard) {
    // 24-pin: out of the connector, over the edge of the board and into the grommet.
    const start = layout.at(layout.boardW - 0.0062, 0.115, 0.0205);
    bundle(
      b,
      [
        start,
        v3(start.x + 0.0006, start.y, start.z + 0.007),
        v3(start.x + 0.016, start.y, start.z + 0.0125),
        v3(atxPort.x - 0.001, start.y, start.z - 0.002),
        v3(atxPort.x, start.y, trayZ - 0.012),
      ],
      { ...common, cols: 12, spread: Y, combs: [0.36] },
    );
    // Processor power: over the top edge of the board.
    [4, 2].forEach((cols, i) => {
      const plug = layout.at(epsPort.u[i], 0.0052, 0.0205);
      bundle(
        b,
        [
          plug,
          v3(plug.x, plug.y + 0.0004, plug.z + 0.005),
          v3(plug.x, plug.y + 0.011, plug.z + 0.0085),
          v3(plug.x, epsPort.y, plug.z - 0.008),
          v3(plug.x, epsPort.y, trayZ - 0.012),
        ],
        { ...common, cols, spread: X },
      );
    });
  }
  if (gpu) {
    const g = layout.gpu(gpu);
    for (const { x, y, z, cols, kind } of g.plugs) {
      const wires = { ...common, cols, pitch: kind === '16' ? 0.0032 : 0.0042, spread: X };
      if (g.upright) {
        // Up from the edge of the card, over its back and through the wall.
        const start = v3(x, y + 0.0062, z);
        bundle(
          b,
          [
            start,
            v3(x, y + 0.016, z),
            v3(x + 0.012, y + 0.034, z - 0.012),
            v3(gpuPort.x - 0.012, Math.max(gpuPort.y + 0.01, y + 0.022), (z + trayZ) / 2),
            v3(gpuPort.x, gpuPort.y, trayZ + 0.02),
            v3(gpuPort.x, gpuPort.y, trayZ - 0.012),
          ],
          wires,
        );
        continue;
      }
      const start = v3(x, y, z + 0.0062);
      const path =
        gpuPort.side === 'tray'
          ? [
              // Dual-chamber: loop under the card and back through the motherboard tray.
              v3(x, y - 0.03, start.z + 0.013),
              v3((x + gpuPort.x) / 2, gpuPort.y - 0.012, (start.z + trayZ) / 2 + 0.012),
              v3(gpuPort.x, gpuPort.y, trayZ + 0.022),
              v3(gpuPort.x, gpuPort.y, trayZ - 0.012),
            ]
          : [
              v3(x, y - 0.03, Math.max(start.z + 0.01, gpuPort.z)),
              v3(x, layout.shroudTop + 0.012, gpuPort.z),
              v3(x, layout.shroudTop - 0.015, gpuPort.z),
            ];
      bundle(b, [start, v3(x, y - 0.002, start.z + 0.009), ...path], {
        ...wires,
        combs: g.plugs.length > 1 ? [] : [0.45],
      });
    }
  }
  if (psu && layout.psuPort) {
    // An open frame shows the power supply, so its cables leave through a grommet beside it.
    const { x, y, z } = layout.psu;
    const end = x + psuStyle(psu).length;
    const { psuPort } = layout;
    [-0.042, 0, 0.042].forEach((dy, i) => {
      const depth = z + (i - 1) * 0.012;
      bundle(
        b,
        [
          v3(end + 0.0075, y + dy, depth),
          v3(end + 0.016, y + dy, depth),
          v3(end + 0.034, y + dy * 0.8, depth + 0.004),
          v3(psuPort.x - 0.004, psuPort.y + dy * 0.52, trayZ + 0.022),
          v3(psuPort.x, psuPort.y + dy * 0.5, trayZ - 0.012),
        ],
        { ...common, cols: 5, spread: Y },
      );
    });
  }
  return b.build();
}
