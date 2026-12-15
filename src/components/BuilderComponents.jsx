import React, { useEffect, useRef } from 'react';
import { formatMoney, POWER_BAR_MAX_WATTS } from '../constants.js';
import { translateMessage } from '../i18n.js';
import PartIcon from './PartIcon.jsx';

function getSafeBuyUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

export function ComponentSlot({
  category,
  label,
  product,
  locked,
  incompatible,
  buyUrl,
  currency,
  language,
  t,
  onOpen,
}) {
  const isRequiredCase = category === 'case' && !product;
  const slotClassName = [
    'slot',
    isRequiredCase && 'required-case',
    locked && 'locked',
    incompatible && 'incompatible',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={slotClassName}>
      <div className="label">
        <PartIcon name={category} />
        <span>{label}</span>
        {isRequiredCase && <span className="required-tag">{t('requiredFirst')}</span>}
        {locked && <span className="lock-tag">{t('locked')}</span>}
      </div>
      <div className={`part ${product ? '' : 'empty'}`}>
        <span className="glyph">
          <PartIcon name={product ? category : 'add'} />
        </span>
        <div className="part-copy">
          <div className="name">{product?.name || t('chooseComponent')}</div>
          <div className="spec">
            {product?.specs ||
              (locked ? t('caseUnlockHint') : t('browseParts'))}
          </div>
        </div>
        {product && (
          <span className="price">{formatMoney(product.price, currency, language)}</span>
        )}
        {product && buyUrl && (
          <a className="shop-link" href={buyUrl} target="_blank" rel="noreferrer">
            {t('shop')}
          </a>
        )}
        <button
          type="button"
          disabled={locked}
          title={locked ? t('selectCaseFirst') : undefined}
          onClick={() => onOpen(category)}
        >
          {product ? t('change') : isRequiredCase ? t('chooseCase') : t('select')}
        </button>
      </div>
    </div>
  );
}

export function ComponentList({
  categories,
  selectedParts,
  invalidSlots,
  hasCase,
  checkedParts,
  currency,
  language,
  t,
  onOpen,
}) {
  return (
    <section className="panel component-panel" aria-labelledby="components-heading">
      <div className="head">
        <span id="components-heading">{t('components')}</span>
        <small>{t('selectedCount', { selected: selectedParts.length, max: categories.length })}</small>
      </div>
      <div className={`build-step ${hasCase ? 'complete' : 'start'}`}>
        <span className="step-number">{hasCase ? '✓' : '01'}</span>
        <div>
          <b>{hasCase ? t('caseSelected') : t('startWithCase')}</b>
          <small>
            {hasCase ? t('caseSelectedHint') : t('startWithCaseHint')}
          </small>
        </div>
        <span className="step-state">{hasCase ? t('ready') : t('required')}</span>
      </div>
      <div className="component-slots">
        {categories.map(({ id, label }) => {
          const product = selectedParts.find((item) => item.category === id);
          const checkedPart = checkedParts.find(
            (item) => String(item.productId) === String(product?.id),
          );
          return (
            <ComponentSlot
              key={id}
              category={id}
              label={label}
              product={product}
              locked={id !== 'case' && !hasCase}
              incompatible={invalidSlots.has(id)}
              buyUrl={getSafeBuyUrl(checkedPart?.buyUrl)}
              currency={currency}
              language={language}
              t={t}
              onOpen={onOpen}
            />
          );
        })}
      </div>
    </section>
  );
}

export function BuildSummary({
  canvasRef,
  preview,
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

  return (
    <aside className={`panel summary ${hasIssues ? 'incompatible' : ''}`}>
      <div className="head">
        <span>{t('yourBuild')}</span>
        <small>{t('livePreview')}</small>
      </div>
      <div className="preview">
        <canvas id="pc-preview-canvas" ref={canvasRef} aria-label={t('canvasLabel')} />
        {preview.status !== 'ready' && (
          <div
            className={`preview-loading ${preview.status === 'loading' ? 'is-loading' : ''}`}
            role="status"
            aria-live="polite"
          >
            {preview.messageKey ? t(preview.messageKey, preview.messageParams) : ''}
          </div>
        )}
      </div>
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
        <div className="options" aria-busy={loading}>
          {loading ? (
            <p className="loading" role="status">
              {t('loadingOptions')}
            </p>
          ) : options.length ? (
            options.map((product) => (
              <button
                key={product.id}
                type="button"
                className={`option ${
                  product.optionCompatibility?.compatible === false ? 'option-incompatible' : ''
                }`}
                onClick={() => onChoose(product.id)}
              >
                <span className="glyph">
                  <PartIcon name={product.category} />
                </span>
                <span className="optcopy">
                  <span className="optname">
                    {product.name}
                    {product.badge && <small>{product.badge}</small>}
                  </span>
                  <span className="optspec">{product.specs}</span>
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
                </span>
                <span className="optprice">
                  {formatMoney(product.price, currency, language)}
                </span>
              </button>
            ))
          ) : (
            <p className="loading">{t('noMatchingParts')}</p>
          )}
        </div>
      </section>
    </div>
  );
}
