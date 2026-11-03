import React from 'react';
import { 
  Heart, 
  Play, 
  Pause, 
  WifiOff, 
  Download, 
  CheckCircle2, 
  Headphones, 
  Sparkles,
  BookOpen
} from 'lucide-react';
import { Affirmation, Shloka, Stotram } from '../types';

interface FavoritesViewProps {
  favoriteAffirmations: Affirmation[];
  favoriteShlokas: Shloka[];
  favoriteStotras?: Stotram[];
  currentTrackId: string | null;
  isPlaying: boolean;
  isPaused: boolean;
  onPlayTrack: (item: Affirmation | Shloka | Stotram, type: 'affirmation' | 'shloka' | 'stotram') => void;
  onRemoveFavorite: (id: string) => void;
  onPlayAllFavorites: () => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  favoriteAffirmations,
  favoriteShlokas,
  favoriteStotras = [],
  currentTrackId,
  isPlaying,
  isPaused,
  onPlayTrack,
  onRemoveFavorite,
  onPlayAllFavorites,
}) => {
  const totalCount = favoriteAffirmations.length + favoriteShlokas.length + favoriteStotras.length;

  return (
    <div className="space-y-10 pb-28">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
            <WifiOff className="w-3.5 h-3.5 text-stone-500" />
            <span>Offline Sanctuary Storage</span>
          </div>
          <h1 className="text-3xl font-serif font-medium text-stone-900 dark:text-stone-50 mt-1">
            Saved Offline Practice
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Your sacred selections are cached directly on your device. Listen anywhere without an internet connection.
          </p>
        </div>

        {totalCount > 0 && (
          <button
            onClick={onPlayAllFavorites}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold btn-sunrise rounded-xl shadow-sm transition-all cursor-pointer text-white"
          >
            <Headphones className="w-4 h-4" />
            <span>Play All Saved ({totalCount})</span>
          </button>
        )}
      </div>

      {totalCount === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-stone-50 dark:bg-stone-900/40 border border-stone-200/80 dark:border-stone-800/80">
          <Heart className="w-8 h-8 mx-auto text-stone-400" />
          <h3 className="text-lg font-serif font-medium text-stone-900 dark:text-stone-100 mt-3">
            No Saved Affirmations Yet
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 max-w-sm mx-auto mt-2 leading-relaxed">
            Tap the heart icon on any daily affirmation or Vedic shloka to save it for offline listening and daily reflection.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Favorite Grand Stotras Section */}
          {favoriteStotras.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-serif font-medium text-stone-900 dark:text-stone-100">
                  Saved Grand Stotras ({favoriteStotras.length})
                </h3>
                <span className="text-xs text-stone-600 dark:text-stone-400">
                  Sacred Stotram Sanctuaries
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favoriteStotras.map((stotra) => {
                  const isThisActive = currentTrackId === stotra.id && (isPlaying || isPaused);
                  const isThisPlaying = isThisActive && isPlaying;
                  return (
                    <article
                      key={stotra.id}
                      className="p-5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800/80 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
                          <span className="font-semibold text-stone-800 dark:text-stone-200">{stotra.title}</span>
                          <span className="font-telugu">{stotra.teluguTitle}</span>
                        </div>
                        <p className="mt-2 text-xs text-stone-600 dark:text-stone-400 line-clamp-2">
                          {stotra.englishMeaning || stotra.significance}
                        </p>
                        <div className="mt-2 flex items-center gap-2 text-[11px] text-stone-500">
                          <span>{stotra.verses.length} Verses</span>
                          <span>•</span>
                          <span>{stotra.deity}</span>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-stone-200/60 dark:border-stone-800/60 flex items-center justify-between">
                        <button
                          onClick={() => onPlayTrack(stotra, 'stotram')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                            isThisPlaying
                              ? 'btn-sunrise text-white'
                              : 'bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-300 dark:hover:bg-stone-700'
                          }`}
                        >
                          {isThisPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          <span>{isThisPlaying ? 'Pause' : isThisActive ? 'Resume' : 'Chant Stotram'}</span>
                        </button>

                        <button
                          onClick={() => onRemoveFavorite(stotra.id)}
                          title="Remove from saved"
                          className="p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-md transition-colors cursor-pointer"
                        >
                          <Heart className="w-4 h-4 fill-current" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Favorite Shlokas Section */}
          {favoriteShlokas.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-serif font-medium text-stone-900 dark:text-stone-100">
                  Saved Vedic Shlokas &amp; Chants ({favoriteShlokas.length})
                </h3>
                <span className="text-xs text-stone-600 dark:text-stone-400">
                  Ready for offline Japa
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {favoriteShlokas.map((shloka) => {
                  const isThisActive = currentTrackId === shloka.id && (isPlaying || isPaused);
                  const isThisPlaying = isThisActive && isPlaying;
                  return (
                    <article
                      key={shloka.id}
                      className="p-5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800/80 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
                          <span className="font-semibold text-stone-800 dark:text-stone-200">{shloka.title}</span>
                          <span>{shloka.tradition}</span>
                        </div>
                        <div className="font-devanagari text-lg text-stone-900 dark:text-stone-100 mt-2 font-medium">
                          {shloka.devanagari}
                        </div>
                        <p className="text-sm font-translit text-stone-600 dark:text-stone-400 mt-2 leading-relaxed">
                          {shloka.transliteration}
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-stone-200/60 dark:border-stone-800/60 flex items-center justify-between">
                        <button
                          onClick={() => onPlayTrack(shloka, 'shloka')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                            isThisPlaying
                              ? 'btn-sunrise text-white'
                              : 'bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-300 dark:hover:bg-stone-700'
                          }`}
                        >
                          {isThisPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          <span>{isThisPlaying ? 'Pause' : isThisActive ? 'Resume' : 'Chant Aloud'}</span>
                        </button>

                        <button
                          onClick={() => onRemoveFavorite(shloka.id)}
                          title="Remove from saved"
                          className="p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-md transition-colors"
                        >
                          <Heart className="w-4 h-4 fill-current" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Favorite Affirmations Section */}
          {favoriteAffirmations.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-serif font-medium text-stone-900 dark:text-stone-100">
                  Saved Affirmations ({favoriteAffirmations.length})
                </h3>
                <span className="text-xs text-stone-600 dark:text-stone-400">
                  Available anytime offline
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {favoriteAffirmations.map((aff) => {
                  const isThisActive = currentTrackId === aff.id && (isPlaying || isPaused);
                  const isThisPlaying = isThisActive && isPlaying;
                  return (
                    <article
                      key={aff.id}
                      className="p-5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/80 dark:border-stone-800/80 flex flex-col justify-between"
                    >
                      <div>
                        <div className="text-xs text-stone-600 dark:text-stone-400 font-medium">
                          {aff.focusArea}
                        </div>
                        <p className="mt-3 text-base font-serif text-stone-900 dark:text-stone-100 leading-snug">
                          "{aff.text}"
                        </p>
                      </div>

                      <div className="mt-4 pt-3 border-t border-stone-200/60 dark:border-stone-800/60 flex items-center justify-between">
                        <button
                          onClick={() => onPlayTrack(aff, 'affirmation')}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                            isThisPlaying
                              ? 'btn-sunrise text-white'
                              : 'bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-300 dark:hover:bg-stone-700'
                          }`}
                        >
                          {isThisPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          <span>{isThisPlaying ? 'Pause' : isThisActive ? 'Resume' : 'Listen'}</span>
                        </button>

                        <button
                          onClick={() => onRemoveFavorite(aff.id)}
                          title="Remove from saved"
                          className="p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-md transition-colors"
                        >
                          <Heart className="w-4 h-4 fill-current" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
