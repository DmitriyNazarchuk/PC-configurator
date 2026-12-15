import { useLayoutEffect, useState } from 'react';
import { BYTES_PER_MEGABYTE } from '../constants.js';

function getInitialMessage(selectedCase, modelUrl) {
  if (!selectedCase) return { messageKey: 'previewChooseCase', messageParams: {} };
  if (selectedCase.previewable === false) {
    return {
      messageKey: 'previewOptimizeModel',
      messageParams: { size: selectedCase.modelSizeMB },
    };
  }
  if (!modelUrl) return { messageKey: 'previewNoModel', messageParams: {} };
  return { messageKey: 'previewPreparing', messageParams: {} };
}

export function useCasePreview(canvasRef, selectedCase, modelUrl) {
  const [preview, setPreview] = useState({ status: 'idle', messageKey: '', messageParams: {} });

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    if (!selectedCase || selectedCase.previewable === false || !modelUrl) {
      setPreview({ status: 'idle', ...getInitialMessage(selectedCase, modelUrl) });
      return undefined;
    }

    let active = true;
    let dispose = () => {};
    setPreview({ status: 'loading', messageKey: 'previewPreparing', messageParams: {} });

    import('../pc-preview.js')
      .then(({ mountPCPreview }) => {
        if (!active) return;
        dispose = mountPCPreview(canvas, modelUrl, {
          onProgress: ({ loaded, total, percent }) => {
            if (!active) return;
            const loadedMb = (loaded / BYTES_PER_MEGABYTE).toFixed(1);
            const totalMb = total ? ` / ${(total / BYTES_PER_MEGABYTE).toFixed(1)} MB` : '';
            const progress = percent === null ? '' : ` · ${percent}%`;
            setPreview({
              status: 'loading',
              messageKey: 'previewLoading',
              messageParams: { loaded: loadedMb, total: totalMb, progress },
            });
          },
          onLoaded: () => {
            if (active) setPreview({ status: 'ready', messageKey: '', messageParams: {} });
          },
          onError: () => {
            if (active) {
              setPreview({ status: 'error', messageKey: 'previewLoadError', messageParams: {} });
            }
          },
        });
      })
      .catch((error) => {
        console.error('Could not start the 3D viewer:', error);
        if (active) {
          setPreview({
            status: 'error',
            messageKey: 'previewViewerError',
            messageParams: {},
          });
        }
      });

    return () => {
      active = false;
      dispose();
    };
  }, [canvasRef, modelUrl, selectedCase?.id, selectedCase?.previewable, selectedCase?.modelSizeMB]);

  return preview;
}
