import { useEffect } from 'react';

/** Keeps the visitor's build in the browser. A shared build is left alone until they change it. */
export function usePersistedBuild({ selected, edited }) {
  useEffect(() => {
    if (!edited) return;
    try {
      window.localStorage.setItem('buildlab', JSON.stringify(selected));
      // The link still describes the original build, and a refresh would bring it back.
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch (error) {
      console.warn('Could not save the current build:', error);
    }
  }, [edited, selected]);
}
