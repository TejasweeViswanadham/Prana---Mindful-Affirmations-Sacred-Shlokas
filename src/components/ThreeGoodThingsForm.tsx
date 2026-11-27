import React, { useState, useMemo } from 'react';
import { 
  Sparkles, 
  Lock, 
  ShieldCheck, 
  CheckCircle2, 
  Heart, 
  Sun, 
  RotateCcw, 
  Lightbulb,
  ChevronDown,
  ChevronUp,
  BookmarkCheck,
  Search,
  Trash2,
  Copy,
  Check,
  Calendar,
  Filter,
  TrendingUp,
  Feather
} from 'lucide-react';
import { GuidedJournalEntry, MoodRating, DailyReflection } from '../types';
import { fxAudio } from '../services/fxAudio';
import { activityLog, localDateKey } from '../services/activityLog';

import { copyText } from '../services/clipboard';
interface ThreeGoodThingsFormProps {
  /** Resolves true once stored (false if the journal is locked) */
  onSaveToJournal: (entry: GuidedJournalEntry) => Promise<boolean>;
  onSaveReflection?: (reflection: DailyReflection) => Promise<boolean>;
  onDeleteEntry?: (id: string) => void;
  isVaultLocked?: boolean;
  onOpenSecurity?: () => void;
  existingEntries?: GuidedJournalEntry[];
  reflections?: DailyReflection[];
}

const INSPIRATION_CHIPS = [
  'Morning sunlight warming the room',
  'A calming cup of warm herbal tea',
  'Deep, replenishing breath in meditation',
  'A kind smile or text from a loved one',
  'My body feeling healthy and peaceful',
  'An unexpected blessing or clarity',
  'Overcoming fatigue with self-compassion',
  'A wholesome, nourishing meal',
  'A peaceful evening walk under the trees',
  'Music or chanting that lifted my spirits',
  'Grateful for another day of precious life',
  'Quiet stillness amidst a busy day'
];

