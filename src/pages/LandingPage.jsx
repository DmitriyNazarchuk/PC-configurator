import React, { useMemo } from 'react';
import AlphaVideo from '../components/AlphaVideo.jsx';
import Page from '../components/Page.jsx';
import { getCuratedBuilds } from '../curatedBuilds.js';
import { usePage } from '../hooks/usePage.js';
import '../styles/landing.css';

// Three builds across the price range; /builds lists them all.
const LANDING_BUILDS = ['starter-1080p', 'midnight-1440p', 'hydro-flagship'];
const STILL = '/media/pc-assembly-still.webp';

function HeroVideo({ label }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Safari and every iOS browser drop the alpha channel of WebM, so they get AlphaVideo.
  const isApple = navigator.vendor === 'Apple Computer, Inc.';

  let media;
  if (reduceMotion) media = <img src={STILL} alt="" />;
  else if (isApple) media = <AlphaVideo src="/media/pc-assembly-alpha.mp4" poster={STILL} />;
  else media = <video src="/media/pc-assembly.webm" autoPlay muted loop playsInline />;

  return (
    <div className="hero-media" role="img" aria-label={label}>
      {media}
    </div>
  );
}

function LandingBuildCard({ build, money }) {
  return (
    <a className="landing-build" href={build.href} style={{ '--glow': build.accent }}>
      <img src={build.poster} alt="" width="512" height="512" loading="lazy" decoding="async" />
      <span className="landing-build-copy">
        <small>{build.tier}</small>
        <strong>
          {build.name} <b className="num">{money(build.total)}</b>
        </strong>
        <span>{build.tagline}</span>
      </span>
    </a>
  );
}

const Arrow = ({ children = '→' }) => <span aria-hidden="true">{children}</span>;

export default function LandingPage() {
  const page = usePage();
  const { t, language, money } = page;
  const builds = useMemo(
    () => getCuratedBuilds(language).filter((build) => LANDING_BUILDS.includes(build.id)),
    [language],
  );

  return (
    <Page page={page} title={t('landingTitle')} active="home" className="landing" showCurrency>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">{t('landingEyebrow')}</p>
          <h1>{t('landingHeadline')}</h1>
          <p className="hero-lede">{t('landingLede')}</p>
          <ul className="hero-features">
            <li>{t('landingFeatureCompatibility')}</li>
            <li>{t('landingFeaturePreview')}</li>
            <li>{t('landingFeaturePower')}</li>
          </ul>
          <a className="btn primary large" href="/builder">
            {t('startBuilding')} <Arrow>↗</Arrow>
          </a>
          <p className="hero-caption">{t('landingCaption')}</p>
        </div>
        <HeroVideo label={t('pcAnimationAlt')} />
        <p className="hero-line">
          <span>{t('landingLineLeft')}</span>
          <span>{t('landingLineRight')}</span>
        </p>
      </section>

      <section className="landing-builds">
        <div className="landing-intro">
          <h2>{t('buildsTitle')}</h2>
          <p className="landing-builds-text">{t('buildsDescription')}</p>
          <a className="landing-link" href="/builds">
            {t('browseBuilds')} <Arrow />
          </a>
          <a className="landing-link is-small" href="/builder">
            {t('startFromScratch')} <Arrow />
          </a>
          <p className="landing-first">
            {t('landingBottomLine')}
            <a href="/guides/first-build">
              {t('landingGuideLink')} <Arrow />
            </a>
          </p>
        </div>
        <div className="landing-panel">
          <div className="landing-panel-head">
            <h3>{t('curatedBuilds')}</h3>
            <a href="/builds">
              {t('viewAll')} <Arrow />
            </a>
          </div>
          <div className="landing-builds-grid">
            {builds.map((build) => (
              <LandingBuildCard key={build.id} build={build} money={money} />
            ))}
          </div>
          <p>{t('landingBuildsNote')}</p>
        </div>
      </section>
    </Page>
  );
}
