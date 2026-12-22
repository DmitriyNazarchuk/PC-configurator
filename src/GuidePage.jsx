import React, { useEffect, useMemo, useState } from 'react';
import GuideCard from './components/GuideCard.jsx';
import HardwareNews from './components/HardwareNews.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import { formatDate, getGuide, guideTypeLabel, loadGuideText } from './guides/index.js';
import { usePreferences } from './hooks/usePreferences.js';
import { createTranslator } from './i18n.js';
import './landing.css';
import './builds.css';
import './guides.css';

function Block({ block, label }) {
  if (typeof block === 'string') return <p>{block}</p>;
  if (block.note) return <p className="guide-note">{block.note}</p>;
  if (block.list) {
    return (
      <ul>
        {block.list.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  const { head, rows } = block.table;
  return (
    // A wide table scrolls inside its own box, so the box must be reachable from the keyboard.
    <div className="guide-table" role="region" aria-label={label} tabIndex={0}>
      <table>
        <thead>
          <tr>
            {head.map((cell, index) => (
              <th key={index} scope="col">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells]) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {cells.map((cell, index) => (
                <td key={index}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function GuidePage() {
  const { preferences, updatePreference } = usePreferences();
  const { language } = preferences;
  const t = useMemo(() => createTranslator(language), [language]);
  const slug = window.location.pathname.split('/')[2] || '';
  const guide = getGuide(slug);
  const [text, setText] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    document.title = guide ? `${guide.title[language]} — BuildLab` : t('guidesPageTitle');
  }, [guide, language, t]);

  // The previous text stays on screen while the other language loads.
  useEffect(() => {
    if (!guide) return undefined;
    let active = true;
    loadGuideText(slug, language)
      .then((loaded) => active && setText(loaded))
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [guide, slug, language]);

  // The browser looked for the #section before the text was there.
  const loaded = Boolean(text);
  useEffect(() => {
    if (loaded) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [loaded]);

  const header = (
    <SiteHeader
      t={t}
      preferences={preferences}
      updatePreference={updatePreference}
      active="guides"
    />
  );

  if (!guide) {
    return (
      <main className="landing-page builds-page">
        {header}
        <section className="builds-cta">
          <div>
            <h2>{t('guideNotFound')}</h2>
          </div>
          <a className="landing-cta" href="/guides">
            {t('navGuides')} <span aria-hidden="true">→</span>
          </a>
        </section>
      </main>
    );
  }

  const starter = guide.type === 'start';

  return (
    <main className="landing-page builds-page">
      {header}
      <nav className="build-breadcrumb" aria-label={t('breadcrumb')}>
        <a href="/guides">{t('navGuides')}</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{guide.title[language]}</span>
      </nav>

      <section className="guide-hero">
        <div>
          <p className="landing-eyebrow">
            <span /> {guideTypeLabel(guide, t)}
          </p>
          <h1>{guide.title[language]}</h1>
          <p className="landing-lede">{guide.summary[language]}</p>
          <small>
            {t('guideUpdated')}{' '}
            <time dateTime={guide.updated}>{formatDate(guide.updated, language)}</time>
          </small>
        </div>
        <img src={guide.image} alt="" width="512" height="512" />
      </section>

      {text ? (
        <div className="guide-layout">
          <nav className="guide-contents" aria-label={t('guideContents')}>
            <strong>{t('guideContents')}</strong>
            <ol>
              {text.sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>{section.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="guide-text">
            <section className="guide-short">
              <h2>{t('guideShort')}</h2>
              <ul>
                {text.short.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>

            {text.sections.map((section) => (
              <section key={section.id} id={section.id}>
                <h2>{section.title}</h2>
                {section.body.map((block, index) => (
                  <Block key={index} block={block} label={section.title} />
                ))}
              </section>
            ))}

            <div className="guide-actions">
              <a
                className="landing-cta"
                href={starter ? '/builds' : `/components?type=${guide.type}`}
              >
                {starter
                  ? t('guideOpenBuilds')
                  : t('guideOpenCatalog', { type: guideTypeLabel(guide, t) })}{' '}
                <span aria-hidden="true">→</span>
              </a>
              <a className="detail-secondary" href="/builder">
                {t('guideOpenBuilder')}
              </a>
            </div>

            {guide.sources && (
              <section className="guide-sources">
                <h2>{t('guideSources')}</h2>
                <ul>
                  {guide.sources.map(([name, url]) => (
                    <li key={url}>
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        {name}
                        <span className="sr-only"> ({t('opensNewTab')})</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </article>
        </div>
      ) : (
        <p className="guide-loading" role="status">
          {t(failed ? 'guideLoadFailed' : 'guideLoading')}
        </p>
      )}

      {!starter && <HardwareNews t={t} language={language} topic={guide.type} limit={4} />}

      <section className="guides-group">
        <h2>{t('guideRelated')}</h2>
        <ul className="guides-grid is-related">
          {guide.related.map((related) => (
            <GuideCard key={related} guide={getGuide(related)} t={t} language={language} />
          ))}
        </ul>
      </section>
    </main>
  );
}
