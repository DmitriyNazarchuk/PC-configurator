import React from 'react';
import Page from '../components/Page.jsx';
import { usePage } from '../hooks/usePage.js';

export default function NotFoundPage() {
  const page = usePage();
  const { t } = page;
  return (
    <Page page={page} title={`${t('pageNotFoundTitle')} — BuildLab`}>
      <section className="message-page">
        <h1>{t('pageNotFoundTitle')}</h1>
        <p>{t('pageNotFoundText')}</p>
        <a className="btn primary" href="/">
          {t('backHome')}
        </a>
      </section>
    </Page>
  );
}
