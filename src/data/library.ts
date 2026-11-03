import { Affirmation, Shloka, SoundscapeOption } from '../types';

export const INITIAL_AFFIRMATIONS: Affirmation[] = [
  // Morning Awakening
  {
    id: 'aff_m1',
    text: 'Today, I awaken with sacred intention, open heart, and deep gratitude for the gift of life.',
    category: 'morning',
    intention: 'Awakening with vitality and boundless purpose',
    focusArea: 'Life Energy & Clarity',
    isFavorite: true,
    playCount: 14
  },
  {
    id: 'aff_m2',
    text: 'Every breath I take infuses my mind with clarity and fills my soul with peaceful vigor.',
    category: 'morning',
    intention: 'Clearing mental fog and inviting radiant presence',
    focusArea: 'Pranic Radiance',
    isFavorite: false,
    playCount: 8
  },
  {
    id: 'aff_m3',
    text: 'I greet today with unshakeable calm, knowing that all unfolds in perfect divine order.',
    category: 'morning',
    intention: 'Rooting in inner trust before taking action',
    focusArea: 'Inner Stability',
    isFavorite: false,
    playCount: 5
  },

  // Abundance & Prosperity
  {
    id: 'aff_a1',
    text: 'Abundance flows to me in boundless ways, and I receive all blessings with humble grace.',
    category: 'abundance',
    intention: 'Releasing scarcity thinking and welcoming universal flow',
    focusArea: 'Financial & Spiritual Wealth',
    isFavorite: true,
    playCount: 22
  },
  {
    id: 'aff_a2',
    text: 'I am a magnet for fruitful opportunities, generous synchronicities, and lasting prosperity.',
    category: 'abundance',
    intention: 'Attuning frequency to prosperous alignment',
    focusArea: 'Opportunity Attraction',
    isFavorite: false,
    playCount: 11
  },
  {
    id: 'aff_a3',
    text: 'The universe provides generously for my needs and multiplies every seed of good intention I plant.',
    category: 'abundance',
    intention: 'Honoring karmic generosity and reciprocal grace',
    focusArea: 'Unbounded Support',
    isFavorite: true,
    playCount: 9
  },

  // Inner Peace & Anxiety Relief
  {
    id: 'aff_p1',
    text: 'Within me lies a sanctuary of unshakeable peace that external chaos cannot disturb.',
    category: 'peace',
    intention: 'Dissolving anxiety and returning to the still center',
    focusArea: 'Serenity & Quietude',
    isFavorite: true,
    playCount: 29
  },
  {
    id: 'aff_p2',
    text: 'I gently release all tension from my body and soften into the stillness of this sacred moment.',
    category: 'peace',
    intention: 'Somatic relaxation and nervous system down-regulation',
    focusArea: 'Physical & Mental Release',
    isFavorite: false,
    playCount: 17
  },
  {
    id: 'aff_p3',
    text: 'I surrender the need to control outcomes and rest in the loving embrace of what is.',
    category: 'peace',
    intention: 'Acceptance and emotional tranquility',
    focusArea: 'Surrender & Flow',
    isFavorite: false,
    playCount: 12
  },

  // Self-Love & Unconditional Worth
  {
    id: 'aff_s1',
    text: 'I honor my journey, embrace my truth, and stand grounded in my divine worth.',
    category: 'self-love',
    intention: 'Rebuilding sacred self-compassion and inner validation',
    focusArea: 'Sacred Self-Worth',
    isFavorite: true,
    playCount: 19
  },
  {
    id: 'aff_s2',
    text: 'I forgive myself for past mistakes and treat every part of my being with unconditional kindness.',
    category: 'self-love',
    intention: 'Healing the inner critic with radiant compassion',
    focusArea: 'Self-Forgiveness',
    isFavorite: false,
    playCount: 14
  },
  {
    id: 'aff_s3',
    text: 'I am whole, I am worthy, and my presence is a unique blessing to this world.',
    category: 'self-love',
    intention: 'Affirming innate wholeness without needing external proof',
    focusArea: 'Authentic Wholeness',
    isFavorite: false,
    playCount: 7
  },

  // Health & Vitality
  {
    id: 'aff_h1',
    text: 'Every cell in my body vibrates with vitality, balance, and radiant regenerative health.',
    category: 'health',
    intention: 'Cellular rejuvenation and vibrant bodily health',
    focusArea: 'Physical Rejuvenation',
    isFavorite: false,
    playCount: 13
  },
  {
    id: 'aff_h2',
    text: 'I listen intuitively to the wisdom of my body and nourish it with mindful care and rest.',
    category: 'health',
    intention: 'Deepening somatic connection and conscious sustenance',
    focusArea: 'Intuitive Healing',
    isFavorite: true,
    playCount: 10
  },

  // Beauty & Radiant Glow
  {
    id: 'aff_bg1',
    text: 'My skin radiates with youthful luminosity, cellular freshness, and a natural, sunlit glow.',
    category: 'beauty',
    intention: 'Awakening cellular vitality, clear luminous complexion, and timeless youth',
    focusArea: 'Luminous Skin & Glow',
    isFavorite: true,
    playCount: 35
  },
  {
    id: 'aff_bg2',
    text: 'Divine beauty flows effortlessly from my peaceful heart; I possess an irresistible, magnetic aura of warmth, grace, and charm.',
    category: 'beauty',
    intention: 'Radiating magnetic warmth and divine feminine/masculine grace',
    focusArea: 'Magnetic Aura & Charm',
    isFavorite: true,
    playCount: 28
  },
  {
    id: 'aff_bg3',
    text: 'Every night of peaceful rest regenerates my cells, bestowing bright sparkling eyes, serene features, and glowing radiance.',
    category: 'beauty',
    intention: 'Deep restorative nocturnal beauty regeneration',
    focusArea: 'Youthful Rejuvenation',
    isFavorite: false,
    playCount: 19
  },
  {
    id: 'aff_bg4',
    text: 'I honor my body as a sacred temple of light; I walk with regal posture, inner poise, and effortless elegance.',
    category: 'beauty',
    intention: 'Embodying elegance, physical poise, and sacred reverence for self',
    focusArea: 'Grace & Physical Poise',
    isFavorite: true,
    playCount: 24
  },
  {
    id: 'aff_bg5',
    text: 'Joy and peace are my natural cosmetics; my smile illuminates every room and attracts pure abundance and love.',
    category: 'beauty',
    intention: 'Cultivating inner joy that manifests as visible outer radiance',
    focusArea: 'Joyous Glow & Radiance',
    isFavorite: false,
    playCount: 16
  },

  // Manifestation & Inspired Action
  {
    id: 'aff_mfe1',
    text: 'My thoughts are seeds of reality; I focus on uplifting visions and watch them blossom.',
    category: 'manifestation',
    intention: 'Conscious reality creation and mental clarity',
    focusArea: 'Visionary Creation',
    isFavorite: true,
    playCount: 25
  },
  {
    id: 'aff_mfe2',
    text: 'I step forward with fearless courage, knowing my intentions resonate across the cosmos.',
    category: 'manifestation',
    intention: 'Taking aligned action toward highest purpose',
    focusArea: 'Aligned Courage',
    isFavorite: false,
    playCount: 16
  },

  // Gratitude
  {
    id: 'aff_g1',
    text: 'I am deeply grateful for the simple miracles that illuminate every moment of my life.',
    category: 'gratitude',
    intention: 'Cultivating wonder and heart coherence',
    focusArea: 'Heart Centered Grace',
    isFavorite: false,
    playCount: 18
  },
  {
    id: 'aff_g2',
    text: 'Gratitude expands my heart and reveals hidden gifts in every encounter.',
    category: 'gratitude',
    intention: 'Perceiving blessings amidst daily routines',
    focusArea: 'Expanded Perception',
    isFavorite: true,
    playCount: 21
  },

  // Evening Rest & Surrender
  {
    id: 'aff_e1',
    text: 'As the night gently descends, I release the day and entrust my soul to restorative stillness.',
    category: 'evening',
    intention: 'Downshifting the mind into deep, replenishing sleep',
    focusArea: 'Nocturnal Peace',
    isFavorite: true,
    playCount: 31
  },
  {
    id: 'aff_e2',
    text: 'I have done enough, I am enough, and I surrender into peaceful, healing sleep.',
    category: 'evening',
    intention: 'Releasing day-time productivity pressure',
    focusArea: 'Deep Rest & Restoration',
    isFavorite: true,
    playCount: 27
  }
];

