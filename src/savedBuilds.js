// The user's own builds, kept in this browser. Only the part ids are stored, so names,
// prices and compatibility always come from the current catalog.
import { catalog, summarizeBuild } from '../lib/catalog.js';
import { COMPONENT_CATEGORIES } from './constants.js';
import { getCyberpunkEstimate } from './fpsEstimates.js';

export const SAVED_BUILDS_KEY = 'buildlab-saved';

const listeners = new Set();
const productById = new Map(catalog.items.map((product) => [String(product.id), product]));
let cachedRaw;
let cachedList = [];

const isEntry = (entry) =>
  entry && typeof entry.id === 'string' && Array.isArray(entry.parts) && entry.parts.length > 0;

// Returns the same array until the stored text changes, as useSyncExternalStore requires.
export function readSavedBuilds() {
  let raw = null;
  try {
    raw = window.localStorage.getItem(SAVED_BUILDS_KEY);
  } catch (error) {
    console.warn('Could not read saved builds:', error);
  }
  if (raw === cachedRaw) return cachedList;
  cachedRaw = raw;
  try {
    const value = JSON.parse(raw || '[]');
    cachedList = Array.isArray(value) ? value.filter(isEntry) : [];
  } catch {
    cachedList = [];
  }
  return cachedList;
}

function write(list) {
  window.localStorage.setItem(SAVED_BUILDS_KEY, JSON.stringify(list));
  listeners.forEach((listener) => listener());
}

export function subscribeSavedBuilds(listener) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

const sameParts = (left, right) =>
  left.length === right.length && left.every((id) => right.includes(id));

export function findSavedBuild(list, parts) {
  return list.find((entry) => sameParts(entry.parts, parts)) || null;
}

export function saveUserBuild(parts, defaultName) {
  const list = readSavedBuilds();
  const existing = findSavedBuild(list, parts);
  if (existing) return existing;

  // First free number, so names do not repeat after a build is deleted.
  let number = list.length + 1;
  while (list.some((entry) => entry.name === defaultName(number))) number += 1;
  const entry = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: defaultName(number),
    parts: [...parts],
    createdAt: new Date().toISOString(),
  };
  write([entry, ...list]);
  return entry;
}

export function renameUserBuild(id, name) {
  const trimmed = name.trim().slice(0, 40);
  if (!trimmed) return;
  write(readSavedBuilds().map((entry) => (entry.id === id ? { ...entry, name: trimmed } : entry)));
}

export function deleteUserBuild(id) {
  write(readSavedBuilds().filter((entry) => entry.id !== id));
}

export function restoreUserBuild(entry, index) {
  const list = readSavedBuilds().filter((item) => item.id !== entry.id);
  list.splice(index, 0, entry);
  write(list);
}

// Parts that have left the catalog are skipped rather than breaking the whole build.
export function describeSavedBuild(entry) {
  const products = entry.parts.map((id) => productById.get(id)).filter(Boolean);
  const summary = summarizeBuild(products);
  const byCategory = Object.fromEntries(products.map((product) => [product.category, product]));
  const token = btoa(JSON.stringify(products.map((product) => String(product.id))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return {
    ...entry,
    products,
    byCategory,
    count: products.length,
    max: COMPONENT_CATEGORIES.length,
    total: summary.total,
    power: summary.power,
    compatible: summary.compatibility.compatible,
    fps: getCyberpunkEstimate(products),
    // A shared link needs a case; without one there is nothing to open.
    builderHref: byCategory.case ? `/builder#build=BL-${token}` : '/builder',
  };
}
