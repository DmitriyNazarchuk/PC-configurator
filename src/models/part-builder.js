// A small modelling kit: bevelled solids, sheet metal with real cut-outs and perforated panels.
// Everything added to a PartBuilder is merged per material, and repeated parts are drawn as
// instances, so a detailed model costs only a handful of draw calls.
import * as THREE from 'three';

const QUARTER = Math.PI / 2;

// Chamfered box as a template: 24 corner vertices, one per face they touch, joined by 44 triangles.
// Every box reuses it, so only positions have to be worked out.
const BOX = (() => {
  const signs = [-1, 1];
  const corners = [];
  for (let axis = 0; axis < 3; axis += 1)
    for (const x of signs)
      for (const y of signs) for (const z of signs) corners.push([axis, [x, y, z]]);
  const id = (axis, s) => axis * 8 + (s[0] > 0 ? 4 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 1 : 0);
  const point = ([axis, s]) => new THREE.Vector3(...s.map((v, i) => (i === axis ? v : v * 0.8)));
  const faces = [];
  const chamfers = [];
  const triangle = (list, a, b, c) => {
    // Wind counter-clockwise as seen from outside (the box is convex around the origin).
    const [p, q, r] = [a, b, c].map((i) => point(corners[i]));
    const outward = q.clone().sub(p).cross(r.clone().sub(p)).dot(p.clone().add(q).add(r)) >= 0;
    list.push(a, ...(outward ? [b, c] : [c, b]));
  };
  for (let axis = 0; axis < 3; axis += 1) {
    const [u, v] = [0, 1, 2].filter((i) => i !== axis);
    const signed = (along, su, sv) => {
      const s = [0, 0, 0];
      s[axis] = along;
      s[u] = su;
      s[v] = sv;
      return s;
    };
    for (const side of signs) {
      const corner = (su, sv) => id(axis, signed(side, su, sv));
      triangle(faces, corner(-1, -1), corner(1, -1), corner(1, 1));
      triangle(faces, corner(-1, -1), corner(1, 1), corner(-1, 1));
    }
    // Chamfered edges running along this axis.
    for (const su of signs)
      for (const sv of signs) {
        const edge = (face, along) => id(face, signed(along, su, sv));
        triangle(chamfers, edge(u, -1), edge(v, -1), edge(v, 1));
        triangle(chamfers, edge(u, -1), edge(v, 1), edge(u, 1));
      }
  }
  for (const x of signs)
    for (const y of signs)
      for (const z of signs) triangle(chamfers, ...[0, 1, 2].map((axis) => id(axis, [x, y, z])));
  return { corners, faces, all: [...faces, ...chamfers] };
})();

