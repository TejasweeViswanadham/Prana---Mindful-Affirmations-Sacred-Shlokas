/**
 * Offline install support on the app side.
 *
 * - Registers the service worker (production builds only; dev uses hot reload).
 * - Tells the worker which files the first visit already loaded, so they are saved too.
 * - Notices a new version and lets the user switch to it with one tap.
 * - Offers the browser's "Install app" prompt where available (Chrome, Edge, Android).
 * - Tracks whether the device is online.
 */
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface PwaState {
  online: boolean;
  /** The browser can show its own install dialog right now */
  canInstall: boolean;
  /** Running as an installed app (home screen / desktop window) */
  installed: boolean;
  /** A newer version has been downloaded and is waiting */
  updateReady: boolean;
  /** The app is saved on this device and can open without internet */
  offlineReady: boolean;
  /** iPhone / iPad Safari: no install prompt, use Share → Add to Home Screen */
  isIos: boolean;
}

const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);

let state: PwaState = {
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  canInstall: false,
  installed: isStandalone(),
  updateReady: false,
  offlineReady: false,
  isIos: typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent),
};
const listeners = new Set<(s: PwaState) => void>();
const set = (patch: Partial<PwaState>) => {
  state = { ...state, ...patch };
  listeners.forEach(l => l(state));
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let registration: ServiceWorkerRegistration | null = null;

/** Show the browser's install dialog. Resolves true if the user installed. */
export async function promptInstall(): Promise<boolean> {
  if (!deferredPrompt) return false;
  const evt = deferredPrompt;
  deferredPrompt = null;
  set({ canInstall: false });
  await evt.prompt();
  const choice = await evt.userChoice;
  return choice.outcome === 'accepted';
}

/** Switch to the waiting new version (the page reloads once it takes over). */
export function applyUpdate() {
  registration?.waiting?.postMessage({ type: 'SKIP_WAITING' });
}

export function usePwa(): PwaState {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    setS(state);
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s;
}

function watchForUpdates(reg: ServiceWorkerRegistration) {
  const track = (worker: ServiceWorker | null) => {
    if (!worker) return;
    const check = () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) set({ updateReady: true });
    };
    worker.addEventListener('statechange', check);
    check();
  };
  if (reg.waiting && navigator.serviceWorker.controller) set({ updateReady: true });
  track(reg.installing);
  reg.addEventListener('updatefound', () => track(reg.installing));
}

export function initPwa() {
  if (typeof window === 'undefined') return;

  window.addEventListener('online', () => set({ online: true }));
  window.addEventListener('offline', () => set({ online: false }));

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); // show our own button instead of the browser's mini-bar
    deferredPrompt = e as BeforeInstallPromptEvent;
    set({ canInstall: !isStandalone() });
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    set({ canInstall: false, installed: true });
  });

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // A new version took over: reload once so the page and its files match
    if (reloading || !state.updateReady) return;
    reloading = true;
    window.location.reload();
  });

  window.addEventListener('load', async () => {
    try {
      registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
      watchForUpdates(registration);
      const ready = await navigator.serviceWorker.ready;
      set({ offlineReady: true });
      // Save what this first visit already loaded (fonts, photos) before the worker existed
      const urls = performance
        .getEntriesByType('resource')
        .map(e => e.name)
        .filter(u => u.startsWith(location.origin) && !u.includes('/api/'));
      ready.active?.postMessage({ type: 'CACHE_URLS', urls: [...new Set(urls)] });
      // Look for a new version whenever the app comes back to the foreground
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration?.update().catch(() => undefined);
      });
    } catch (err) {
      console.warn('[Prana] Offline support unavailable:', (err as Error).message);
    }
  });
}
