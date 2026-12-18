import React, { useEffect, useMemo, useState } from 'react';
import { BuildCredits, fpsLabel } from './BuildsPage.jsx';
import BuildModel, { PreviewToggle } from './components/BuildModel.jsx';
import PartIcon from './components/PartIcon.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import { getCuratedBuild, getCuratedBuilds } from './curatedBuilds.js';
import { SETUP_FEE_GBP, formatMoney } from './constants.js';
import { usePreferences } from './hooks/usePreferences.js';
import { createTranslator } from './i18n.js';
import './landing.css';
import './builds.css';

function buildIdFromPath() {
  const match = window.location.pathname.match(/^\/build\/([^/]+)\/?$/);
  return match ? decodeURIComponent(match[1]) : '';
}

function NotFound({ t }) {
  return (
    <section className="build-missing">
      <p className="landing-eyebrow">
        <span /> 404
      </p>
      <h1>{t('buildNotFoundTitle')}</h1>
      <p>{t('buildNotFoundText')}</p>
      <a className="landing-cta" href="/builds">
        {t('browseBuilds')} <span aria-hidden="true">→</span>
      </a>
    </section>
  );
}

export default function BuildDetailPage() {
  const { preferences, updatePreference } = usePreferences();
  const { language, currency } = preferences;
  const t = useMemo(() => createTranslator(language), [language]);
  const id = buildIdFromPath();
  const build = useMemo(() => getCuratedBuild(id, language), [id, language]);
  const others = useMemo(
    () => getCuratedBuilds(language).filter((item) => item.id !== id),
    [id, language],
  );
  const [copied, setCopied] = useState(false);
  const [previewMode, setPreviewMode] = useState('3d');
  const money = (amount) => formatMoney(amount, currency, language);
  const categoryLabel = (category) => t(`category${category[0].toUpperCase()}${category.slice(1)}`);

  useEffect(() => {
    document.title = build ? `${build.name} — BuildLab` : t('buildNotFoundTitle');
  }, [build, t]);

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
    <main className="landing-page builds-page build-detail-page">
      <SiteHeader
        t={t}
        preferences={preferences}
        updatePreference={updatePreference}
        active="builds"
        showCurrency
      />

      {!build ? (
        <NotFound t={t} />
      ) : (
        <>
          <nav className="build-breadcrumb" aria-label={t('breadcrumb')}>
            <a href="/builds">{t('navBuilds')}</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{build.name}</span>
          </nav>

          <section className="detail-hero" style={{ '--accent': build.accent }}>
            <BuildModel
              build={build}
              mode={previewMode}
              interactive
              t={t}
              className="detail-stage"
              label={t('buildModelLabel', { name: build.name })}
            >
              {({ resetView, ready }) => (
                <>
                  <PreviewToggle mode={previewMode} onChange={setPreviewMode} t={t} />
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
                <i aria-hidden="true" /> {build.tier}
              </p>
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
                    {fpsLabel(build, t)} <i>FPS</i>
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
                <a className="landing-cta" href={build.builderHref}>
                  {t('customizeInBuilder')} <span aria-hidden="true">↗</span>
                </a>
                <button type="button" className="detail-secondary" onClick={copyLink}>
                  {copied ? `✓ ${t('linkCopied')}` : t('copyLink')}
                </button>
              </div>
              <p className="detail-hint">{t('customizeHint')}</p>
            </div>
          </section>

          <section className="detail-parts">
            <div className="builds-section-head">
              <p className="landing-eyebrow">
                <span /> {t('partsEyebrow', { count: build.products.length })}
              </p>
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
            <div className="builds-section-head">
              <p className="landing-eyebrow">
                <span /> {t('highlightsEyebrow')}
              </p>
              <h2>{t('highlightsTitle')}</h2>
            </div>
            <div className="highlight-grid">
              {build.highlights.map(([title, text], index) => (
                <article key={title}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="detail-others">
            <div className="builds-section-head">
              <p className="landing-eyebrow">
                <span /> {t('otherBuildsEyebrow')}
              </p>
              <h2>{t('otherBuildsTitle')}</h2>
            </div>
            <div className="others-grid">
              {others.map((item) => (
                <a
                  key={item.id}
                  className="other-card"
                  href={item.href}
                  style={{ '--accent': item.accent }}
                >
                  <span className="other-tier">{item.tier}</span>
                  <strong>{item.name}</strong>
                  <span className="other-tagline">{item.tagline}</span>
                  <span className="other-foot">
                    <b>{money(item.total)}</b>
                    <span>
                      {t('viewBuild')} <span aria-hidden="true">→</span>
                    </span>
                  </span>
                </a>
              ))}
              <a className="other-card other-all" href="/builds">
                <span className="other-tier">{t('curatedBuilds')}</span>
                <strong>{t('browseBuilds')}</strong>
                <span className="other-tagline">{t('compareTitle')}</span>
                <span className="other-foot">
                  <span>
                    {t('viewAll')} <span aria-hidden="true">→</span>
                  </span>
                </span>
              </a>
            </div>
          </section>

          <footer className="builds-footer">
            <BuildCredits builds={[build]} t={t} />
          </footer>
        </>
      )}
    </main>
  );
}
