import * as THREE from 'three';

export function mountBackgroundScene() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
  } catch {
    return () => {};
  }
  const canvas = renderer.domElement;
  canvas.className = 'three-background';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
  const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
  renderer.setSize(viewportWidth, window.innerHeight);
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, viewportWidth / window.innerHeight, 0.1, 80);
  camera.position.set(0, 0, 13);
  const field = new THREE.Group();
  scene.add(field);

  const count = window.innerWidth < 700 ? 58 : 104;
  const positions = new Float32Array(count * 3);
  const nodes = [];
  for (let i = 0; i < count; i++) {
    const point = new THREE.Vector3(
      (Math.random() - 0.5) * 26,
      (Math.random() - 0.5) * 13,
      (Math.random() - 0.5) * 11,
    );
    nodes.push(point);
    positions.set(point.toArray(), i * 3);
  }
  const pointGeometry = new THREE.BufferGeometry();
  pointGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    pointGeometry,
    new THREE.PointsMaterial({
      color: 0xb5d575,
      size: 0.072,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );
  field.add(points);

  const links = [];
  for (let a = 0; a < nodes.length; a++) {
    for (let b = a + 1; b < nodes.length; b++) {
      if (nodes[a].distanceToSquared(nodes[b]) < 5.8 && Math.random() > 0.4)
        links.push(nodes[a], nodes[b]);
    }
  }
  const linkGeometry = new THREE.BufferGeometry().setFromPoints(links);
  const linkLines = new THREE.LineSegments(
    linkGeometry,
    new THREE.LineBasicMaterial({
      color: 0x77836a,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
    }),
  );
  field.add(linkLines);

  const applyTheme = () => {
    const light = document.documentElement.dataset.theme === 'light';
    points.material.color.set(light ? 0x777168 : 0xb5d575);
    points.material.size = light ? 0.078 : 0.072;
    points.material.opacity = light ? 0.9 : 0.78;
    linkLines.material.color.set(light ? 0xaaa39a : 0x77836a);
    linkLines.material.opacity = light ? 0.48 : 0.3;
  };
  const themeObserver = new MutationObserver(applyTheme);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  applyTheme();

  let frame = 0;
  let lastFrame = 0;
  let pointerX = 0;
  let pointerY = 0;
  let aimX = 0;
  let aimY = 0;
  const onPointer = (event) => {
    aimX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 0.18;
    aimY = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 0.12;
  };
  const onResize = () => {
    const width = document.documentElement.clientWidth || window.innerWidth;
    camera.aspect = width / Math.max(window.innerHeight, 1);
    camera.updateProjectionMatrix();
    renderer.setSize(width, window.innerHeight);
  };
  const animate = (time) => {
    frame = requestAnimationFrame(animate);
    if (time - lastFrame < 32 || document.hidden) return;
    lastFrame = time;
    pointerX += (aimX - pointerX) * 0.035;
    pointerY += (aimY - pointerY) * 0.035;
    field.rotation.y = pointerX + time * 0.000045;
    field.rotation.x = pointerY;
    renderer.render(scene, camera);
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  frame = requestAnimationFrame(animate);

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('pointermove', onPointer);
    window.removeEventListener('resize', onResize);
    themeObserver.disconnect();
    scene.traverse((object) => {
      object.geometry?.dispose();
      object.material?.dispose?.();
    });
    renderer.dispose();
    canvas.remove();
  };
}
