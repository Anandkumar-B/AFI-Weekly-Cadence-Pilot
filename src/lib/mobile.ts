import { useSyncExternalStore } from 'react';

// "Mobile app" = a phone-sized screen, or the app installed to the home screen.
const QUERY = '(max-width: 768px), (display-mode: standalone)';

export function useIsMobile(): boolean {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(QUERY); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => window.matchMedia(QUERY).matches,
  );
}
