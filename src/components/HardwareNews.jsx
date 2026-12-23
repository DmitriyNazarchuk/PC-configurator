import React, { useEffect, useState } from 'react';
import { formatDate } from '../constants.js';

/** Headlines from hardware sites (api/news.js). Without `topic` it shows all of them. */
export default function HardwareNews({ t, language, topic, limit }) {
  const [state, setState] = useState({ status: 'loading', items: [] });

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/news', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`News request failed: ${response.status}`);
        return response.json();
      })
      .then(({ items }) => setState({ status: 'ready', items }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ status: 'failed', items: [] });
      });
    return () => controller.abort();
  }, []);

  const items = state.items.filter((item) => !topic || item.topic === topic).slice(0, limit);
  // On an article the news are an extra: with nothing to show there is no block at all.
  if (topic && !items.length) return null;

  return (
    <section className="hardware-news" aria-busy={state.status === 'loading'}>
      <h2>{t('newsTitle')}</h2>
      <p>{t('newsNote')}</p>
      {items.length > 0 ? (
        <ul>
          {items.map((item) => (
            <li key={item.url}>
              <a href={item.url} target="_blank" rel="noopener noreferrer" lang="en">
                {item.title}
                <span className="visually-hidden"> ({t('opensNewTab')})</span>
              </a>
              <small>
                {item.source} · {formatDate(item.date, language)}
              </small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="news-status" role="status">
          {t(state.status === 'loading' ? 'newsLoading' : 'newsFailed')}
        </p>
      )}
    </section>
  );
}
