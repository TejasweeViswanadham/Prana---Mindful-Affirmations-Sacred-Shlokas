import React, { useEffect, useRef, useState } from 'react';
import { Music2, Play, ExternalLink, AlertCircle } from 'lucide-react';
import { STOTRAM_RECORDINGS, musicAppLinks } from '../data/recordings';
import { soundEngine } from '../services/soundEngine';

interface StotramRecordingCardProps {
  stotramId: string;
  title: string;
}

const YT_ORIGINS = ['https://www.youtube-nocookie.com', 'https://www.youtube.com'];

/**
 * "Listen to the full recording" card: YouTube's official embedded player,
 * loaded only when the user taps play (no tracking or data use until then),
 * plus search links to Spotify / JioSaavn / YouTube Music.
 *
 * The recording and Prana's own voice never play over each other: starting the
 * video stops Prana (voice + background music), and starting Prana pauses the video.
 */
export const StotramRecordingCard: React.FC<StotramRecordingCardProps> = ({ stotramId, title }) => {
  const recordings = STOTRAM_RECORDINGS[stotramId] || [];
  const [selected, setSelected] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [embedBlocked, setEmbedBlocked] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const rec = recordings[Math.min(selected, recordings.length - 1)];
  const watchUrl = rec ? `https://www.youtube.com/watch?v=${rec.youtubeId}` : '';

  const postToPlayer = (message: object) => {
    // Address the YouTube player only, never "any window"
    iframeRef.current?.contentWindow?.postMessage(JSON.stringify(message), YT_ORIGINS[0]);
  };

  // Pause the video whenever Prana starts speaking or chanting
  useEffect(() => {
    if (!loaded) return;
    return soundEngine.subscribe(state => {
      if (state.status === 'playing') postToPlayer({ event: 'command', func: 'pauseVideo', args: [] });
    });
  }, [loaded]);

  // Sleep timer ended: pause the recording too
  useEffect(() => {
    if (!loaded) return;
    const onSleep = () => postToPlayer({ event: 'command', func: 'pauseVideo', args: [] });
    window.addEventListener('prana:sleep-timer-ended', onSleep);
    return () => window.removeEventListener('prana:sleep-timer-ended', onSleep);
  }, [loaded]);

  // Listen to the player: stop Prana when the video plays, detect blocked embeds
  useEffect(() => {
    if (!loaded) return;
    const onMessage = (e: MessageEvent) => {
      if (!YT_ORIGINS.includes(e.origin) || e.source !== iframeRef.current?.contentWindow) return;
      let data: { event?: string; info?: unknown } | null = null;
      try {
        data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }
      if (!data) return;
      const info = data.info as { playerState?: number } | number | undefined;
      const playerState =
        data.event === 'onStateChange' ? (info as number) : typeof info === 'object' ? info?.playerState : undefined;
      if (playerState === 1 && soundEngine.getState().status !== 'idle') soundEngine.stop();
      // 101 / 150: the uploader does not allow playback on other sites
      if (data.event === 'onError' && (info === 101 || info === 150)) setEmbedBlocked(true);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [loaded, selected]);

  if (!rec) return null;

  const choose = (i: number) => {
    setSelected(i);
    setEmbedBlocked(false);
  };

  const start = () => {
    soundEngine.stop(); // never overlap with Prana's own voice and soundscape
    setEmbedBlocked(false);
    setLoaded(true);
  };

  const embedSrc =
    `https://www.youtube-nocookie.com/embed/${rec.youtubeId}?autoplay=1&enablejsapi=1&rel=0&playsinline=1` +
    `&origin=${encodeURIComponent(window.location.origin)}`;

  return (
    <section
      aria-label="Full recording"
      className="rounded-2xl border border-rose-200/70 dark:border-stone-700/70 bg-gradient-to-br from-rose-50 via-orange-50 to-amber-50 dark:from-stone-800/60 dark:to-stone-800/40 p-4 sm:p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300 uppercase tracking-wider">
            <Music2 className="w-3.5 h-3.5" />
            <span>Listen to the full recording</span>
          </div>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            A sung version by devotional artists, played from YouTube.
          </p>
        </div>
        {recordings.length > 1 && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a recording">
            {recordings.map((r, i) => (
              <button
                key={r.youtubeId}
                onClick={() => choose(i)}
                aria-pressed={i === selected}
                className={`px-3 py-1 text-[11px] font-semibold rounded-full border transition-colors cursor-pointer ${
                  i === selected
                    ? 'btn-sunrise text-white border-transparent'
                    : 'bg-white/70 dark:bg-stone-900 border-rose-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-white'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative w-full max-w-2xl mx-auto overflow-hidden rounded-xl bg-stone-900 aspect-video shadow-md">
        {loaded && !embedBlocked ? (
          <iframe
            key={rec.youtubeId}
            ref={iframeRef}
            src={embedSrc}
            title={rec.title}
            className="absolute inset-0 w-full h-full"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => {
              // YouTube IFrame API handshake: subscribe to state changes and errors
              postToPlayer({ event: 'listening', id: rec.youtubeId, channel: 'widget' });
              postToPlayer({ event: 'command', func: 'addEventListener', args: ['onStateChange'] });
              postToPlayer({ event: 'command', func: 'addEventListener', args: ['onError'] });
            }}
          />
        ) : embedBlocked ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-stone-100">
            <AlertCircle className="w-6 h-6 text-amber-300" />
            <p className="text-sm">This recording can only be played on YouTube.</p>
            <a
              href={watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl btn-sunrise text-white text-xs font-semibold"
            >
              Watch on YouTube <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ) : (
          <button
            onClick={start}
            aria-label={`Play ${rec.title}`}
            className="group absolute inset-0 w-full h-full cursor-pointer"
          >
            {/* Local artwork instead of YouTube's thumbnail: nothing is fetched from Google until you press play */}
            <span className="absolute inset-0 bg-gradient-to-br from-amber-700 via-rose-800 to-violet-900 opacity-90 group-hover:opacity-100 transition-opacity" />
            <span className="absolute inset-0 flex items-center justify-center text-[9rem] leading-none text-white/10 select-none font-devanagari" aria-hidden="true">ॐ</span>
            <span className="absolute inset-0 bg-gradient-to-t from-stone-950/70 via-stone-950/10 to-transparent" />
            <span className="absolute right-3 top-3 text-[10px] font-medium text-white/80 bg-black/30 rounded-full px-2 py-0.5">
              Plays from YouTube
            </span>
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="w-16 h-16 rounded-full btn-sunrise text-white flex items-center justify-center shadow-xl group-hover:scale-105 transition-transform">
                <Play className="w-7 h-7 ml-1" fill="currentColor" />
              </span>
            </span>
            <span className="absolute left-4 right-4 bottom-3 text-left text-sm font-semibold text-white drop-shadow">
              {rec.title}
            </span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="text-stone-600 dark:text-stone-400">Also on:</span>
        {[{ name: 'YouTube', url: watchUrl }, ...musicAppLinks(title.replace(/\s*\(.*\)\s*/g, ' ').trim())].map(link => (
          <a
            key={link.name}
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-stone-700 bg-white/70 dark:bg-stone-900 text-stone-700 dark:text-stone-300 hover:bg-white dark:hover:bg-stone-800 font-medium"
          >
            {link.name}
            <ExternalLink className="w-3 h-3 opacity-60" />
          </a>
        ))}
      </div>
    </section>
  );
};
