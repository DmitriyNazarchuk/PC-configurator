import React, { useEffect, useMemo, useRef, useState } from 'react';
import Page from '../components/Page.jsx';
import { usePage } from '../hooks/usePage.js';
import PartIcon from '../components/PartIcon.jsx';
import { fpsLabel } from '../fpsEstimates.js';
import { useProductThumbnails } from '../hooks/useProductThumbnails.js';
import { useSavedBuilds } from '../hooks/useSavedBuilds.js';
import {
  deleteUserBuild,
  describeSavedBuild,
  renameUserBuild,
  restoreUserBuild,
} from '../savedBuilds.js';
import '../styles/builds.css';

const SPEC_ROWS = [
  ['cpu', 'cpuShort'],
  ['gpu', 'gpuShort'],
  ['ram', 'ramShort'],
  ['storage', 'storageShort'],
];

function BuildName({ build, t }) {
  const [editing, setEditing] = useState(false);
  const cancelled = useRef(false);

  if (!editing) {
    return (
      <div className="saved-name">
        <h2>{build.name}</h2>
        <button
          type="button"
          aria-label={`${t('renameBuild')}: ${build.name}`}
          title={t('renameBuild')}
          onClick={() => {
            cancelled.current = false;
            setEditing(true);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5 19 1-4L16.5 4.5l3 3L9 18l-4 1Z" />
          </svg>
        </button>
      </div>
    );
  }
  return (
    <input
      className="saved-name-input"
      aria-label={t('renameBuild')}
      defaultValue={build.name}
      maxLength={40}
      autoFocus
      onFocus={(event) => event.target.select()}
      onBlur={(event) => {
        if (!cancelled.current) renameUserBuild(build.id, event.target.value);
        setEditing(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') cancelled.current = true;
        if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
      }}
    />
  );
}

function SavedCard({ build, image, money, language, t, onShare, onDelete }) {
  const date = new Date(build.createdAt).toLocaleDateString(language === 'sl' ? 'sl-SI' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const complete = build.count === build.max;

  return (
    <article className="curated-card saved-card">
      <div className="curated-stage saved-stage">
        {image ? (
          <img src={image} alt={build.byCategory.case?.name || ''} />
        ) : (
          <PartIcon name="case" />
        )}
        <span className="curated-tier">{date}</span>
        <span className={`saved-status ${build.compatible ? '' : 'is-warning'}`}>
          {build.compatible
            ? complete
              ? t('buildComplete')
              : t('partsCount', { selected: build.count, max: build.max })
            : t('partsNeedCheck')}
        </span>
      </div>
      <div className="curated-body">
        <BuildName build={build} t={t} />
        <p className="curated-tagline">{build.byCategory.case?.name}</p>
        <ul className="curated-specs">
          {SPEC_ROWS.map(([category, key]) => (
            <li key={category}>
              <PartIcon name={category} />
              <span>{t(key)}</span>
              <strong>{build.byCategory[category]?.name || '—'}</strong>
            </li>
          ))}
        </ul>
        <div className="curated-metrics">
          <span>
            <small>{t('buildFpsShort')}</small>
            <strong>
              {fpsLabel(build.fps)} <i>FPS</i>
            </strong>
          </span>
          <span>
            <small>{t('buildPowerShort')}</small>
            <strong>
              {build.power.draw} <i>W</i>
            </strong>
          </span>
        </div>
        <div className="curated-foot">
          <strong>{money(build.total)}</strong>
          <a className="curated-open" href={build.builderHref}>
            {t('openInBuilder')}
          </a>
        </div>
        <div className="saved-actions">
          <button type="button" onClick={() => onShare(build)}>
            {t('shareBuild')}
          </button>
          <button type="button" className="is-danger" onClick={() => onDelete(build)}>
            {t('deleteBuild')}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function MyBuildsPage() {
  const page = usePage();
  const { t, language, money } = page;
  const saved = useSavedBuilds();
  const builds = useMemo(() => saved.map(describeSavedBuild), [saved]);
  const cases = useMemo(
    () => builds.map((build) => build.byCategory.case).filter(Boolean),
    [builds],
  );
  const thumbnails = useProductThumbnails(cases, { size: 480 });
  const [removed, setRemoved] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (!toast && !removed) return undefined;
    const timeout = window.setTimeout(
      () => {
        setToast('');
        setRemoved(null);
      },
      removed ? 6000 : 2600,
    );
    return () => window.clearTimeout(timeout);
  }, [toast, removed]);

  const share = async (build) => {
    const url = new URL(build.builderHref, window.location.origin).href;
    setRemoved(null);
    try {
      await navigator.clipboard.writeText(url);
      setToast(t('linkCopied'));
    } catch {
      window.prompt(t('copyLinkPrompt'), url);
    }
  };

  const remove = (build) => {
    const index = saved.findIndex((entry) => entry.id === build.id);
    setToast('');
    setRemoved({ entry: saved[index], index });
    deleteUserBuild(build.id);
  };

  return (
    <Page page={page} title={t('myBuildsPageTitle')} active="my-builds" showCurrency>
      <section className="page-hero">
        <h1>{t('myBuildsHeadline')}</h1>
        <p className="lede">{t('myBuildsLede')}</p>
      </section>

      {builds.length ? (
        <section className="curated-grid" aria-label={t('navMyBuilds')}>
          {builds.map((build) => (
            <SavedCard
              key={build.id}
              build={build}
              image={thumbnails[build.byCategory.case?.id]}
              money={money}
              language={language}
              t={t}
              onShare={share}
              onDelete={remove}
            />
          ))}
        </section>
      ) : (
        <section className="builds-cta">
          <div>
            <h2>{t('myBuildsEmptyTitle')}</h2>
            <p>{t('myBuildsEmptyText')}</p>
          </div>
          <div className="saved-empty-actions">
            <a className="btn primary large" href="/builder">
              {t('startBuilding')}
            </a>
            <a className="text-link" href="/builds">
              {t('browseBuilds')}
            </a>
          </div>
        </section>
      )}

      {(toast || removed) && (
        <div className="toast" role="status">
          <span>{removed ? t('buildDeleted', { name: removed.entry.name }) : toast}</span>
          {removed && (
            <button
              type="button"
              onClick={() => {
                restoreUserBuild(removed.entry, removed.index);
                setRemoved(null);
              }}
            >
              {t('undo')}
            </button>
          )}
        </div>
      )}
    </Page>
  );
}
