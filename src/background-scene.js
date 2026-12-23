// Living "constellation" behind every page, on a plain 2D canvas (no WebGL, no three.js).
// Points live in a 3D box, drift slowly and are projected with perspective; the field turns
// slowly, tilts toward the pointer and follows the scroll. Links fade in and out with distance,
// and short pulses of light travel along them like signals on a circuit board.

// How strong the drawing is in each theme. The colours themselves come from the CSS tokens.
const STRENGTH = {
  dark: { lineAlpha: 0.5, glow: 0.5 },
  light: { lineAlpha: 0.5, glow: 0.26 },
};

const HALF_HEIGHT = 7; // half-extents of the box, in world units; the width follows the window
const HALF_DEPTH = 6;
const LINK_DISTANCE = 4.4;
const CAMERA = 15;
const POINTER_RADIUS = 190; // css px
const PULSE_SPEED = 2.6; // world units per second
const LINE_LEVELS = 8;

const random = (min, max) => min + Math.random() * (max - min);
const rgba = ([r, g, b], alpha) => `rgba(${r},${g},${b},${alpha.toFixed(3)})`;

/** Reads a `#rrggbb` token as [r, g, b]. */
function tokenColor(styles, name) {
  const value = Number.parseInt(styles.getPropertyValue(name).trim().slice(1), 16);
  return [value >> 16, (value >> 8) & 255, value & 255];
}

function readTheme() {
  const root = document.documentElement;
  const styles = getComputedStyle(root);
  const main = tokenColor(styles, '--accent');
  return {
    ...(STRENGTH[root.dataset.theme] || STRENGTH.dark),
    dot: main,
    line: main,
    hub: tokenColor(styles, '--accent-2'),
  };
}

/** A soft round glow, drawn once per colour and then stamped with drawImage. */
function createGlow(color, strength) {
  const size = 64;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const context = sprite.getContext('2d');
  const gradient = context.createRadialGradient(
    size / 2,
    size / 2,
    0,
    size / 2,
    size / 2,
    size / 2,
  );
  gradient.addColorStop(0, rgba(color, strength));
  gradient.addColorStop(0.35, rgba(color, strength * 0.35));
  gradient.addColorStop(1, rgba(color, 0));
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return sprite;
}

