import React, { useEffect, useMemo } from 'react';
import GuideCard from './components/GuideCard.jsx';
import HardwareNews from './components/HardwareNews.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import { GUIDES } from './guides/index.js';
import { usePreferences } from './hooks/usePreferences.js';
import { createTranslator } from './i18n.js';
import './landing.css';
import './builds.css';
import './guides.css';

const starters = GUIDES.filter((guide) => guide.type === 'start');
const parts = GUIDES.filter((guide) => guide.type !== 'start');

export default function GuidesPage() {
  const { preferences, updatePreference } = usePreferences();
  const { language } = preferences;
  const t = useMemo(() => createTranslator(language), [language]);

  useEffect(() => {
    document.title = t('guidesPageTitle');
  }, [t]);

  return (
    <main className="landing-page builds-page">
      <SiteHeader
        t={t}
        preferences={preferences}
        updatePreference={updatePreference}
        active="guides"
      />

      <section className="saved-hero">
        <p className="landing-eyebrow">
          <span /> {t('navGuides')}
        </p>
        <h1>{t('guidesHeadline')}</h1>
        <p className="landing-lede">{t('guidesLede')}</p>
      </section>

      <section className="guides-group">
        <h2>{t('guidesStart')}</h2>
        <ul className="guides-grid is-wide">
          {starters.map((guide) => (
            <GuideCard key={guide.slug} guide={guide} t={t} language={language} eager />
          ))}
        </ul>
      </section>

      <section className="guides-group">
        <h2>{t('guidesParts')}</h2>
        <ul className="guides-grid">
          {parts.map((guide) => (
            <GuideCard key={guide.slug} guide={guide} t={t} language={language} />
          ))}
        </ul>
      </section>

      <HardwareNews t={t} language={language} limit={8} />
    </main>
  );
}
