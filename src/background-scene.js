// Decorative "constellation" background drawn on a plain 2D canvas (no WebGL, no three.js).
// Points live in a 3D box, drift slowly, and are projected with perspective; the whole field
// turns slowly and tilts toward the pointer. Links fade in and out with distance, so the web
// keeps re-forming instead of popping.

const THEMES = {
  dark: {
    dot: [190, 222, 122],
    hub: [84, 217, 244],
    line: [162, 196, 112],
    lineAlpha: 0.62,
    glow: 0.5,
  },
  light: {
    dot: [104, 98, 88],
    hub: [77, 113, 31],
    line: [128, 120, 108],
    lineAlpha: 0.6,
    glow: 0.28,
  },
};

const FIELD = { x: 13, y: 7, z: 6 }; // half-extents of the point volume (x follows the aspect ratio)
const LINK_DISTANCE = 4.4; // world units
const POINTER_RADIUS = 170; // css px
const CAMERA = 15;

export function mountBackgroundScene() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return () => {};
  canvas.className = 'network-background';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  let width = 0;
  let height = 0;
  let dpr = 1;
  let scale = 1; // px per world unit
  let nodes = [];
  let camera = CAMERA;
  let theme = THEMES.dark;
  let sprites = {};

  const rand = (min, max) => min + Math.random() * (max - min);

  const createNodes = () => {
    const small = width < 700;
    const count = Math.round(Math.min(small ? 70 : 150, Math.max(48, (width * height) / 9000)));
    nodes = Array.from({ length: count }, () => ({
      x: rand(-FIELD.x, FIELD.x),
      y: rand(-FIELD.y, FIELD.y),
      z: rand(-FIELD.z, FIELD.z),
      vx: rand(-0.12, 0.12),
      vy: rand(-0.08, 0.08),
      vz: rand(-0.08, 0.08),
      hub: Math.random() < 0.07,
      phase: Math.random() * Math.PI * 2,
      sx: 0,
      sy: 0,
      depth: 1,
    }));
  };

  // A soft round glow rendered once per colour, then stamped with drawImage.
  const makeSprite = ([r, g, b], strength) => {
    const size = 64;
    const sprite = document.createElement('canvas');
    sprite.width = size;
    sprite.height = size;
    const s = sprite.getContext('2d');
    const gradient = s.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, `rgba(${r},${g},${b},${strength})`);
    gradient.addColorStop(0.35, `rgba(${r},${g},${b},${strength * 0.35})`);
    gradient.addColorStop(1, `rgba(${r},${g},${b},0)`);
    s.fillStyle = gradient;
    s.fillRect(0, 0, size, size);
    return sprite;
  };

  const applyTheme = () => {
    theme = document.documentElement.dataset.theme === 'light' ? THEMES.light : THEMES.dark;
    sprites = {
      dot: makeSprite(theme.dot, theme.glow),
      hub: makeSprite(theme.hub, theme.glow + 0.25),
    };
    if (reduceMotion) draw(0);
  };

  const resize = () => {
    width = document.documentElement.clientWidth || window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    FIELD.x = FIELD.y * Math.max(0.6, width / Math.max(height, 1)) * 1.08;
    scale = height / (FIELD.y * 1.75);
    // The field turns, so on wide or short windows its side swings toward the viewer.
    // Keep the camera outside it, or points end up behind the camera with a negative size.
    camera = Math.max(CAMERA, Math.hypot(FIELD.x, FIELD.y, FIELD.z) * 1.25);
    if (!nodes.length || Math.abs(nodes.length - (width * height) / 9000) > 25) createNodes();
    if (reduceMotion) draw(0);
  };

  // Pointer parallax, eased.
  let aimX = 0;
  let aimY = 0;
  let tiltX = 0;
  let tiltY = 0;
  let pointer = null;
  const onPointer = (event) => {
    if (event.pointerType === 'touch') return;
    aimX = (event.clientX / Math.max(width, 1) - 0.5) * 0.22;
    aimY = (event.clientY / Math.max(height, 1) - 0.5) * 0.14;
    pointer = { x: event.clientX, y: event.clientY };
  };
  const onLeave = () => {
    pointer = null;
  };

  const project = (time) => {
    const yaw = tiltX + time * 0.00004;
    const pitch = tiltY;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    for (const n of nodes) {
      const x1 = n.x * cy - n.z * sy;
      const z1 = n.x * sy + n.z * cy;
      const y1 = n.y * cp - z1 * sp;
      const z2 = n.y * sp + z1 * cp;
      const perspective = camera / (camera + z2);
      n.sx = width / 2 + x1 * perspective * scale;
      n.sy = height / 2 + y1 * perspective * scale;
      n.depth = perspective; // ~0.7 (far) … ~1.6 (near)
    }
  };

  // Links are bucketed by opacity so each bucket is one stroke call.
  const BUCKETS = 8;
  const buckets = Array.from({ length: BUCKETS }, () => []);

  function draw(time) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    project(time);

    buckets.forEach((bucket) => (bucket.length = 0));
    const maxSq = LINK_DISTANCE * LINK_DISTANCE;
    for (let a = 0; a < nodes.length; a += 1) {
      const na = nodes[a];
      for (let b = a + 1; b < nodes.length; b += 1) {
        const nb = nodes[b];
        const dx = na.x - nb.x;
        const dy = na.y - nb.y;
        const dz = na.z - nb.z;
        const d = dx * dx + dy * dy + dz * dz;
        if (d > maxSq) continue;
        const closeness = 1 - Math.sqrt(d) / LINK_DISTANCE;
        const depth = Math.min(1, ((na.depth + nb.depth) / 2 - 0.55) * 1.1);
        const strength = closeness ** 1.4 * depth;
        if (strength < 0.02) continue;
        buckets[Math.min(BUCKETS - 1, Math.floor(strength * BUCKETS))].push(na, nb);
      }
    }
    const [lr, lg, lb] = theme.line;
    ctx.lineCap = 'round';
    buckets.forEach((bucket, i) => {
      if (!bucket.length) return;
      const level = (i + 0.5) / BUCKETS;
      ctx.strokeStyle = `rgba(${lr},${lg},${lb},${(theme.lineAlpha * level).toFixed(3)})`;
      ctx.lineWidth = 0.5 + level * 0.7;
      ctx.beginPath();
      for (let k = 0; k < bucket.length; k += 2) {
        ctx.moveTo(bucket[k].sx, bucket[k].sy);
        ctx.lineTo(bucket[k + 1].sx, bucket[k + 1].sy);
      }
      ctx.stroke();
    });

    // Strands reaching toward the pointer.
    if (pointer) {
      const [hr, hg, hb] = theme.hub;
      for (const n of nodes) {
        const dx = n.sx - pointer.x;
        const dy = n.sy - pointer.y;
        const d = Math.hypot(dx, dy);
        if (d > POINTER_RADIUS) continue;
        const k = 1 - d / POINTER_RADIUS;
        ctx.strokeStyle = `rgba(${hr},${hg},${hb},${(k * k * 0.45).toFixed(3)})`;
        ctx.lineWidth = 0.6 + k * 0.6;
        ctx.beginPath();
        ctx.moveTo(n.sx, n.sy);
        ctx.lineTo(pointer.x, pointer.y);
        ctx.stroke();
      }
    }

    // Dots: a soft glow plus a crisp round core, sized and faded by depth.
    const [dr, dg, db] = theme.dot;
    const [hr, hg, hb] = theme.hub;
    for (const n of nodes) {
      const depth = n.depth;
      const near = Math.max(0, Math.min(1, (depth - 0.65) / 0.9));
      const pulse = n.hub ? 0.75 + 0.25 * Math.sin(time * 0.0016 + n.phase) : 1;
      const glowSize = (n.hub ? 22 : 13) * depth * pulse;
      ctx.globalAlpha = 0.35 + near * 0.65;
      ctx.drawImage(
        n.hub ? sprites.hub : sprites.dot,
        n.sx - glowSize / 2,
        n.sy - glowSize / 2,
        glowSize,
        glowSize,
      );
      ctx.globalAlpha = 1;
      const core = (n.hub ? 1.9 : 1.15) * depth;
      const [r, g, b] = n.hub ? [hr, hg, hb] : [dr, dg, db];
      ctx.fillStyle = `rgba(${r},${g},${b},${(0.45 + near * 0.5).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(n.sx, n.sy, core, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const step = (dt) => {
    tiltX += (aimX - tiltX) * 0.04;
    tiltY += (aimY - tiltY) * 0.04;
    const s = dt / 1000;
    for (const n of nodes) {
      n.x += n.vx * s;
      n.y += n.vy * s;
      n.z += n.vz * s;
      // Turn back inward and clamp: after a resize a point can be far outside the field.
      for (const axis of ['x', 'y', 'z']) {
        if (Math.abs(n[axis]) <= FIELD[axis]) continue;
        n[`v${axis}`] = -Math.sign(n[axis]) * Math.abs(n[`v${axis}`]);
        n[axis] = Math.sign(n[axis]) * FIELD[axis];
      }
    }
  };

  let frame = 0;
  let last = 0;
  const loop = (time) => {
    frame = requestAnimationFrame(loop);
    if (document.hidden) {
      last = time;
      return;
    }
    const dt = Math.min(64, time - last);
    if (dt < (width < 700 ? 33 : 16)) return; // ~30 fps on phones, ~60 on desktop
    last = time;
    step(dt);
    draw(time);
  };

  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 120);
  };

  const themeObserver = new MutationObserver(applyTheme);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  resize();
  applyTheme();
  window.addEventListener('resize', onResize, { passive: true });
  if (reduceMotion) {
    draw(0);
  } else {
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    frame = requestAnimationFrame(loop);
  }

  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(resizeTimer);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onPointer);
    document.removeEventListener('pointerleave', onLeave);
    themeObserver.disconnect();
    canvas.remove();
  };
}
