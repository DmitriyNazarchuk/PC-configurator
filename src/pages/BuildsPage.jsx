import React, { useMemo, useState } from 'react';
import Page from '../components/Page.jsx';
import { usePage } from '../hooks/usePage.js';
import BuildModel, { PreviewToggle } from '../components/BuildModel.jsx';
import PartIcon from '../components/PartIcon.jsx';
import { getCuratedBuilds } from '../curatedBuilds.js';
import { fpsLabel } from '../fpsEstimates.js';
import { useCardPreview } from '../hooks/usePreview.js';
import '../styles/builds.css';

const SPEC_ROWS = [
  ['cpu', 'cpuShort'],
  ['gpu', 'gpuShort'],
  ['ram', 'ramShort'],
  ['storage', 'storageShort'],
];

function BuildCard({ build, money, t }) {
  const preview = useCardPreview(build.id);
  return (
    <div className="preview-card-wrap" style={{ '--glow': build.accent }}>
      <a className="curated-card" href={build.href}>
        <div className="curated-stage">
          <BuildModel
            build={build}
            preview={preview}
            t={t}
            label={t('buildModelLabel', { name: build.name })}
          />
          <span className="curated-tier">{build.tier}</span>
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
                {fpsLabel(build.fps)} <i>FPS</i>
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
            <span className="curated-open">{t('viewBuild')}</span>
          </div>
        </div>
      </a>
      <PreviewToggle mode={preview.shown} onChange={preview.choose} t={t} />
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
      (build) => (build.fps ? `${fpsLabel(build.fps)} FPS · ${build.fps.resolution}` : '—'),
    ],
    [t('buildPowerLong'), (build) => `${build.power.draw} W / ${build.power.recommended} W`],
  ];
  return (
    <div className="compare-scroll">
      <table className="compare-table">
        <thead>
          <tr>
            <th scope="col">
              <span className="visually-hidden">{t('compareFeature')}</span>
            </th>
            {shown.map((build, slot) => (
              <th key={slot} scope="col">
                <span className="compare-pick">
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
                <a href={build.href}>{t('viewBuild')}</a>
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
  const page = usePage();
  const { t, language, money } = page;
  const builds = useMemo(() => getCuratedBuilds(language), [language]);

  return (
    <Page page={page} title={t('buildsPageTitle')} active="builds" showCurrency>
      <section className="page-hero">
        <h1>{t('buildsPageHeadline')}</h1>
        <p className="lede">{t('buildsPageLede')}</p>
      </section>

      <section className="curated-grid" aria-label={t('curatedBuilds')}>
        {builds.map((build) => (
          <BuildCard key={build.id} build={build} money={money} t={t} />
        ))}
      </section>

      <section className="builds-compare">
        <div className="section-head">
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
        <a className="btn primary large" href="/builder">
          {t('startFromScratch')}
        </a>
      </section>
    </Page>
  );
}
