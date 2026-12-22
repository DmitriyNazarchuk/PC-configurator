import React, { useEffect, useMemo, useRef, useState } from 'react';
import { catalog } from '../lib/catalog.js';
import PartIcon from './components/PartIcon.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import { COMPONENT_CATEGORIES, formatMoney } from './constants.js';
import { usePreferences } from './hooks/usePreferences.js';
import { useProductThumbnails } from './hooks/useProductThumbnails.js';
import { createTranslator } from './i18n.js';
import './landing.css';
import './builds.css';

const categoryKey = (category) => `category${category[0].toUpperCase()}${category.slice(1)}`;

function typeFromUrl() {
  const type = new URLSearchParams(window.location.search).get('type');
  return COMPONENT_CATEGORIES.includes(type) ? type : COMPONENT_CATEGORIES[0];
}

export default function ComponentsPage() {
  const { preferences, updatePreference } = usePreferences();
  const { language, currency } = preferences;
  const t = useMemo(() => createTranslator(language), [language]);
  const [type, setType] = useState(typeFromUrl);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('featured');
  const tabsRef = useRef(null);
  const money = (amount) => formatMoney(amount, currency, language);

  useEffect(() => {
    document.title = t('componentsPageTitle');
  }, [t]);

  // On phones the tabs scroll sideways, so bring the chosen one into view.
  useEffect(() => {
    const row = tabsRef.current;
    const tab = row?.querySelector('[aria-pressed="true"]');
    if (tab) row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
  }, [type]);

  // A search looks through the whole catalog; otherwise one type is shown at a time.
  const search = query.trim().toLowerCase();
  const products = useMemo(() => {
    const found = catalog.items.filter((product) =>
      search
        ? `${product.name} ${product.brand} ${product.specs}`.toLowerCase().includes(search)
        : product.category === type,
    );
    if (sort === 'price-asc') found.sort((left, right) => left.price - right.price);
    if (sort === 'price-desc') found.sort((left, right) => right.price - left.price);
    return found;
  }, [type, search, sort]);
  const thumbnails = useProductThumbnails(products, { size: 384 });

  const chooseType = (next) => {
    setType(next);
    setQuery('');
    window.history.replaceState(null, '', `?type=${next}`);
  };

  return (
    <main className="landing-page builds-page">
      <SiteHeader
        t={t}
        preferences={preferences}
        updatePreference={updatePreference}
        active="components"
        showCurrency
      />

      <section className="saved-hero">
        <p className="landing-eyebrow">
          <span /> {t('navComponents')}
        </p>
        <h1>{t('componentsHeadline')}</h1>
        <p className="landing-lede">{t('componentsLede', { count: catalog.items.length })}</p>
      </section>

      <div className="parts-toolbar">
        <div ref={tabsRef} className="parts-tabs" role="group" aria-label={t('navComponents')}>
          {COMPONENT_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              aria-pressed={!search && type === category}
              onClick={() => chooseType(category)}
            >
              <PartIcon name={category} />
              {t(categoryKey(category))}
            </button>
          ))}
        </div>
        <div className="parts-filters">
          <input
            type="search"
            value={query}
            aria-label={t('searchComponents')}
            placeholder={t('searchPlaceholder')}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            value={sort}
            aria-label={t('sortComponents')}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="featured">{t('sortFeatured')}</option>
            <option value="price-asc">{t('priceLow')}</option>
            <option value="price-desc">{t('priceHigh')}</option>
          </select>
        </div>
      </div>

      {products.length ? (
        <ul className="parts-grid">
          {products.map((product) => (
            <li key={product.id} className="part-card">
              <div className="part-art">
                {thumbnails[product.id] ? (
                  <img src={thumbnails[product.id]} alt="" decoding="async" />
                ) : (
                  <PartIcon name={product.category} />
                )}
              </div>
              <small>{t(categoryKey(product.category))}</small>
              <h2>{product.name}</h2>
              <p>{product.specs}</p>
              <strong>{money(product.price)}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p className="parts-empty" role="status">
          {t('noMatchingParts')}
        </p>
      )}
    </main>
  );
}
