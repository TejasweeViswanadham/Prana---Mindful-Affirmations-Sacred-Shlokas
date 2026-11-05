import React, { useEffect, useState } from 'react';
import { WifiOff, RefreshCw, X } from 'lucide-react';
import { applyUpdate, usePwa } from '../pwa/pwa';

/** Small, calm notices above the player bar: offline status and "new version ready". */
export const PwaNotices: React.FC = () => {
  const { online, updateReady } = usePwa();
  const [offlineDismissed, setOfflineDismissed] = useState(false);
  const [updateDismissed, setUpdateDismissed] = useState(false);

  // Show the offline note again the next time the connection drops
  useEffect(() => {
    if (online) setOfflineDismissed(false);
  }, [online]);

  const showOffline = !online && !offlineDismissed;
  const showUpdate = updateReady && !updateDismissed;
  if (!showOffline && !showUpdate) return null;

  return (
    <div className="fixed left-0 right-0 bottom-24 z-40 flex flex-col items-center gap-2 px-4 pointer-events-none">
      {showOffline && (
        <div
          role="status"
          className="pointer-events-auto max-w-lg w-full flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-stone-900/90 dark:bg-stone-800/95 text-stone-50 shadow-lg backdrop-blur text-xs leading-relaxed"
        >
          <WifiOff className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          <span className="flex-1">
            <strong className="font-semibold">You're offline.</strong> Device voice, your journal, games and favourites
            still work. The Gemini voice (except lines already saved) and YouTube recordings need internet.
          </span>
          <button
            onClick={() => setOfflineDismissed(true)}
            aria-label="Dismiss"
            className="p-0.5 rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {showUpdate && (
        <div
          role="status"
          className="pointer-events-auto max-w-lg w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/95 dark:bg-stone-900/95 border border-orange-200 dark:border-stone-700 shadow-lg backdrop-blur text-xs text-stone-800 dark:text-stone-200"
        >
          <RefreshCw className="w-4 h-4 shrink-0 text-orange-600 dark:text-amber-300" />
          <span className="flex-1">A new version of Prana is ready.</span>
          <button
            onClick={applyUpdate}
            className="px-3 py-1.5 font-semibold rounded-lg btn-sunrise text-white cursor-pointer"
          >
            Refresh
          </button>
          <button
            onClick={() => setUpdateDismissed(true)}
            aria-label="Later"
            className="p-0.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
