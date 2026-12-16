import React, { useEffect, useRef } from 'react';
import { COMPONENTS, formatMoney, POWER_BAR_MAX_WATTS } from '../constants.js';
import { translateMessage } from '../i18n.js';
import { getCyberpunkEstimate } from '../fpsEstimates.js';
import demoProductMetrics from '../../data/demo-product-metrics.json';
import PartIcon from './PartIcon.jsx';

export function ComponentList({
  categories,
  selectedParts,
  invalidSlots,
  hasCase,
  activeCategory,
  t,
  onOpen,
}) {
  return (
    <section className="panel component-panel" aria-labelledby="components-heading">
      <div className="component-panel-head">
        <div>
          <span className="panel-kicker">01 / {t('components')}</span>
          <h2 id="components-heading">{t('buildParts')}</h2>
        </div>
        <span className="component-count">{selectedParts.length}<i> / {categories.length}</i></span>
      </div>
      <p className="component-panel-hint">
        {hasCase ? t('caseSelectedHint') : t('startWithCaseHint')}
      </p>
      <div className="component-list">
        {categories.map(({ id, label }) => {
          const product = selectedParts.find((item) => item.category === id);
          const locked = id !== 'case' && !hasCase;
          return (
            <div className="component-entry-wrap" key={id}>
              <button
                type="button"
                className={`component-entry ${product ? 'is-selected' : ''} ${activeCategory === id ? 'is-active' : ''} ${invalidSlots.has(id) ? 'is-incompatible' : ''} ${locked ? 'is-locked' : ''}`}
                disabled={locked}
                onClick={() => onOpen(id)}
                aria-current={activeCategory === id ? 'true' : undefined}
              >
                <span className="component-entry-icon"><PartIcon name={id} /></span>
                <span className="component-entry-copy">
                  <span className="component-entry-label">{label}</span>
                  <strong>{product?.name || (locked ? t('locked') : t('chooseComponent'))}</strong>
                </span>
                <span className={`component-entry-state ${invalidSlots.has(id) ? 'is-warning' : ''}`} aria-hidden="true">{invalidSlots.has(id) ? '⚠' : product ? '●' : '＋'}</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function PCPreviewStage({ canvasRef, preview, selectedCase, onChooseCase, t }) {
  return (
    <section className="panel preview-panel" aria-label={t('canvasLabel')}>
      <div className="preview-toolbar">
        <div className="preview-model-label">
          <span className={`model-status ${preview.status === 'ready' ? 'is-ready' : ''}`} />
          <div>
            <small>{t('livePreview')}</small>
            <strong>{selectedCase?.name || t('chooseCase')}</strong>
          </div>
        </div>
      </div>
      <div className={`preview ${preview.status === 'ready' ? 'is-ready' : ''}`}>
        <div className="preview-ambient" />
        <canvas id="pc-preview-canvas" ref={canvasRef} aria-label={t('canvasLabel')} />
        {preview.status !== 'ready' && (
          <div
            className={`preview-loading ${preview.status === 'loading' ? 'is-loading' : ''}`}
            role="status"
            aria-live="polite"
          >
            {!selectedCase && (
              <span className="preview-empty-art" aria-hidden="true"><PartIcon name="case" /></span>
            )}
            {preview.messageKey ? t(preview.messageKey, preview.messageParams) : ''}
            {!selectedCase && (
              <button type="button" className="btn primary" onClick={onChooseCase}>
                {t('chooseCase')}
              </button>
            )}
          </div>
        )}
      </div>
      <div className="preview-footer">
        <span><i /> {selectedCase?.previewable === false ? t('previewNoModel') : t('pcCaseModel')}</span>
      </div>
    </section>
  );
}

export function BuildSummary({
  selectedParts,
  total,
  setupFee,
  currency,
  language,
  t,
  power,
  recommendedPsu,
  compatibility,
  checkError,
}) {
  const issues = (compatibility?.warnings || []).map((warning) =>
    translateMessage(warning, language),
  );
  const translatedCheckError = checkError ? translateMessage(checkError, language) : '';
  const powerPercent = Math.min(100, (power / POWER_BAR_MAX_WATTS) * 100);
  const hasIssues = issues.length > 0 || Boolean(translatedCheckError);
  const statusText = translatedCheckError
    ? translatedCheckError
    : !selectedParts.length
      ? t('choosePartsToStart')
      : !compatibility
        ? t('checkingCompatibility')
        : hasIssues
          ? issues[0] || t('compatibilityProblem')
          : t('compatibleBuild');
  const isComplete = selectedParts.length === COMPONENTS.length;
  const fpsEstimate = getCyberpunkEstimate(selectedParts);
  const showFpsEstimate = isComplete && !hasIssues && Boolean(compatibility?.compatible && fpsEstimate);
  const fpsPlaceholder = !isComplete
    ? t('fpsChooseAll')
    : hasIssues
      ? t('fpsResolveCompatibility')
      : !compatibility
        ? t('checkingCompatibility')
        : t('fpsUnavailable');

  return (
    <aside className={`panel summary ${hasIssues ? 'incompatible' : ''}`}>
      <div className="head">
        <span>{t('buildSummary')}</span>
        <small>{t('selectedCount', { selected: selectedParts.length, max: COMPONENTS.length })}</small>
      </div>
      <section className={`fps-card ${showFpsEstimate ? 'has-estimate' : 'is-placeholder'}`} aria-live="polite">
        <div className="fps-card-header">
          <div className="fps-game-mark" aria-label={t('cyberpunk2077')}>
            <span>CYBERPUNK</span><b>2077</b>
          </div>
          <div className="fps-card-label">
            <strong>{t('fpsEstimateTitle')}</strong>
          </div>
          <span className="fps-chip">FPS</span>
        </div>
        {showFpsEstimate ? (
          <>
            <div className="fps-range">
              <span>{fpsEstimate.min}–{fpsEstimate.max}</span>
              <small>FPS</small>
            </div>
            <div className="fps-settings">
              <span>{fpsEstimate.resolution}</span>
              <span>{fpsEstimate.preset}</span>
              <span>{t('fpsRayTracingOff')}</span>
            </div>
            <p className="fps-note">{t('fpsDisclaimer')}</p>
          </>
        ) : (
          <p className="fps-placeholder">{fpsPlaceholder}</p>
        )}
      </section>
      <div className={`status ${hasIssues ? 'warn' : ''}`} role="status" aria-live="polite">
        {hasIssues ? '⚠　' : compatibility ? '✓　' : '◌　'}
        {statusText}
      </div>
      <div className="totals">
        <div className="row">
          {t('componentsTotal')} <b>{formatMoney(total, currency, language)}</b>
        </div>
        <div className="row">
          {t('buildSetup')} <b>{formatMoney(setupFee, currency, language)}</b>
        </div>
        <div className="row grand">
          {t('total')} <b>{formatMoney(total + setupFee, currency, language)}</b>
        </div>
      </div>
      <div className="metric">
        <div className="metricline">
          {t('estimatedPower')} <b>≈ {power} W</b>
        </div>
        <div className="bar" aria-label={t('powerBarLabel', { power })}>
          <i style={{ width: `${powerPercent}%` }} />
        </div>
        {t('recommendedPsu')} <b>{recommendedPsu ? `${recommendedPsu} W` : t('notSelected')}</b>
      </div>
      <div className="note">
        {issues.length ? issues.join(' · ') : t('localCompatibilityNote')}
      </div>
    </aside>
  );
}

export function ComponentPicker({
  category,
  options,
  currentProduct,
  loading,
  query,
  sortOrder,
  onQueryChange,
  onSortChange,
  onChoose,
  onClose,
  currency,
  language,
  t,
  error,
}) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const title = category.label;

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    const focusableSelector =
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), a[href]';
    const focusableElements = () => [...dialog.querySelectorAll(focusableSelector)];

    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const elements = focusableElements();
      if (!elements.length) return;
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [onClose]);

  return (
    <div
      className="backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="component-picker-title"
      >
        <div className="modalhead">
          <h2 id="component-picker-title">{t('chooseCategory', { category: title })}</h2>
          <button
            ref={closeButtonRef}
            type="button"
            className="btn"
            aria-label={t('closePicker')}
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <div className="picker-tools">
          <label className="visually-hidden" htmlFor="component-search">
            {t('searchComponents')}
          </label>
          <input
            id="component-search"
            type="search"
            value={query}
            placeholder={t('searchPlaceholder')}
            onChange={(event) => onQueryChange(event.target.value)}
          />
          <label className="visually-hidden" htmlFor="component-sort">
            {t('sortComponents')}
          </label>
          <select
            id="component-sort"
            value={sortOrder}
            onChange={(event) => onSortChange(event.target.value)}
          >
            <option value="recommended">{t('recommended')}</option>
            <option value="price-asc">{t('priceLow')}</option>
            <option value="price-desc">{t('priceHigh')}</option>
          </select>
        </div>
        {error && (
          <p className="error-banner" role="alert">
            {error}
          </p>
        )}
        <div className="option-table-head" aria-hidden="true">
          <span />
          <span>{t('productName')}</span>
          <span>{t('buildCountLabel')}</span>
          <span>{t('ratingLabel')}</span>
          <span>{t('priceLabel')}</span>
        </div>
        <div className="options" aria-busy={loading}>
          {loading ? (
            <p className="loading" role="status">
              {t('loadingOptions')}
            </p>
          ) : options.length ? (
            options.map((product) => {
              const metrics = demoProductMetrics.products[product.id] || {};
              const rating = Number(product.rating ?? metrics.rating);
              const buildCount = Number(product.buildCount ?? metrics.buildCount);
              const ratingText = Number.isFinite(rating) ? rating.toFixed(1) : '—';
              const buildCountText = Number.isFinite(buildCount)
                ? new Intl.NumberFormat(language === 'sl' ? 'sl-SI' : 'en-GB').format(buildCount)
                : '—';

              return (
                <button
                  key={product.id}
                  type="button"
                  className={`option ${String(product.id) === String(currentProduct?.id) ? 'option-selected' : ''} ${
                    product.optionCompatibility?.compatible === false ? 'option-incompatible' : ''
                  }`}
                  onClick={() => onChoose(product.id)}
                >
                <span className="option-art">
                  <PartIcon name={product.category} />
                  <small>{product.brand}</small>
                </span>
                <span className="optcopy">
                  <span className="optname">
                    {product.name}
                    {product.badge && <small>{product.badge}</small>}
                  </span>
                  <span className="optspec">{product.specs}</span>
                  <span className="option-inline-meta">
                    <span><i aria-hidden="true">★</i> {ratingText}</span>
                    <span>{buildCountText} {t('buildCountShort')}</span>
                  </span>
                  {product.optionCompatibility?.compatible === false && (
                    <span
                      className="option-compatibility is-incompatible"
                    >
                      ⚠{' '}
                      {t('doesNotFit', {
                        reason: product.optionCompatibility.warnings
                          .map((warning) => translateMessage(warning, language))
                          .join(' '),
                      })}
                    </span>
                  )}
                  {currentProduct && (
                    <span className={`option-delta ${product.price > currentProduct.price ? 'is-higher' : product.price < currentProduct.price ? 'is-lower' : ''}`}>
                      {product.price === currentProduct.price
                        ? t('samePrice')
                        : `${product.price > currentProduct.price ? '+' : '−'}${formatMoney(Math.abs(product.price - currentProduct.price), currency, language)} ${t('priceDifference')}`}
                    </span>
                  )}
                </span>
                <span className="option-build-count">
                  <b>{buildCountText}</b>
                  <small>{t('buildCountShort')}</small>
                </span>
                <span className="option-rating">
                  <i aria-hidden="true">★</i> {ratingText}
                </span>
                <span className="option-price-block">
                  <b className="optprice">{formatMoney(product.price, currency, language)}</b>
                  <small>{t('fromCatalog')}</small>
                </span>
                </button>
              );
            })
          ) : (
            <p className="loading">{t('noMatchingParts')}</p>
          )}
        </div>
      </section>
    </div>
  );
}
