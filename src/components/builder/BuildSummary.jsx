import React from 'react';
import { COMPONENTS, FX_RATES_AS_OF, POWER_BAR_MAX_WATTS, formatDate } from '../../constants.js';
import { fpsLabel, getCyberpunkEstimate } from '../../fpsEstimates.js';
import { translateMessage } from '../../i18n/index.js';

function FpsCard({ estimate, placeholder, t }) {
  return (
    <section className="fps-card" aria-live="polite">
      <div>
        <h3>{t('fpsEstimateTitle')}</h3>
        <span>{t('cyberpunk2077')}</span>
      </div>
      {estimate ? (
        <>
          <p className="fps-range num">
            {fpsLabel(estimate)} <small>FPS</small>
          </p>
          <p>
            {estimate.resolution} · {estimate.preset} · {t('fpsRayTracingOff')}
          </p>
          <p className="fps-note">{t('fpsDisclaimer')}</p>
        </>
      ) : (
        <p>{placeholder}</p>
      )}
    </section>
  );
}

export default function BuildSummary({
  panelRef,
  onClose,
  selectedParts,
  currency,
  language,
  t,
  power,
  recommendedPsu,
  compatibility,
  checkError,
}) {
  const issues = checkError
    ? [translateMessage(checkError, language)]
    : (compatibility?.warnings || []).map((warning) => translateMessage(warning, language));
  const isComplete = selectedParts.length === COMPONENTS.length;
  const estimate =
    isComplete && compatibility?.compatible ? getCyberpunkEstimate(selectedParts) : null;

  let status = t('compatibleBuild');
  if (!selectedParts.length) status = t('choosePartsToStart');
  else if (!compatibility) status = t('checkingCompatibility');

  let placeholder = t('fpsUnavailable');
  if (!isComplete) placeholder = t('fpsChooseAll');
  else if (issues.length) placeholder = t('fpsResolveCompatibility');
  else if (!compatibility) placeholder = t('checkingCompatibility');

  return (
    <aside className="launcher-status" ref={panelRef} aria-labelledby="status-heading">
      <div className="panel-head">
        <h2 id="status-heading">{t('buildSummary')}</h2>
        <button
          type="button"
          className="icon-button"
          aria-label={t('closeStatus')}
          onClick={onClose}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <div
        className={`notice ${issues.length ? 'is-warning' : compatibility ? 'is-ok' : ''}`}
        role="status"
      >
        {issues.length ? (
          <ul>
            {issues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        ) : (
          status
        )}
      </div>
      <div className="power">
        <div>
          <span>{t('estimatedPower')}</span>
          <b className="num">{power} W</b>
        </div>
        <meter
          min="0"
          max={POWER_BAR_MAX_WATTS}
          value={power}
          aria-label={t('powerBarLabel', { power })}
        />
        <div>
          <span>{t('recommendedPsu')}</span>
          <b className={recommendedPsu ? 'num' : undefined}>
            {recommendedPsu ? `${recommendedPsu} W` : t('notSelected')}
          </b>
        </div>
      </div>
      <FpsCard estimate={estimate} placeholder={placeholder} t={t} />
      <p className="summary-note">
        {t('priceFootnote', { currency, date: formatDate(FX_RATES_AS_OF, language) })}
      </p>
    </aside>
  );
}
