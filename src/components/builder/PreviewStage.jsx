import React, { useState, useSyncExternalStore } from 'react';
import { useFullScreen } from '../../hooks/useFullScreen.js';
import StageLoader from './StageLoader.jsx';

// Line drawing of an empty glass-panel tower: shows where the build will appear.
function EmptyCaseArt() {
  return (
    <svg className="preview-empty-art" viewBox="0 0 180 180" aria-hidden="true">
      <ellipse className="pea-shadow" cx="92" cy="160" rx="62" ry="7" />
      {/* top and front faces */}
      <path className="pea-face" d="M44 30 L112 30 L136 18 L68 18 Z" />
      <path className="pea-face" d="M112 30 L136 18 L136 140 L112 152 Z" />
      {/* glass side */}
      <rect className="pea-glass" x="44" y="30" width="68" height="122" rx="4" />
      <path className="pea-glint" d="M56 44 L70 44 L56 70 Z" />
      {/* motherboard ghost and shroud */}
      <rect className="pea-dash" x="52" y="40" width="40" height="56" rx="2" />
      <path className="pea-line" d="M50 118 H106" />
      {/* front fans */}
      <g className="pea-fan">
        <circle cx="124" cy="44" r="8.5" />
        <circle cx="124" cy="44" r="2.5" />
        <circle cx="124" cy="72" r="8.5" />
        <circle cx="124" cy="72" r="2.5" />
        <circle cx="124" cy="100" r="8.5" />
        <circle cx="124" cy="100" r="2.5" />
      </g>
      {/* feet */}
      <path className="pea-line" d="M50 156 H60 M96 156 H106" />
      {/* plus badge */}
      <circle className="pea-badge" cx="140" cy="142" r="15" />
      <path className="pea-plus" d="M140 135 V149 M133 142 H147" />
    </svg>
  );
}

function ToolButton({ label, className = '', children, ...props }) {
  return (
    <button
      type="button"
      className={`icon-button ${className}`}
      aria-label={label}
      data-label={label}
      {...props}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

// Four squares that spread apart (take apart) or close up (put together).
function ExplodeGlyph({ exploded }) {
  const gap = exploded ? 1.5 : 3.5;
  const size = 5;
  const a = 8 - gap / 2 - size;
  const b = 8 + gap / 2;
  return (
    <svg className="explode-glyph" viewBox="0 0 16 16" aria-hidden="true">
      {[
        [a, a],
        [b, a],
        [a, b],
        [b, b],
      ].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={size} height={size} rx="1.2" />
      ))}
    </svg>
  );
}

export default function PreviewStage({
  stageRef,
  canvasRef,
  preview,
  loading,
  selectedCase,
  partCount,
  statusOpen,
  hasWarning,
  onStatusToggle,
  t,
}) {
  const [touched, setTouched] = useState(false);
  const fullScreen = useFullScreen();
  const { status, exploded } = preview;
  const progress = useSyncExternalStore(preview.progress.subscribe, preview.progress.get);
  const building = loading || (Boolean(selectedCase) && !progress.finished);
  const showLoader = status !== 'error' && (status === 'loading' || building);
  const ready = status === 'ready' && Boolean(selectedCase);

  return (
    <section
      ref={stageRef}
      className="launcher-stage"
      aria-label={t('canvasLabel')}
      onPointerDown={() => setTouched(true)}
      onWheel={() => setTouched(true)}
    >
      <canvas ref={canvasRef} />
      <div className="stage-free">
        {status === 'error' && (
          <p className="stage-message" role="alert">
            {t('previewViewerError')}
          </p>
        )}
        {showLoader && (
          <StageLoader
            progress={progress}
            ready={status === 'ready'}
            outline={building && !(selectedCase && progress.caseShown)}
            t={t}
          />
        )}
        {status !== 'error' && !loading && !selectedCase && (
          <div className="stage-message is-invitation" role="status">
            {t('previewChooseCase')}
            <EmptyCaseArt />
          </div>
        )}
        <div className="stage-tools">
          <ToolButton
            className={`status-toggle ${hasWarning ? 'has-warning' : ''}`}
            label={t(statusOpen ? 'closeStatus' : 'openStatus')}
            aria-expanded={statusOpen}
            onClick={onStatusToggle}
          >
            <path d="M4.5 17a8.5 8.5 0 1 1 15 0M12 14l3.5-4.5" />
            <circle cx="12" cy="14.5" r="1.4" />
          </ToolButton>
          {ready && (
            <ToolButton label={t('resetView')} onClick={preview.resetView}>
              <path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.500M4.5 4v4h4" />
            </ToolButton>
          )}
          {fullScreen.supported && (
            <ToolButton
              label={t(fullScreen.active ? 'exitFullScreen' : 'fullScreen')}
              onClick={fullScreen.toggle}
            >
              {fullScreen.active ? (
                <path d="M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5" />
              ) : (
                <path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" />
              )}
            </ToolButton>
          )}
        </div>
        {ready && (
          <span className={`preview-hint ${touched ? 'is-hidden' : ''}`}>
            {t('previewControls')}
          </span>
        )}
        {ready && !showLoader && partCount > 1 && (
          <div className="stage-foot">
            <button
              type="button"
              className="btn stage-explode"
              aria-pressed={exploded}
              onClick={() => preview.setExploded(!exploded)}
            >
              <ExplodeGlyph exploded={exploded} />
              {t(exploded ? 'previewAssemble' : 'previewExplode')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
