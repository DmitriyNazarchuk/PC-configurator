import React, { useEffect, useRef, useState } from 'react';

// Photo / 3D switch. Kept outside BuildModel so cards can place it outside their link.
export function PreviewToggle({ mode, onChange, t, className = '' }) {
  return (
    <div className={`preview-toggle ${className}`} role="group" aria-label={t('previewModeLabel')}>
      {[
        ['photo', t('previewPhoto')],
        ['3d', t('preview3d')],
      ].map(([value, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            onChange(value);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

// Shows a pre-rendered photo of the build, or the live GLB viewer in 3D mode. The viewer
// only loads once 3D is chosen and the frame is near the screen, and pauses off screen.
export default function BuildModel({
  build,
  mode = '3d',
  interactive = false,
  className = '',
  label,
  t,
  children,
}) {
  const canvasRef = useRef(null);
  const viewerRef = useRef(null);
  const [state, setState] = useState('idle');
  const [progress, setProgress] = useState(0);
  const is3d = mode === '3d';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!is3d || !canvas) return undefined;
    let cancelled = false;
    let started = false;
    setState('idle');
    setProgress(0);

    const start = () => {
      started = true;
      setState('loading');
      import('../build-viewer.js')
        .then(({ mountBuildViewer }) => {
          if (cancelled) return;
          viewerRef.current = mountBuildViewer(canvas, build.model, {
            interactive,
            yaw: build.view?.yaw,
            rotation: build.view?.rotation,
            exposure: build.view?.exposure,
            pitch: build.view?.pitch,
            tilt: build.view?.tilt,
            fullBounds: build.view?.fullBounds,
            fill: build.view?.fill ?? (interactive ? 0.92 : 1.05),
            onProgress: (event) => {
              if (event.total) setProgress(event.loaded / event.total);
            },
            onReady: () => !cancelled && setState('ready'),
            onError: (error) => {
              console.error('Could not load the build model:', error);
              if (!cancelled) setState('error');
            },
          });
        })
        .catch((error) => {
          console.error('Could not load the 3D viewer:', error);
          if (!cancelled) setState('error');
        });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) start();
        viewerRef.current?.setActive(entry.isIntersecting);
      },
      { rootMargin: '240px 0px' },
    );
    observer.observe(canvas);

    return () => {
      cancelled = true;
      observer.disconnect();
      viewerRef.current?.dispose();
      viewerRef.current = null;
    };
  }, [is3d, build.model, build.view?.yaw, build.view?.rotation, interactive]);

  const ready = is3d && state === 'ready';
  return (
    <div
      className={`build-model is-${is3d ? state : 'photo'} ${className}`}
      style={{ '--accent': build.accent }}
      role="img"
      aria-label={label || build.name}
    >
      <span className="build-model-glow" aria-hidden="true" />
      {/* The photo doubles as the placeholder while the 3D model loads. */}
      <img
        className="build-model-photo"
        src={build.poster}
        alt=""
        loading="lazy"
        decoding="async"
        draggable="false"
      />
      {is3d && <canvas ref={canvasRef} />}
      {is3d && state !== 'ready' && (
        <span className="build-model-status" aria-hidden={state !== 'error'}>
          {state === 'error' ? (
            t?.('buildModelError')
          ) : (
            <>
              <span className="build-model-spinner" />
              {progress > 0 && <small>{Math.round(progress * 100)}%</small>}
            </>
          )}
        </span>
      )}
      {children?.({ resetView: () => viewerRef.current?.resetView(), ready })}
    </div>
  );
}
