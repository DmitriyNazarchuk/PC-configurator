import React, { useState } from 'react';
import Page from '../components/Page.jsx';
import { usePage } from '../hooks/usePage.js';
import BuildModel, { PreviewToggle } from '../components/BuildModel.jsx';
import { useCardPreview } from '../hooks/usePreview.js';
import { PERIPHERALS, PERIPHERAL_TYPES } from '../peripherals.js';
import '../styles/builds.css';

const typeKey = (type) => `peripheral${type[0].toUpperCase()}${type.slice(1)}`;

function PeripheralCard({ item, language, money, t }) {
  const preview = useCardPreview(item.id);
  return (
    <li className="part-card peripheral-card" style={{ '--glow': item.accent }}>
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
  const page = usePage();
  const { t, language, money } = page;
  const [type, setType] = useState(() => {
    const value = new URLSearchParams(window.location.search).get('type');
    return PERIPHERAL_TYPES.includes(value) ? value : 'all';
  });
  const shown = PERIPHERALS.filter((item) => type === 'all' || item.type === type);

  return (
    <Page page={page} title={t('peripheralsPageTitle')} active="peripherals" showCurrency>
      <section className="page-hero">
        <h1>{t('peripheralsHeadline')}</h1>
        <p className="lede">{t('peripheralsLede')}</p>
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
    </Page>
  );
}
