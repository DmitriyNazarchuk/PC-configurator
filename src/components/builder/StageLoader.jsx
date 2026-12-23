import React, { useState } from 'react';

const LABEL_TIME = 300; // ms; a fast computer builds several parts in that time

function CaseOutline() {
  return (
    <svg viewBox="0 0 120 172" aria-hidden="true">
      {/* top, front and glass side */}
      <path d="M6 24 L78 24 L112 8 L42 8 Z" />
      <path d="M78 24 L112 8 L112 146 L78 164 Z" />
      <rect x="6" y="24" width="72" height="140" rx="3" />
      {/* motherboard, graphics card and power supply shroud */}
      <rect x="14" y="34" width="44" height="58" rx="2" />
      <rect x="24" y="44" width="16" height="16" rx="2" />
      <path d="M46 42 V62 M51 42 V62" />
      <rect x="14" y="98" width="52" height="13" rx="2" />
      <path d="M6 126 H78" />
      {/* front fans */}
      <ellipse cx="95" cy="44" rx="10" ry="15" />
      <ellipse cx="95" cy="82" rx="10" ry="15" />
      <ellipse cx="95" cy="120" rx="10" ry="15" />
      {/* feet */}
      <path d="M12 169 H24 M62 169 H74" />
    </svg>
  );
}

function labelFor({ total, next }, t) {
  if (!total) return t('previewPreparing');
  if (!next || next === 'cables' || next === 'boardGhost') return t('previewFinishing');
  return t('previewBuildingPart', { part: t(`category${next[0].toUpperCase()}${next.slice(1)}`) });
}

/**
 * Shown while the first PC is being built. Only `transform` and `opacity` move here: the browser
 * animates those on its own, so the light keeps running while the page is busy building models.
 */
export default function StageLoader({ progress, ready, outline, t }) {
  const { done, total } = progress;
  const share = ready ? 0.25 + (total ? (0.75 * done) / total : 0) : 0.1;
  const label = labelFor(progress, t);
  const [shown, setShown] = useState({ label, since: 0 });
  const now = performance.now();
  if (label !== shown.label && now - shown.since > LABEL_TIME) setShown({ label, since: now });

  return (
    <>
      {outline && (
        <div className="stage-outline" aria-hidden="true">
          <div className="outline-art">
            <CaseOutline />
            <div className="outline-light">
              <div>
                <CaseOutline />
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="stage-foot">
        <div
          className="stage-progress"
          role="progressbar"
          aria-label={shown.label}
          aria-valuemin="0"
          aria-valuemax="100"
          aria-valuenow={Math.round(share * 100)}
        >
          <i style={{ transform: `scaleX(${share})` }} />
          <span>{shown.label}</span>
        </div>
      </div>
    </>
  );
}
