import React from 'react';
import { CURRENCIES } from '../constants.js';
import MyBuildsLink from './MyBuildsLink.jsx';

function Preferences({ t, preferences, updatePreference, showCurrency }) {
  const { language, theme, currency } = preferences;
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
      {showCurrency && (
        <button
          type="button"
          className="preference-toggle"
          aria-label={`${t('currency')}: ${currency}`}
          onClick={() =>
            updatePreference(
              'currency',
              CURRENCIES[(CURRENCIES.indexOf(currency) + 1) % CURRENCIES.length],
            )
          }
        >
          {currency}
        </button>
      )}
    </div>
  );
}

export default function SiteHeader({
  t,
  preferences,
  updatePreference,
  active,
  showCurrency = false,
}) {
  const link = (href, key, name) => (
    <a href={href} aria-current={active === name ? 'page' : undefined}>
      {t(key)}
    </a>
  );
  return (
    <header className="top landing-header">
      <a className="brand landing-brand" href="/" aria-label={t('homeLabel')}>
        <span className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" />
            <path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21" />
          </svg>
        </span>
        <span className="brand-word">
          build<span>lab</span>
        </span>
      </a>
      <nav className="landing-nav" aria-label={t('mainNavigation')}>
        {link('/builder', 'navBuilder', 'builder')}
        {link('/builds', 'navBuilds', 'builds')}
        <MyBuildsLink t={t} active={active === 'my-builds'} />
        {link('/components', 'navComponents', 'components')}
        {link('/peripherals', 'navPeripherals', 'peripherals')}
      </nav>
      <div className="landing-actions">
        <Preferences
          t={t}
          preferences={preferences}
          updatePreference={updatePreference}
          showCurrency={showCurrency}
        />
      </div>
    </header>
  );
}