function createNode(halfWidth) {
  return {
    x: random(-halfWidth, halfWidth),
    y: random(-HALF_HEIGHT, HALF_HEIGHT),
    z: random(-HALF_DEPTH, HALF_DEPTH),
    vx: random(-0.14, 0.14),
    vy: random(-0.1, 0.1),
    vz: random(-0.1, 0.1),
    hub: Math.random() < 0.08,
    phase: Math.random() * Math.PI * 2,
    // Position on the screen, set by project().
    sx: 0,
    sy: 0,
    depth: 1,
  };
}

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** Draws the background until the returned function is called. */
export function mountBackgroundScene() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  canvas.className = 'constellation';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let halfWidth = HALF_HEIGHT;
  let camera = CAMERA;
  let nodes = [];
  let pulses = [];
  let theme = readTheme();
  let glows = {};

  const pointer = { x: 0, y: 0, active: false };
  const aim = { yaw: 0, pitch: 0 };
  const tilt = { yaw: 0, pitch: 0 };

  function resize() {
    width = document.documentElement.clientWidth;
    height = window.innerHeight;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    halfWidth = HALF_HEIGHT * Math.max(0.6, width / Math.max(height, 1)) * 1.08;
    // The field turns, so on wide windows its side swings toward the viewer. The camera stays
    // outside of it, or points would end up behind the camera with a negative size.
    camera = Math.max(CAMERA, Math.hypot(halfWidth, HALF_HEIGHT, HALF_DEPTH) * 1.25);

    const limit = width < 700 ? 60 : 150;
    const count = Math.round(Math.min(limit, Math.max(44, (width * height) / 9000)));
    while (nodes.length < count) nodes.push(createNode(halfWidth));
    nodes.length = count;
    pulses = [];
    if (reduceMotion) draw(0);
  }

  function applyTheme() {
    theme = readTheme();
    glows = {
      dot: createGlow(theme.dot, theme.glow),
      hub: createGlow(theme.hub, theme.glow + 0.25),
    };
    if (reduceMotion) draw(0);
  }

  function move(seconds) {
    tilt.yaw += (aim.yaw - tilt.yaw) * 0.04;
    tilt.pitch += (aim.pitch - tilt.pitch) * 0.04;
    const limits = { x: halfWidth, y: HALF_HEIGHT, z: HALF_DEPTH };
    for (const node of nodes) {
      for (const axis of ['x', 'y', 'z']) {
        const speed = `v${axis}`;
        node[axis] += node[speed] * seconds;
        // Turn back at the wall. After a resize a point can be far outside, so clamp as well.
        if (Math.abs(node[axis]) > limits[axis]) {
          node[speed] = -Math.sign(node[axis]) * Math.abs(node[speed]);
          node[axis] = Math.sign(node[axis]) * limits[axis];
        }
      }
    }
    movePulses(seconds);
  }

  /** A pulse runs from point to point over existing links and fades after a few hops. */
  function nextStop(from, previous) {
    const near = nodes.filter(
      (node) => node !== from && node !== previous && distance(node, from) < LINK_DISTANCE * 0.8,
    );
    return near[Math.floor(Math.random() * near.length)];
  }

  function movePulses(seconds) {
    const wanted = width < 700 ? 4 : 9;
    if (pulses.length < wanted && Math.random() < seconds * 2) {
      const from = nodes[Math.floor(Math.random() * nodes.length)];
      const to = nextStop(from);
      if (to) pulses.push({ from, to, progress: 0, hops: 2 + Math.floor(Math.random() * 4) });
    }
    pulses = pulses.filter((pulse) => {
      pulse.progress += (PULSE_SPEED * seconds) / Math.max(0.5, distance(pulse.from, pulse.to));
      if (pulse.progress < 1) return true;
      const next = pulse.hops > 0 && nextStop(pulse.to, pulse.from);
      if (!next) return false;
      pulse.from = pulse.to;
      pulse.to = next;
      pulse.progress = 0;
      pulse.hops -= 1;
      return true;
    });
  }

  function project(time) {
    const yaw = tilt.yaw + time * 0.00004;
    const pitch = tilt.pitch + Math.min(0.35, window.scrollY * 0.00012);
    const cosYaw = Math.cos(yaw);
    const sinYaw = Math.sin(yaw);
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);
    const scale = height / (HALF_HEIGHT * 1.75);
    for (const node of nodes) {
      const x = node.x * cosYaw - node.z * sinYaw;
      const turned = node.x * sinYaw + node.z * cosYaw;
      const y = node.y * cosPitch - turned * sinPitch;
      const z = node.y * sinPitch + turned * cosPitch;
      node.depth = camera / (camera + z); // about 0.7 far away, 1.6 close
      node.sx = width / 2 + x * node.depth * scale;
      node.sy = height / 2 + y * node.depth * scale;
    }
  }

  function drawLinks() {
    // Links are grouped by opacity, so each group is a single stroke call.
    const levels = Array.from({ length: LINE_LEVELS }, () => []);
    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dz = a.z - b.z;
        const squared = dx * dx + dy * dy + dz * dz;
        if (squared > LINK_DISTANCE * LINK_DISTANCE) continue;
        const closeness = 1 - Math.sqrt(squared) / LINK_DISTANCE;
        const depth = Math.min(1, ((a.depth + b.depth) / 2 - 0.55) * 1.1);
        const strength = closeness ** 1.4 * depth;
        if (strength < 0.02) continue;
        levels[Math.min(LINE_LEVELS - 1, Math.floor(strength * LINE_LEVELS))].push(a, b);
      }
    }
    levels.forEach((ends, index) => {
      if (!ends.length) return;
      const level = (index + 0.5) / LINE_LEVELS;
      context.strokeStyle = rgba(theme.line, theme.lineAlpha * level);
      context.lineWidth = 0.5 + level * 0.7;
      context.beginPath();
      for (let k = 0; k < ends.length; k += 2) {
        context.moveTo(ends[k].sx, ends[k].sy);
        context.lineTo(ends[k + 1].sx, ends[k + 1].sy);
      }
      context.stroke();
    });
  }

  function drawPointerLinks() {
    if (!pointer.active) return;
    for (const node of nodes) {
      const reach = 1 - Math.hypot(node.sx - pointer.x, node.sy - pointer.y) / POINTER_RADIUS;
      if (reach <= 0) continue;
      context.strokeStyle = rgba(theme.hub, reach * reach * 0.5);
      context.lineWidth = 0.6 + reach * 0.6;
      context.beginPath();
      context.moveTo(node.sx, node.sy);
      context.lineTo(pointer.x, pointer.y);
      context.stroke();
    }
  }

  function drawPulses() {
    for (const { from, to, progress } of pulses) {
      const tail = Math.max(0, progress - 0.35);
      const x = from.sx + (to.sx - from.sx) * progress;
      const y = from.sy + (to.sy - from.sy) * progress;
      const tailX = from.sx + (to.sx - from.sx) * tail;
      const tailY = from.sy + (to.sy - from.sy) * tail;
      const gradient = context.createLinearGradient(tailX, tailY, x, y);
      gradient.addColorStop(0, rgba(theme.hub, 0));
      gradient.addColorStop(1, rgba(theme.hub, 0.85));
      context.strokeStyle = gradient;
      context.lineWidth = 1.4;
      context.beginPath();
      context.moveTo(tailX, tailY);
      context.lineTo(x, y);
      context.stroke();
      context.drawImage(glows.hub, x - 8, y - 8, 16, 16);
    }
  }

  function drawNodes(time) {
    for (const node of nodes) {
      const near = Math.max(0, Math.min(1, (node.depth - 0.65) / 0.9));
      const pulse = node.hub ? 0.75 + 0.25 * Math.sin(time * 0.0016 + node.phase) : 1;
      const glow = (node.hub ? 26 : 13) * node.depth * pulse;
      context.globalAlpha = 0.35 + near * 0.65;
      context.drawImage(
        node.hub ? glows.hub : glows.dot,
        node.sx - glow / 2,
        node.sy - glow / 2,
        glow,
        glow,
      );
      context.globalAlpha = 1;
      context.fillStyle = rgba(node.hub ? theme.hub : theme.dot, 0.45 + near * 0.5);
      context.beginPath();
      context.arc(node.sx, node.sy, (node.hub ? 1.9 : 1.15) * node.depth, 0, Math.PI * 2);
      context.fill();
    }
  }

  function draw(time) {
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);
    project(time);
    drawLinks();
    drawPointerLinks();
    drawPulses();
    drawNodes(time);
  }

  let frame = 0;
  let last = 0;
  // The browser stops calling this in a hidden tab, so nothing runs there.
  function loop(time) {
    frame = requestAnimationFrame(loop);
    const elapsed = Math.min(64, time - last);
    if (elapsed < (width < 700 ? 32 : 15)) return; // 30 fps on phones, 60 on desktop
    last = time;
    move(elapsed / 1000);
    draw(time);
  }

  let resizeTimer = 0;
  const onResize = () => {
    clearTimeout(resizeTimer);
    // The address bar of a phone changes the height while scrolling: not worth a redraw.
    if (width === document.documentElement.clientWidth && width < 700) return;
    resizeTimer = setTimeout(resize, 120);
  };
  const onPointerMove = (event) => {
    if (event.pointerType === 'touch') return;
    aim.yaw = (event.clientX / width - 0.5) * 0.22;
    aim.pitch = (event.clientY / height - 0.5) * 0.14;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  };
  const onPointerLeave = () => {
    pointer.active = false;
  };

  const themeObserver = new MutationObserver(applyTheme);
  themeObserver.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  window.addEventListener('resize', onResize, { passive: true });
  applyTheme();
  resize();
  if (!reduceMotion) {
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    frame = requestAnimationFrame(loop);
  }

  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(resizeTimer);
    themeObserver.disconnect();
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointermove', onPointerMove);
    document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    canvas.remove();
  };
}
