import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { loadComponentOptions } from '../store/builderStore.js';

/** Asks which parts of the active category fit the rest of the build. */
export function useSlotOptions({ category, selected, loading }) {
  const dispatch = useDispatch();
  // Choosing a part of this very category changes nothing for the others in the row.
  const others = Object.entries(selected)
    .filter(([slot, id]) => slot !== category && id)
    .map(([, id]) => id)
    .join(',');

  useEffect(() => {
    if (loading) return undefined;
    const ids = others ? others.split(',') : [];
    const request = dispatch(loadComponentOptions({ category, ids }));
    return () => request.abort();
  }, [category, dispatch, loading, others]);
}
