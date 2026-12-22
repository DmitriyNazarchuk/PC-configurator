import React from 'react';
import { useSavedBuilds } from '../hooks/useSavedBuilds.js';

export default function MyBuildsLink({ t, active = false }) {
  const { length } = useSavedBuilds();
  return (
    <a href="/my-builds" aria-current={active ? 'page' : undefined}>
      {t('navMyBuilds')}
      {length > 0 && <span className="nav-count">{length}</span>}
    </a>
  );
}