/** Box with a one-segment chamfer: flat faces, and edges that catch the light like real parts. */
export function bevelBoxGeometry(w, h, d, bevel = 0.0006) {
  const half = [w / 2, h / 2, d / 2];
  const b = Math.min(bevel, half[0] * 0.95, half[1] * 0.95, half[2] * 0.95);
  const positions = new Float32Array(72);
  const normals = new Float32Array(72);
  BOX.corners.forEach(([axis, s], i) => {
    for (let k = 0; k < 3; k += 1)
      positions[i * 3 + k] = s[k] * (k === axis ? half[k] : half[k] - b);
    normals[i * 3 + axis] = s[axis];
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setIndex(b > 0 ? BOX.all : BOX.faces);
  return geometry;
}

function traceRect(path, [u0, v0, u1, v1, radius = 0]) {
  const r = Math.min(radius, (u1 - u0) / 2, (v1 - v0) / 2);
  if (r <= 0) {
    path.moveTo(u0, v0).lineTo(u1, v0).lineTo(u1, v1).lineTo(u0, v1).closePath();
    return path;
  }
  path.moveTo(u0 + r, v0);
  path.lineTo(u1 - r, v0).absarc(u1 - r, v0 + r, r, -QUARTER, 0, false);
  path.lineTo(u1, v1 - r).absarc(u1 - r, v1 - r, r, 0, QUARTER, false);
  path.lineTo(u0 + r, v1).absarc(u0 + r, v1 - r, r, QUARTER, Math.PI, false);
  path.lineTo(u0, v0 + r).absarc(u0 + r, v0 + r, r, Math.PI, Math.PI + QUARTER, false);
  return path;
}

function tracePath(path, outline) {
  if (outline.circle) {
    const [u, v, r] = outline.circle;
    path.absarc(u, v, r, 0, Math.PI * 2, false);
    return path;
  }
  if (outline.points && outline.radius) {
    // Rounded polygon: each corner is cut short and bridged by a curve.
    const points = outline.points.map(([u, v]) => new THREE.Vector2(u, v));
    points.forEach((corner, i) => {
      const before = points.at(i - 1);
      const after = points[(i + 1) % points.length];
      const near = (other) =>
        corner
          .clone()
          .lerp(other, Math.min(0.48, outline.radius / Math.max(1e-6, corner.distanceTo(other))));
      const start = near(before);
      const end = near(after);
      if (i) path.lineTo(start.x, start.y);
      else path.moveTo(start.x, start.y);
      path.quadraticCurveTo(corner.x, corner.y, end.x, end.y);
    });
    path.closePath();
    return path;
  }
  if (outline.points) {
    outline.points.forEach(([u, v], i) => (i ? path.lineTo(u, v) : path.moveTo(u, v)));
    path.closePath();
    return path;
  }
  return traceRect(path, outline.rect || outline);
}

/**
 * Outline with holes. An outline is [u0, v0, u1, v1, radius], { circle: [u, v, r] } or
 * { points: [[u, v], …], radius }.
 */
export function outlineShape(outline, holes = []) {
  const shape = tracePath(new THREE.Shape(), outline);
  shape.holes = holes.map((hole) => tracePath(new THREE.Path(), hole));
  return shape;
}

// Shape axes per facing: 'x' draws in (z, y), 'y' in (x, z) and 'z' in (x, y). The front face
// always points along the positive axis.
const FACING = {
  z: new THREE.Matrix4(),
  x: new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(-1, 0, 0),
  ),
  y: new THREE.Matrix4().makeBasis(
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(0, -1, 0),
  ),
};
const shift = new THREE.Matrix4();

const twins = new WeakMap();
/**
 * Instances and single meshes need different shaders. If they shared a material, three would choose
 * its shader again on every switch, many times a frame, so instances get a copy of their own.
 */
function forInstances(material) {
  let twin = twins.get(material);
  if (!twin) {
    twin = material.clone();
    twin.onBeforeCompile = material.onBeforeCompile;
    twins.set(material, twin);
    material.addEventListener('dispose', () => twin.dispose());
  }
  return twin;
}

// Cutting holes into sheet metal is the slowest step of modelling. A part is built again when the
// case around it changes, so the sheets that were cut last are kept.
const MAX_SHEETS = 600;
const sheets = new Map();
function cutSheet(outline, holes, settings) {
  const key = JSON.stringify([outline, holes, settings]);
  let sheet = sheets.get(key);
  if (sheet) sheets.delete(key);
  else {
    const { attributes } = new THREE.ExtrudeGeometry(outlineShape(outline, holes), settings);
    sheet = { position: attributes.position.array, normal: attributes.normal.array };
    if (sheets.size >= MAX_SHEETS) sheets.delete(sheets.keys().next().value);
  }
  sheets.set(key, sheet);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(sheet.position.slice(), 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(sheet.normal.slice(), 3));
  return geometry;
}

/** Matrix that stands a drawing in x and y on the given axis, with its face at `at`. */
const stand = (facing, at) =>
  new THREE.Matrix4()
    .makeTranslation(facing === 'x' ? at : 0, facing === 'y' ? at : 0, facing === 'z' ? at : 0)
    .multiply(FACING[facing]);

// Moves a geometry in place. Parts are only ever turned and shifted, never scaled, so normals take
// the same rotation; working on the raw arrays is several times faster than applyMatrix4.
function moveGeometry(geometry, { elements: e }) {
  const p = geometry.attributes.position.array;
  const n = geometry.attributes.normal.array;
  for (let i = 0; i < p.length; i += 3) {
    const [x, y, z] = [p[i], p[i + 1], p[i + 2]];
    p[i] = e[0] * x + e[4] * y + e[8] * z + e[12];
    p[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
    p[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    const [u, v, w] = [n[i], n[i + 1], n[i + 2]];
    n[i] = e[0] * u + e[4] * v + e[8] * w;
    n[i + 1] = e[1] * u + e[5] * v + e[9] * w;
    n[i + 2] = e[2] * u + e[6] * v + e[10] * w;
  }
}

// UVs in metres, projected along the dominant normal, so textures keep one scale on every part.
function projectUvs(geometry) {
  const p = geometry.attributes.position.array;
  const n = geometry.attributes.normal.array;
  const uv = new Float32Array((p.length / 3) * 2);
  for (let i = 0, k = 0; i < p.length; i += 3, k += 2) {
    const nx = Math.abs(n[i]);
    const ny = Math.abs(n[i + 1]);
    const nz = Math.abs(n[i + 2]);
    const alongX = nx > ny && nx > nz;
    uv[k] = p[alongX ? i + 2 : i];
    uv[k + 1] = p[!alongX && ny > nz ? i + 2 : i + 1];
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

const turn = new THREE.Euler();
const place = new THREE.Matrix4();

const usesUvs = (material) =>
  Boolean(
    material.map ||
    material.alphaMap ||
    material.normalMap ||
    material.emissiveMap ||
    material.bumpMap,
  );

// Joins geometries into one indexed geometry; shared vertices stay shared.
function joinGeometries(list, withUvs) {
  let vertices = 0;
  let corners = 0;
  for (const geometry of list) {
    vertices += geometry.attributes.position.count;
    corners += (geometry.index || geometry.attributes.position).count;
  }
  const names = withUvs ? ['position', 'normal', 'uv'] : ['position', 'normal'];
  const joined = new THREE.BufferGeometry();
  const index = vertices > 65535 ? new Uint32Array(corners) : new Uint16Array(corners);
  for (const name of names) {
    const size = name === 'uv' ? 2 : 3;
    const array = new Float32Array(vertices * size);
    let offset = 0;
    for (const { attributes } of list) {
      array.set(attributes[name].array, offset);
      offset += attributes[name].array.length;
    }
    joined.setAttribute(name, new THREE.BufferAttribute(array, size));
  }
  let first = 0;
  let at = 0;
  for (const geometry of list) {
    const count = geometry.attributes.position.count;
    const source = geometry.index?.array;
    const length = source ? source.length : count;
    for (let i = 0; i < length; i += 1) index[at + i] = first + (source ? source[i] : i);
    at += length;
    first += count;
  }
  joined.setIndex(new THREE.BufferAttribute(index, 1));
  return joined;
}

export class PartBuilder {
  constructor() {
    this.group = new THREE.Group();
    this.buckets = new Map();
    this.transforms = [new THREE.Matrix4()];
  }

  /** Run `draw` with everything it adds moved and rotated as one piece. */
  within({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0 }, draw) {
    const matrix = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(rx, ry, rz))
      .setPosition(x, y, z);
    this.transforms.push(this.transforms.at(-1).clone().multiply(matrix));
    draw(this);
    this.transforms.pop();
  }

  add(
    source,
    material,
    { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, uv = 'world', shadow } = {},
  ) {
    const geometry = source;
    if (rx || ry || rz || x || y || z) {
      turn.set(rx, ry, rz);
      moveGeometry(geometry, place.makeRotationFromEuler(turn).setPosition(x, y, z));
    }
    if (usesUvs(material) && (uv === 'world' || !geometry.attributes.uv)) projectUvs(geometry);
    if (this.transforms.length > 1) moveGeometry(geometry, this.transforms.at(-1));
    const castShadow = shadow ?? !material.transparent;
    const key = `${material.uuid}|${castShadow}`;
    if (!this.buckets.has(key)) this.buckets.set(key, { material, castShadow, list: [] });
    this.buckets.get(key).list.push(geometry);
    return this;
  }

  /** Bevelled box centred on x, y, z. */
  box(w, h, d, material, x = 0, y = 0, z = 0, { bevel = 0.0006, ...options } = {}) {
    return this.add(bevelBoxGeometry(w, h, d, bevel), material, { x, y, z, ...options });
  }

  /** Bevelled box given by its two opposite corners. */
  span([x0, y0, z0], [x1, y1, z1], material, options) {
    return this.box(
      Math.abs(x1 - x0),
      Math.abs(y1 - y0),
      Math.abs(z1 - z0),
      material,
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
      options,
    );
  }

  /** Sheet metal: an outline with holes whose front face lies at `at` on the given axis. */
  plate(
    facing,
    at,
    thickness,
    outline,
    holes,
    material,
    { bevel = 0, curve = 8, ...options } = {},
  ) {
    const geometry = cutSheet(outline, holes, {
      depth: Math.max(0.0001, thickness - bevel * 2),
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 1,
      curveSegments: curve,
    });
    // Shapes are extruded away from the front face, except on z, where they start at the back.
    const back = facing === 'z' ? bevel - thickness : bevel;
    moveGeometry(geometry, stand(facing, at).multiply(shift.makeTranslation(0, 0, back)));
    return this.add(geometry, material, options);
  }

  /** Zero-thickness surface, used for perforated mesh, decals and shading cards. */
  surface(facing, at, outline, holes, material, { curve = 8, source, ...options } = {}) {
    const geometry = source || new THREE.ShapeGeometry(outlineShape(outline, holes), curve);
    moveGeometry(geometry, stand(facing, at));
    if (facing !== 'z') {
      // The basis mirrors depth, so turn the triangles to face along the positive axis.
      const { index, normal } = {
        index: geometry.index,
        normal: geometry.attributes.normal,
      };
      for (let i = 0; i < index.count; i += 3) {
        const second = index.getX(i + 1);
        index.setX(i + 1, index.getX(i + 2));
        index.setX(i + 2, second);
      }
      for (let i = 0; i < normal.count; i += 1)
        normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
    }
    return this.add(geometry, material, options);
  }

  /** Like surface, but the texture is stretched once over the outline's rectangle. */
  shade(facing, at, rect, holes, material) {
    const [u0, v0, u1, v1] = rect;
    const flat = new THREE.ShapeGeometry(outlineShape(rect, holes), 8);
    const { position, uv } = flat.attributes;
    for (let i = 0; i < position.count; i += 1)
      uv.setXY(i, (position.getX(i) - u0) / (u1 - u0), (position.getY(i) - v0) / (v1 - v0));
    return this.surface(facing, at, rect, holes, material, { uv: 'keep', source: flat });
  }

  /** Rectangle whose texture is stretched over it once (labels, shading). */
  card(facing, at, [u0, v0, u1, v1], material, options = {}) {
    const geometry = new THREE.PlaneGeometry(u1 - u0, v1 - v0);
    const position = { x: 0, y: 0, z: 0 };
    if (facing === 'z') Object.assign(position, { x: (u0 + u1) / 2, y: (v0 + v1) / 2, z: at });
    else if (facing === 'x') {
      geometry.rotateY(QUARTER);
      Object.assign(position, { x: at, y: (v0 + v1) / 2, z: (u0 + u1) / 2 });
    } else {
      geometry.rotateX(-QUARTER);
      Object.assign(position, { x: (u0 + u1) / 2, y: at, z: (v0 + v1) / 2 });
    }
    return this.add(geometry, material, { ...position, uv: 'keep', ...options });
  }

  /** Cylinder along an axis; `sides` = 6 makes a hex standoff. */
  rod(axis, radius, length, material, x, y, z, { sides = 20, top = radius, ...options } = {}) {
    const geometry = new THREE.CylinderGeometry(top, radius, length, sides);
    if (axis === 'x') geometry.rotateZ(-QUARTER);
    if (axis === 'z') geometry.rotateX(QUARTER);
    return this.add(geometry, material, { x, y, z, ...options });
  }

  /** Turned part: profile points are [radius, height] along the axis. */
  lathe(axis, profile, material, x, y, z, { sides = 24, ...options } = {}) {
    const geometry = new THREE.LatheGeometry(
      profile.map(([r, h]) => new THREE.Vector2(r, h)),
      sides,
    );
    if (axis === 'x') geometry.rotateZ(-QUARTER);
    if (axis === 'z') geometry.rotateX(QUARTER);
    return this.add(geometry, material, { x, y, z, ...options });
  }

  /** Repeat one geometry many times in a single draw call. Matrices are in builder space. */
  repeat(geometry, material, matrices, { shadow = true } = {}) {
    const mesh = new THREE.InstancedMesh(geometry, forInstances(material), matrices.length);
    const outer = this.transforms.at(-1);
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, outer.clone().multiply(matrix)));
    mesh.userData.noShadow = !shadow;
    this.group.add(mesh);
    return mesh;
  }

  /** Round bar bent along a smooth path (heat pipes, wire grilles, hoses). */
  tube(points, radius, material, { segments = 24, sides = 8, closed = false, ...options } = {}) {
    const curve = new THREE.CatmullRomCurve3(
      points.map((p) => new THREE.Vector3(...p)),
      closed,
      'centripetal',
    );
    const geometry = new THREE.TubeGeometry(curve, segments, radius, sides, closed);
    return this.add(geometry, material, { uv: 'keep', ...options });
  }

  /** Repeat everything drawn by another builder, one draw call per material. */
  array(part, matrices) {
    const outer = this.transforms.at(-1);
    return part.flush((geometry, material) => {
      const mesh = new THREE.InstancedMesh(geometry, forInstances(material), matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, outer.clone().multiply(matrix)));
      this.group.add(mesh);
      return mesh;
    });
  }

  /** Add a finished object at the current transform. */
  attach(object) {
    object.applyMatrix4(this.transforms.at(-1));
    this.group.add(object);
    return object;
  }

  flush(createMesh) {
    const meshes = [...this.buckets.values()].map(({ material, castShadow, list }) => {
      const mesh = createMesh(joinGeometries(list, usesUvs(material)), material);
      list.forEach((geometry) => geometry.dispose());
      mesh.userData.noShadow = !castShadow;
      if (material.userData.order) mesh.renderOrder = material.userData.order;
      return mesh;
    });
    this.buckets.clear();
    return meshes;
  }

  build() {
    this.flush((geometry, material) => {
      const mesh = new THREE.Mesh(geometry, material);
      this.group.add(mesh);
      return mesh;
    });
    return this.group;
  }
}

/** One cell of a grille: an outer polygon with a smaller, rounded hole and visible wall depth. */
export function grilleCellGeometry(
  sides,
  outerRadius,
  holeRadius,
  depth,
  { turn = 0, round = 0.3 } = {},
) {
  const corner = (radius, i) => {
    const angle = turn + (i * Math.PI * 2) / sides;
    return new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius);
  };
  const outline = Array.from({ length: sides }, (_, i) => corner(outerRadius, i));
  const hole = [];
  for (let i = 0; i < sides; i += 1) {
    const point = corner(holeRadius, i);
    const before = corner(holeRadius, i - 1);
    const after = corner(holeRadius, i + 1);
    hole.push(
      point.clone().lerp(before, round * 0.5),
      point
        .clone()
        .lerp(
          point.clone().add(before.clone().add(after).multiplyScalar(0.5)).multiplyScalar(0.5),
          round * 0.5,
        ),
      point.clone().lerp(after, round * 0.5),
    );
  }
  const shape = new THREE.Shape(outline);
  shape.holes.push(new THREE.Path(hole));
  const face = new THREE.ShapeGeometry(shape).toNonIndexed();
  const positions = [...face.attributes.position.array];
  const normals = [...face.attributes.normal.array];
  // Hole walls, running back from the face.
  for (let i = 0; i < hole.length; i += 1) {
    const a = hole[i];
    const b = hole[(i + 1) % hole.length];
    const middle = a.clone().add(b).multiplyScalar(-0.5).normalize();
    const quad = [
      [a.x, a.y, 0],
      [b.x, b.y, -depth],
      [b.x, b.y, 0],
      [a.x, a.y, 0],
      [a.x, a.y, -depth],
      [b.x, b.y, -depth],
    ];
    quad.forEach((p) => {
      positions.push(...p);
      normals.push(middle.x, middle.y, 0);
    });
  }
  face.dispose();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  projectUvs(geometry);
  return geometry;
}
