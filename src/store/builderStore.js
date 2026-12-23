import { configureStore, createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import {
  ApiError,
  errorText,
  fetchBuild,
  fetchCatalog,
  requestBuildCheck,
  fetchComponentOptions,
  saveBuild,
} from '../api/client.js';
import { COMPONENT_CATEGORIES } from '../constants.js';

const SHARED_BUILD_PATTERN = /^BL-(?:[A-F0-9]{8}|[A-Za-z0-9_-]{1,1024})$/;

function getSharedBuildId() {
  const value = new URLSearchParams(window.location.hash.slice(1)).get('build');
  return value && SHARED_BUILD_PATTERN.test(value) ? value : null;
}

function readSavedSelection() {
  try {
    const value = JSON.parse(window.localStorage.getItem('buildlab') || 'null');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    return Object.fromEntries(
      COMPONENT_CATEGORIES.map((category) => [
        category,
        typeof value[category] === 'string' ? value[category] : null,
      ]),
    );
  } catch (error) {
    console.warn('Could not read the saved build:', error);
    return null;
  }
}

function selectionFromIds(componentIds, items) {
  const selected = Object.fromEntries(COMPONENT_CATEGORIES.map((category) => [category, null]));
  const allowedIds = new Set(
    (Array.isArray(componentIds) ? componentIds : []).filter((id) => typeof id === 'string'),
  );
  for (const item of items) {
    if (allowedIds.has(String(item.id)) && COMPONENT_CATEGORIES.includes(item.category)) {
      selected[item.category] = String(item.id);
    }
  }
  return selected;
}

function validateSelection(selection, items) {
  const itemIds = new Set(items.map((item) => String(item.id)));
  return Object.fromEntries(
    COMPONENT_CATEGORIES.map((category) => {
      const id = selection?.[category];
      return [category, typeof id === 'string' && itemIds.has(id) ? id : null];
    }),
  );
}

// The visitor gets a short message, so the real reason of an unexpected error goes to the console.
function createRequest(name, work) {
  return createAsyncThunk(`builder/${name}`, async (value, { signal }) => {
    try {
      return await work(value, signal);
    } catch (error) {
      if (!signal.aborted && !(error instanceof ApiError)) console.error(`${name} failed:`, error);
      throw error;
    }
  });
}

export const loadCatalog = createRequest('loadCatalog', async (_, signal) => {
  const catalog = await fetchCatalog(signal);
  const sharedBuildId = getSharedBuildId();

  if (sharedBuildId) {
    try {
      const sharedBuild = await fetchBuild(sharedBuildId, signal);
      return {
        catalog,
        selection: selectionFromIds(sharedBuild.components, catalog.items),
      };
    } catch (error) {
      if (signal.aborted) throw error;
      console.warn('Could not load the shared build:', error);
    }
  }

  if (new URLSearchParams(window.location.hash.slice(1)).has('build')) {
    const notice = 'This shared link is invalid. Your own build is shown instead.';
    catalog.warnings = [...(catalog.warnings || []), notice];
  }

  return {
    catalog,
    selection: validateSelection(readSavedSelection(), catalog.items),
  };
});

export const loadComponentOptions = createRequest('loadComponentOptions', (request, signal) =>
  fetchComponentOptions({ ...request, signal }),
);

export const checkBuild = createRequest('checkBuild', requestBuildCheck);

export const createSharedBuild = createRequest('createSharedBuild', saveBuild);

const emptySelection = Object.fromEntries(COMPONENT_CATEGORIES.map((category) => [category, null]));

const builderSlice = createSlice({
  name: 'builder',
  initialState: {
    items: [],
    selected: { ...emptySelection },
    activeCategory: 'case',
    loading: true,
    error: '',
    currency: 'GBP',
    source: 'Local JSON catalog',
    warnings: [],
    check: null,
    checkError: '',
    slotOptions: null,
    slotError: '',
    edited: false, // the visitor changed something, so the build is now their own
  },
  reducers: {
    setPart(state, action) {
      const { category, id } = action.payload;
      state.selected[category] = id;
      state.check = null;
      state.checkError = '';
      state.edited = true;
    },
    setCategory(state, action) {
      if (state.activeCategory === action.payload) return;
      state.activeCategory = action.payload;
      state.slotOptions = null;
      state.slotError = '';
    },
    resetBuild(state) {
      state.selected = { ...emptySelection };
      state.activeCategory = 'case';
      state.slotOptions = null;
      state.slotError = '';
      state.check = null;
      state.checkError = '';
      state.edited = true;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadCatalog.fulfilled, (state, action) => {
        const { catalog, selection } = action.payload;
        state.items = catalog.items;
        state.currency = catalog.currency || 'GBP';
        state.source = catalog.source || 'Local JSON catalog';
        state.warnings = catalog.warnings || [];
        state.selected = selection;
        state.activeCategory = COMPONENT_CATEGORIES.find((id) => !selection[id]) || 'case';
        state.edited = false;
        state.check = null;
        state.loading = false;
      })
      .addCase(loadCatalog.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.error = errorText(action.error, 'Could not load the catalog.');
        state.loading = false;
      })
      .addCase(loadComponentOptions.fulfilled, (state, action) => {
        state.slotOptions = action.payload.items || [];
        state.slotError = '';
      })
      .addCase(loadComponentOptions.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.slotOptions = null;
        state.slotError = errorText(action.error, 'Could not load component options.');
      })
      .addCase(checkBuild.fulfilled, (state, action) => {
        state.check = action.payload;
        state.checkError = '';
      })
      .addCase(checkBuild.rejected, (state, action) => {
        if (action.meta.aborted) return;
        state.checkError = errorText(action.error, 'Compatibility check failed.');
      });
  },
});

export const builderActions = builderSlice.actions;
export const store = configureStore({
  reducer: { builder: builderSlice.reducer },
});
