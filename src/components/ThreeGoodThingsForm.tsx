import React, { useState } from 'react';
import { 
  Sparkles, 
  Lock, 
  ShieldCheck, 
  CheckCircle2, 
  Heart, 
  Sun, 
  Flame, 
  Smile, 
  RotateCcw, 
  Lightbulb,
  ChevronDown,
  ChevronUp,
  BookmarkCheck,
  Flower2
} from 'lucide-react';
import { GuidedJournalEntry, MoodRating, DailyReflection } from '../types';

interface ThreeGoodThingsFormProps {
  onSaveToJournal: (entry: GuidedJournalEntry) => void;
  onSaveReflection?: (reflection: DailyReflection) => void;
  isVaultLocked?: boolean;
  onOpenSecurity?: () => void;
  existingEntries?: GuidedJournalEntry[];
}

const INSPIRATION_CHIPS = [
  'A refreshing cup of tea',
  'Morning sunlight & clear sky',
  'A comforting deep breath',
  'A compliment on my radiant glow',
  'Unexpected financial abundance',
  'A loved one’s laugh or text',
  'Overcoming doubt or fatigue',
  'A peaceful evening walk',
  'Quiet meditation stillness',
  'Nutritious meal honoring body'
];

export const ThreeGoodThingsForm: React.FC<ThreeGoodThingsFormProps> = ({
  onSaveToJournal,
  onSaveReflection,
  isVaultLocked = false,
  onOpenSecurity,
  existingEntries = []
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'write' | 'recent'>('write');

  // Three Good Things states
  const [item1, setItem1] = useState('');
  const [why1, setWhy1] = useState('');

  const [item2, setItem2] = useState('');
  const [why2, setWhy2] = useState('');

  const [item3, setItem3] = useState('');
  const [why3, setWhy3] = useState('');

  // Emotional Vibration & Tags
  const [moodRating, setMoodRating] = useState<MoodRating>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Grateful', 'Abundant', 'Radiant Glow']);

  const todayStr = new Date().toISOString().slice(0, 10);

  // Filter 3 Good Things entries from existing guided journals
  const threeGoodThingsHistory = existingEntries.filter(
    e => e.tags.includes('3 Good Things') || e.promptQuestion.includes('3 Good Things')
  );

  const handleToggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      if (selectedTags.length > 1) {
        setSelectedTags(selectedTags.filter(t => t !== tag));
      }
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleApplyInspiration = (chip: string) => {
    if (!item1.trim()) {
      setItem1(chip);
    } else if (!item2.trim()) {
      setItem2(chip);
    } else if (!item3.trim()) {
      setItem3(chip);
    } else {
      setItem3(chip);
    }
  };

  const handleResetForm = () => {
    setItem1('');
    setWhy1('');
    setItem2('');
    setWhy2('');
    setItem3('');
    setWhy3('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!item1.trim() || !item2.trim() || !item3.trim()) {
      return;
    }

    const structuredThings = [
      { thing: item1.trim(), why: why1.trim() || 'Filled my heart with stillness and gratitude.' },
      { thing: item2.trim(), why: why2.trim() || 'A reminder of life’s natural kindness and grace.' },
      { thing: item3.trim(), why: why3.trim() || 'Affirmed my worth, presence, and radiant abundance.' }
    ];

    const formattedContent = [
      `🌟 1. ${structuredThings[0].thing}`,
      `   └ Why it was good: ${structuredThings[0].why}`,
      ``,
      `🌟 2. ${structuredThings[1].thing}`,
      `   └ Why it was good: ${structuredThings[1].why}`,
      ``,
      `🌟 3. ${structuredThings[2].thing}`,
      `   └ Why it was good: ${structuredThings[2].why}`
    ].join('\n');

    const totalWords = formattedContent.split(/\s+/).filter(w => w.length > 0).length;

    const journalEntry: GuidedJournalEntry = {
      id: 'journal_3gt_' + Date.now(),
      timestamp: Date.now(),
      date: todayStr,
      category: 'gratitude',
      promptQuestion: '3 Good Things: Three Daily Blessings & Why They Happened',
      responseContent: formattedContent,
      moodRating,
      tags: Array.from(new Set(['3 Good Things', 'Daily Gratitude', ...selectedTags])),
      isEncrypted: true,
      wordCount: totalWords,
      threeGoodThings: structuredThings
    };

    // Save to encrypted guided journal collection
    onSaveToJournal(journalEntry);

    // Also mirror gratitude into daily reflections if handler is present
    if (onSaveReflection) {
      const dailyReflection: DailyReflection = {
        id: 'ref_3gt_' + Date.now(),
        date: todayStr,
        timestamp: Date.now(),
        moodRating,
        primaryEmotion: selectedTags[0] || 'Deep Gratitude',
        emotionTags: selectedTags,
        morningIntention: `Honoring 3 Good Things: ${structuredThings[0].thing}`,
        gratitudeList: [structuredThings[0].thing, structuredThings[1].thing, structuredThings[2].thing],
        eveningReflection: `Reflected on 3 good things today. The mind rests anchored in grace and peace.`,
        affirmationsListened: 3,
        shlokasChanted: 1,
        mindfulMinutes: 10,
        guidedJournalNotes: formattedContent
      };
      onSaveReflection(dailyReflection);
    }

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      handleResetForm();
    }, 2000);
  };

  const isFormValid = item1.trim().length > 0 && item2.trim().length > 0 && item3.trim().length > 0;

  return (
    <section className="bg-white/95 dark:bg-stone-900/90 border border-stone-200/80 dark:border-stone-800/80 rounded-3xl p-6 sm:p-8 shadow-2xs transition-all duration-300">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200/80 dark:border-stone-800/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
            <Sparkles className="w-4 h-4 text-stone-500" />
            <span>Mindful Gratitude Science</span>
            <span className="text-stone-300 dark:text-stone-700">·</span>
            <span className="text-stone-600 dark:text-stone-400 font-medium">AES-256 Vault Encrypted</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-medium text-stone-900 dark:text-stone-50 mt-1 flex items-center gap-2.5">
            <span>'3 Good Things' Daily Practice</span>
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-1 max-w-2xl leading-relaxed">
            Record three meaningful moments from today and reflect on why they occurred. This clinically supported positive psychology exercise re-centers awareness on blessings, abundance, and peace.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          {threeGoodThingsHistory.length > 0 && (
            <div className="flex items-center bg-stone-100 dark:bg-stone-800 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => { setActiveTab('write'); setIsExpanded(true); }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'write'
                    ? 'bg-stone-900 text-stone-100 dark:bg-stone-100 dark:text-stone-900 shadow-2xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                Today's 3
              </button>
              <button
                type="button"
                onClick={() => { setActiveTab('recent'); setIsExpanded(true); }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'recent'
                    ? 'bg-stone-900 text-stone-100 dark:bg-stone-100 dark:text-stone-900 shadow-2xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                Past Vault ({threeGoodThingsHistory.length})
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 cursor-pointer transition-colors"
            title={isExpanded ? 'Collapse Form' : 'Expand Form'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isExpanded && activeTab === 'write' && (
        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Quick Inspiration Chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-stone-500" />
                <span>Need Inspiration? Tap to Seed:</span>
              </span>
              <span className="text-[11px] text-stone-500 dark:text-stone-400">
                Tap any idea to populate an empty field
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {INSPIRATION_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleApplyInspiration(chip)}
                  className="px-2.5 py-1 text-xs rounded-lg bg-stone-50 dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 transition-colors cursor-pointer"
                >
                  + {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Three Good Things Inputs */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: First Good Thing */}
            <div className="p-5 rounded-2xl bg-stone-50/90 dark:bg-stone-800/80 border border-stone-200/80 dark:border-stone-700/80 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-stone-800 dark:bg-stone-200 text-stone-50 dark:text-stone-900 font-serif font-bold text-xs shadow-2xs">
                    1
                  </span>
                  <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
                    Morning / Serenity
                  </span>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-800 dark:text-stone-200">
                    What was the first good thing? <span className="text-stone-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={item1}
                    onChange={(e) => setItem1(e.target.value)}
                    placeholder="e.g., Felt revitalized by morning sunlight and birdsong"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-stone-600 dark:text-stone-400">
                    Why did it happen / why did it matter?
                  </label>
                  <textarea
                    rows={2}
                    value={why1}
                    onChange={(e) => setWhy1(e.target.value)}
                    placeholder="e.g., I chose to step away from screens and breathe deeply, which grounded my nervous system."
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400 resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Card 2: Second Good Thing */}
            <div className="p-5 rounded-2xl bg-stone-50/90 dark:bg-stone-800/80 border border-stone-200/80 dark:border-stone-700/80 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-stone-800 dark:bg-stone-200 text-stone-50 dark:text-stone-900 font-serif font-bold text-xs shadow-2xs">
                    2
                  </span>
                  <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
                    Connection / Grace
                  </span>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-800 dark:text-stone-200">
                    What was a second good thing? <span className="text-stone-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={item2}
                    onChange={(e) => setItem2(e.target.value)}
                    placeholder="e.g., A warm smile and kind message from an old friend"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-stone-600 dark:text-stone-400">
                    Why did it happen / why did it matter?
                  </label>
                  <textarea
                    rows={2}
                    value={why2}
                    onChange={(e) => setWhy2(e.target.value)}
                    placeholder="e.g., Cultivating genuine kindness ripples back; it reaffirmed that I am surrounded by love."
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400 resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Card 3: Third Good Thing */}
            <div className="p-5 rounded-2xl bg-stone-50/90 dark:bg-stone-800/80 border border-stone-200/80 dark:border-stone-700/80 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-stone-800 dark:bg-stone-200 text-stone-50 dark:text-stone-900 font-serif font-bold text-xs shadow-2xs">
                    3
                  </span>
                  <span className="text-[11px] font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
                    Glow &amp; Abundance
                  </span>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-stone-800 dark:text-stone-200">
                    What was a third good thing? <span className="text-stone-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={item3}
                    onChange={(e) => setItem3(e.target.value)}
                    placeholder="e.g., Felt radiant confidence and completed my creative work"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-stone-600 dark:text-stone-400">
                    Why did it happen / why did it matter?
                  </label>
                  <textarea
                    rows={2}
                    value={why3}
                    onChange={(e) => setWhy3(e.target.value)}
                    placeholder="e.g., I trusted my intuition and allowed abundance to flow without second-guessing myself."
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400 resize-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Emotional Resonance & Tags */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-stone-500" />
                <span>Today's Emotional Vibration (1 to 5)</span>
              </label>
              <div className="grid grid-cols-5 gap-2">
                {[
                  { lvl: 1 as MoodRating, label: 'Gentle' },
                  { lvl: 2 as MoodRating, label: 'Restful' },
                  { lvl: 3 as MoodRating, label: 'Centered' },
                  { lvl: 4 as MoodRating, label: 'Joyful' },
                  { lvl: 5 as MoodRating, label: 'Radiant' },
                ].map((item) => (
                  <button
                    key={item.lvl}
                    type="button"
                    onClick={() => setMoodRating(item.lvl)}
                    className={`p-2 text-center rounded-xl border transition-all cursor-pointer ${
                      moodRating === item.lvl
                        ? 'bg-stone-900 text-stone-100 dark:bg-stone-100 dark:text-stone-900 font-bold shadow-2xs border-transparent'
                        : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:border-stone-400'
                    }`}
                  >
                    <div className="font-serif font-bold text-sm">{item.lvl}</div>
                    <div className="text-[9px] truncate">{item.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-stone-500" />
                <span>Gratitude &amp; Feeling States</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {['Grateful', 'Abundant', 'Radiant Glow', 'Peaceful', 'Blessed', 'Serene', 'Protected', 'Inspired'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                      selectedTags.includes(tag)
                        ? 'bg-stone-900 text-stone-100 dark:bg-stone-100 dark:text-stone-900 border-transparent shadow-2xs'
                        : 'bg-stone-50 dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:border-stone-400'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Encryption Notice and Action Buttons */}
          <div className="pt-4 border-t border-stone-200/80 dark:border-stone-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 px-3.5 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700">
              <ShieldCheck className="w-4 h-4 text-stone-500 shrink-0" />
              <span>
                Zero-knowledge local encryption. Stored safely in your private journal vault.
              </span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              <button
                type="button"
                onClick={handleResetForm}
                className="px-3.5 py-2 text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>

              <button
                type="submit"
                disabled={!isFormValid || savedSuccess}
                className={`inline-flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer ${
                  !isFormValid
                    ? 'bg-stone-300 text-stone-500 dark:bg-stone-800 dark:text-stone-600 cursor-not-allowed'
                    : 'bg-stone-900 text-stone-100 dark:bg-stone-100 dark:text-stone-900 hover:bg-stone-800 dark:hover:bg-stone-200'
                }`}
              >
                {savedSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
                    <span>Encrypted &amp; Saved to Journal!</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Encrypt &amp; Save 3 Good Things</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Recent 3 Good Things History Viewer */}
      {isExpanded && activeTab === 'recent' && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-serif font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <BookmarkCheck className="w-4 h-4 text-amber-500" />
              <span>Your Past '3 Good Things' Entries ({threeGoodThingsHistory.length})</span>
            </h3>
            <button
              type="button"
              onClick={() => setActiveTab('write')}
              className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              + Write Today's Three
            </button>
          </div>

          <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
            {threeGoodThingsHistory.map((entry) => (
              <div
                key={entry.id}
                className="p-5 rounded-2xl bg-white/95 dark:bg-stone-800/90 border border-stone-200 dark:border-stone-700 space-y-3 shadow-2xs"
              >
                <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400 pb-2 border-b border-stone-100 dark:border-stone-700/60">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-stone-900 dark:text-stone-100">
                      {entry.date}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                      Vibration: {entry.moodRating}/5
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 text-[11px]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>AES Encrypted</span>
                  </div>
                </div>

                <div className="text-xs sm:text-sm font-serif text-stone-800 dark:text-stone-200 leading-relaxed whitespace-pre-wrap">
                  {entry.responseContent}
                </div>

                {entry.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {entry.tags.map((t) => (
                      <span
                        key={t}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-900 text-stone-600 dark:text-stone-400"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
