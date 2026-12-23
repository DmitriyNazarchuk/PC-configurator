import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const NOTHING_BUILT = { done: 0, total: 0, next: null, caseShown: false, finished: false };

// Progress changes with every part. Only the stage listens to it, so the page is not rendered again.
function createProgress() {
  let value = NOTHING_BUILT;
  const listeners = new Set();
  return {
    get: () => value,
    set(next) {
      value = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

// Mounts the procedural 3D assembly once and feeds it the selected parts.
// Each part is a separate object in the scene; changing one only rebuilds that part.
export function useAssemblyPreview(canvasRef, parts) {
  const [status, setStatus] = useState('loading');
  const [settled, setSettled] = useState(false); // everything chosen at the start is on screen
  const [close, setClose] = useState(false); // zoomed in, the PC reaches under the panels
  const [exploded, setExplodedState] = useState(false);
  const [progress] = useState(createProgress);
  const controllerRef = useRef(null);
  const insetsRef = useRef(null);
  const partsRef = useRef(parts);
  partsRef.current = parts;

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let active = true;
    let controller = null;

    import('../pc-assembly.js')
      .then(({ mountAssemblyPreview }) => {
        if (!active) return;
        controller = mountAssemblyPreview(canvas, {
          onError: (error) => {
            console.error('Could not start the 3D viewer:', error);
            setStatus('error');
          },
          onReady: () => setStatus('ready'),
          onProgress: progress.set,
          onSettled: () => setSettled(true),
          onZoom: setClose,
        });
        if (!controller) return;
        controllerRef.current = controller;
        if (insetsRef.current) controller.setInsets(insetsRef.current);
        controller.update(partsRef.current);
      })
      .catch((error) => {
        console.error('Could not load the 3D viewer:', error);
        if (active) setStatus('error');
      });

    return () => {
      active = false;
      controllerRef.current = null;
      controller?.dispose();
    };
  }, [canvasRef, progress]);

  const partsKey = Object.entries(parts)
    .map(([slot, product]) => `${slot}:${product?.id ?? ''}`)
    .join('|');

  useEffect(() => {
    controllerRef.current?.update(partsRef.current);
  }, [partsKey]);

  const setExploded = useCallback((value) => {
    setExplodedState(value);
    controllerRef.current?.setExploded(value);
  }, []);

  const setInsets = useCallback((value) => {
    insetsRef.current = value;
    controllerRef.current?.setInsets(value);
  }, []);
  const resetView = useCallback(() => controllerRef.current?.resetView(), []);

  return {
    status,
    progress,
    settled: settled || status === 'error',
    close,
    exploded,
    setExploded,
    setInsets,
    resetView,
  };
}
