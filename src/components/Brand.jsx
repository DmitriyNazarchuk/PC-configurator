import React from 'react';

export default function Brand({ t }) {
  return (
    <a className="brand" href="/" aria-label={t('homeLabel')}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9Z" />
        <path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21" />
      </svg>
      <span>
        build<span>lab</span>
      </span>
    </a>
  );
}
