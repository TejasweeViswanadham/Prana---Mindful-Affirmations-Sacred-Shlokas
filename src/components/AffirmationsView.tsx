import React, { useState } from 'react';
import { 
  Play, 
  Pause, 
  Heart, 
  Plus, 
  Sparkles, 
  Check, 
  Headphones, 
  Compass, 
  Sun,
  Flame,
  Flower2
} from 'lucide-react';
import { Affirmation, Category } from '../types';

import { copyText } from '../services/clipboard';
interface AffirmationsViewProps {
  affirmations: Affirmation[];
  activeCategory: Category;
  setActiveCategory: (cat: Category) => void;
  currentTrackId: string | null;
  isPlaying: boolean;
  isPaused: boolean;
  onPlayAffirmation: (item: Affirmation) => void;
  onPlayFlow: (items: Affirmation[]) => void;
  onToggleFavorite: (id: string) => void;
  onOpenCustomModal: () => void;
}

const CATEGORIES: { id: Category; label: string; color: string; icon: string }[] = [
  { id: 'all', label: 'All Affirmations', color: 'from-amber-400 via-orange-400 to-rose-400', icon: '✨' },
  { id: 'beauty', label: 'Beauty & Radiant Glow', color: 'from-pink-400 to-rose-400', icon: '🌸' },
  { id: 'abundance', label: 'Abundance & Wealth Flow', color: 'from-amber-400 to-orange-500', icon: '☀️' },
  { id: 'peace', label: 'Inner Peace & Serenity', color: 'from-teal-400 to-emerald-500', icon: '🌿' },
  { id: 'self-love', label: 'Self-Love & Sacred Worth', color: 'from-rose-400 to-fuchsia-400', icon: '💖' },
  { id: 'health', label: 'Health & Vitality', color: 'from-emerald-400 to-teal-500', icon: '🌱' },
  { id: 'morning', label: 'Morning Awakening', color: 'from-orange-400 to-amber-400', icon: '🌅' },
  { id: 'manifestation', label: 'Conscious Manifestation', color: 'from-violet-400 to-fuchsia-400', icon: '💫' },
  { id: 'gratitude', label: 'Gratitude & Grace', color: 'from-lime-500 to-emerald-500', icon: '🕊️' },
  { id: 'evening', label: 'Evening Surrender', color: 'from-indigo-400 to-violet-500', icon: '🌙' },
];

