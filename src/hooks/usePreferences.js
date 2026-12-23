import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { CURRENCIES, DEFAULT_CURRENCY } from '../constants.js';

const STORAGE_KEY = 'buildlab-preferences';

function readPreferences() {
  const defaults = { theme: 'dark', language: 'en', currency: DEFAULT_CURRENCY };
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    return {
      theme: saved?.theme === 'light' ? 'light' : 'dark',
      language: saved?.language === 'sl' ? 'sl' : 'en',
      currency: CURRENCIES.includes(saved?.currency) ? saved.currency : DEFAULT_CURRENCY,
    };
  } catch {
    return defaults;
  }
}

export function usePreferences() {
  const [preferences, setPreferences] = useState(readPreferences);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.lang = preferences.language;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = preferences.theme === 'light' ? '#f1efeb' : '#081314';
  }, [preferences.language, preferences.theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch (error) {
      console.warn('Could not save display preferences:', error);
    }
  }, [preferences]);

  const updatePreference = useCallback((name, value) => {
    setPreferences((current) => ({ ...current, [name]: value }));
  }, []);

  return { preferences, updatePreference };
}
