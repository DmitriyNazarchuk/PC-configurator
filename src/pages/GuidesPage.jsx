import React from 'react';
import Page from '../components/Page.jsx';
import { usePage } from '../hooks/usePage.js';
import GuideCard from '../components/GuideCard.jsx';
import HardwareNews from '../components/HardwareNews.jsx';
import { GUIDES } from '../guides/index.js';
import '../styles/guides.css';

const starters = GUIDES.filter((guide) => guide.type === 'start');
const parts = GUIDES.filter((guide) => guide.type !== 'start');

export default function GuidesPage() {
  const page = usePage();
  const { t, language } = page;

  return (
    <Page page={page} title={t('guidesPageTitle')} active="guides">
      <section className="page-hero">
        <h1>{t('guidesHeadline')}</h1>
        <p className="lede">{t('guidesLede')}</p>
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
    </Page>
  );
}
