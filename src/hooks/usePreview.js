import { useEffect, useMemo, useRef, useState } from 'react';
import { createPreviewMemory, firstPreview, readDevice } from '../preview/policy.js';
import { createPreviewQueue } from '../preview/queue.js';

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const memory = createPreviewMemory(browserStorage());
const queue = createPreviewQueue({ open: false, onSlow: memory.setSlow });

// Photos, text and fonts first; 3D models use the quiet time after that.
function openWhenIdle() {
  if (window.requestIdleCallback) window.requestIdleCallback(queue.open, { timeout: 1500 });
  else setTimeout(queue.open, 300);
}
if (document.readyState === 'complete') openWhenIdle();
else window.addEventListener('load', openWhenIdle, { once: true });

/** The only preview of its page: 3D at once, unless the visitor or the device prefers a photo. */
export function usePagePreview(id) {
  const [mode, setMode] = useState(() => firstPreview('page', id, readDevice(), memory.read()));
  return {
    mode,
    shown: mode,
    choose(value) {
      memory.choose(id, value);
      setMode(value);
    },
    onPace: (pace) => memory.setSlow(pace === 'slow'),
  };
}

/** One of several previews on a page. They share a few 3D scenes, see preview/queue.js. */
export function useCardPreview(id) {
  const frameRef = useRef(null);
  const cardRef = useRef(null);
  const [scene, setScene] = useState({ live: false, quiet: false, ready: false });

  useEffect(() => {
    const frame = frameRef.current;
    const card = queue.add({
      wish: firstPreview('card', id, readDevice(), memory.read()),
      place: () => {
        const { top, left } = frame.getBoundingClientRect();
        return Math.round(top) * 10000 + left;
      },
      start: ({ quiet }) => setScene((now) => ({ ...now, live: true, quiet })),
      stop: () => setScene({ live: false, quiet: false, ready: false }),
    });
    cardRef.current = card;
    const observer = new IntersectionObserver(
      (entries) => {
        const { isIntersecting, intersectionRatio } = entries.at(-1);
        if (!isIntersecting) card.setSight('out');
        else card.setSight(intersectionRatio >= 0.35 ? 'in' : 'edge');
      },
      { threshold: [0, 0.35] },
    );
    observer.observe(frame);
    return () => {
      observer.disconnect();
      card.remove();
      setScene({ live: false, quiet: false, ready: false });
    };
  }, [id]);

  return useMemo(
    () => ({
      frameRef,
      mode: scene.live ? '3d' : 'photo',
      quiet: scene.quiet,
      // A card that loads by itself is a photo until its model is there.
      shown: scene.live && (scene.ready || !scene.quiet) ? '3d' : 'photo',
      choose(value) {
        memory.choose(id, value);
        cardRef.current?.choose(value);
      },
      onReady: () => setScene((now) => ({ ...now, ready: true })),
      onPace: (pace) => cardRef.current?.settle(pace),
      onError: () => cardRef.current?.fail(),
    }),
    [id, scene],
  );
}
