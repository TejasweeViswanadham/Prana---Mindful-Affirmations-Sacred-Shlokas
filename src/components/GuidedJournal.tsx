import React, { useState } from 'react';
import { 
  BookOpen, 
  Sparkles, 
  Lock, 
  RotateCcw, 
  Volume2, 
  Check, 
  ShieldCheck, 
  Clock, 
  ChevronRight, 
  Calendar,
  PenTool,
  Flower2,
  Sun,
  Flame,
  Search,
  Trash2
} from 'lucide-react';
import { Category, GuidedJournalEntry, MoodRating } from '../types';
import { EMOTION_TAGS } from '../data/library';
import { soundEngine } from '../services/soundEngine';
import { localDateKey } from '../services/activityLog';

interface GuidedJournalProps {
  initialCategory?: Category;
  savedJournals: GuidedJournalEntry[];
  /** Resolves true once stored (false if the journal is locked) */
  onSaveJournal: (entry: GuidedJournalEntry) => Promise<boolean>;
  onDeleteJournal?: (id: string) => void;
  isVaultLocked: boolean;
}

export const CATEGORY_GUIDED_PROMPTS: Record<Category, string[]> = {
  beauty: [
    'Where in your body, face, or countenance do you feel the most luminous grace today?',
    'What old belief about your physical appearance or aging are you ready to lovingly dissolve and release?',
    'How can you nourish your physical vessel with deeper reverence, pure hydration, and sacred rest today?',
    'When you smile unconditionally without needing approval, what magnetic aura emerges within you?'
  ],
  abundance: [
    'What subtle scarcity fear or hesitation surfaced today, and what universal truth of abundance replaces it?',
    'In what unexpected, everyday ways has life generously provided for and supported you recently?',
    'If wealth and fruitful opportunities were already overflowing in your life, what inspired creation would you bring forth?',
    'What action can you take today from a place of relaxed trust rather than frantic striving?'
  ],
  peace: [
    'What emotional turbulence or unfinished thought are you holding onto that is ready to be returned to silence?',
    'Where in this exact moment can you find 60 seconds of unconditional stillness and soften your shoulders?',
    'What expectation of yourself or someone else can you gently surrender to allow peace to enter?',
    'Describe the physical sensation in your heart center when you take a slow, unhurried breath.'
  ],
  'self-love': [
    'What part of your personality, past mistakes, or sensitivity has been asking for forgiveness and gentle embrace?',
    'Complete this reflection: "I am worthy of profound love and care not because of what I achieve, but because..."',
    'What loving boundary can you establish today with quiet firmness to protect your sacred energy?',
    'If you spoke to yourself the way you speak to a beloved child or cherished friend, what would you say right now?'
  ],
  health: [
    'What intuitive message or somatic whisper is your physical body communicating to you today?',
    'What restorative nourishment, movement, or rest ritual can you gift your living cells before sleep?',
    'How does your breath feel moving through your lungs, and what does true vitality mean to you today?'
  ],
  morning: [
    'What is the highest feeling vibration you want to inhabit and radiate throughout the day ahead?',
    'What potential challenge might arise today, and how will your centered self meet it with effortless calm?',
    'What single intention anchors your focus before you check emails or engage with the busy world?'
  ],
  manifestation: [
    'Describe your highest vision with vivid clarity: what does it look like, sound like, and feel like in your heart?',
    'What is one small, fearless, aligned step you can take today to invite this reality into physical existence?',
    'What mental doubt can you lovingly observe and release, knowing the cosmos supports your aligned intent?'
  ],
  gratitude: [
    'Name three simple, everyday miracles from today that money cannot buy and that warmed your spirit.',
    'Who in your life—past or present—deserves a silent wave of heart-centered appreciation right now, and why?',
    'What ordinary difficulty or detour turned out to hold a hidden blessing or valuable lesson?'
  ],
  evening: [
    'What did you accomplish or navigate today that you can quietly celebrate, no matter how humble?',
    'What concerns or unfinished tasks belong to tomorrow that you can safely set down for the night?',
    'As the darkness settles, what feeling of gratitude cradle your spirit as you surrender into sleep?'
  ],
  all: [
    'What does your soul crave most in this present moment: peace, abundance, healing, or vibrant beauty?',
    'If you could send a warm, reassuring thought to your heart right now, what would it be?'
  ]
};

const CATEGORY_NAMES: { id: Category; label: string; icon: string; color: string }[] = [
  { id: 'beauty', label: 'Beauty & Glow', icon: '🌸', color: 'from-[#805355] to-[#6A4244]' },
  { id: 'abundance', label: 'Abundance & Wealth', icon: '☀️', color: 'from-[#7E5E2E] to-[#684C22]' },
  { id: 'peace', label: 'Inner Peace', icon: '🌿', color: 'from-[#3E6152] to-[#2E4A3D]' },
  { id: 'self-love', label: 'Self-Love', icon: '💖', color: 'from-[#7A4752] to-[#633540]' },
  { id: 'health', label: 'Vitality & Health', icon: '🌱', color: 'from-[#3A6356] to-[#294B40]' },
  { id: 'morning', label: 'Morning Awakening', icon: '🌅', color: 'from-[#7E542F] to-[#664121]' },
  { id: 'manifestation', label: 'Manifestation', icon: '💫', color: 'from-[#554A6B] to-[#423954]' },
  { id: 'gratitude', label: 'Gratitude & Grace', icon: '🕊️', color: 'from-[#4D6145] to-[#3B4D34]' },
  { id: 'evening', label: 'Evening Surrender', icon: '🌙', color: 'from-[#425066] to-[#313E52]' }
];

