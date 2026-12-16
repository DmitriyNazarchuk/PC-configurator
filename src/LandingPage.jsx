import React, { useEffect, useMemo } from 'react';
import { usePreferences } from './hooks/usePreferences.js';
import { createTranslator } from './i18n.js';
import './landing.css';

function Preferences({ t, language, theme, updatePreference }) {
  return (
    <div className="landing-preferences" aria-label={t('preferences')}>
      <button
        type="button"
        className="theme-icon-button"
        aria-label={t(theme === 'dark' ? 'switchToLight' : 'switchToDark')}
        title={t(theme === 'dark' ? 'switchToLight' : 'switchToDark')}
        onClick={() => updatePreference('theme', theme === 'dark' ? 'light' : 'dark')}
      >
        {theme === 'dark' ? (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="3.5" />
            <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.2 15.1A8.3 8.3 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" />
            <path d="M16 3v4m-2-2h4" />
          </svg>
        )}
      </button>
      <button
        type="button"
        className="preference-toggle"
        aria-label={`${t('language')}: ${language.toUpperCase()}`}
        onClick={() => updatePreference('language', language === 'en' ? 'sl' : 'en')}
      >
        {language.toUpperCase()}
      </button>
    </div>
  );
}

function HeroVideo({ t }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Safari and every iOS browser drop the alpha channel of WebM, so they get animated WebP.
  const isApple = navigator.vendor === 'Apple Computer, Inc.';

  return (
    <div className="exploded-pc" aria-label={t('pcAnimationAlt')} role="img">
      <div className="pc-glow" />
      {isApple ? (
        <img
          className="hero-build-video"
          src={reduceMotion ? '/media/pc-assembly-still.webp' : '/media/pc-assembly.webp'}
          alt=""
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
  const { language, theme } = preferences;
  const t = useMemo(() => createTranslator(language), [language]);

  useEffect(() => {
    document.title = t('landingTitle');
  }, [t]);

  return (
    <main className="landing-page">
      <header className="top landing-header">
        <a className="brand landing-brand" href="/" aria-label={t('homeLabel')}>
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" />
              <path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21" />
            </svg>
          </span>
          <span className="brand-word">build<span>lab</span></span>
        </a>
        <nav className="landing-nav" aria-label={t('mainNavigation')}>
          <a href="/builder">{t('navBuilder')}</a>
        </nav>
        <div className="landing-actions">
          <Preferences
            t={t}
            language={language}
            theme={theme}
            updatePreference={updatePreference}
          />
          <a className="landing-cta small" href="/builder">{t('navStart')}</a>
        </div>
      </header>

      <section className="landing-hero" id="builder">
        <div className="hero-copy">
          <p className="landing-eyebrow"><span /> {t('landingEyebrow')}</p>
          <h1>{t('landingHeadline')}</h1>
          <p className="landing-lede">{t('landingLede')}</p>
          <div className="landing-features" id="features">
            <span><i className="feature-dot cyan" />{t('landingFeatureCompatibility')}</span>
            <span><i className="feature-dot violet" />{t('landingFeaturePreview')}</span>
            <span><i className="feature-dot lime" />{t('landingFeaturePower')}</span>
          </div>
          <a className="landing-cta" href="/builder">
            {t('startBuilding')} <span aria-hidden="true">↗</span>
          </a>
          <p className="landing-caption">{t('landingCaption')}</p>
        </div>
        <HeroVideo t={t} />
        <div className="hero-bottomline">
          <span>{t('landingLineLeft')}</span><span>{t('precisionPiece')}</span>
        </div>
      </section>

      <section className="landing-builds" id="builds">
        <div className="builds-intro">
          <p className="landing-eyebrow"><span /> {t('buildsEyebrow')}</p>
          <h2>{t('buildsTitle')}</h2>
          <p>{t('buildsDescription')}</p>
          <a href="/builder" className="text-link">{t('startFromScratch')} <span aria-hidden="true">→</span></a>
        </div>
        <div className="builds-preview" aria-label={t('buildsComingSoon')}>
          <div className="builds-preview-top">
            <span>{t('curatedBuilds')}</span><span>{t('comingSoonBadge')}</span>
          </div>
          <div className="builds-cards">
            <div className="build-card-photo">
              <img src="/media/build-red.avif" alt={t('buildPhotoGaming')} />
              <span className="build-card-copy"><small>01 / CONCEPT</small><strong>{t('buildPhotoGaming')}</strong><i>{t('buildPhotoGamingDetail')}</i></span>
            </div>
            <div className="build-card-photo">
              <img src="/media/build-green.avif" alt={t('buildPhotoGreen')} />
              <span className="build-card-copy"><small>02 / CONCEPT</small><strong>{t('buildPhotoGreen')}</strong><i>{t('buildPhotoGreenDetail')}</i></span>
            </div>
            <div className="build-card-photo">
              <img src="/media/build-white.avif" alt={t('buildPhotoWhite')} />
              <span className="build-card-copy"><small>03 / CONCEPT</small><strong>{t('buildPhotoWhite')}</strong><i>{t('buildPhotoWhiteDetail')}</i></span>
            </div>
          </div>
          <p>{t('buildsComingSoon')}</p>
        </div>
      </section>

      <section className="landing-bottom">
        <span>{t('landingBottomLine')}</span>
        <a href="/builder">{t('startBuilding')} <span aria-hidden="true">→</span></a>
      </section>
    </main>
  );
}
