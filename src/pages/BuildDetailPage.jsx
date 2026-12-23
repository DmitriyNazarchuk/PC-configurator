import React, { useMemo, useState } from 'react';
import Page from '../components/Page.jsx';
import { usePage } from '../hooks/usePage.js';
import BuildModel, { PreviewToggle } from '../components/BuildModel.jsx';
import PartIcon from '../components/PartIcon.jsx';
import { getCuratedBuild, getCuratedBuilds } from '../curatedBuilds.js';
import { SETUP_FEE_GBP } from '../constants.js';
import { fpsLabel } from '../fpsEstimates.js';
import { usePagePreview } from '../hooks/usePreview.js';
import '../styles/builds.css';

function buildIdFromPath() {
  const match = window.location.pathname.match(/^\/build\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : '';
}

function NotFound({ t }) {
  return (
    <section className="message-page">
      <h1>{t('buildNotFoundTitle')}</h1>
      <p>{t('buildNotFoundText')}</p>
      <a className="btn primary" href="/builds">
        {t('browseBuilds')}
      </a>
    </section>
  );
}

export default function BuildDetailPage() {
  const page = usePage();
  const { t, language, money } = page;
  const id = buildIdFromPath();
  const build = useMemo(() => getCuratedBuild(id, language), [id, language]);
  const others = useMemo(
    () => getCuratedBuilds(language).filter((item) => item.id !== id),
    [id, language],
  );
  const [copied, setCopied] = useState(false);
  const preview = usePagePreview(id);
  const categoryLabel = (category) => t(`category${category[0].toUpperCase()}${category.slice(1)}`);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt(t('copyLinkPrompt'), window.location.href);
    }
  };

  return (
    <Page
      page={page}
      title={build ? `${build.name} — BuildLab` : t('buildNotFoundTitle')}
      active="builds"
      showCurrency
    >
      {!build ? (
        <NotFound t={t} />
      ) : (
        <>
          <nav className="breadcrumb" aria-label={t('breadcrumb')}>
            <a href="/builds">{t('navBuilds')}</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{build.name}</span>
          </nav>

          <section className="detail-hero">
            <BuildModel
              build={build}
              preview={preview}
              interactive
              t={t}
              className="detail-stage"
              label={t('buildModelLabel', { name: build.name })}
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
              <p className="detail-tier">{build.tier}</p>
              <h1>{build.name}</h1>
              <p className="detail-description">{build.description}</p>
              <ul className="detail-tags" aria-label={t('bestFor')}>
                {build.bestFor.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>

              <div className="detail-price">
                <small>{t('buildTotalLabel')}</small>
                <strong>{money(build.totalWithSetup)}</strong>
                <span>
                  {t('buildPriceBreakdown', {
                    parts: money(build.total),
                    setup: money(SETUP_FEE_GBP),
                  })}
                </span>
              </div>

              <dl className="detail-metrics">
                <div>
                  <dt>{t('buildFpsLong')}</dt>
                  <dd>
                    {fpsLabel(build.fps)} <i>FPS</i>
                  </dd>
                  {build.fps && (
                    <small>
                      Cyberpunk 2077 · {build.fps.resolution} {build.fps.preset}
                    </small>
                  )}
                </div>
                <div>
                  <dt>{t('buildPowerShort')}</dt>
                  <dd>
                    {build.power.draw} <i>W</i>
                  </dd>
                  <small>{t('recommendedPsuShort', { watts: build.power.recommended })}</small>
                </div>
                <div className={build.compatibility.compatible ? 'is-ok' : 'is-warn'}>
                  <dt>{t('compatibilityLabel')}</dt>
                  <dd>{build.compatibility.compatible ? '✓' : '!'}</dd>
                  <small>
                    {build.compatibility.compatible ? t('allPartsFit') : t('partsNeedCheck')}
                  </small>
                </div>
              </dl>

              <div className="detail-actions">
                <a className="btn primary large" href={build.builderHref}>
                  {t('customizeInBuilder')}
                </a>
                <button type="button" className="btn large" onClick={copyLink}>
                  {t(copied ? 'linkCopied' : 'copyLink')}
                </button>
              </div>
              <p className="detail-hint">{t('customizeHint')}</p>
            </div>
          </section>

          <section className="detail-parts">
            <div className="section-head">
              <h2>{t('partsTitle')}</h2>
            </div>
            <ol className="parts-list">
              {build.products.map((product) => (
                <li key={product.id}>
                  <span className="parts-icon">
                    <PartIcon name={product.category} />
                  </span>
                  <span className="parts-copy">
                    <small>{categoryLabel(product.category)}</small>
                    <strong>{product.name}</strong>
                    <span>{product.specs}</span>
                  </span>
                  <span className="parts-price">{money(product.price)}</span>
                </li>
              ))}
              <li className="parts-total">
                <span>{t('componentsTotal')}</span>
                <strong>{money(build.total)}</strong>
              </li>
            </ol>
          </section>

          <section className="detail-highlights">
            <div className="section-head">
              <h2>{t('highlightsTitle')}</h2>
            </div>
            <div className="highlight-grid">
              {build.highlights.map(([title, text]) => (
                <article key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="detail-others">
            <div className="section-head">
              <h2>{t('otherBuildsTitle')}</h2>
            </div>
            <div className="others-grid">
              {others.map((item) => (
                <a key={item.id} className="other-card" href={item.href}>
                  <span className="other-tier">{item.tier}</span>
                  <strong>{item.name}</strong>
                  <span className="other-tagline">{item.tagline}</span>
                  <span className="other-foot">
                    <b>{money(item.total)}</b>
                    <span>{t('viewBuild')}</span>
                  </span>
                </a>
              ))}
            </div>
          </section>
        </>
      )}
    </Page>
  );
}
