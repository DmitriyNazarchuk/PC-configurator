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

const PHOTO_ONLY = { mode: 'photo' };

// Shows a pre-rendered photo of the item, or the live 3D viewer in 3D mode. The viewer
// only loads once the frame is near the screen, and pauses off screen. `preview` comes from
// usePagePreview or useCardPreview and decides about the mode; without it the photo stays.
export default function BuildModel({
  build,
  preview = PHOTO_ONLY,
  interactive = false,
  className = '',
  label,
  t,
  children,
}) {
  const stageRef = useRef(null);
  const viewerRef = useRef(null);
  const [state, setState] = useState('idle');
  const { mode, quiet = false, frameRef } = preview;
  const previewRef = useRef(preview);
  previewRef.current = preview;
  const is3d = mode === '3d';

  useEffect(() => {
    const stage = stageRef.current;
    if (!is3d || !stage) return undefined;
    let cancelled = false;
    let started = false;
    const fail = (error) => {
      if (cancelled) return;
      console.error('Could not show the 3D model:', error);
      setState('error');
      previewRef.current.onError?.();
    };

    const start = () => {
      started = true;
      setState('loading');
      const viewer = interactive
        ? import('../build-viewer.js').then((module) => module.mountBuildViewer)
        : import('../preview/card-viewer.js').then((module) => module.mountCardViewer);
      viewer
        .then((mount) => {
          if (cancelled) return;
          viewerRef.current = mount(stage, build, {
            interactive,
            fill: interactive || build.products ? 0.93 : 0.99,
            onReady: () => {
              if (cancelled) return;
              setState('ready');
              previewRef.current.onReady?.();
            },
            onPace: (pace) => !cancelled && previewRef.current.onPace?.(pace),
            onError: fail,
          });
        })
        .catch(fail);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) start();
        viewerRef.current?.setActive(entry.isIntersecting);
      },
      { rootMargin: '240px 0px' },
    );
    observer.observe(stage);

    return () => {
      cancelled = true;
      setState('idle');
      observer.disconnect();
      viewerRef.current?.dispose();
      viewerRef.current = null;
    };
    // The id is the identity of the item; the object itself changes with the language.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [is3d, build.id, interactive]);

  const ready = is3d && state === 'ready';
  return (
    <div
      ref={frameRef}
      className={`build-model is-${is3d ? state : 'photo'} ${quiet ? 'is-quiet' : ''} ${className}`}
      style={{ '--glow': build.accent }}
      role={children ? 'group' : 'img'}
      aria-label={label || build.name}
    >
      {/* The photo doubles as the placeholder while the 3D model loads. */}
      <img
        className="build-model-photo"
        src={build.poster}
        alt=""
        loading="lazy"
        decoding="async"
        draggable="false"
      />
      {is3d && <div ref={stageRef} className="build-model-stage" />}
      {is3d && !quiet && state !== 'ready' && (
        <span className="build-model-status" aria-hidden={state !== 'error'}>
          {state === 'error' ? t?.('buildModelError') : <span className="build-model-spinner" />}
        </span>
      )}
      {children?.({ resetView: () => viewerRef.current?.resetView?.(), ready })}
    </div>
  );
}
