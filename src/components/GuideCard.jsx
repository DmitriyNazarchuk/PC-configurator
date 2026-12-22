import React from 'react';
import { guideTypeLabel } from '../guides/index.js';

export default function GuideCard({ guide, t, language, eager = false }) {
  return (
    <li className="guide-card">
      <img
        src={guide.image}
        alt=""
        width="512"
        height="512"
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
      />
      <div>
        <small>{guideTypeLabel(guide, t)}</small>
        <h3>
          <a href={`/guides/${guide.slug}`}>{guide.title[language]}</a>
        </h3>
        <p>{guide.summary[language]}</p>
      </div>
    </li>
  );
}