export const SACRED_SHLOKAS: Shloka[] = [
  {
    id: 'shloka_gayatri',
    title: 'Gayatri Mantra',
    teluguTitle: 'గాయత్రీ మంత్రం',
    devanagari: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं भर्गो देवस्य धीमहि धियो यो नः प्रचोदयात् ॥',
    telugu: 'ఓం భూర్భువః స్వః తత్సవితుర్వరేణ్యం భర్గో దేవస్య ధీమహి ధియో యో నః ప్రచోదయాత్ ॥',
    transliteration: 'Oṃ Bhūr Bhuvaḥ Svaḥ Tat Savitur Vareṇyaṃ Bhargo Devasya Dhīmahi Dhiyo Yo Naḥ Pracodayāt ||',
    englishMeaning: 'We meditate upon the supreme, adorable radiance of Savitr (the divine Sun of illumination). May that sacred light awaken, enlighten, and guide our intellect and inner vision.',
    spiritualEssence: 'Awakens higher discernment (Buddhi), burns through mental fog and karmic impurities, infusing the intellect with solar clarity and spiritual vitality.',
    recommendedCount: 108,
    tradition: 'Rigveda (Mandala 3, Sukta 62, Verse 10)',
    isFavorite: true,
    playCount: 42
  },
  {
    id: 'shloka_mrityunjaya',
    title: 'Maha Mrityunjaya Mantra',
    teluguTitle: 'మహా మృత్యుంజయ మంత్రం',
    devanagari: 'ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम् । उर्वारुकमिव बन्धनान् मृत्योर्मुक्षीय मामृतात् ॥',
    telugu: 'ఓం త్ర్యంబకం యజామహే సుగంధిం పుష్టివర్ధనమ్ । ఉర్వారుకమివ బంధనాన్ మృత్యోర్ముక్షీయ మామృతాత్ ॥',
    transliteration: 'Oṃ Tryambakaṃ Yajāmahe Sugandhiṃ Puṣṭi-Vardhanam | Urvārukam-Iva Bandhanān Mṛtyor-Mukṣīya Māmṛtāt ||',
    englishMeaning: 'We worship the Three-Eyed Lord Shiva, who is fragrant and who nourishes and sustains all beings. As a ripe cucumber is effortlessly released from its binding vine, may He liberate us from death and bondage to mortality, unto timeless Immortality.',
    spiritualEssence: 'The supreme healing and life-protecting invocation. Dissolves primal fear of death, shields against psychological distress, and grants liberation from worldly entanglement.',
    recommendedCount: 21,
    tradition: 'Rigveda (7.59.12) & Yajurveda (Taittiriya Samhita)',
    isFavorite: true,
    playCount: 38
  },
  {
    id: 'shloka_shanti',
    title: 'Shanti Mantra (Om Sahana Vavatu)',
    teluguTitle: 'శాంతి మంత్రం (ఓం సహ నావవతు)',
    devanagari: 'ॐ सह नाववतु । सह नौ भुनक्तु । सह वीर्यं करवावहै । तेजस्वि नावधीतमस्तु मा विद्विषावहै । ॐ शान्तिः शान्तिः शान्तिः ॥',
    telugu: 'ఓం సహ నావవతు । సహ నౌ భునక్తు । సహ వీర్యం కరవావహై । తేజస్వి నావధీతమస్తు మా విద్విషావహై । ఓం శాంతిః శాంతిః శాంతిః ॥',
    transliteration: 'Oṃ Saha Nāv-Avatu | Saha Nau Bhunaktu | Saha Vīryaṃ Karavāvahai | Tejasvi Nāv-Adhītam-Astu Mā Vidviṣāvahai | Oṃ Śāntiḥ Śāntiḥ Śāntiḥ ||',
    englishMeaning: 'May the Divine protect us both together (teacher and seeker). May He nourish us together. May we work together with boundless vitality. May our study be illuminated with radiant brilliance. May we never harbor malice or discord. Om Peace, Peace, Peace.',
    spiritualEssence: 'Invokes harmony, harmonious communication, protection in creative collaborations, and dispels intellectual friction and ego collisions.',
    recommendedCount: 9,
    tradition: 'Taittiriya & Katha Upanishad',
    isFavorite: false,
    playCount: 19
  },
  {
    id: 'shloka_asato_ma',
    title: 'Pavamana Mantra (Asato Ma)',
    teluguTitle: 'పవమాన మంత్రం (అసతో మా సద్గమయ)',
    devanagari: 'ॐ असतो मा सद्गमय । तमसो मा ज्योतिर्गमय । मृत्योर्मा अमृतं गमय । ॐ शान्तिः शान्तिः शान्तिः ॥',
    telugu: 'ఓం అసతో మా సద్గమయ । తమసో మా జ్యోతిర్గమయ । మృత్యోర్మా అమృతం గమయ । ఓం శాంతిః శాంతిః శాంతిః ॥',
    transliteration: 'Oṃ Asato Mā Sad-Gamaya | Tamaso Mā Jyotir-Gamaya | Mṛtyor-Mā Amṛtaṃ Gamaya | Oṃ Śāntiḥ Śāntiḥ Śāntiḥ ||',
    englishMeaning: 'Lead me from the unreal to the Real. Lead me from darkness to Light. Lead me from the fear of death to the nectar of Immortality. Om Peace, Peace, Peace.',
    spiritualEssence: 'The quintessential prayer of the sincere spiritual seeker. Shifts attention from superficial illusions to ultimate Truth and unshakeable inner light.',
    recommendedCount: 21,
    tradition: 'Brihadaranyaka Upanishad (1.3.28)',
    isFavorite: true,
    playCount: 31
  },
  {
    id: 'shloka_shivoham',
    title: 'Nirvana Shatakam (Shivoham)',
    teluguTitle: 'నిర్వాణ షట్కం (శివోఽహం)',
    devanagari: 'मनोबुद्ध्यहङ्कार चित्तानि नाहं न च श्रोत्रजिह्वे न च घ्राणनेत्रे । न च व्योम भूमिर्न तेजो न वायुः चिदानन्दरूपः शिवोऽहम् शिवोऽहम् ॥',
    telugu: 'మనోబుద్ధ్యహంకార చిత్తాని నాహం న చ శ్రోత్రజిహ్వే న చ ఘ్రాణనేత్రే । న చ వ్యోమ భూమిర్న తేజో న వాయుః చిదానందరూపః శివోఽహం శివోఽహం ॥',
    transliteration: 'Mano-Buddhy-Ahaṅkāra Cittāni Nāhaṃ Na Ca Śrotra-Jihve Na Ca Ghrāṇa-Netre | Na Ca Vyoma Bhūmir-Na Tejo Na Vāyuḥ Cid-Ānanda-Rūpaḥ Śivo\'ham Śivo\'ham ||',
    englishMeaning: 'I am not the mind, intellect, ego, or memory. I am not the ears, tongue, nose, or eyes. I am not space, earth, fire, or air. I am Pure Consciousness and Bliss Supreme; I am Shiva, I am Shiva.',
    spiritualEssence: 'Total detachment from conditioned identity. Breaks through the illusions of physical limitation, stress, and anxiety to reveal one\'s true nature as unbounded awareness.',
    recommendedCount: 9,
    tradition: 'Adi Shankaracharya (Advaita Vedanta)',
    isFavorite: true,
    playCount: 26
  },
  {
    id: 'shloka_lokah',
    title: 'Lokah Samastah Sukhino Bhavantu',
    teluguTitle: 'లోకాః సమస్తాః సుఖినో భవంతు',
    devanagari: 'ॐ लोकाः समस्ताः सुखिनो भवन्तु । ॐ शान्तिः शान्तिः शान्तिः ॥',
    telugu: 'ఓం లోకాః సమస్తాః సుఖినో భవంతు । ఓం శాంతిః శాంతిః శాంతిః ॥',
    transliteration: 'Oṃ Lokāḥ Samastāḥ Sukhino Bhavantu | Oṃ Śāntiḥ Śāntiḥ Śāntiḥ ||',
    englishMeaning: 'May all beings everywhere be happy, prosperous, and free. And may the thoughts, words, and actions of my own life contribute in some small way to that happiness and freedom for all.',
    spiritualEssence: 'Universal compassion and boundless goodwill. Expands the heart beyond self-centered preoccupation to encompass all living creatures.',
    recommendedCount: 21,
    tradition: 'Ancient Vedic Benediction',
    isFavorite: false,
    playCount: 15
  },
  {
    id: 'shloka_vakratunda',
    title: 'Vakratunda Mahakaya',
    teluguTitle: 'వక్రతుండ మహాకాయ',
    devanagari: 'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ । निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा ॥',
    telugu: 'వక్రతుండ మహాకాయ సూర్యకోటి సమప్రభ । నిర్విఘ్నం కురు మే దేవ సర్వకార్యేషు సర్వదా ॥',
    transliteration: 'Vakratuṇḍa Mahākāya Sūryakoṭi Samaprabha | Nirvighnaṃ Kuru Me Deva Sarva-Kāryeṣu Sarvadā ||',
    englishMeaning: 'O Lord with the curved trunk and immense cosmic body, whose brilliance equals ten million suns: please remove all obstacles from my path in all undertakings, at all times.',
    spiritualEssence: 'Invoked before starting any creative endeavor, journey, or new beginning. Clears subtle karmic roadblocks and aligns intent with wisdom.',
    recommendedCount: 9,
    tradition: 'Mudgala Purana & Ganesha Sahasranama',
    isFavorite: false,
    playCount: 17
  },
  {
    id: 'shloka_guru',
    title: 'Guru Stotram (Gurur Brahma)',
    teluguTitle: 'గురు స్తోత్రం (గురుర్బ్రహ్మ)',
    devanagari: 'गुरुर्ब्रह्मा गुरुर्विष्णुः गुरुर्देवो महेश्वरः । गुरुः साक्षात् परब्रह्म तस्मै श्रीगुरवे नमः ॥',
    telugu: 'గురుర్బ్రహ్మా గురుర్విష్ణుః గురుర్దేవో మహేశ్వరః । గురుః సాక్షాత్ పరబ్రహ్మ తస్మై శ్రీగురవే నమః ॥',
    transliteration: 'Gurur-Brahmā Gurur-Viṣṇuḥ Gurur-Devo Maheśvaraḥ | Guruḥ Sākṣāt Param-Brahma Tasmai Śrī-Gurave Namaḥ ||',
    englishMeaning: 'The Guru is the Creator (Brahma), the Guru is the Preserver (Vishnu), the Guru is the Transformer (Maheshwara). The Guru is indeed the Supreme Ultimate Reality manifest before our eyes. Salutations to that revered Master.',
    spiritualEssence: 'Honors the guiding principle of wisdom within and without that leads from ignorance to self-realization.',
    recommendedCount: 9,
    tradition: 'Guru Gita (Skanda Purana)',
    isFavorite: false,
    playCount: 12
  },
  {
    id: 'shloka_karadarshanam',
    title: 'Karadarshanam (Morning Dawn Radiance)',
    teluguTitle: 'కరాగ్రదర్శనం (ప్రభాత లక్ష్మీ శ్లోకం)',
    devanagari: 'कराग्रे वसते लक्ष्मीः करमध्ये सरस्वती । करमूले तु गोविन्दः प्रभाते करदर्शनम् ॥',
    telugu: 'కరాగ్రే వసతే లక్ష్మీః కరమధ్యే సరస్వతీ । కరమూలే తు గోవిందః ప్రభాతే కరదర్శనమ్ ॥',
    transliteration: 'Karāgre Vasate Lakṣmīḥ Kara-Madhye Sarasvatī | Kara-Mūle Tu Govindaḥ Prabhāte Kara-Darśanam ||',
    englishMeaning: 'At the tips of the fingers dwells Goddess Lakshmi (abundance, auspicious beauty & prosperity); in the center of the palm resides Goddess Saraswati (wisdom, art & divine eloquence); at the base dwells Lord Govinda (divine strength & protection). Thus at dawn, look upon your hands.',
    spiritualEssence: 'Recited upon waking before looking at anything else. Manifests boundless abundance, golden aura of beauty, and aligns daily work with divine grace.',
    recommendedCount: 9,
    tradition: 'Traditional Vedic Morning Pratah Smarana',
    isFavorite: true,
    playCount: 34
  },
  {
    id: 'shloka_mahalakshmi',
    title: 'Mahalakshmi Ashtakam (Sri Suktam Excerpt)',
    teluguTitle: 'మహాలక్ష్మీ అష్టకం (శ్రీ సూక్త నిత్య శ్లోకం)',
    devanagari: 'नमस्तेऽस्तु महामाये श्रीपीठे सुरपूजिते । शङ्खचक्रगदाहस्ते महालक्ष्मि नमोऽस्तु ते ॥',
    telugu: 'నమస్తేఽస్తు మహామాయే శ్రీపీఠే సురపూజితే । శంఖచక్రగదాహస్తే మహాలక్ష్మి నమోఽస్తు తే ॥',
    transliteration: 'Namastestu Mahāmāye Śrī-Pīṭhe Sura-Pūjite | Śaṅkha-Cakra-Gadā-Haste Mahā-Lakṣmi Namostu Te ||',
    englishMeaning: 'Salutations to You, O Mahamaya (Supreme Divine Creatrix), who resides in the auspicious Sri Peetha and is worshipped by the celestials. Holding the conch, discus, and mace, salutations unto You, O Mother Mahalakshmi of infinite beauty, grace, and abundance.',
    spiritualEssence: 'Invokes radiant prosperity, inner and outer golden glow, removes financial distress, and attracts unconditional harmony and joy.',
    recommendedCount: 21,
    tradition: 'Padma Purana',
    isFavorite: true,
    playCount: 45
  }
];

