import React, { useEffect, useMemo, useState } from 'react';
import { BuildCredits } from './BuildsPage.jsx';
import BuildModel, { PreviewToggle } from './components/BuildModel.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import { formatMoney } from './constants.js';
import { usePreferences } from './hooks/usePreferences.js';
import { createTranslator } from './i18n.js';
import { PERIPHERALS, getPeripheral } from './peripherals.js';
import './landing.css';
import './builds.css';

export default function PeripheralPage() {
  const { preferences, updatePreference } = usePreferences();
  const { language, currency } = preferences;
  const t = useMemo(() => createTranslator(language), [language]);
  const [mode, setMode] = useState('3d');
  const item = useMemo(() => {
    const id = window.location.pathname.split('/')[2] || '';
    const found = getPeripheral(id);
    // The list uses a tighter fill; the large stage leaves some air around the model.
    return found && { ...found, view: { ...found.view, fill: 1 } };
  }, []);
  const money = (amount) => formatMoney(amount, currency, language);

  useEffect(() => {
    document.title = item ? `${item.name} — BuildLab` : t('peripheralsPageTitle');
  }, [item, t]);

  const header = (
    <SiteHeader
      t={t}
      preferences={preferences}
      updatePreference={updatePreference}
      active="peripherals"
      showCurrency
    />
  );

  if (!item) {
    return (
      <main className="landing-page builds-page">
        {header}
        <section className="builds-cta">
          <div>
            <h2>{t('peripheralNotFound')}</h2>
          </div>
          <a className="landing-cta" href="/peripherals">
            {t('navPeripherals')} <span aria-hidden="true">→</span>
          </a>
        </section>
      </main>
    );
  }

  const others = PERIPHERALS.filter((entry) => entry.type === item.type && entry.id !== item.id);

  return (
    <main className="landing-page builds-page">
      {header}
      <nav className="build-breadcrumb" aria-label={t('breadcrumb')}>
        <a href={`/peripherals?type=${item.type}`}>{t('navPeripherals')}</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{item.name}</span>
      </nav>

      <section className="detail-hero" style={{ '--accent': item.accent }}>
        <BuildModel
          build={item}
          mode={mode}
          interactive
          t={t}
          className="detail-stage"
          label={t('buildModelLabel', { name: item.name })}
        >
          {({ resetView, ready }) => (
            <>
              <PreviewToggle mode={mode} onChange={setMode} t={t} />
              {ready && (
                <div className="detail-stage-bar">
                  <span>{t('previewControls')}</span>
                  <button type="button" onClick={resetView}>
                    ↺ {t('resetView')}
                  </button>
                </div>
              )}
            </>
          )}
        </BuildModel>

        <div className="detail-summary">
          <p className="detail-tier">
            <i aria-hidden="true" />{' '}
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
        <div className="builds-section-head">
          <h2>{t('peripheralOthers')}</h2>
        </div>
        <ul className="parts-grid peripherals-grid">
          {others.map((other) => (
            <li key={other.id} className="part-card peripheral-card">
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

      <footer className="builds-footer">
        <BuildCredits builds={[item, ...others]} t={t} />
      </footer>
    </main>
  );
}