export const GuidedJournal: React.FC<GuidedJournalProps> = ({
  initialCategory = 'beauty',
  savedJournals,
  onSaveJournal,
  onDeleteJournal,
  isVaultLocked,
}) => {
  const [activeCategory, setActiveCategory] = useState<Category>(initialCategory);
  const [promptIndex, setPromptIndex] = useState(0);
  const [journalContent, setJournalContent] = useState('');
  const [moodRating, setMoodRating] = useState<MoodRating>(5);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Radiant', 'Peaceful']);
  const [isSpeakingPrompt, setIsSpeakingPrompt] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'write' | 'history'>('write');
  const [searchQuery, setSearchQuery] = useState('');

  // Active prompt list based on selected category
  const prompts = CATEGORY_GUIDED_PROMPTS[activeCategory] || CATEGORY_GUIDED_PROMPTS.all;
  const currentPrompt = prompts[promptIndex % prompts.length];

  const handleShufflePrompt = () => {
    setPromptIndex((prev) => (prev + 1) % prompts.length);
  };

  const handleListenPrompt = () => {
    if (isSpeakingPrompt) {
      soundEngine.stopSpeech();
      setIsSpeakingPrompt(false);
    } else {
      setIsSpeakingPrompt(true);
      soundEngine.speak(currentPrompt, {
        onEnd: () => setIsSpeakingPrompt(false),
        onError: () => setIsSpeakingPrompt(false),
      });
    }
  };

  const handleToggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!journalContent.trim()) return;

    const words = journalContent.trim().split(/\s+/).length;
    const newEntry: GuidedJournalEntry = {
      id: 'journal_' + Date.now(),
      timestamp: Date.now(),
      date: localDateKey(),
      category: activeCategory,
      promptQuestion: currentPrompt,
      responseContent: journalContent.trim(),
      moodRating,
      tags: selectedTags,
      isEncrypted: true,
      wordCount: words,
    };

    // Keep the text if the save was refused (journal locked) so nothing is lost
    if (!(await onSaveJournal(newEntry))) return;
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setJournalContent('');
    }, 1500);
  };

  // Filter saved entries
  const filteredJournals = savedJournals.filter((j) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      j.promptQuestion.toLowerCase().includes(q) ||
      j.responseContent.toLowerCase().includes(q) ||
      j.tags.some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <div className="glass-card border border-stone-200/80 dark:border-stone-800/80 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 transition-all">
      {/* Component Header with Mode Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200/80 dark:border-stone-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
            <BookOpen className="w-4 h-4 text-stone-500" />
            <span>Category-Guided Emotional Inquiries</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-serif font-medium text-stone-900 dark:text-stone-50 mt-1">
            Deep Guided Sanctuary Journal
          </h3>
          <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
            Targeted daily prompts to illuminate subconscious blocks, cultivate radiant glow, and ground peace
          </p>
        </div>

        {/* Write vs History Toggle */}
        <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-stone-800 rounded-xl shrink-0">
          <button
            onClick={() => setActiveTab('write')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'write'
                ? 'btn-sunrise shadow-xs text-white'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Reflect Today</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'history'
                ? 'btn-sunrise shadow-xs text-white'
                : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Past Vault ({savedJournals.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'write' ? (
        <form onSubmit={handleSave} className="space-y-6">
          {/* Step 1: Select Category Energy */}
          <div className="space-y-2.5">
            <label className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center justify-between">
              <span>1. Choose Focus Category</span>
              <span className="text-[11px] font-normal text-stone-500">
                Prompts automatically adapt
              </span>
            </label>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {CATEGORY_NAMES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setPromptIndex(0);
                  }}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeCategory === cat.id
                      ? `bg-gradient-to-r ${cat.color} text-white shadow-md scale-102`
                      : 'bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-amber-50'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: The Guided Prompt Card with Audio Read-Aloud & Shuffle */}
          <div className="p-6 rounded-2xl bg-stone-50/90 dark:bg-stone-800/60 border border-stone-200/90 dark:border-stone-700/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-stone-600 dark:text-stone-400 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-stone-500" />
                <span>Today's Guided Prompt ({promptIndex + 1}/{prompts.length})</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleListenPrompt}
                  title="Listen to prompt spoken aloud"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-stone-700 dark:text-stone-300 bg-white dark:bg-stone-800 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 transition-colors cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5 text-stone-500" />
                  <span>{isSpeakingPrompt ? 'Pause Audio' : 'Listen Prompt'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShufflePrompt}
                  title="Next prompt"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-stone-700 dark:text-stone-300 bg-white dark:bg-stone-800 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Shuffle</span>
                </button>
              </div>
            </div>

            <p className="text-base sm:text-lg font-serif font-medium text-stone-900 dark:text-stone-100 leading-relaxed italic">
              "{currentPrompt}"
            </p>
          </div>

          {/* Step 3: Journal Writing Canvas */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
              <label className="font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                2. Write Your Honest Reflection
              </label>
              <span className="font-mono tabular-nums">
                {journalContent.trim() ? journalContent.trim().split(/\s+/).length : 0} words
              </span>
            </div>

            <textarea
              rows={6}
              required
              value={journalContent}
              onChange={(e) => setJournalContent(e.target.value)}
              placeholder="Pour your thoughts freely onto this sacred page... Where do you feel resistance? Where do you feel light? What truth wants to be expressed?"
              className="w-full p-4 text-sm bg-white dark:bg-stone-800/90 border border-stone-200 dark:border-stone-700 rounded-2xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-stone-400 leading-relaxed placeholder:text-stone-400"
            />
          </div>

          {/* Step 4: Emotion & Feeling Tags */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                Vibrational Resonance
              </label>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setMoodRating(lvl as MoodRating)}
                    className={`py-2 text-xs font-serif font-bold rounded-xl border transition-all cursor-pointer ${
                      moodRating === lvl
                        ? 'btn-sunrise text-white border-transparent shadow-xs'
                        : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 hover:bg-stone-50'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                Feeling Tags
              </label>
              <div className="flex flex-wrap gap-1.5">
                {['Radiant', 'Peaceful', 'Abundant', 'Grateful', 'Grounded', 'Seeking Light'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleToggleTag(tag)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                      selectedTags.includes(tag)
                        ? 'btn-sunrise text-white border-transparent'
                        : 'bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-400 hover:bg-stone-50'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Actions: Encryption Seal & Save */}
          <div className="pt-3 border-t border-stone-200/80 dark:border-stone-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400 bg-stone-100 dark:bg-stone-800/60 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700">
              <ShieldCheck className="w-4 h-4 text-stone-500 shrink-0" />
              <span>Encrypted and kept only on this device.</span>
            </div>

            <button
              type="submit"
              disabled={saveSuccess || !journalContent.trim()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-xs font-bold btn-sunrise rounded-xl shadow-sm transition-all cursor-pointer disabled:opacity-50 text-white"
            >
              {saveSuccess ? (
                <>
                  <Check className="w-4 h-4 text-stone-300" />
                  <span>Encrypted &amp; Sealed in Vault</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Encrypt &amp; Save Journal Entry</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* History Tab: Read Past Encrypted Guided Reflections */
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3 text-stone-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reflections by word, prompt, or tag..."
                className="w-full pl-9 pr-4 py-2 text-xs bg-white dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-amber-400"
              />
            </div>
          </div>

          {filteredJournals.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-white/60 dark:bg-stone-800/40 border border-dashed border-stone-300 dark:border-stone-700 text-xs text-stone-500">
              No guided journal entries found matching your query.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredJournals.map((entry) => (
                <article
                  key={entry.id}
                  className="p-5 rounded-2xl bg-white dark:bg-stone-800/80 border border-stone-200/90 dark:border-stone-700/80 shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between text-xs text-stone-600 dark:text-stone-400">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-stone-900 dark:text-stone-100 font-mono">
                        {entry.date}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 capitalize">
                        {entry.category}
                      </span>
                      {entry.threeGoodThings && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300">
                          ✨ 3 Good Things
                        </span>
                      )}
                      <span className="text-[11px] font-mono">
                        Vibration: {entry.moodRating}/5
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 text-[11px]">
                        <Lock className="w-3 h-3" />
                        <span>Encrypted</span>
                      </div>
                      {onDeleteJournal && (
                        deleteConfirmId === entry.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteJournal(entry.id);
                                setDeleteConfirmId(null);
                              }}
                              className="px-2 py-1 text-[10px] font-bold rounded-lg bg-rose-600 text-white cursor-pointer hover:bg-rose-700"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(null)}
                              className="px-2 py-1 text-[10px] font-medium rounded-lg text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(entry.id)}
                            className="p-1 text-stone-400 hover:text-rose-500 rounded"
                            title="Delete entry"
                            aria-label="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div className="text-xs font-semibold text-amber-800 dark:text-amber-400 italic">
                    Prompt: "{entry.promptQuestion}"
                  </div>

                  <p className="text-sm font-serif text-stone-800 dark:text-stone-200 leading-relaxed whitespace-pre-wrap">
                    {entry.responseContent}
                  </p>

                  {entry.tags.length > 0 && (
                    <div className="pt-2 border-t border-stone-100 dark:border-stone-800 flex items-center gap-1.5 text-[10px]">
                      <span className="font-semibold text-stone-500">Feeling:</span>
                      {entry.tags.map((t) => (
                        <span
                          key={t}
                          className="px-2 py-0.5 rounded-md bg-stone-100 dark:bg-stone-700 text-stone-600 dark:text-stone-300"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
