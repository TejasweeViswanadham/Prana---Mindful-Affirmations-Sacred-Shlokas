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

interface AffirmationsViewProps {
  affirmations: Affirmation[];
  activeCategory: Category;
  setActiveCategory: (cat: Category) => void;
  currentTrackId: string | null;
  isPlaying: boolean;
  onPlayAffirmation: (item: Affirmation) => void;
  onToggleFavorite: (id: string) => void;
  onOpenCustomModal: () => void;
}

const CATEGORIES: { id: Category; label: string; color: string; icon: string }[] = [
  { id: 'all', label: 'All Affirmations', color: 'from-stone-800 to-stone-700 dark:from-stone-200 dark:to-stone-300 dark:text-stone-900', icon: '✨' },
  { id: 'beauty', label: 'Beauty & Radiant Glow', color: 'from-[#805355] to-[#6A4244]', icon: '🌸' },
  { id: 'abundance', label: 'Abundance & Wealth Flow', color: 'from-[#7E5E2E] to-[#684C22]', icon: '☀️' },
  { id: 'peace', label: 'Inner Peace & Serenity', color: 'from-[#3E6152] to-[#2E4A3D]', icon: '🌿' },
  { id: 'self-love', label: 'Self-Love & Sacred Worth', color: 'from-[#7A4752] to-[#633540]', icon: '💖' },
  { id: 'health', label: 'Health & Vitality', color: 'from-[#3A6356] to-[#294B40]', icon: '🌱' },
  { id: 'morning', label: 'Morning Awakening', color: 'from-[#7E542F] to-[#664121]', icon: '🌅' },
  { id: 'manifestation', label: 'Conscious Manifestation', color: 'from-[#554A6B] to-[#423954]', icon: '💫' },
  { id: 'gratitude', label: 'Gratitude & Grace', color: 'from-[#4D6145] to-[#3B4D34]', icon: '🕊️' },
  { id: 'evening', label: 'Evening Surrender', color: 'from-[#425066] to-[#313E52]', icon: '🌙' },
];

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
    image: '/src/assets/images/beauty_radiant_glow_1793605208552.jpg',
    imageAlt: 'Ethereal glowing sanctuary with blooming pink lotus petals and warm morning radiance',
    bannerBorder: 'border-stone-200/80 dark:border-stone-800/80',
    bannerBg: 'bg-[#FAF6F6] dark:bg-[#181415]',
    ctaGradient: 'from-[#805355] to-[#6A4244] hover:from-[#72484A] hover:to-[#5E383A]',
    glowTag: 'text-stone-700 dark:text-stone-300',
  },
  abundance: {
    kicker: 'Solar Plexus Wealth & Boundless Abundance',
    headline: 'Attract Unbounded Wealth, Fertile Opportunities & Divine Favor',
    description: 'Dissolve financial scarcity and attune your vibration to universal abundance. Welcome prosperous synchronicities, flourishing ventures, and multiplied wealth.',
    image: '/src/assets/images/abundance_wealth_prosperity_1793605794774.jpg',
    imageAlt: 'Auspicious golden palace sanctuary at sunrise filled with light, wealth, and prosperity',
    bannerBorder: 'border-stone-200/80 dark:border-stone-800/80',
    bannerBg: 'bg-[#FAF7F2] dark:bg-[#181512]',
    ctaGradient: 'from-[#7E5E2E] to-[#684C22] hover:from-[#705226] hover:to-[#5B411D]',
    glowTag: 'text-stone-700 dark:text-stone-300',
  },
  peace: {
    kicker: 'Heart & Throat Chakra Tranquility',
    headline: 'Rest in the Silent Sanctuary of Unshakeable Inner Stillness',
    description: 'Dissolve racing thoughts and anxiety with grounding acoustic waves. Return to your serene center where peace remains untouched by external circumstances.',
    image: '/src/assets/images/soundscape_resonance_1793604263639.jpg',
    imageAlt: 'Gentle acoustic resonance ripples in calming sage mist',
    bannerBorder: 'border-stone-200/80 dark:border-stone-800/80',
    bannerBg: 'bg-[#F4F7F5] dark:bg-[#121614]',
    ctaGradient: 'from-[#3E6152] to-[#2E4A3D] hover:from-[#355446] hover:to-[#263E32]',
    glowTag: 'text-stone-700 dark:text-stone-300',
  },
  all: {
    kicker: 'Everyday Conscious Manifestation',
    headline: 'Align Your Spirit with Calm Radiance, Wealth & Boundless Truth',
    description: 'Immerse your subconscious in spoken daily affirmations bathed in healing 432 Hz Solfeggio, Tanpura drone, and Tibetan resonance. Manifest beauty, wealth, and inner tranquility.',
    image: '/src/assets/images/mindful_sanctuary_dawn_1793604263008.jpg',
    imageAlt: 'Serene Japanese wabi-sabi garden sanctuary at dawn',
    bannerBorder: 'border-stone-200/80 dark:border-stone-800/80',
    bannerBg: 'bg-[#FAF8F5] dark:bg-[#151413]',
    ctaGradient: 'from-stone-800 to-stone-700 hover:from-stone-700 hover:to-stone-600 dark:from-stone-200 dark:to-stone-300 dark:text-stone-900',
    glowTag: 'text-stone-700 dark:text-stone-300',
  },
  'self-love': {
    kicker: 'Anahata Heart Chakra Unconditional Love',
    headline: 'Embrace Your Sacred Truth, Inherent Worth & Healing Compassion',
    description: 'Heal the inner critic with radiant forgiveness. Stand grounded in your sovereign wholeness, gentle self-acceptance, and divine dignity.',
    image: '/src/assets/images/beauty_radiant_glow_1793605208552.jpg',
    imageAlt: 'Luminous glowing sanctuary with pink lotus petals and warm morning radiance',
    bannerBorder: 'border-stone-200/80 dark:border-stone-800/80',
    bannerBg: 'bg-[#FAF5F7] dark:bg-[#181316]',
    ctaGradient: 'from-[#7A4752] to-[#633540] hover:from-[#6D3D48] hover:to-[#562C36]',
    glowTag: 'text-stone-700 dark:text-stone-300',
  },
  health: {
    kicker: 'Pranic Vitality & Somatic Balance',
    headline: 'Every Cell Vibrates with Restorative Vitality & Radiant Healing',
    description: 'Attune your physical body to prime balance, cellular renewal, and intuitive alignment with natural regenerative rhythms.',
    image: '/src/assets/images/mindful_sanctuary_dawn_1793604263008.jpg',
    imageAlt: 'Serene morning garden with vibrant green plants and river stones',
    bannerBorder: 'border-stone-200/80 dark:border-stone-800/80',
    bannerBg: 'bg-[#F4F7F5] dark:bg-[#121614]',
    ctaGradient: 'from-[#3A6356] to-[#294B40] hover:from-[#31564A] hover:to-[#223E34]',
    glowTag: 'text-stone-700 dark:text-stone-300',
  },
  morning: {
    kicker: 'Surya Solar Awakening & Vitality',
    headline: 'Greet the Dawn with Clear Purpose, Sacred Vitality & Joy',
    description: 'Channel solar illumination into your morning rituals. Awaken with deep gratitude, clear intention, and boundless vitality.',
    image: '/src/assets/images/abundance_wealth_prosperity_1793605794774.jpg',
    imageAlt: 'Golden sunrise streaming into palace sanctuary',
    bannerBorder: 'border-stone-200/80 dark:border-stone-800/80',
    bannerBg: 'bg-[#FAF6F2] dark:bg-[#181411]',
    ctaGradient: 'from-[#7E542F] to-[#664121] hover:from-[#724A27] hover:to-[#5A381A]',
    glowTag: 'text-stone-700 dark:text-stone-300',
  },
  manifestation: {
    kicker: 'Ajna Third Eye Visionary Alignment',
    headline: 'Shape Reality Through Aligned Intention & Cosmic Resonance',
    description: 'Focus your sacred creative power. Transmute inner vision into physical reality with unshakable belief and inspired action.',
    image: '/src/assets/images/sacred_shloka_lotus_1793604263024.jpg',
    imageAlt: 'Sacred golden lotus mandala engraved in limestone',
    bannerBorder: 'border-stone-200/80 dark:border-stone-800/80',
    bannerBg: 'bg-[#F7F5FA] dark:bg-[#141218]',
    ctaGradient: 'from-[#554A6B] to-[#423954] hover:from-[#4C4160] hover:to-[#382F48]',
    glowTag: 'text-stone-700 dark:text-stone-300',
  },
  gratitude: {
    kicker: 'Heart Coherence & Living in Grace',
    headline: 'Expand Your Heart Through Reverence for Simple Miracles',
    description: 'Gratitude unlocks the fullness of life. Turn routine moments into divine celebration and attract effortless joy.',
    image: '/src/assets/images/abundance_wealth_prosperity_1793605794774.jpg',
    imageAlt: 'Golden sanctuary reflecting pool with lotuses',
    bannerBorder: 'border-stone-200/80 dark:border-stone-800/80',
    bannerBg: 'bg-[#F6F7F3] dark:bg-[#131512]',
    ctaGradient: 'from-[#4D6145] to-[#3B4D34] hover:from-[#42543A] hover:to-[#31402B]',
    glowTag: 'text-stone-700 dark:text-stone-300',
  },
  evening: {
    kicker: 'Soma Lunar Surrender & Restorative Sleep',
    headline: 'Surrender the Day into Restorative Stillness & Deep Healing Sleep',
    description: 'Release worldly burdens into the peaceful embrace of the night. Downregulate your nervous system and awaken refreshed.',
    image: '/src/assets/images/soundscape_resonance_1793604263639.jpg',
    imageAlt: 'Acoustic resonance ripples in evening tranquility',
    bannerBorder: 'border-stone-200/80 dark:border-stone-800/80',
    bannerBg: 'bg-[#F5F6F8] dark:bg-[#131417]',
    ctaGradient: 'from-[#425066] to-[#313E52] hover:from-[#394559] hover:to-[#283344]',
    glowTag: 'text-stone-700 dark:text-stone-300',
  },
};

