import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  COMPONENTS,
  SETUP_FEE_GBP,
} from './constants.js';
import {
  ComponentList,
  BuildSummary,
  ComponentPicker,
  PCPreviewStage,
} from './components/BuilderComponents.jsx';
import { builderActions, createSharedBuild, loadCatalog } from './store/builderStore.js';
import { useBuildCheck } from './hooks/useBuildCheck.js';
import { useAssemblyPreview } from './hooks/useAssemblyPreview.js';
import { usePersistedBuild } from './hooks/usePersistedBuild.js';
import { usePreferences } from './hooks/usePreferences.js';
import { useSlotOptions } from './hooks/useSlotOptions.js';
import { createTranslator, translateMessage } from './i18n.js';
import SiteHeader from './components/SiteHeader.jsx';
import { useSavedBuilds } from './hooks/useSavedBuilds.js';
import { findSavedBuild, saveUserBuild } from './savedBuilds.js';

export default function BuilderApp() {
  const dispatch = useDispatch();
  const state = useSelector((rootState) => rootState.builder);
  const { preferences, updatePreference } = usePreferences();
  const { currency, language } = preferences;
  const t = useMemo(() => createTranslator(language), [language]);
  const [toast, setToast] = useState('');
  const [sharing, setSharing] = useState(false);
  const toastTimeoutRef = useRef(null);
  const previewCanvasRef = useRef(null);
  const categories = useMemo(
    () =>
      COMPONENTS.map((category) => ({
        ...category,
        label: t(`category${category.id[0].toUpperCase()}${category.id.slice(1)}`),
      })),
    [t],
  );

  usePersistedBuild(state);
  useBuildCheck({ selected: state.selected, loading: state.loading });
  useSlotOptions({
    category: state.modal,
    selected: state.selected,
    query: state.searchQuery,
  });

  useEffect(() => {
    const request = dispatch(loadCatalog());
    return () => request.abort();
  }, [dispatch]);

  useEffect(() => {
    document.title = t('documentTitle');
  }, [t]);

  const productsById = useMemo(
    () => new Map(state.items.map((product) => [String(product.id), product])),
    [state.items],
  );
  const selectedParts = useMemo(
    () => COMPONENTS.map(({ id }) => productsById.get(state.selected[id])).filter(Boolean),
    [productsById, state.selected],
  );
  const selectedCase = productsById.get(state.selected.case);
  const assemblyParts = useMemo(
    () =>
      Object.fromEntries(
        COMPONENTS.map(({ id }) => [id, selectedCase ? productsById.get(state.selected[id]) || null : null]),
      ),
    [productsById, selectedCase, state.selected],
  );
  const preview = useAssemblyPreview(previewCanvasRef, assemblyParts);
  const setupFee = selectedParts.length ? SETUP_FEE_GBP : 0;
  const compatibility = state.check?.compatibility;
  const invalidSlots = new Set(compatibility?.invalidSlots || []);
  const total =
    state.check?.total ?? selectedParts.reduce((sum, product) => sum + product.price, 0);
  const power =
    state.check?.power?.draw ??
    selectedParts.reduce((sum, product) => sum + (Number(product.wattage) || 0), 0);
  const recommendedPsu = state.check?.power?.recommended ?? null;

  const availableOptions = useMemo(() => {
    const category = state.modal || state.activeCategory;
    const source = state.slotError
      ? state.items.filter((product) => product.category === category)
      : state.slotOptions || [];
    const search = state.searchQuery.trim().toLowerCase();
    return source
      .filter(
        (product) =>
          !search ||
          `${product.name} ${product.brand} ${product.specs}`.toLowerCase().includes(search),
      )
      .slice()
      .sort((left, right) => {
        if (state.sortOrder === 'price-asc') return left.price - right.price;
        if (state.sortOrder === 'price-desc') return right.price - left.price;
        return 0;
      });
  }, [state.activeCategory, state.items, state.modal, state.searchQuery, state.slotError, state.slotOptions, state.sortOrder]);

  const showToast = useCallback((message) => {
    window.clearTimeout(toastTimeoutRef.current);
    setToast(message);
    toastTimeoutRef.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimeoutRef.current), []);

  const openPicker = useCallback(
    (category) => {
      const caseSelected = Boolean(productsById.get(state.selected.case));
      if (category !== 'case' && !caseSelected) {
        showToast(t('chooseCaseUnlock'));
        return;
      }
      dispatch(builderActions.setModal(category));
    },
    [dispatch, productsById, showToast, state.selected.case, t],
  );

  const closePicker = useCallback(() => {
    dispatch(builderActions.setModal(null));
  }, [dispatch]);

  const choosePart = useCallback(
    (id) => {
      const category = state.modal || state.activeCategory;
      if (!category) return;
      dispatch(builderActions.setPart({ category, id: String(id) }));
    },
    [dispatch, state.activeCategory, state.modal],
  );

  const shareBuild = useCallback(async () => {
    if (!productsById.get(state.selected.case)) {
      showToast(t('chooseCaseBeforeShare'));
      dispatch(builderActions.setModal('case'));
      return;
    }

    const componentIds = COMPONENTS.map(({ id }) => state.selected[id]).filter(Boolean);
    setSharing(true);
    try {
      const build = await dispatch(createSharedBuild(componentIds)).unwrap();
      const shareUrl = new URL(window.location.href);
      shareUrl.hash = new URLSearchParams({ build: build.id }).toString();
      await navigator.clipboard.writeText(shareUrl.href);
      showToast(t('shareCopied'));
    } catch (error) {
      showToast(translateMessage(error.message || t('shareFailed'), language));
    } finally {
      setSharing(false);
    }
  }, [dispatch, language, productsById, showToast, state.selected, t]);

  const savedBuilds = useSavedBuilds();
  const selectedIds = selectedParts.map((product) => String(product.id));
  const isSaved = Boolean(findSavedBuild(savedBuilds, selectedIds));

  const saveCurrentBuild = () => {
    if (isSaved) {
      window.location.assign('/my-builds');
      return;
    }
    if (!selectedCase) {
      showToast(t('chooseCaseBeforeSave'));
      dispatch(builderActions.setModal('case'));
      return;
    }
    if (selectedIds.length < 2) {
      showToast(t('addPartBeforeSave'));
      return;
    }
    try {
      saveUserBuild(selectedIds, (number) => t('defaultBuildName', { number }));
      showToast(t('buildSaved'));
    } catch (error) {
      console.warn('Could not save the build:', error);
      showToast(t('saveBuildFailed'));
    }
  };

  const modalCategory = categories.find(({ id }) => id === state.modal);

  return (
    <div className="app">
      <SiteHeader
        t={t}
        preferences={preferences}
        updatePreference={updatePreference}
        active="builder"
        showCurrency
      />

      <section className="builder-titlebar">
        <div className="builder-title-copy">
          <div className="tag">{t('heroTag')}</div>
          <h1>{t('heroTitle')}</h1>
          <p>{t('heroDescription')}</p>
        </div>
        <div className="builder-title-actions">
          <button
            type="button"
            className="btn"
            onClick={() => dispatch(builderActions.resetBuild())}
          >
            ↺　{t('resetBuild')}
          </button>
          <button type="button" className="btn save-build" onClick={saveCurrentBuild}>
            <svg viewBox="0 0 24 24" aria-hidden="true" className={isSaved ? 'is-saved' : ''}>
              <path d="M6 3.5h12v17l-6-4.2-6 4.2v-17Z" />
            </svg>
            {isSaved ? t('savedBuild') : t('saveBuild')}
          </button>
          <button type="button" className="btn primary" disabled={sharing} onClick={shareBuild}>
            {sharing ? t('saving') : `↗　${t('shareBuild')}`}
          </button>
        </div>
      </section>

      <main className="builder-workspace">
        <div className="builder-sidebar">
          {state.error && (
            <p className="error-banner" role="alert">
              {translateMessage(state.error, language)}
            </p>
          )}
          {state.warnings.map((warning) => (
            <p className="catalog-warning" key={warning} role="status">
              {translateMessage(warning, language)}
            </p>
          ))}
          {state.loading ? (
            <section className="panel loading" role="status">
              {t('catalogLoading')}
            </section>
          ) : (
            <ComponentList
              categories={categories}
              selectedParts={selectedParts}
              invalidSlots={invalidSlots}
              hasCase={Boolean(selectedCase)}
              activeCategory={state.activeCategory}
              t={t}
              onOpen={openPicker}
            />
          )}
        </div>

        <PCPreviewStage
          canvasRef={previewCanvasRef}
          status={preview.status}
          exploded={preview.exploded}
          onExplodedChange={preview.setExploded}
          selectedCase={selectedCase}
          categories={categories}
          selectedParts={selectedParts}
          onOpen={openPicker}
          t={t}
        />

        <BuildSummary
          selectedParts={selectedParts}
          total={total}
          setupFee={setupFee}
          currency={currency}
          language={language}
          t={t}
          power={power}
          recommendedPsu={recommendedPsu}
          compatibility={compatibility}
          checkError={state.checkError}
        />
      </main>

      <footer className="foot">
        <span>{t('catalogFootnote')}</span>
        <span>{t('priceFootnote', { currency })}</span>
      </footer>

      {modalCategory && (
        <ComponentPicker
          key={modalCategory.id}
          category={modalCategory}
          options={availableOptions}
          currentProduct={selectedParts.find((product) => product.category === modalCategory.id)}
          loading={state.slotLoading}
          query={state.searchQuery}
          sortOrder={state.sortOrder}
          onQueryChange={(query) => dispatch(builderActions.setSearchQuery(query))}
          onSortChange={(sortOrder) => dispatch(builderActions.setSortOrder(sortOrder))}
          onChoose={choosePart}
          onClose={closePicker}
          currency={currency}
          language={language}
          t={t}
          error={translateMessage(state.slotError, language)}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