export const SOUNDSCAPE_OPTIONS: SoundscapeOption[] = [
  {
    id: 'om-drone',
    name: 'Cosmic Om & Tanpura Drone',
    frequencyLabel: '136.1 Hz Prana Fundamental',
    description: 'Harmonious acoustic resonance tuned to Earth’s cosmic orbit with warm multi-layered overtone strings.'
  },
  {
    id: 'singing-bowl',
    name: 'Tibetan Singing Bowl Resonance',
    frequencyLabel: '216 Hz & 540 Hz Shimmer',
    description: 'Pristine bell harmonics with gentle vibrato waves that clear mental tension and ground physical awareness.'
  },
  {
    id: 'binaural-432',
    name: '432 Hz Solfeggio & Theta Wave',
    frequencyLabel: '6 Hz Theta Wave Modulation',
    description: 'Miracle tone 432 Hz with stereo binaural frequency to synchronize cerebral hemispheres into deep subconscious receptivity.'
  },
  {
    id: 'rainfall',
    name: 'Temple Sanctuary Gentle Rain',
    frequencyLabel: 'Warm Pink Noise Wave',
    description: 'Soothing rain drops on lotus leaves, washing away inner turbulence and quieting erratic mind chatter.'
  },
  {
    id: 'stream',
    name: 'Sacred Mountain Stream',
    frequencyLabel: 'Natural Fluid Cadence',
    description: 'Pure flowing water over river stones, symbolizing unceasing renewal, flexibility, and karmic purification.'
  },
  {
    id: 'deep-pad',
    name: 'Ethereal Cosmic Twilight',
    frequencyLabel: 'Subtle Harmonic Pads',
    description: 'Soft analog synth ambient swells providing a warm, comforting cradle for late-night affirmations.'
  },
  {
    id: 'none',
    name: 'Pure Silence (Voice Only)',
    frequencyLabel: 'Acoustic Stillness',
    description: 'Listen to the recited words or mantras in absolute, uninterrupted sacred silence.'
  }
];

export const EMOTION_TAGS = [
  'Peaceful',
  'Grounded',
  'Grateful',
  'Radiant',
  'Serene',
  'Inspired',
  'Receptive',
  'Abundant',
  'Empowered',
  'Gentle',
  'Seeking Clarity',
  'Surrendered',
  'Healing'
];
