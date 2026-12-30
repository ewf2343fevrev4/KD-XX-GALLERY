import { useState, useEffect } from 'react';

export const MOBILE_BREAKPOINT = 768;

export function isMobileViewport(breakpoint = MOBILE_BREAKPOINT) {
  if (typeof window === 'undefined') return false;
  if (typeof window.matchMedia === 'function') {
    return window.matchMedia(`(max-width: ${breakpoint}px)`).matches;
  }
  return window.innerWidth <= breakpoint;
}

/**
 * Reactive media-query hook for mobile-only optimizations.
 * Returns `false` on desktop (> 768px) so desktop code paths stay 100% unchanged.
 */
export function useIsMobile(breakpoint = MOBILE_BREAKPOINT) {
  const [isMobile, setIsMobile] = useState(() => isMobileViewport(breakpoint));

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const mq = window.matchMedia(`(max-width: ${breakpoint}px)`);
    const update = (e) => setIsMobile(Boolean(e ? e.matches : mq.matches));
    update(mq);

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    // Safari < 14 fallback
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, [breakpoint]);

  return isMobile;
}

export default useIsMobile;
