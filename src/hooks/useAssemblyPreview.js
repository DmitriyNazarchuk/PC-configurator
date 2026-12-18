import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

// Mounts the procedural 3D assembly once and feeds it the selected parts.
// Each part is a separate object in the scene; changing one only rebuilds that part.
export function useAssemblyPreview(canvasRef, parts) {
  const [status, setStatus] = useState('loading');
  const [exploded, setExplodedState] = useState(false);
  const controllerRef = useRef(null);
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
          onError: (error) => console.error('Could not start the 3D viewer:', error),
        });
        if (!controller) {
          setStatus('error');
          return;
        }
        controllerRef.current = controller;
        controller.update(partsRef.current);
        setStatus('ready');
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
  }, [canvasRef]);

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

  return { status, exploded, setExploded };
}
