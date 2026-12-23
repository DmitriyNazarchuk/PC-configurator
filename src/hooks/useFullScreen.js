import { useCallback, useEffect, useState } from 'react';

export function useFullScreen() {
  const [active, setActive] = useState(Boolean(document.fullscreenElement));

  useEffect(() => {
    const onChange = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggle = useCallback(() => {
    const change = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    change.catch((error) => console.warn('Could not change the full screen mode:', error));
  }, []);

  return { active, toggle, supported: Boolean(document.fullscreenEnabled) };
}
