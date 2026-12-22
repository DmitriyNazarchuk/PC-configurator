import { useSyncExternalStore } from 'react';
import { readSavedBuilds, subscribeSavedBuilds } from '../savedBuilds.js';

export function useSavedBuilds() {
  return useSyncExternalStore(subscribeSavedBuilds, readSavedBuilds);
}
