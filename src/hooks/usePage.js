import { useMemo } from 'react';
import { formatMoney } from '../constants.js';
import { createTranslator } from '../i18n/index.js';
import { usePreferences } from './usePreferences.js';

/** What every page needs: the visitor's preferences, the translator and a price formatter. */
export function usePage() {
  const { preferences, updatePreference } = usePreferences();
  const { language, currency } = preferences;
  return useMemo(
    () => ({
      preferences,
      updatePreference,
      language,
      currency,
      t: createTranslator(language),
      money: (amount) => formatMoney(amount, currency, language),
    }),
    [preferences, updatePreference, language, currency],
  );
}
