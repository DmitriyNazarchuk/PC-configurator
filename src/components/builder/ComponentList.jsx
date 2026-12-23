import React, { useEffect, useRef } from 'react';
import PartIcon from '../PartIcon.jsx';

function StateIcon({ state }) {
  const shapes = {
    warning: <path d="M8 2.5 14.5 14h-13L8 2.5Zm0 4v3.5m0 1.6v.4" />,
    selected: <path d="m3.5 8.5 3 3 6-7" />,
    locked: <path d="M4 7.5h8v6H4zM5.5 7.5V5.2a2.5 2.5 0 0 1 5 0v2.3" />,
    empty: <path d="M8 3.5v9M3.5 8h9" />,
  };
  return (
    <svg className={`component-state is-${state}`} viewBox="0 0 16 16" aria-hidden="true">
      {shapes[state]}
    </svg>
  );
}

function entryState({ invalid, product, locked }) {
  if (invalid) return 'warning';
  if (product) return 'selected';
  return locked ? 'locked' : 'empty';
}

export default function ComponentList({
  panelRef,
  categories,
  selectedParts,
  invalidSlots,
  hasCase,
  activeCategory,
  t,
  onOpen,
}) {
  const listRef = useRef(null);

  // In the narrow layout the parts are a row that scrolls sideways.
  useEffect(() => {
    const list = listRef.current;
    const active = list.querySelector('[aria-current]');
    list.scrollTo({ left: active.offsetLeft - (list.clientWidth - active.clientWidth) / 2 });
  }, [activeCategory]);

  return (
    <nav className="launcher-parts" ref={panelRef} aria-label={t('components')}>
      <div className="assembly-progress">
        <span>
          {t('previewAssembled', { count: selectedParts.length, total: categories.length })}
        </span>
        <span className="assembly-bar" aria-hidden="true">
          <i style={{ transform: `scaleX(${selectedParts.length / categories.length})` }} />
        </span>
      </div>
      <ul className="component-list" ref={listRef}>
        {categories.map(({ id, label }) => {
          const product = selectedParts.find((item) => item.category === id);
          const locked = id !== 'case' && !hasCase;
          const state = entryState({ invalid: invalidSlots.has(id), product, locked });
          return (
            <li key={id}>
              <button
                type="button"
                className={`component-entry is-${state}`}
                disabled={locked}
                title={product?.name}
                onClick={() => onOpen(id)}
                aria-current={activeCategory === id || undefined}
              >
                <span className="component-icon">
                  <PartIcon name={id} />
                  <StateIcon state={state} />
                </span>
                <span className="component-copy">
                  <span>{label}</span>
                  <strong>{product?.name || t(locked ? 'locked' : 'chooseComponent')}</strong>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
