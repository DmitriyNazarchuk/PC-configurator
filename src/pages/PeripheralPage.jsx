import React from 'react';
import Page from '../components/Page.jsx';
import { usePage } from '../hooks/usePage.js';
import BuildModel, { PreviewToggle } from '../components/BuildModel.jsx';
import { usePagePreview } from '../hooks/usePreview.js';
import { PERIPHERALS, getPeripheral } from '../peripherals.js';
import '../styles/builds.css';

export default function PeripheralPage() {
  const page = usePage();
  const { t, language, money } = page;
  const id = window.location.pathname.split('/')[2] || '';
  const item = getPeripheral(id);
  const preview = usePagePreview(id);

  if (!item) {
    return (
      <Page page={page} title={t('peripheralNotFound')} active="peripherals" showCurrency>
        <section className="message-page">
          <h1>{t('peripheralNotFound')}</h1>
          <a className="btn primary" href="/peripherals">
            {t('navPeripherals')}
          </a>
        </section>
      </Page>
    );
  }

  const others = PERIPHERALS.filter((entry) => entry.type === item.type && entry.id !== item.id);

  return (
    <Page page={page} title={`${item.name} — BuildLab`} active="peripherals" showCurrency>
      <nav className="breadcrumb" aria-label={t('breadcrumb')}>
        <a href={`/peripherals?type=${item.type}`}>{t('navPeripherals')}</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{item.name}</span>
      </nav>

      <section className="detail-hero">
        <BuildModel
          build={item}
          preview={preview}
          interactive
          t={t}
          className="detail-stage"
          label={t('buildModelLabel', { name: item.name })}
        >
          {({ resetView, ready }) => (
            <>
              <PreviewToggle mode={preview.shown} onChange={preview.choose} t={t} />
              {ready && (
                <div className="detail-stage-bar">
                  <span>{t('previewControls')}</span>
                  <button type="button" onClick={resetView}>
                    {t('resetView')}
                  </button>
                </div>
              )}
            </>
          )}
        </BuildModel>

        <div className="detail-summary">
          <p className="detail-tier">
            {t(`peripheral${item.type[0].toUpperCase()}${item.type.slice(1)}`)}
          </p>
          <h1>{item.name}</h1>
          <strong className="peripheral-price">{money(item.price)}</strong>
          <dl className="peripheral-specs">
            {item.details.map(([key, en, sl]) => (
              <div key={key}>
                <dt>{t(key)}</dt>
                <dd>{language === 'sl' ? sl : en}</dd>
              </div>
            ))}
          </dl>
          <p className="builds-note">{t('peripheralDemoNote')}</p>
        </div>
      </section>

      <section className="builds-compare">
        <div className="section-head">
          <h2>{t('peripheralOthers')}</h2>
        </div>
        <ul className="parts-grid peripherals-grid">
          {others.map((other) => (
            <li
              key={other.id}
              className="part-card peripheral-card"
              style={{ '--glow': other.accent }}
            >
              <div className="peripheral-art">
                <img src={other.poster} alt="" loading="lazy" />
              </div>
              <h2>
                <a className="peripheral-link" href={`/peripheral/${other.id}`}>
                  {other.name}
                </a>
              </h2>
              <p>{other.specs[language] || other.specs.en}</p>
              <strong>{money(other.price)}</strong>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}
