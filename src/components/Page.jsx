import React, { useEffect } from 'react';
import { useBackgroundScene } from '../hooks/useBackgroundScene.js';
import SiteFooter from './SiteFooter.jsx';
import SiteHeader from './SiteHeader.jsx';

/** Header, main landmark, footer and tab title. `page` is the result of usePage(). */
export default function Page({
  page,
  title,
  active,
  showCurrency,
  footer = true,
  constellation = true,
  className = '',
  children,
}) {
  const { t, preferences, updatePreference } = page;

  useBackgroundScene(constellation);
  useEffect(() => {
    document.title = title;
  }, [title]);

  return (
    <div className={`page ${className}`}>
      <SiteHeader
        t={t}
        preferences={preferences}
        updatePreference={updatePreference}
        active={active}
        showCurrency={showCurrency}
      />
      <main>{children}</main>
      {footer && <SiteFooter t={t} />}
    </div>
  );
}
