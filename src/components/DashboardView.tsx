import React, { useEffect, useState } from 'react';
import { 
  Sparkles, 
  Lock, 
  Plus, 
  CheckCircle2, 
  ShieldCheck, 
  TrendingUp, 
  Heart, 
  Sun,
  Flame,
  Flower2,
  Compass
} from 'lucide-react';
import { DailyReflection, MoodRating, GuidedJournalEntry } from '../types';
import { EMOTION_TAGS } from '../data/library';
import { D3EmotionalTrendChart } from './D3EmotionalTrendChart';
import { GuidedJournal } from './GuidedJournal';
import { ThreeGoodThingsForm } from './ThreeGoodThingsForm';
import { activityLog, localDateKey } from '../services/activityLog';

interface DashboardViewProps {
  reflections: DailyReflection[];
  /** Resolves true once the entry is really stored (false if the journal is locked) */
  onSaveReflection: (reflection: DailyReflection) => Promise<boolean>;
  guidedJournals?: GuidedJournalEntry[];
  onSaveGuidedJournal?: (entry: GuidedJournalEntry) => Promise<boolean>;
  onDeleteGuidedJournal?: (id: string) => void;
  onOpenSecurity: () => void;
  isVaultLocked: boolean;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  reflections,
  onSaveReflection,
  guidedJournals = [],
  onSaveGuidedJournal,
  onDeleteGuidedJournal,
  onOpenSecurity,
  isVaultLocked,
}) => {
  const [timeRange, setTimeRange] = useState<'7' | '14' | '30'>('30');
  const [showReflectionForm, setShowReflectionForm] = useState(false);

  // Form states for quick daily reflection
  const todayStr = localDateKey();
  const [moodRating, setMoodRating] = useState<MoodRating>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Peaceful', 'Radiant', 'Abundant']);
  const [morningIntention, setMorningIntention] = useState('');
  const [gratitude1, setGratitude1] = useState('');
  const [gratitude2, setGratitude2] = useState('');
  const [gratitude3, setGratitude3] = useState('');
  const [eveningReflection, setEveningReflection] = useState('');
  const [beautyGlowNote, setBeautyGlowNote] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Totals come from what was really played on this device (see activityLog)
  const [activity, setActivity] = useState(() => activityLog.totals());
  useEffect(() => activityLog.subscribe(() => setActivity(activityLog.totals())), []);
  const totalMinutes = Math.round(activity.seconds / 60);
  const totalAffirmations = activity.affirmations;
  const totalShlokas = activity.chants;
  const avgMood = reflections.length > 0
    ? (reflections.reduce((acc, r) => acc + r.moodRating, 0) / reflections.length).toFixed(1)
    : '–';

  // Emotion frequency
  const tagCounts: Record<string, number> = {};
  reflections.forEach(r => {
    r.emotionTags.forEach(tag => {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });
  });
  const sortedTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const handleToggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = activityLog.today();
    const gratitudes = [gratitude1, gratitude2, gratitude3].filter(g => g.trim().length > 0);
    
    const combinedIntention = beautyGlowNote.trim()
      ? `${morningIntention.trim() || 'Radiating peace and abundance.'} (Beauty & Glow: ${beautyGlowNote.trim()})`
      : morningIntention.trim() || 'I welcome boundless peace, beauty, and radiant abundance today.';

    const newEntry: DailyReflection = {
      id: 'ref_' + Date.now(),
      date: todayStr,
      timestamp: Date.now(),
      moodRating,
      primaryEmotion: selectedTags[0] || 'Luminous Peace',
      emotionTags: selectedTags,
      morningIntention: combinedIntention,
      gratitudeList: gratitudes.length > 0 ? gratitudes : ['Sacred morning breath and glowing sunlight'],
      eveningReflection: eveningReflection.trim(),
      // Today's real practice, not invented numbers
      affirmationsListened: today.affirmations,
      shlokasChanted: today.chants,
      mindfulMinutes: Math.round(today.seconds / 60)
    };

    // Only celebrate once it is really stored (a locked journal refuses the save)
    if (!(await onSaveReflection(newEntry))) return;
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      setShowReflectionForm(false);
    }, 1200);
  };

  return (
    <div className="space-y-10 pb-28">
      {isVaultLocked && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-100">
          <div className="flex items-center gap-2 text-sm">
            <Lock className="w-4 h-4 shrink-0" />
            <span>Your journal is locked. Entries are hidden until you unlock it, and nothing new can be saved.</span>
          </div>
          <button onClick={onOpenSecurity} className="shrink-0 px-3.5 py-1.5 text-xs font-semibold rounded-lg btn-sunrise text-white cursor-pointer">
            Unlock
          </button>
        </div>
      )}

      {/* Header Banner with Soothing Sanctuary Aesthetic */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl glass-card border border-stone-200/80 dark:border-stone-800/80 shadow-2xs">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-stone-500" />
            <span>Emotional Trajectory &amp; Radiant Growth</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-medium text-stone-900 dark:text-stone-50 mt-1">
            Your Inner Sanctuary &amp; 30-Day Trend
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1 max-w-xl">
            A dynamic D3 visualization tracking your 30-day emotional resonance, morning intentions, and manifestations for beauty, peace, and abundance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              const el = document.getElementById('gratitude-journal-section') || document.getElementById('three-good-things-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-stone-800 dark:text-stone-200 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 rounded-xl shadow-2xs transition-all cursor-pointer"
          >
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500/20" />
            <span>Daily Gratitude Journal</span>
          </button>

          <button
            onClick={() => setShowReflectionForm(!showReflectionForm)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold btn-sunrise rounded-xl shadow-xs transition-all cursor-pointer text-white"
          >
            <Plus className="w-4 h-4" />
            <span>{showReflectionForm ? 'Close Reflection' : 'Daily Check-In & Glow'}</span>
          </button>
        </div>
      </div>

      {/* Quick Daily Reflection Form (Drawer / Card) */}
      {showReflectionForm && (
        <section className="glass-card border border-stone-200/90 dark:border-stone-800/90 rounded-3xl p-6 sm:p-8 shadow-md transition-all">
          <form onSubmit={handleSaveForm} className="space-y-6">
            <div className="flex items-center justify-between border-b border-stone-200/80 dark:border-stone-800/80 pb-4">
              <div>
                <h3 className="text-xl font-serif font-medium text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <Flower2 className="w-5 h-5 text-stone-600 dark:text-stone-400" />
                  <span>Today's Conscious Reflection ({todayStr})</span>
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Kept only on this device. Add a passphrase in Privacy settings to lock it.
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 px-3 py-1 rounded-full font-medium border border-stone-200 dark:border-stone-700">
                <ShieldCheck className="w-3.5 h-3.5 text-stone-500" />
                <span>Encrypted Vault</span>
              </div>
            </div>

            {/* Emotional Score Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                Current Emotional Vibration (1 to 5)
              </label>
              <div className="grid grid-cols-5 gap-2 sm:gap-3">
                {[
                  { score: 1 as MoodRating, label: 'Heavy / Weary' },
                  { score: 2 as MoodRating, label: 'Gentle Rest' },
                  { score: 3 as MoodRating, label: 'Centered Peace' },
                  { score: 4 as MoodRating, label: 'Harmonious Flow' },
                  { score: 5 as MoodRating, label: 'Radiant Bliss & Glow' },
                ].map((item) => (
                  <button
                    key={item.score}
                    type="button"
                    onClick={() => setMoodRating(item.score)}
                    className={`p-3 text-center rounded-2xl border transition-all cursor-pointer ${
                      moodRating === item.score
                        ? 'btn-sunrise text-white font-semibold shadow-xs border-transparent scale-102'
                        : 'bg-stone-50 dark:bg-stone-800/80 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:border-stone-400'
                    }`}
                  >
                    <div className="text-lg font-serif font-bold">{item.score}</div>
                    <div className="text-[10px] mt-0.5 truncate">{item.label}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Emotion Feeling Tags */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                Select Feeling States
              </label>
              <div className="flex flex-wrap gap-2">
                {EMOTION_TAGS.concat(['Luminous', 'Glow', 'Abundant']).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                      selectedTags.includes(tag)
                        ? 'btn-sunrise text-white border-transparent shadow-2xs'
                        : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-700'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Morning Intention & Beauty Glow Intention */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-stone-500" />
                  <span>Morning Manifestation &amp; Abundance Intention</span>
                </label>
                <textarea
                  rows={3}
                  value={morningIntention}
                  onChange={(e) => setMorningIntention(e.target.value)}
                  placeholder="e.g., I attract boundless abundance, speak truth with effortless grace, and align with high vibration."
                  className="w-full px-3.5 py-2.5 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-stone-500" />
                  <span>Beauty &amp; Cellular Glow Affirmation</span>
                </label>
                <textarea
                  rows={3}
                  value={beautyGlowNote}
                  onChange={(e) => setBeautyGlowNote(e.target.value)}
                  placeholder="e.g., My skin radiates with youthful freshness; I carry an irresistible magnetic charm and divine light."
                  className="w-full px-3.5 py-2.5 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400"
                />
              </div>
            </div>

            {/* Three Gratitudes */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                Three Daily Gratitudes
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={gratitude1}
                  onChange={(e) => setGratitude1(e.target.value)}
                  placeholder="1. The morning sunlight"
                  className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400"
                />
                <input
                  type="text"
                  value={gratitude2}
                  onChange={(e) => setGratitude2(e.target.value)}
                  placeholder="2. Deep soothing breath"
                  className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400"
                />
                <input
                  type="text"
                  value={gratitude3}
                  onChange={(e) => setGratitude3(e.target.value)}
                  placeholder="3. Abundant blessings received"
                  className="w-full px-3 py-2 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400"
                />
              </div>
            </div>

            {/* Evening Reflection */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                Evening Surrender &amp; Restorative Release
              </label>
              <textarea
                rows={2}
                value={eveningReflection}
                onChange={(e) => setEveningReflection(e.target.value)}
                placeholder="What peace did you discover today? Surrender into deep, replenishing rest."
                className="w-full px-3.5 py-2.5 text-xs bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400"
              />
            </div>

            {/* Submit Action */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowReflectionForm(false)}
                className="px-4 py-2 text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={savedSuccess}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-semibold btn-sunrise text-white rounded-xl shadow-xs transition-all cursor-pointer"
              >
                {savedSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
                    <span>Saved &amp; Encrypted</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Save to Private Encrypted Vault</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Soothing Metric KPI Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Average Resonance */}
        <div className="p-5 rounded-2xl glass-card border border-stone-200/80 dark:border-stone-800/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-600 dark:text-stone-400 font-semibold">Average Resonance</span>
            <Sparkles className="w-4 h-4 text-stone-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-serif font-bold text-stone-900 dark:text-stone-100 font-mono tabular-nums">
              {avgMood}
            </span>
            <span className="text-xs text-stone-500">/ 5.0</span>
          </div>
          <div className="text-[11px] text-stone-500 mt-1">
            {reflections.length > 0 ? 'Average mood of your check-ins' : 'Appears after your first check-in'}
          </div>
        </div>

        {/* Card 2: Mindful Minutes */}
        <div className="p-5 rounded-2xl glass-card border border-stone-200/80 dark:border-stone-800/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-600 dark:text-stone-400 font-semibold">Mindful Presence</span>
            <Sun className="w-4 h-4 text-stone-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-serif font-bold text-stone-900 dark:text-stone-100 font-mono tabular-nums">
              {totalMinutes}
            </span>
            <span className="text-xs text-stone-500">min</span>
          </div>
          <div className="text-[11px] text-stone-500 mt-1">Time spent listening</div>
        </div>

        {/* Card 3: Affirmations Spoken */}
        <div className="p-5 rounded-2xl glass-card border border-stone-200/80 dark:border-stone-800/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-600 dark:text-stone-400 font-semibold">Affirmations Recited</span>
            <Flame className="w-4 h-4 text-stone-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-serif font-bold text-stone-900 dark:text-stone-100 font-mono tabular-nums">
              {totalAffirmations}
            </span>
            <span className="text-xs text-stone-500">spoken</span>
          </div>
          <div className="text-[11px] text-stone-500 mt-1">Subconscious rewiring</div>
        </div>

        {/* Card 4: Vedic Shlokas */}
        <div className="p-5 rounded-2xl glass-card border border-stone-200/80 dark:border-stone-800/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-600 dark:text-stone-400 font-semibold">Sacred Chants</span>
            <Compass className="w-4 h-4 text-stone-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-serif font-bold text-stone-900 dark:text-stone-100 font-mono tabular-nums">
              {totalShlokas}
            </span>
            <span className="text-xs text-stone-500">completed</span>
          </div>
          <div className="text-[11px] text-stone-500 mt-1">Shlokas &amp; stotras recited</div>
        </div>
      </section>

      {/* D3-Based Emotional Progress Line Chart for Past 30 Days */}
      <section className="glass-card border border-stone-200/80 dark:border-stone-800/80 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-serif font-medium text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-stone-600 dark:text-stone-400" />
              <span>30-Day Emotional Trajectory &amp; Resonance Trends</span>
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Powered by D3.js with monotonic spline smoothing and interactive point inspection
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-stone-100 dark:bg-stone-800 rounded-xl">
            {(['7', '14', '30'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  timeRange === r
                    ? 'btn-sunrise text-white shadow-2xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                Last {r} Days
              </button>
            ))}
          </div>
        </div>

        {/* D3 Chart Component */}
        <D3EmotionalTrendChart reflections={reflections} days={parseInt(timeRange, 10)} />
      </section>

      {/* Daily Gratitude Journal Section (3 Things I'm Thankful For) with Local AES Encryption */}
      <div id="three-good-things-section">
        <ThreeGoodThingsForm
          onSaveToJournal={onSaveGuidedJournal || (async () => false)}
          onSaveReflection={onSaveReflection}
          onDeleteEntry={onDeleteGuidedJournal}
          isVaultLocked={isVaultLocked}
          onOpenSecurity={onOpenSecurity}
          existingEntries={guidedJournals}
          reflections={reflections}
        />
      </div>

      {/* Deep Guided Journal with Category-Adaptive Inquiries & AES Encryption */}
      <GuidedJournal
        savedJournals={guidedJournals}
        onSaveJournal={onSaveGuidedJournal || (async () => false)}
        onDeleteJournal={onDeleteGuidedJournal}
        isVaultLocked={isVaultLocked}
      />

      {/* Two Column Grid: Top Feelings Distribution & Recent Intentions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Top Feelings Distribution */}
        <section className="lg:col-span-5 glass-card border border-stone-200/80 dark:border-stone-800/80 rounded-3xl p-6 space-y-4 shadow-2xs">
          <div>
            <h4 className="text-base font-serif font-medium text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Heart className="w-4 h-4 text-stone-500" />
              <span>Feeling Frequencies</span>
            </h4>
            <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
              Predominant feeling states experienced during daily practice
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {sortedTags.length === 0 && (
              <p className="text-xs text-stone-500 dark:text-stone-400 italic py-4">
                Your most common feelings will show here once you have a few check-ins.
              </p>
            )}
            {sortedTags.map(([tag, count]) => {
              const maxCount = sortedTags[0][1] || 1;
              const barPercent = Math.round((count / maxCount) * 100);

              return (
                <div key={tag} className="space-y-1">
                  <div className="flex justify-between text-xs text-stone-700 dark:text-stone-300">
                    <span className="font-semibold">{tag}</span>
                    <span className="font-mono tabular-nums text-stone-500 dark:text-stone-400">
                      {count} {count === 1 ? 'reflection' : 'reflections'}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                    <div
                      className="h-full bg-stone-700 dark:bg-stone-300 rounded-full transition-all duration-700"
                      style={{ width: `${barPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Privacy & Encryption Security Badge */}
          <div className="mt-6 pt-4 border-t border-stone-200/80 dark:border-stone-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-stone-500" />
              <span className="text-xs text-stone-600 dark:text-stone-400 font-medium">
                Stored only on this device
              </span>
            </div>
            <button
              onClick={onOpenSecurity}
              className="text-xs font-semibold text-stone-700 dark:text-stone-300 hover:underline cursor-pointer"
            >
              Privacy options
            </button>
          </div>
        </section>

        {/* Right: Chronological Reflection Timeline */}
        <section className="lg:col-span-7 glass-card border border-stone-200/80 dark:border-stone-800/80 rounded-3xl p-6 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-base font-serif font-medium text-stone-900 dark:text-stone-100 flex items-center gap-2">
                <Sun className="w-4 h-4 text-stone-500" />
                <span>Recent Intentions &amp; Glow Notes</span>
              </h4>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Past reflections and gratitude affirmations
              </p>
            </div>
            <span className="text-xs text-stone-500 font-mono tabular-nums">
              {reflections.length} entries
            </span>
          </div>

          <div className="space-y-3.5 pt-2">
            {reflections.length === 0 && (
              <div className="p-6 rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 text-center space-y-3">
                <p className="text-sm text-stone-600 dark:text-stone-400">
                  {isVaultLocked ? 'Unlock your journal to see your entries.' : 'No check-ins yet. Your first one takes about a minute.'}
                </p>
                {!isVaultLocked && (
                  <button
                    onClick={() => setShowReflectionForm(true)}
                    className="px-4 py-2 text-xs font-semibold rounded-xl btn-sunrise text-white cursor-pointer"
                  >
                    Do today's check-in
                  </button>
                )}
              </div>
            )}
            {reflections.slice(0, 4).map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-2xl bg-stone-50/90 dark:bg-stone-950/60 border border-stone-200/70 dark:border-stone-800/70 space-y-2 shadow-2xs"
              >
                <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
                  <span className="font-semibold text-stone-800 dark:text-stone-200 font-mono">
                    {r.date}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-stone-200/80 dark:bg-stone-800 text-stone-700 dark:text-stone-300">
                      Vibration: {r.moodRating}/5
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-stone-700 dark:text-stone-300 font-medium">{r.primaryEmotion}</span>
                  </div>
                </div>

                <div className="text-sm font-serif text-stone-900 dark:text-stone-100 leading-relaxed">
                  "{r.morningIntention}"
                </div>

                {r.gratitudeList && r.gratitudeList.length > 0 && (
                  <div className="text-xs text-stone-600 dark:text-stone-400 pt-1.5 border-t border-stone-200/60 dark:border-stone-800/60">
                    <span className="font-medium text-stone-700 dark:text-stone-300">Grateful for:</span>{' '}
                    {r.gratitudeList.join(' · ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
