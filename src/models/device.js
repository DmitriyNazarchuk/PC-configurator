const media = (query) => typeof matchMedia === 'function' && matchMedia(query).matches;

/** What the 3D code needs to know about the device. A worker cannot ask, so the page tells it. */
export const device = {
  coarse: media('(pointer: coarse)'),
  reduceMotion: media('(prefers-reduced-motion: reduce)'),
  pixelRatio: globalThis.devicePixelRatio || 1,
};

export function newCanvas(width, height) {
  if (typeof document === 'undefined') return new OffscreenCanvas(width, height);
  return Object.assign(document.createElement('canvas'), { width, height });
}