const CARD_ACCENTS: Record<Category, { stripe: string; text: string; button: string; activeBg: string; ring: string }> = {
  all: { stripe: 'from-amber-300 to-rose-300', text: 'text-orange-700 dark:text-amber-300', button: 'bg-orange-50 text-orange-800 hover:bg-orange-100', activeBg: 'bg-orange-50/90 dark:bg-stone-800/90', ring: 'ring-orange-300/70' },
  beauty: { stripe: 'from-pink-300 to-rose-300', text: 'text-pink-700 dark:text-pink-300', button: 'bg-pink-50 text-pink-800 hover:bg-pink-100', activeBg: 'bg-pink-50/90 dark:bg-stone-800/90', ring: 'ring-pink-300/70' },
  abundance: { stripe: 'from-amber-300 to-yellow-300', text: 'text-amber-700 dark:text-amber-300', button: 'bg-amber-50 text-amber-800 hover:bg-amber-100', activeBg: 'bg-amber-50/90 dark:bg-stone-800/90', ring: 'ring-amber-300/70' },
  peace: { stripe: 'from-teal-300 to-sky-300', text: 'text-teal-700 dark:text-teal-300', button: 'bg-teal-50 text-teal-800 hover:bg-teal-100', activeBg: 'bg-teal-50/90 dark:bg-stone-800/90', ring: 'ring-teal-300/70' },
  'self-love': { stripe: 'from-rose-300 to-fuchsia-300', text: 'text-rose-700 dark:text-rose-300', button: 'bg-rose-50 text-rose-800 hover:bg-rose-100', activeBg: 'bg-rose-50/90 dark:bg-stone-800/90', ring: 'ring-rose-300/70' },
  health: { stripe: 'from-emerald-300 to-lime-300', text: 'text-emerald-700 dark:text-emerald-300', button: 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100', activeBg: 'bg-emerald-50/90 dark:bg-stone-800/90', ring: 'ring-emerald-300/70' },
  morning: { stripe: 'from-orange-300 to-amber-200', text: 'text-orange-700 dark:text-orange-300', button: 'bg-orange-50 text-orange-800 hover:bg-orange-100', activeBg: 'bg-orange-50/90 dark:bg-stone-800/90', ring: 'ring-orange-300/70' },
  manifestation: { stripe: 'from-violet-300 to-fuchsia-300', text: 'text-violet-700 dark:text-violet-300', button: 'bg-violet-50 text-violet-800 hover:bg-violet-100', activeBg: 'bg-violet-50/90 dark:bg-stone-800/90', ring: 'ring-violet-300/70' },
  gratitude: { stripe: 'from-lime-300 to-emerald-300', text: 'text-lime-700 dark:text-lime-300', button: 'bg-lime-50 text-lime-800 hover:bg-lime-100', activeBg: 'bg-lime-50/90 dark:bg-stone-800/90', ring: 'ring-lime-300/70' },
  evening: { stripe: 'from-indigo-300 to-violet-300', text: 'text-indigo-700 dark:text-indigo-300', button: 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100', activeBg: 'bg-indigo-50/90 dark:bg-stone-800/90', ring: 'ring-indigo-300/70' },
};

interface CategoryBannerInfo {
  kicker: string;
  headline: string;
  description: string;
  image: string;
  imageAlt: string;
  bannerBorder: string;
  bannerBg: string;
  glowTag: string;
  ctaGradient: string;
}

const CATEGORY_BANNERS: Record<Category, CategoryBannerInfo> = {
  beauty: {
    kicker: 'Beauty & Radiant Cellular Glow',
    headline: 'Awaken Youthful Luminosity, Luminous Skin & Irresistible Grace',
    description: 'Nourish your inner and outer glow with affirmations that activate cellular rejuvenation, elegant posture, radiant clear skin, and a peaceful magnetic aura.',
    image: '/images/beauty_radiant_glow_1793605208552.jpg',
    imageAlt: 'Ethereal glowing sanctuary with blooming pink lotus petals and warm morning radiance',
    bannerBorder: 'border-white/70 dark:border-stone-800/80',
    bannerBg: 'bg-gradient-to-br from-pink-50 via-rose-50 to-amber-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-850',
    ctaGradient: 'from-pink-400 to-rose-400 hover:brightness-105',
    glowTag: 'text-orange-600 dark:text-amber-300',
  },
  abundance: {
    kicker: 'Solar Plexus Wealth & Boundless Abundance',
    headline: 'Attract Unbounded Wealth, Fertile Opportunities & Divine Favor',
    description: 'Dissolve financial scarcity and attune your vibration to universal abundance. Welcome prosperous synchronicities, flourishing ventures, and multiplied wealth.',
    image: '/images/abundance_wealth_prosperity_1793605794774.jpg',
    imageAlt: 'Auspicious golden palace sanctuary at sunrise filled with light, wealth, and prosperity',
    bannerBorder: 'border-white/70 dark:border-stone-800/80',
    bannerBg: 'bg-gradient-to-br from-amber-50 via-yellow-50 to-orange-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-850',
    ctaGradient: 'from-amber-400 to-orange-500 hover:brightness-105',
    glowTag: 'text-orange-600 dark:text-amber-300',
  },
  peace: {
    kicker: 'Heart & Throat Chakra Tranquility',
    headline: 'Rest in the Silent Sanctuary of Unshakeable Inner Stillness',
    description: 'Dissolve racing thoughts and anxiety with grounding acoustic waves. Return to your serene center where peace remains untouched by external circumstances.',
    image: '/images/soundscape_resonance_1793604263639.jpg',
    imageAlt: 'Gentle acoustic resonance ripples in calming sage mist',
    bannerBorder: 'border-white/70 dark:border-stone-800/80',
    bannerBg: 'bg-gradient-to-br from-teal-50 via-emerald-50 to-sky-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-850',
    ctaGradient: 'from-teal-400 to-emerald-500 hover:brightness-105',
    glowTag: 'text-orange-600 dark:text-amber-300',
  },
  all: {
    kicker: 'Everyday Conscious Manifestation',
    headline: 'Align Your Spirit with Calm Radiance, Wealth & Boundless Truth',
    description: 'Immerse your subconscious in spoken daily affirmations bathed in healing 432 Hz Solfeggio, Tanpura drone, and Tibetan resonance. Manifest beauty, wealth, and inner tranquility.',
    image: '/images/mindful_sanctuary_dawn_1793604263008.jpg',
    imageAlt: 'Serene Japanese wabi-sabi garden sanctuary at dawn',
    bannerBorder: 'border-white/70 dark:border-stone-800/80',
    bannerBg: 'bg-gradient-to-br from-amber-50 via-rose-50 to-orange-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-850',
    ctaGradient: 'from-amber-400 via-orange-400 to-rose-400 hover:brightness-105',
    glowTag: 'text-orange-600 dark:text-amber-300',
  },
  'self-love': {
    kicker: 'Anahata Heart Chakra Unconditional Love',
    headline: 'Embrace Your Sacred Truth, Inherent Worth & Healing Compassion',
    description: 'Heal the inner critic with radiant forgiveness. Stand grounded in your sovereign wholeness, gentle self-acceptance, and divine dignity.',
    image: '/images/beauty_radiant_glow_1793605208552.jpg',
    imageAlt: 'Luminous glowing sanctuary with pink lotus petals and warm morning radiance',
    bannerBorder: 'border-white/70 dark:border-stone-800/80',
    bannerBg: 'bg-gradient-to-br from-rose-50 via-pink-50 to-fuchsia-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-850',
    ctaGradient: 'from-rose-400 to-fuchsia-400 hover:brightness-105',
    glowTag: 'text-orange-600 dark:text-amber-300',
  },
  health: {
    kicker: 'Pranic Vitality & Somatic Balance',
    headline: 'Every Cell Vibrates with Restorative Vitality & Radiant Healing',
    description: 'Attune your physical body to prime balance, cellular renewal, and intuitive alignment with natural regenerative rhythms.',
    image: '/images/mindful_sanctuary_dawn_1793604263008.jpg',
    imageAlt: 'Serene morning garden with vibrant green plants and river stones',
    bannerBorder: 'border-white/70 dark:border-stone-800/80',
    bannerBg: 'bg-gradient-to-br from-emerald-50 via-lime-50 to-teal-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-850',
    ctaGradient: 'from-emerald-400 to-teal-500 hover:brightness-105',
    glowTag: 'text-orange-600 dark:text-amber-300',
  },
  morning: {
    kicker: 'Surya Solar Awakening & Vitality',
    headline: 'Greet the Dawn with Clear Purpose, Sacred Vitality & Joy',
    description: 'Channel solar illumination into your morning rituals. Awaken with deep gratitude, clear intention, and boundless vitality.',
    image: '/images/abundance_wealth_prosperity_1793605794774.jpg',
    imageAlt: 'Golden sunrise streaming into palace sanctuary',
    bannerBorder: 'border-white/70 dark:border-stone-800/80',
    bannerBg: 'bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-850',
    ctaGradient: 'from-orange-400 to-amber-400 hover:brightness-105',
    glowTag: 'text-orange-600 dark:text-amber-300',
  },
  manifestation: {
    kicker: 'Ajna Third Eye Visionary Alignment',
    headline: 'Shape Reality Through Aligned Intention & Cosmic Resonance',
    description: 'Focus your sacred creative power. Transmute inner vision into physical reality with unshakable belief and inspired action.',
    image: '/images/sacred_shloka_lotus_1793604263024.jpg',
    imageAlt: 'Sacred golden lotus mandala engraved in limestone',
    bannerBorder: 'border-white/70 dark:border-stone-800/80',
    bannerBg: 'bg-gradient-to-br from-violet-50 via-fuchsia-50 to-rose-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-850',
    ctaGradient: 'from-violet-400 to-fuchsia-400 hover:brightness-105',
    glowTag: 'text-orange-600 dark:text-amber-300',
  },
  gratitude: {
    kicker: 'Heart Coherence & Living in Grace',
    headline: 'Expand Your Heart Through Reverence for Simple Miracles',
    description: 'Gratitude unlocks the fullness of life. Turn routine moments into divine celebration and attract effortless joy.',
    image: '/images/abundance_wealth_prosperity_1793605794774.jpg',
    imageAlt: 'Golden sanctuary reflecting pool with lotuses',
    bannerBorder: 'border-white/70 dark:border-stone-800/80',
    bannerBg: 'bg-gradient-to-br from-lime-50 via-emerald-50 to-amber-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-850',
    ctaGradient: 'from-lime-500 to-emerald-500 hover:brightness-105',
    glowTag: 'text-orange-600 dark:text-amber-300',
  },
  evening: {
    kicker: 'Soma Lunar Surrender & Restorative Sleep',
    headline: 'Surrender the Day into Restorative Stillness & Deep Healing Sleep',
    description: 'Release worldly burdens into the peaceful embrace of the night. Downregulate your nervous system and awaken refreshed.',
    image: '/images/soundscape_resonance_1793604263639.jpg',
    imageAlt: 'Acoustic resonance ripples in evening tranquility',
    bannerBorder: 'border-white/70 dark:border-stone-800/80',
    bannerBg: 'bg-gradient-to-br from-indigo-50 via-violet-50 to-rose-50 dark:from-stone-900 dark:via-stone-900 dark:to-stone-850',
    ctaGradient: 'from-indigo-400 to-violet-500 hover:brightness-105',
    glowTag: 'text-orange-600 dark:text-amber-300',
  },
};

export const AffirmationsView: React.FC<AffirmationsViewProps> = ({
  affirmations,
  activeCategory,
  setActiveCategory,
  currentTrackId,
  isPlaying,
  isPaused,
  onPlayAffirmation,
  onPlayFlow,
  onToggleFavorite,
  onOpenCustomModal,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredAffirmations = activeCategory === 'all'
    ? affirmations
    : affirmations.filter(a => a.category === activeCategory);

  const bannerInfo = CATEGORY_BANNERS[activeCategory] || CATEGORY_BANNERS.all;

  const handleCopy = (item: Affirmation) => {
    void copyText(item.text).then(ok => {
      if (!ok) return;
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  return (
    <div className="space-y-10 pb-28">
      {/* Editorial Hero Banner: Dynamically adjusts image and content to active category */}
      <section className={`relative overflow-hidden rounded-3xl border ${bannerInfo.bannerBorder} ${bannerInfo.bannerBg} shadow-sm transition-all duration-500 ease-in-out`}>
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch min-h-[380px]">
          {/* Left Text Zone */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
            <div>
              <div className={`flex items-center gap-2 text-xs font-bold ${bannerInfo.glowTag} tracking-wider uppercase`}>
                <Sparkles className="w-4 h-4 animate-spin" style={{ animationDuration: '8s' }} />
                <span>{bannerInfo.kicker}</span>
              </div>
              <h1 className="mt-3 text-3xl sm:text-4xl font-serif font-medium tracking-tight text-stone-900 dark:text-stone-50 text-balance leading-tight">
                {bannerInfo.headline}
              </h1>
              <p className="mt-4 text-sm sm:text-base text-stone-700 dark:text-stone-300 leading-relaxed max-w-xl">
                {bannerInfo.description}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={() => onPlayFlow(filteredAffirmations.length ? filteredAffirmations : affirmations)}
                className={`inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold text-white bg-gradient-to-r ${bannerInfo.ctaGradient} rounded-xl shadow-md transition-all cursor-pointer`}
              >
                <Headphones className="w-4 h-4" />
                <span>Begin Affirmation Flow</span>
              </button>

              <button
                onClick={onOpenCustomModal}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs font-semibold text-stone-800 dark:text-stone-200 bg-white/90 dark:bg-stone-800 hover:bg-amber-50 dark:hover:bg-stone-700 border border-stone-300 dark:border-stone-700 rounded-xl transition-all cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5 text-amber-500" />
                <span>Craft Personal Manifestation</span>
              </button>
            </div>
          </div>

          {/* Right Image Zone: Dynamically switches image based on category selection */}
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full overflow-hidden bg-gradient-to-br from-amber-100 via-rose-100 to-violet-100 dark:from-stone-800 dark:via-stone-850 dark:to-stone-900 rounded-b-3xl lg:rounded-b-none lg:rounded-r-3xl">
            <img
              key={bannerInfo.image}
              src={bannerInfo.image}
              alt={bannerInfo.imageAlt}
              referrerPolicy="no-referrer"
              // Offline and this photo was never shown before: keep the soft gradient instead of a broken image
              onError={e => {
                e.currentTarget.style.visibility = 'hidden';
              }}
              className="absolute inset-0 w-full h-full object-cover rounded-b-3xl lg:rounded-b-none lg:rounded-r-3xl transition-opacity duration-700 animate-fadeIn"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-900/40 via-transparent to-transparent lg:hidden" />
          </div>
        </div>
      </section>

      {/* Colorful Category Filter Tabs (Inviting Peace, Abundance & Beauty) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-500" />
            <span>Select Focus Energy (Switches Artwork &amp; Ambiance)</span>
          </div>
          <div className="text-xs text-stone-700 dark:text-stone-300">
            {filteredAffirmations.length} affirmations available
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2.5 text-xs font-semibold rounded-xl whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                activeCategory === cat.id
                  ? `bg-gradient-to-r ${cat.color} text-white shadow-md scale-102`
                  : 'glass-card text-stone-700 dark:text-stone-300 hover:bg-amber-50 dark:hover:bg-stone-700 border border-white/70 dark:border-stone-700'
              }`}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Affirmations Cards Grid with Colorful Accents */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredAffirmations.map((item) => {
          const isThisActive = currentTrackId === item.id && (isPlaying || isPaused);
          const isThisPlaying = isThisActive && isPlaying;
          const accent = CARD_ACCENTS[item.category] || CARD_ACCENTS.all;
          const isBeauty = item.category === 'beauty';
          const isAbundance = item.category === 'abundance';
          const isPeace = item.category === 'peace';

          return (
            <article
              key={item.id}
              className={`relative overflow-hidden flex flex-col justify-between p-6 rounded-3xl border transition-all ${
                isThisActive
                  ? `${accent.activeBg} border-transparent shadow-lg ring-2 ${accent.ring}`
                  : 'glass-card border-white/70 dark:border-stone-800/80 hover:-translate-y-0.5 hover:shadow-md shadow-sm'
              }`}
            >
              <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${accent.stripe}`} />
              <div>
                {/* Header Metadata */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={`font-semibold ${accent.text}`}>
                    {item.focusArea}
                  </span>
                  <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400">
                    {item.playCount > 0 && <span>Played {item.playCount}×</span>}
                    {item.isCustom && (
                      <>
                        {item.playCount > 0 && <span aria-hidden="true">·</span>}
                        <span className="text-stone-800 dark:text-stone-200 font-bold">Personal</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Affirmation Text */}
                <p className="mt-4 text-lg font-serif font-normal text-stone-900 dark:text-stone-100 leading-snug">
                  "{item.text}"
                </p>

                {/* Quiet Intention Kicker */}
                <p className="mt-3 text-xs text-stone-600 dark:text-stone-400 leading-relaxed italic">
                  Intention: {item.intention}
                </p>
              </div>

              {/* Bottom Actions */}
              <div className="mt-6 pt-4 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between">
                <button
                  onClick={() => onPlayAffirmation(item)}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                    isThisActive
                      ? 'btn-sunrise shadow-xs text-white'
                      : `${accent.button} dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700`
                  }`}
                >
                  {isThisPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </>
                  ) : isThisActive ? (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Listen Aloud</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleCopy(item)}
                    title="Copy affirmation text"
                    className="p-2 text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <Compass className="w-4 h-4" />
                    )}
                  </button>

                  <button
                    onClick={() => onToggleFavorite(item.id)}
                    title={item.isFavorite ? 'Remove from favourites' : 'Save to favourites'}
                    className={`p-2 rounded-lg transition-colors ${
                      item.isFavorite
                        ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30'
                        : 'text-stone-600 dark:text-stone-400 hover:text-rose-500 hover:bg-stone-100 dark:hover:bg-stone-800'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${item.isFavorite ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
