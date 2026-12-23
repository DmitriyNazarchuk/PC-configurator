import React, { useCallback, useEffect, useRef, useState } from 'react';
import { formatMoney } from '../../constants.js';
import { GUIDES } from '../../guides/index.js';
import { useProductThumbnails } from '../../hooks/useProductThumbnails.js';
import { translateMessage } from '../../i18n/index.js';
import PartIcon from '../PartIcon.jsx';

function Option({ product, current, thumbnail, currency, language, t, onChoose }) {
  const fits = product.optionCompatibility?.compatible !== false;
  const selected = String(product.id) === String(current?.id);
  const difference = current && !selected ? product.price - current.price : 0;
  const reason = fits
    ? ''
    : t('doesNotFit', {
        reason: product.optionCompatibility.warnings
          .map((warning) => translateMessage(warning, language))
          .join(' '),
      });
  return (
    <li>
      <button
        type="button"
        className={`option ${selected ? 'is-selected' : ''} ${fits ? '' : 'is-incompatible'}`}
        aria-pressed={selected}
        title={reason || undefined}
        onClick={() => onChoose(String(product.id))}
      >
        <span className="option-art">
          {thumbnail ? (
            <img src={thumbnail} alt="" width="112" height="112" decoding="async" />
          ) : (
            <PartIcon name={product.category} />
          )}
        </span>
        <strong>{product.name}</strong>
        <span className={`option-note ${fits ? '' : 'is-warning'}`}>{reason || product.specs}</span>
        <span className="option-price">
          <b className="num">{formatMoney(product.price, currency, language)}</b>
          {difference !== 0 && (
            <span className={`num ${difference > 0 ? 'is-higher' : 'is-lower'}`}>
              {difference > 0 ? '+' : '−'}
              {formatMoney(Math.abs(difference), currency, language)}
              <span className="visually-hidden"> {t('priceDifference')}</span>
            </span>
          )}
        </span>
      </button>
    </li>
  );
}

/** Tells whether a row can still scroll to either side. */
function useRowEdges(rowRef, content) {
  const [edges, setEdges] = useState({ start: true, end: true });
  const update = useCallback(() => {
    const { scrollLeft, clientWidth, scrollWidth } = rowRef.current;
    const next = { start: scrollLeft < 4, end: scrollLeft + clientWidth > scrollWidth - 4 };
    setEdges((now) => (now.start === next.start && now.end === next.end ? now : next));
  }, [rowRef]);

  useEffect(() => {
    const observer = new ResizeObserver(update);
    observer.observe(rowRef.current);
    update();
    return () => observer.disconnect();
  }, [content, rowRef, update]);
  return { edges, update };
}

function Arrow({ side, hidden, label, onClick }) {
  return (
    <button
      type="button"
      className={`icon-button tray-arrow is-${side}`}
      aria-label={label}
      hidden={hidden}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={side === 'start' ? 'm14.5 6-6 6 6 6' : 'm9.5 6 6 6-6 6'} />
      </svg>
    </button>
  );
}

export default function OptionTray({
  category,
  options,
  current,
  next,
  onNext,
  onChoose,
  currency,
  language,
  t,
  error,
  drawPictures,
}) {
  const rowRef = useRef(null);
  const thumbnails = useProductThumbnails(options, { enabled: drawPictures });
  const { edges, update } = useRowEdges(rowRef, options);
  const guide = GUIDES.find(({ type }) => type === category.id);

  // Another category starts with the chosen part in view.
  useEffect(() => {
    const row = rowRef.current;
    const chosen = row.querySelector('.is-selected');
    row.scrollTo({ left: chosen ? chosen.offsetLeft - 60 : 0, behavior: 'instant' });
  }, [category.id]);

  const scroll = (direction) =>
    rowRef.current.scrollBy({
      left: direction * rowRef.current.clientWidth * 0.8,
      behavior: 'smooth',
    });

  return (
    <section className="launcher-tray" aria-labelledby="tray-heading">
      <div className="tray-intro">
        <h2 id="tray-heading">{category.label}</h2>
        {guide && (
          <>
            <p>{guide.summary[language]}</p>
            <a className="text-link" href={`/guides/${guide.slug}`}>
              {t('openGuide')}
            </a>
          </>
        )}
        {next && (
          <button type="button" className="btn tray-next" onClick={() => onNext(next.id)}>
            {t('previewNextStep', { part: next.label })}
            <svg className="icon-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m9.5 6 6 6-6 6" />
            </svg>
          </button>
        )}
      </div>
      <div className="tray-options">
        {error && (
          <p className="notice is-error" role="alert">
            {error}
          </p>
        )}
        <ul className="option-row" ref={rowRef} onScroll={update}>
          {options.map((product) => (
            <Option
              key={product.id}
              product={product}
              current={current}
              thumbnail={thumbnails[product.id]}
              currency={currency}
              language={language}
              t={t}
              onChoose={onChoose}
            />
          ))}
        </ul>
        <Arrow
          side="start"
          hidden={edges.start}
          label={t('scrollBack')}
          onClick={() => scroll(-1)}
        />
        <Arrow side="end" hidden={edges.end} label={t('scrollOn')} onClick={() => scroll(1)} />
      </div>
    </section>
  );
}