export const ThreeGoodThingsForm: React.FC<ThreeGoodThingsFormProps> = ({
  onSaveToJournal,
  onSaveReflection,
  onDeleteEntry,
  isVaultLocked = false,
  onOpenSecurity,
  existingEntries = [],
  reflections = []
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'write' | 'archive' | 'insights'>('write');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Search & filter in past entries
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRating, setFilterRating] = useState<number | 'all'>('all');

  // Form states for the 3 things
  const [item1, setItem1] = useState('');
  const [why1, setWhy1] = useState('');

  const [item2, setItem2] = useState('');
  const [why2, setWhy2] = useState('');

  const [item3, setItem3] = useState('');
  const [why3, setWhy3] = useState('');

  // Emotional Vibration & Tags
  const [moodRating, setMoodRating] = useState<MoodRating>(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Grateful', 'Abundant', 'Radiant Glow']);

  const todayStr = localDateKey();

  // Filter 3 Good Things and gratitude entries from existing guided journals
  const gratitudeEntries = useMemo(() => {
    return existingEntries.filter(
      e => e.tags.includes('3 Good Things') || 
           e.tags.includes('Daily Gratitude') || 
           e.category === 'gratitude' || 
           e.promptQuestion.toLowerCase().includes('good thing') ||
           (e.threeGoodThings && e.threeGoodThings.length > 0)
    ).sort((a, b) => b.timestamp - a.timestamp);
  }, [existingEntries]);

  // Total blessings count calculation
  const totalBlessingsCount = useMemo(() => {
    let count = 0;
    gratitudeEntries.forEach(e => {
      if (e.threeGoodThings && e.threeGoodThings.length > 0) {
        count += e.threeGoodThings.length;
      } else {
        count += 3;
      }
    });
    return count;
  }, [gratitudeEntries]);

  // Filtered past entries based on search & rating
  const filteredEntries = useMemo(() => {
    return gratitudeEntries.filter(entry => {
      const matchesRating = filterRating === 'all' || entry.moodRating === filterRating;
      if (!matchesRating) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();

      const inContent = entry.responseContent.toLowerCase().includes(q);
      const inDate = entry.date.toLowerCase().includes(q);
      const inTags = entry.tags.some(t => t.toLowerCase().includes(q));
      const inStructured = entry.threeGoodThings?.some(
        tgt => tgt.thing.toLowerCase().includes(q) || (tgt.why && tgt.why.toLowerCase().includes(q))
      );

      return inContent || inDate || inTags || inStructured;
    });
  }, [gratitudeEntries, filterRating, searchQuery]);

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

  const handleCopyEntry = (entry: GuidedJournalEntry) => {
    let textToCopy = `🌸 Daily Gratitude Journal (${entry.date})\n\n`;
    if (entry.threeGoodThings && entry.threeGoodThings.length > 0) {
      entry.threeGoodThings.forEach((t, idx) => {
        textToCopy += `${idx + 1}. ${t.thing}\n   Why I'm thankful: ${t.why || 'Filled my heart with peace.'}\n\n`;
      });
    } else {
      textToCopy += entry.responseContent;
    }

    void copyText(textToCopy).then(ok => {
      if (!ok) return;
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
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
      `   └ Why I'm thankful: ${structuredThings[0].why}`,
      ``,
      `🌟 2. ${structuredThings[1].thing}`,
      `   └ Why I'm thankful: ${structuredThings[1].why}`,
      ``,
      `🌟 3. ${structuredThings[2].thing}`,
      `   └ Why I'm thankful: ${structuredThings[2].why}`
    ].join('\n');

    const totalWords = formattedContent.split(/\s+/).filter(w => w.length > 0).length;

    // One stamp for both copies, so deleting the journal entry can find its reflection
    const stamp = Date.now();
    const journalEntry: GuidedJournalEntry = {
      id: 'journal_3gt_' + stamp,
      timestamp: stamp,
      date: todayStr,
      category: 'gratitude',
      promptQuestion: 'Daily Gratitude: Three Things I Am Thankful For',
      responseContent: formattedContent,
      moodRating,
      tags: Array.from(new Set(['3 Good Things', 'Daily Gratitude', ...selectedTags])),
      isEncrypted: true,
      wordCount: totalWords,
      threeGoodThings: structuredThings
    };

    // Save to encrypted guided journal collection; stop if the journal refused it (locked)
    if (!(await onSaveToJournal(journalEntry))) return;

    // Also mirror gratitude into daily reflections if handler is present
    if (onSaveReflection) {
      const today = activityLog.today();
      const dailyReflection: DailyReflection = {
        id: 'ref_3gt_' + stamp,
        date: todayStr,
        timestamp: stamp,
        moodRating,
        primaryEmotion: selectedTags[0] || 'Deep Gratitude',
        emotionTags: selectedTags,
        morningIntention: `Daily Gratitude: ${structuredThings[0].thing}`,
        gratitudeList: [structuredThings[0].thing, structuredThings[1].thing, structuredThings[2].thing],
        eveningReflection: `Anchored in gratitude for three blessings today. Heart remains serene and full.`,
        // Today's real practice, not invented numbers
        affirmationsListened: today.affirmations,
        shlokasChanted: today.chants,
        mindfulMinutes: Math.round(today.seconds / 60),
        guidedJournalNotes: formattedContent
      };
      await onSaveReflection(dailyReflection);
    }

    // Gentle singing bowl chime
    fxAudio.playBowl(528, 2.5);

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      handleResetForm();
    }, 2000);
  };

  const isFormValid = item1.trim().length > 0 && item2.trim().length > 0 && item3.trim().length > 0;

  return (
    <section 
      id="gratitude-journal-section"
      className="glass-card border border-stone-200/80 dark:border-stone-800/80 rounded-3xl p-6 sm:p-8 shadow-2xs transition-all duration-300 space-y-6"
    >
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200/80 dark:border-stone-800/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
            <Heart className="w-4 h-4 text-rose-500 fill-rose-500/20" />
            <span>Daily Gratitude Journal</span>
            <span className="text-stone-300 dark:text-stone-700">·</span>
            <span className="text-stone-600 dark:text-stone-400 font-medium">3 Things I'm Thankful For</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif font-medium text-stone-900 dark:text-stone-50 mt-1 flex items-center gap-2.5">
            <span>Daily Gratitude &amp; Blessings</span>
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 mt-1 max-w-2xl leading-relaxed">
            Acknowledge three blessings each day and explore why you are thankful for them. Research shows daily gratitude lowers stress, elevates emotional vibration, and magnetically attracts abundance.
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-2 self-start sm:self-center flex-wrap">
          <div className="flex items-center bg-stone-100 dark:bg-stone-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => { setActiveTab('write'); setIsExpanded(true); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'write'
                  ? 'btn-sunrise shadow-2xs text-white'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <Feather className="w-3.5 h-3.5" />
              <span>Record Today's 3</span>
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('archive'); setIsExpanded(true); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'archive'
                  ? 'btn-sunrise text-white shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>Past Entries ({gratitudeEntries.length})</span>
            </button>
            <button
              type="button"
              onClick={() => { setActiveTab('insights'); setIsExpanded(true); }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'insights'
                  ? 'btn-sunrise text-white shadow-2xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Insights</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 rounded-xl bg-stone-50 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 cursor-pointer transition-colors"
            title={isExpanded ? 'Collapse Section' : 'Expand Section'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* TAB 1: WRITE TODAY'S 3 GRATITUDES */}
      {isExpanded && activeTab === 'write' && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Quick Inspiration Chips */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                <span>Need Inspiration? Tap to Seed:</span>
              </span>
              <span className="text-[11px] text-stone-500 dark:text-stone-400">
                Tap any idea to populate an empty slot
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

          {/* Three Gratitude Input Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1: First Gratitude */}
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
                    1st thing you are thankful for <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={item1}
                    onChange={(e) => setItem1(e.target.value)}
                    placeholder="e.g., Felt revitalized by morning sunlight and peaceful breathing"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-stone-600 dark:text-stone-400">
                    Why are you thankful? Why did it happen?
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

            {/* Card 2: Second Gratitude */}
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
                    2nd thing you are thankful for <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={item2}
                    onChange={(e) => setItem2(e.target.value)}
                    placeholder="e.g., A warm smile and thoughtful message from an old friend"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-stone-600 dark:text-stone-400">
                    Why are you thankful? Why did it happen?
                  </label>
                  <textarea
                    rows={2}
                    value={why2}
                    onChange={(e) => setWhy2(e.target.value)}
                    placeholder="e.g., Kindness radiates back naturally; it reminded me how supported and cherished I am."
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400 resize-none"
                  />
                </div>
              </div>
            </div>

            {/* Card 3: Third Gratitude */}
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
                    3rd thing you are thankful for <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={item3}
                    onChange={(e) => setItem3(e.target.value)}
                    placeholder="e.g., Felt radiant clarity and completed a fulfilling creative task"
                    className="w-full px-3.5 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-medium text-stone-600 dark:text-stone-400">
                    Why are you thankful? Why did it happen?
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
                <Sun className="w-3.5 h-3.5 text-amber-500" />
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
                        ? 'btn-sunrise font-bold shadow-2xs border-transparent text-white'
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
                <Heart className="w-3.5 h-3.5 text-rose-500" />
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
                        ? 'btn-sunrise border-transparent shadow-2xs text-white'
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
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                Encrypted and kept only on this device.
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
                    : 'btn-sunrise text-white'
                }`}
              >
                {savedSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
                    <span>Encrypted &amp; Saved to Gratitude Vault!</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Encrypt &amp; Save 3 Gratitudes</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 2: PAST GRATITUDE ENTRIES ARCHIVE */}
      {isExpanded && activeTab === 'archive' && (
        <div className="space-y-5">
          {/* Search & Filter Toolbar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3 rounded-2xl bg-stone-50/80 dark:bg-stone-850/60 border border-stone-200/80 dark:border-stone-700/80">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search past blessings, keywords, or dates..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400 placeholder:text-stone-400"
              />
            </div>

            {/* Filter by Vibration */}
            <div className="flex items-center gap-1.5 overflow-x-auto">
              <span className="text-[11px] font-semibold text-stone-500 flex items-center gap-1 shrink-0">
                <Filter className="w-3 h-3" />
                Vibration:
              </span>
              {(['all', 5, 4, 3] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setFilterRating(lvl)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer shrink-0 ${
                    filterRating === lvl
                      ? 'btn-sunrise text-white border-transparent'
                      : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-400 border-stone-200 dark:border-stone-700 hover:border-stone-400'
                  }`}
                >
                  {lvl === 'all' ? 'All' : `${lvl}/5 ⭐`}
                </button>
              ))}
            </div>
          </div>

          {/* Entries List */}
          {filteredEntries.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-stone-50/60 dark:bg-stone-900/40 border border-dashed border-stone-300 dark:border-stone-700 space-y-3">
              <Heart className="w-8 h-8 text-stone-400 mx-auto" />
              <div className="text-sm font-serif font-medium text-stone-700 dark:text-stone-300">
                {searchQuery || filterRating !== 'all' 
                  ? 'No past gratitude entries match your search criteria.' 
                  : 'No gratitude entries recorded yet.'}
              </div>
              <p className="text-xs text-stone-500 dark:text-stone-400 max-w-sm mx-auto">
                Begin your daily habit today by recording three blessings you are thankful for.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('write')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold btn-sunrise text-white rounded-xl shadow-xs cursor-pointer"
              >
                <Feather className="w-3.5 h-3.5" />
                <span>Write Today's 3 Gratitudes</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4 max-h-[580px] overflow-y-auto pr-1 scrollbar-thin">
              {filteredEntries.map((entry) => {
                const hasStructured = entry.threeGoodThings && entry.threeGoodThings.length > 0;

                return (
                  <div
                    key={entry.id}
                    className="p-5 sm:p-6 rounded-2xl bg-white/95 dark:bg-stone-850 border border-stone-200/90 dark:border-stone-700/80 space-y-4 shadow-sm hover:border-amber-300/60 dark:hover:border-amber-700/60 transition-colors"
                  >
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100 dark:border-stone-700/60">
                      <div className="flex items-center gap-2.5">
                        <Calendar className="w-4 h-4 text-amber-500" />
                        <span className="font-mono font-semibold text-stone-900 dark:text-stone-100 text-sm">
                          {entry.date}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          Vibration {entry.moodRating}/5
                        </span>
                      </div>

                      {/* Top Action Icons */}
                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 text-[11px] font-medium mr-2">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Encrypted</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopyEntry(entry)}
                          className="p-1.5 text-stone-500 hover:text-stone-800 dark:hover:text-stone-200 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors cursor-pointer"
                          title="Copy gratitude list to clipboard"
                        >
                          {copiedId === entry.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        {onDeleteEntry && (
                          deleteConfirmId === entry.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteEntry(entry.id);
                                  setDeleteConfirmId(null);
                                }}
                                className="px-2 py-1 text-[10px] font-bold rounded-lg bg-rose-600 text-white cursor-pointer hover:bg-rose-700"
                              >
                                Confirm Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(null)}
                                className="px-2 py-1 text-[10px] rounded-lg bg-stone-200 dark:bg-stone-700 text-stone-700 dark:text-stone-300 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(entry.id)}
                              className="p-1.5 text-stone-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors cursor-pointer"
                              title="Delete entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {/* Three Things Grid / Formatted Content */}
                    {hasStructured ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {entry.threeGoodThings!.map((t, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-900/60 border border-stone-200/60 dark:border-stone-800 space-y-1.5"
                          >
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500 text-white font-serif font-bold text-[10px]">
                                {idx + 1}
                              </span>
                              <span className="text-[11px] font-semibold text-stone-700 dark:text-stone-300">
                                Blessing #{idx + 1}
                              </span>
                            </div>
                            <div className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                              {t.thing}
                            </div>
                            {t.why && (
                              <div className="text-[11px] text-stone-500 dark:text-stone-400 font-serif italic border-t border-stone-200/50 dark:border-stone-800/80 pt-1">
                                “{t.why}”
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-xs sm:text-sm font-serif text-stone-800 dark:text-stone-200 leading-relaxed whitespace-pre-wrap bg-stone-50 dark:bg-stone-900/40 p-4 rounded-xl border border-stone-100 dark:border-stone-800">
                        {entry.responseContent}
                      </div>
                    )}

                    {/* Tags */}
                    {entry.tags.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {entry.tags.map((t) => (
                          <span
                            key={t}
                            className="text-[10px] px-2.5 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 font-medium"
                          >
                            #{t}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: GRATITUDE INSIGHTS & STREAK */}
      {isExpanded && activeTab === 'insights' && (
        <div className="space-y-6">
          {/* Metric KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 space-y-1">
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 text-amber-600" />
                Total Blessings Logged
              </span>
              <div className="text-3xl font-serif font-bold text-amber-900 dark:text-amber-100">
                {totalBlessingsCount}
              </div>
              <p className="text-[11px] text-amber-700/80 dark:text-amber-400">
                Moments of grace recognized and celebrated
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/50 space-y-1">
              <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                Journal Entries
              </span>
              <div className="text-3xl font-serif font-bold text-emerald-900 dark:text-emerald-100">
                {gratitudeEntries.length}
              </div>
              <p className="text-[11px] text-emerald-700/80 dark:text-emerald-400">
                Days of conscious gratitude practice
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/50 space-y-1">
              <span className="text-xs font-semibold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-rose-600" />
                Average Vibration
              </span>
              <div className="text-3xl font-serif font-bold text-rose-900 dark:text-rose-100">
                {gratitudeEntries.length > 0
                  ? (gratitudeEntries.reduce((sum, e) => sum + e.moodRating, 0) / gratitudeEntries.length).toFixed(1)
                  : '5.0'}
                <span className="text-sm font-normal text-rose-600 ml-1">/ 5.0</span>
              </div>
              <p className="text-[11px] text-rose-700/80 dark:text-rose-400">
                Higher frequencies through thankful living
              </p>
            </div>
          </div>

          {/* Inspirational Sacred Wisdom Quote */}
          <div className="p-6 rounded-2xl bg-stone-100/80 dark:bg-stone-850/70 border border-stone-200/80 dark:border-stone-800 text-center space-y-2">
            <span className="text-xl">🪷</span>
            <blockquote className="font-serif italic text-sm sm:text-base text-stone-800 dark:text-stone-200 max-w-lg mx-auto">
              “When you realize nothing is lacking, the whole world belongs to you. In gratitude, ordinary moments become divine blessings.”
            </blockquote>
            <p className="text-xs font-semibold text-stone-500 uppercase tracking-wider">
              Vedic &amp; Stoic Contemplation
            </p>
          </div>
        </div>
      )}
    </section>
  );
};
