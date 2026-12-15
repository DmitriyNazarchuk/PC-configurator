export const COMPONENTS = [
  { id: 'case', label: 'PC case' },
  { id: 'cpu', label: 'Processor' },
  { id: 'motherboard', label: 'Motherboard' },
  { id: 'gpu', label: 'Graphics card' },
  { id: 'ram', label: 'Memory' },
  { id: 'storage', label: 'Storage' },
  { id: 'psu', label: 'Power supply' },
  { id: 'cooler', label: 'CPU cooler' },
];

export const COMPONENT_CATEGORIES = COMPONENTS.map(({ id }) => id);
export const SETUP_FEE_GBP = 25;
export const DEFAULT_CURRENCY = 'EUR';
export const CURRENCIES = ['EUR', 'USD'];
export const FX_RATES_AS_OF = '2026-12-15';
// Approximate GBP conversions from ECB reference rates; this demo does not fetch live rates.
export const GBP_TO_CURRENCY = { GBP: 1, EUR: 1.1950, USD: 1.2825 };
export const POWER_BAR_MAX_WATTS = 800;
export const BUILD_CHECK_DEBOUNCE_MS = 350;
export const COMPONENT_SEARCH_DEBOUNCE_MS = 220;
export const BYTES_PER_MEGABYTE = 1024 * 1024;

export function formatMoney(amount, currency = DEFAULT_CURRENCY, language = 'en') {
  const locale = language === 'sl' ? 'sl-SI' : 'en-GB';
  const convertedAmount = (Number(amount) || 0) * (GBP_TO_CURRENCY[currency] ?? 1);

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(convertedAmount);
}
