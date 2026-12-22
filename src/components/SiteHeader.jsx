import React, { useEffect, useRef, useState } from 'react';
import { CURRENCIES } from '../constants.js';
import { useSavedBuilds } from '../hooks/useSavedBuilds.js';
import './site-header.css';

const LINKS = [
  ['builder', '/builder', 'navBuilder'],
  ['builds', '/builds', 'navBuilds'],
  ['my-builds', '/my-builds', 'navMyBuilds'],
  ['components', '/components', 'navComponents'],
  ['peripherals', '/peripherals', 'navPeripherals'],
  ['guides', '/guides', 'navGuides'],
];

function NavLinks({ t, active }) {
  const saved = useSavedBuilds().length;
  return LINKS.map(([name, href, key]) => (
    <a key={name} href={href} aria-current={active === name ? 'page' : undefined}>
      {t(key)}
      {name === 'my-builds' && saved > 0 && <span className="nav-count">{saved}</span>}
    </a>
  ));
}

function Preferences({ t, preferences, updatePreference, showCurrency }) {
  const { language, theme, currency } = preferences;
  return (
    <div className="landing-preferences" role="group" aria-label={t('preferences')}>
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
        title={t('language')}
        onClick={() => updatePreference('language', language === 'en' ? 'sl' : 'en')}
      >
        {language.toUpperCase()}
      </button>
      {showCurrency && (
        <button
          type="button"
          className="preference-toggle"
          aria-label={`${t('currency')}: ${currency}`}
          title={t('currency')}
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

// One header for the whole site. The links are in a row where they fit and behind a menu button
// on narrower screens; on phones the preferences move into the menu too (site-header.css).
export default function SiteHeader({
  t,
  preferences,
  updatePreference,
  active,
  showCurrency = false,
}) {
  const [open, setOpen] = useState(false);
  const headerRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onOutside = (event) => {
      if (!headerRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('focusin', onOutside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('focusin', onOutside);
    };
  }, [open]);

  const controls = (
    <Preferences
      t={t}
      preferences={preferences}
      updatePreference={updatePreference}
      showCurrency={showCurrency}
    />
  );

  return (
    <header ref={headerRef} className={`top landing-header site-header ${open ? 'is-open' : ''}`}>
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
        <NavLinks t={t} active={active} />
      </nav>
      <div className="landing-actions">
        {controls}
        <button
          ref={buttonRef}
          type="button"
          className="menu-button"
          aria-expanded={open}
          aria-controls="site-menu"
          aria-label={t(open ? 'closeMenu' : 'openMenu')}
          onClick={() => setOpen(!open)}
        >
          <span aria-hidden="true" />
        </button>
      </div>
      <div id="site-menu" className="site-menu" hidden={!open}>
        <nav aria-label={t('mainNavigation')}>
          <NavLinks t={t} active={active} />
        </nav>
        {controls}
      </div>
    </header>
  );
}
