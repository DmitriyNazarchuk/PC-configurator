import React, { useEffect, useMemo, useState } from 'react';
import BuildModel, { PreviewToggle } from './components/BuildModel.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import { formatMoney } from './constants.js';
import { usePreferences } from './hooks/usePreferences.js';
import { useCardPreview } from './hooks/usePreview.js';
import { createTranslator } from './i18n.js';
import { PERIPHERALS, PERIPHERAL_TYPES } from './peripherals.js';
import './landing.css';
import './builds.css';

const typeKey = (type) => `peripheral${type[0].toUpperCase()}${type.slice(1)}`;

function PeripheralCard({ item, language, money, t }) {
  const preview = useCardPreview(item.id);
  return (
    <li className="part-card peripheral-card" style={{ '--accent': item.accent }}>
      <div className="peripheral-art">
        <BuildModel
          build={item}
          preview={preview}
          t={t}
          label={t('buildModelLabel', { name: item.name })}
        />
        <PreviewToggle mode={preview.shown} onChange={preview.choose} t={t} />
      </div>
      <small>{t(typeKey(item.type))}</small>
      <h2>
        <a className="peripheral-link" href={`/peripheral/${item.id}`}>
          {item.name}
        </a>
      </h2>
      <p>{item.specs[language] || item.specs.en}</p>
      <strong>{money(item.price)}</strong>
    </li>
  );
}

export default function PeripheralsPage() {
  const { preferences, updatePreference } = usePreferences();
  const { language, currency } = preferences;
  const t = useMemo(() => createTranslator(language), [language]);
  const [type, setType] = useState(() => {
    const value = new URLSearchParams(window.location.search).get('type');
    return PERIPHERAL_TYPES.includes(value) ? value : 'all';
  });
  const shown = PERIPHERALS.filter((item) => type === 'all' || item.type === type);
  const money = (amount) => formatMoney(amount, currency, language);

  useEffect(() => {
    document.title = t('peripheralsPageTitle');
  }, [t]);

  return (
    <main className="landing-page builds-page">
      <SiteHeader
        t={t}
        preferences={preferences}
        updatePreference={updatePreference}
        active="peripherals"
        showCurrency
      />

      <section className="saved-hero">
        <p className="landing-eyebrow">
          <span /> {t('navPeripherals')}
        </p>
        <h1>{t('peripheralsHeadline')}</h1>
        <p className="landing-lede">{t('peripheralsLede')}</p>
      </section>

      <div className="parts-toolbar">
        <div className="parts-tabs" role="group" aria-label={t('navPeripherals')}>
          {['all', ...PERIPHERAL_TYPES].map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={type === value}
              onClick={() => setType(value)}
            >
              {t(typeKey(value))}
            </button>
          ))}
        </div>
      </div>

      <ul className="parts-grid peripherals-grid">
        {shown.map((item) => (
          <PeripheralCard key={item.id} item={item} language={language} money={money} t={t} />
        ))}
      </ul>
    </main>
  );
}
