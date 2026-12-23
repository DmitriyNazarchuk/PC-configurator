import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { COMPONENTS, SETUP_FEE_GBP, formatMoney } from '../constants.js';
import BuildSummary from '../components/builder/BuildSummary.jsx';
import ComponentList from '../components/builder/ComponentList.jsx';
import OptionTray from '../components/builder/OptionTray.jsx';
import PreviewStage from '../components/builder/PreviewStage.jsx';
import Page from '../components/Page.jsx';
import { errorText } from '../api/client.js';
import { builderActions, createSharedBuild, loadCatalog } from '../store/builderStore.js';
import { useBuildCheck } from '../hooks/useBuildCheck.js';
import { useAssemblyPreview } from '../hooks/useAssemblyPreview.js';
import { useCoveredEdges } from '../hooks/useCoveredEdges.js';
import { usePersistedBuild } from '../hooks/usePersistedBuild.js';
import { usePage } from '../hooks/usePage.js';
import { useSlotOptions } from '../hooks/useSlotOptions.js';
import { translateMessage } from '../i18n/index.js';
import { useSavedBuilds } from '../hooks/useSavedBuilds.js';
import { findSavedBuild, saveUserBuild } from '../savedBuilds.js';
import '../styles/builder.css';

export default function BuilderPage() {
  const dispatch = useDispatch();
  const state = useSelector((rootState) => rootState.builder);
  const page = usePage();
  const { currency, language, t } = page;
  const [toast, setToast] = useState('');
  const [sharing, setSharing] = useState(false);
  const toastTimeoutRef = useRef(null);
  const [statusOpen, setStatusOpen] = useState(() => matchMedia('(min-width: 1181px)').matches);
  const canvasRef = useRef(null);
  const stageRef = useRef(null);
  const partsRef = useRef(null);
  const statusRef = useRef(null);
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
    category: state.activeCategory,
    selected: state.selected,
    loading: state.loading,
  });

  useEffect(() => {
    let request;
    const load = () => {
      request?.abort();
      request = dispatch(loadCatalog());
    };
    load();
    // Pasting another build link into the address bar changes only the hash, without a page load.
    window.addEventListener('hashchange', load);
    return () => {
      window.removeEventListener('hashchange', load);
      request.abort();
    };
  }, [dispatch]);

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
        COMPONENTS.map(({ id }) => [
          id,
          selectedCase ? productsById.get(state.selected[id]) || null : null,
        ]),
      ),
    [productsById, selectedCase, state.selected],
  );
  const preview = useAssemblyPreview(canvasRef, assemblyParts);
  useCoveredEdges({
    canvas: canvasRef,
    stage: stageRef,
    left: partsRef,
    right: statusRef,
    onChange: preview.setInsets,
  });
  const setupFee = selectedParts.length ? SETUP_FEE_GBP : 0;
  const compatibility = state.check?.compatibility;
  const invalidSlots = new Set(compatibility?.invalidSlots || []);
  const hasWarning = Boolean(state.checkError || compatibility?.warnings?.length);
  const total =
    state.check?.total ?? selectedParts.reduce((sum, product) => sum + product.price, 0);
  const power =
    state.check?.power?.draw ??
    selectedParts.reduce((sum, product) => sum + (Number(product.wattage) || 0), 0);
  const recommendedPsu = state.check?.power?.recommended ?? null;

  // The catalog is already here; whether each part fits is added when the server answers.
  const options = useMemo(
    () =>
      state.slotOptions || state.items.filter(({ category }) => category === state.activeCategory),
    [state.activeCategory, state.items, state.slotOptions],
  );
  const activeCategory = categories.find(({ id }) => id === state.activeCategory);
  const nextCategory = categories.find(
    ({ id }) => id !== state.activeCategory && !productsById.has(state.selected[id]),
  );

  const showToast = useCallback((message) => {
    window.clearTimeout(toastTimeoutRef.current);
    setToast(message);
    toastTimeoutRef.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimeoutRef.current), []);

  const openCategory = useCallback(
    (category) => dispatch(builderActions.setCategory(category)),
    [dispatch],
  );
  const choosePart = useCallback(
    (id) => dispatch(builderActions.setPart({ category: state.activeCategory, id })),
    [dispatch, state.activeCategory],
  );

  const shareBuild = useCallback(async () => {
    if (!productsById.get(state.selected.case)) {
      showToast(t('chooseCaseBeforeShare'));
      openCategory('case');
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
      showToast(translateMessage(errorText(error, t('shareFailed')), language));
    } finally {
      setSharing(false);
    }
  }, [dispatch, language, openCategory, productsById, showToast, state.selected, t]);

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
      openCategory('case');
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

  const money = (amount) => formatMoney(amount, currency, language);

  return (
    <Page
      page={page}
      title={t('documentTitle')}
      active="builder"
      className={`builder-page ${preview.close ? 'is-close' : ''}`}
      showCurrency
      footer={false}
      constellation={false}
    >
      <div className={`launcher ${statusOpen ? '' : 'is-status-closed'}`}>
        <header className="launcher-bar">
          <div className="launcher-title">
            <h1>{t('heroTitle')}</h1>
            <p>{t(selectedCase ? 'heroDescription' : 'startWithCaseHint')}</p>
          </div>
          <div className="launcher-total">
            <span>
              {selectedParts.length
                ? t('buildPriceBreakdown', { parts: money(total), setup: money(setupFee) })
                : t('buildTotalLabel')}
            </span>
            <strong className="num">{money(total + setupFee)}</strong>
          </div>
          <div className="launcher-actions">
            <button
              type="button"
              className="btn"
              onClick={() => dispatch(builderActions.resetBuild())}
            >
              {t('resetBuild')}
            </button>
            <button type="button" className="btn save-build" onClick={saveCurrentBuild}>
              <svg viewBox="0 0 24 24" aria-hidden="true" className={isSaved ? 'is-saved' : ''}>
                <path d="M6 3.5h12v17l-6-4.2-6 4.2v-17Z" />
              </svg>
              {isSaved ? t('savedBuild') : t('saveBuild')}
            </button>
            <button type="button" className="btn primary" disabled={sharing} onClick={shareBuild}>
              {t(sharing ? 'saving' : 'shareBuild')}
            </button>
          </div>
        </header>

        <PreviewStage
          stageRef={stageRef}
          canvasRef={canvasRef}
          preview={preview}
          loading={state.loading}
          selectedCase={selectedCase}
          partCount={selectedParts.length}
          statusOpen={statusOpen}
          hasWarning={hasWarning}
          onStatusToggle={() => setStatusOpen(!statusOpen)}
          t={t}
        />

        {(state.error || state.warnings.length > 0) && (
          <div className="launcher-notices">
            {state.error && (
              <p className="notice is-error" role="alert">
                {translateMessage(state.error, language)}
              </p>
            )}
            {state.warnings.map((warning) => (
              <p className="notice is-warning" key={warning} role="status">
                {translateMessage(warning, language)}
              </p>
            ))}
          </div>
        )}

        <ComponentList
          panelRef={partsRef}
          categories={categories}
          selectedParts={selectedParts}
          invalidSlots={invalidSlots}
          hasCase={Boolean(selectedCase)}
          activeCategory={state.activeCategory}
          t={t}
          onOpen={openCategory}
        />

        <OptionTray
          category={activeCategory}
          options={options}
          current={productsById.get(state.selected[state.activeCategory])}
          next={selectedCase ? nextCategory : null}
          onNext={openCategory}
          onChoose={choosePart}
          currency={currency}
          language={language}
          t={t}
          error={translateMessage(state.slotError, language)}
          drawPictures={preview.settled && !state.loading}
        />

        <BuildSummary
          panelRef={statusRef}
          onClose={() => setStatusOpen(false)}
          selectedParts={selectedParts}
          currency={currency}
          language={language}
          t={t}
          power={power}
          recommendedPsu={recommendedPsu}
          compatibility={compatibility}
          checkError={state.checkError}
        />
      </div>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </Page>
  );
}
