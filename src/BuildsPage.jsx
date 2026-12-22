import React, { useEffect, useMemo, useState } from 'react';
import BuildModel, { PreviewToggle } from './components/BuildModel.jsx';
import PartIcon from './components/PartIcon.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import { getCuratedBuilds } from './curatedBuilds.js';
import { formatMoney } from './constants.js';
import { usePreferences } from './hooks/usePreferences.js';
import { createTranslator } from './i18n.js';
import './landing.css';
import './builds.css';

export function fpsLabel(build, t) {
  return build.fps ? `${build.fps.min}–${build.fps.max}` : '—';
}

export function BuildCredits({ builds, t }) {
  return (
    <p className="build-credits">
      {t('buildModelsCredit')}{' '}
      {builds.map((build, index) => (
        <React.Fragment key={build.id}>
          {index > 0 && ' · '}
          <a href={build.credit.url} target="_blank" rel="noreferrer">
            “{build.credit.title}”
          </a>{' '}
          {t('byAuthor', { author: build.credit.author })} (
          <a href={build.credit.licenseUrl} target="_blank" rel="noreferrer">
            {build.credit.license}
          </a>
          )
        </React.Fragment>
      ))}
    </p>
  );
}

const SPEC_ROWS = [
  ['cpu', 'cpuShort'],
  ['gpu', 'gpuShort'],
  ['ram', 'ramShort'],
  ['storage', 'storageShort'],
];

function BuildCard({ build, index, money, t }) {
  const [mode, setMode] = useState('photo');
  return (
    <div className="preview-card-wrap" style={{ '--accent': build.accent }}>
      <a className="curated-card" href={build.href} style={{ '--accent': build.accent }}>
        <div className="curated-stage">
          <BuildModel
            build={build}
            mode={mode}
            t={t}
            label={t('buildModelLabel', { name: build.name })}
          />
          <span className="curated-tier">
            {String(index + 1).padStart(2, '0')} · {build.tier}
          </span>
        </div>
        <div className="curated-body">
          <h2>{build.name}</h2>
          <p className="curated-tagline">{build.tagline}</p>
          <ul className="curated-specs">
            {SPEC_ROWS.map(([category, key]) => (
              <li key={category}>
                <PartIcon name={category} />
                <span>{t(key)}</span>
                <strong>{build.byCategory[category]?.name}</strong>
              </li>
            ))}
          </ul>
          <div className="curated-metrics">
            <span>
              <small>{t('buildFpsShort')}</small>
              <strong>
                {fpsLabel(build, t)} <i>FPS</i>
              </strong>
            </span>
            <span>
              <small>{t('buildPowerShort')}</small>
              <strong>
                {build.power.draw} <i>W</i>
              </strong>
            </span>
          </div>
          <div className="curated-foot">
            <strong>{money(build.total)}</strong>
            <span className="curated-open">
              {t('viewBuild')} <span aria-hidden="true">→</span>
            </span>
          </div>
        </div>
      </a>
      <PreviewToggle mode={mode} onChange={setMode} t={t} />
    </div>
  );
}

const COMPARE_SLOTS = 3;

// Always the same few columns, each with its own picker, so the table stays readable
// however many builds there are.
function CompareTable({ builds, money, t }) {
  const [ids, setIds] = useState(() => builds.slice(0, COMPARE_SLOTS).map((build) => build.id));
  const shown = ids.map((id) => builds.find((build) => build.id === id)).filter(Boolean);

  // Choosing a build that is already in another column swaps the two.
  const choose = (slot, id) =>
    setIds((current) => {
      const next = [...current];
      const other = next.indexOf(id);
      if (other >= 0) next[other] = current[slot];
      next[slot] = id;
      return next;
    });

  const rows = [
    [t('priceLabel'), (build) => <strong>{money(build.total)}</strong>],
    [t('cpuShort'), (build) => build.byCategory.cpu?.name],
    [t('gpuShort'), (build) => build.byCategory.gpu?.name],
    [t('ramShort'), (build) => build.byCategory.ram?.specs],
    [t('storageShort'), (build) => build.byCategory.storage?.name],
    [t('coolingShort'), (build) => build.byCategory.cooler?.name],
    [t('psuShort'), (build) => build.byCategory.psu?.name],
    [
      t('buildFpsLong'),
      (build) => (build.fps ? `${fpsLabel(build, t)} FPS · ${build.fps.resolution}` : '—'),
    ],
    [t('buildPowerLong'), (build) => `${build.power.draw} W / ${build.power.recommended} W`],
  ];
  return (
    <div className="compare-scroll">
      <table className="compare-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">{t('compareFeature')}</span>
            </th>
            {shown.map((build, slot) => (
              <th key={slot} scope="col" style={{ '--accent': build.accent }}>
                <span className="compare-pick">
                  <i aria-hidden="true" />
                  <select
                    value={build.id}
                    aria-label={t('compareSlot', { number: slot + 1 })}
                    onChange={(event) => choose(slot, event.target.value)}
                  >
                    {builds.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.name}
                      </option>
                    ))}
                  </select>
                </span>
                <a href={build.href}>
                  {build.tier} · {t('viewBuild')} →
                </a>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, render]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              {shown.map((build) => (
                <td key={build.id}>{render(build)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function BuildsPage() {
  const { preferences, updatePreference } = usePreferences();
  const { language, currency } = preferences;
  const t = useMemo(() => createTranslator(language), [language]);
  const builds = useMemo(() => getCuratedBuilds(language), [language]);
  const money = (amount) => formatMoney(amount, currency, language);
  const cheapest = Math.min(...builds.map((build) => build.total));

  useEffect(() => {
    document.title = t('buildsPageTitle');
  }, [t]);

  return (
    <main className="landing-page builds-page">
      <SiteHeader
        t={t}
        preferences={preferences}
        updatePreference={updatePreference}
        active="builds"
        showCurrency
      />

      <section className="builds-hero">
        <div>
          <p className="landing-eyebrow">
            <span /> {t('curatedBuilds')}
          </p>
          <h1>{t('buildsPageHeadline')}</h1>
          <p className="landing-lede">{t('buildsPageLede')}</p>
        </div>
        <dl className="builds-hero-stats">
          <div>
            <dt>{t('buildsStatCount')}</dt>
            <dd>{builds.length}</dd>
          </div>
          <div>
            <dt>{t('buildsStatChecked')}</dt>
            <dd>100%</dd>
          </div>
          <div>
            <dt>{t('buildsStatFrom')}</dt>
            <dd>{money(cheapest)}</dd>
          </div>
        </dl>
      </section>

      <section className="curated-grid" aria-label={t('curatedBuilds')}>
        {builds.map((build, index) => (
          <BuildCard key={build.id} build={build} index={index} money={money} t={t} />
        ))}
      </section>

      <section className="builds-compare">
        <div className="builds-section-head">
          <p className="landing-eyebrow">
            <span /> {t('compareEyebrow')}
          </p>
          <h2>{t('compareTitle')}</h2>
        </div>
        <CompareTable builds={builds} money={money} t={t} />
        <p className="builds-note">{t('buildsPriceNote')}</p>
      </section>

      <section className="builds-cta">
        <div>
          <h2>{t('buildsCtaTitle')}</h2>
          <p>{t('buildsCtaText')}</p>
        </div>
        <a className="landing-cta" href="/builder">
          {t('startFromScratch')} <span aria-hidden="true">↗</span>
        </a>
      </section>

      <footer className="builds-footer">
        <BuildCredits builds={builds} t={t} />
      </footer>
    </main>
  );
}