export const AffirmationsView: React.FC<AffirmationsViewProps> = ({
  affirmations,
  activeCategory,
  setActiveCategory,
  currentTrackId,
  isPlaying,
  onPlayAffirmation,
  onToggleFavorite,
  onOpenCustomModal,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredAffirmations = activeCategory === 'all'
    ? affirmations
    : affirmations.filter(a => a.category === activeCategory);

  const bannerInfo = CATEGORY_BANNERS[activeCategory] || CATEGORY_BANNERS.all;

  const handleCopy = (item: Affirmation) => {
    navigator.clipboard.writeText(item.text);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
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
                onClick={() => {
                  const first = filteredAffirmations[0] || affirmations[0];
                  if (first) onPlayAffirmation(first);
                }}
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
          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full overflow-hidden">
            <img
              key={bannerInfo.image}
              src={bannerInfo.image}
              alt={bannerInfo.imageAlt}
              referrerPolicy="no-referrer"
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
                  : 'bg-white/80 dark:bg-stone-800/80 text-stone-700 dark:text-stone-300 hover:bg-amber-50 dark:hover:bg-stone-700 border border-stone-200 dark:border-stone-700'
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
          const isThisPlaying = currentTrackId === item.id && isPlaying;
          const isBeauty = item.category === 'beauty';
          const isAbundance = item.category === 'abundance';
          const isPeace = item.category === 'peace';

          return (
            <article
              key={item.id}
              className={`relative flex flex-col justify-between p-6 rounded-3xl border transition-all ${
                isThisPlaying
                  ? 'bg-stone-100/95 dark:bg-stone-800/90 border-stone-400 dark:border-stone-500 shadow-sm ring-1 ring-stone-300 dark:ring-stone-600'
                  : 'bg-white/95 dark:bg-stone-900/80 border-stone-200/80 dark:border-stone-800/80 hover:border-stone-300 dark:hover:border-stone-700 shadow-2xs'
              }`}
            >
              <div>
                {/* Header Metadata */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-stone-700 dark:text-stone-300">
                    {item.focusArea}
                  </span>
                  <div className="flex items-center gap-1.5 text-stone-500 dark:text-stone-400">
                    <span>{item.playCount} listens</span>
                    {item.isCustom && (
                      <>
                        <span aria-hidden="true">·</span>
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
                    isThisPlaying
                      ? 'bg-stone-900 text-stone-100 dark:bg-stone-100 dark:text-stone-900 shadow-xs'
                      : 'bg-stone-100 dark:bg-stone-800 text-stone-800 dark:text-stone-200 hover:bg-stone-200 dark:hover:bg-stone-700'
                  }`}
                >
                  {isThisPlaying ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Speaking...</span>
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
                    title={item.isFavorite ? 'Saved offline' : 'Save for offline listening'}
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
