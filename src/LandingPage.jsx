import React, { useEffect, useMemo } from 'react';
import AlphaVideo from './components/AlphaVideo.jsx';
import BuildModel from './components/BuildModel.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import { getCuratedBuilds } from './curatedBuilds.js';
import { usePreferences } from './hooks/usePreferences.js';
import { createTranslator } from './i18n.js';
import './landing.css';
import './builds.css';

const LANDING_BUILDS = ['starter-1080p', 'midnight-1440p', 'hydro-flagship'];

function LandingBuildCard({ build, index, t }) {
  return (
    <a
      className="build-card-photo build-card-model"
      href={build.href}
      style={{ '--accent': build.accent }}
    >
      <BuildModel
        build={build}
        mode="photo"
        t={t}
        label={t('buildModelLabel', { name: build.name })}
      />
      <span className="build-card-copy">
        <small>
          {String(index + 1).padStart(2, '0')} / {build.tier}
        </small>
        <strong>{build.name}</strong>
        <i>{build.tagline}</i>
      </span>
    </a>
  );
}

function HeroVideo({ t }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Safari and every iOS browser drop the alpha channel of WebM, so they get AlphaVideo.
  const isApple = navigator.vendor === 'Apple Computer, Inc.';

  return (
    <div className="exploded-pc" aria-label={t('pcAnimationAlt')} role="img">
      <div className="pc-glow" />
      {isApple && reduceMotion ? (
        <img className="hero-build-video" src="/media/pc-assembly-still.webp" alt="" />
      ) : isApple ? (
        <AlphaVideo
          className="hero-build-video"
          src="/media/pc-assembly-alpha.mp4"
          poster="/media/pc-assembly-still.webp"
        />
      ) : (
        <video
          className="hero-build-video"
          autoPlay={!reduceMotion}
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={t('pcAnimationAlt')}
        >
          <source src="/media/pc-assembly.webm" type="video/webm" />
        </video>
      )}
    </div>
  );
}

export default function LandingPage() {
  const { preferences, updatePreference } = usePreferences();
  const { language } = preferences;
  const t = useMemo(() => createTranslator(language), [language]);
  // The landing shows three builds across the price range; /builds lists them all.
  const builds = useMemo(
    () => getCuratedBuilds(language).filter((build) => LANDING_BUILDS.includes(build.id)),
    [language],
  );

  useEffect(() => {
    document.title = t('landingTitle');
  }, [t]);

  return (
    <main className="landing-page">
      <SiteHeader
        t={t}
        preferences={preferences}
        updatePreference={updatePreference}
        active="home"
      />

      <section className="landing-hero" id="builder">
        <div className="hero-copy">
          <p className="landing-eyebrow">
            <span /> {t('landingEyebrow')}
          </p>
          <h1>{t('landingHeadline')}</h1>
          <p className="landing-lede">{t('landingLede')}</p>
          <div className="landing-features" id="features">
            <span>
              <i className="feature-dot cyan" />
              {t('landingFeatureCompatibility')}
            </span>
            <span>
              <i className="feature-dot violet" />
              {t('landingFeaturePreview')}
            </span>
            <span>
              <i className="feature-dot lime" />
              {t('landingFeaturePower')}
            </span>
          </div>
          <a className="landing-cta" href="/builder">
            {t('startBuilding')} <span aria-hidden="true">↗</span>
          </a>
          <p className="landing-caption">{t('landingCaption')}</p>
        </div>
        <HeroVideo t={t} />
        <div className="hero-bottomline">
          <span>{t('landingLineLeft')}</span>
          <span>{t('precisionPiece')}</span>
        </div>
      </section>

      <section className="landing-builds" id="builds">
        <div className="builds-intro">
          <p className="landing-eyebrow">
            <span /> {t('buildsEyebrow')}
          </p>
          <h2>{t('buildsTitle')}</h2>
          <p>{t('buildsDescription')}</p>
          <a href="/builds" className="text-link">
            {t('browseBuilds')} <span aria-hidden="true">→</span>
          </a>
          <a href="/builder" className="text-link text-link-muted">
            {t('startFromScratch')} <span aria-hidden="true">→</span>
          </a>
        </div>
        <div className="builds-preview">
          <div className="builds-preview-top">
            <span>{t('curatedBuilds')}</span>
            <a href="/builds">{t('viewAll')} →</a>
          </div>
          <div className="builds-cards">
            {builds.map((build, index) => (
              <LandingBuildCard key={build.id} build={build} index={index} t={t} />
            ))}
          </div>
          <p>{t('landingBuildsNote')}</p>
        </div>
      </section>

      <section className="landing-bottom">
        <span>{t('landingBottomLine')}</span>
        <a href="/builder">
          {t('startBuilding')} <span aria-hidden="true">→</span>
        </a>
      </section>
    </main>
  );
}
