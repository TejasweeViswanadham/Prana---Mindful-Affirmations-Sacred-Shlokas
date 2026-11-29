/**
 * Daily prompts for the gratitude journal. Each of the three cards draws from its
 * own theme, so the three answers cover small joys, people, and yourself.
 */

export interface GratitudePrompt {
  prompt: string;
  example: string;
}

export interface GratitudeTheme {
  label: string;
  emoji: string;
  prompts: GratitudePrompt[];
}

export const GRATITUDE_THEMES: GratitudeTheme[] = [
  {
    label: 'Small Joys',
    emoji: '🌼',
    prompts: [
      { prompt: 'A small thing you would usually overlook', example: 'The first sip of hot chai this morning' },
      { prompt: 'Something that tasted good today', example: "Amma's rasam with hot rice" },
      { prompt: 'A sound you enjoyed', example: 'Birds outside the window at sunrise' },
      { prompt: 'Something in nature you noticed', example: 'The smell of rain on dry earth' },
      { prompt: 'A comfort in your home', example: 'Clean sheets and a quiet room' },
      { prompt: 'A moment of stillness', example: 'Five quiet minutes before everyone woke up' },
      { prompt: 'Something beautiful you saw', example: 'Jasmine flowers on the neighbour’s gate' },
      { prompt: 'A simple pleasure from today', example: 'A warm bath after a long day' },
      { prompt: 'Something that made you laugh', example: 'A silly video my cousin sent' },
      { prompt: 'A song, chant or sound that lifted you', example: 'The temple bell during evening aarti' },
      { prompt: 'Something that went more smoothly than expected', example: 'No traffic on the way home' },
      { prompt: 'A thing you own that makes life easier', example: 'My old umbrella that never fails' },
    ],
  },
  {
    label: 'People & Grace',
    emoji: '🤝',
    prompts: [
      { prompt: 'Someone who made you smile today', example: 'The vegetable vendor who saved me the best mangoes' },
      { prompt: 'Someone who helped you, even a little', example: 'A colleague who covered for me in a meeting' },
      { prompt: 'A conversation you enjoyed', example: 'A long call with my sister' },
      { prompt: 'A teacher or elder you are grateful for', example: 'My grandfather, who taught me the Gayatri mantra' },
      { prompt: 'Someone you are glad is in your life', example: 'My friend who always checks in' },
      { prompt: 'A kindness you received from a stranger', example: 'Someone held the lift door for me' },
      { prompt: 'Someone who works hard so your day is easier', example: 'The person who delivers our milk before dawn' },
      { prompt: 'An animal or pet that brought you joy', example: 'The street dog who waits for biscuits' },
      { prompt: 'A kindness you were able to give', example: 'I listened patiently to a friend' },
      { prompt: 'Someone whose words stayed with you', example: 'My teacher saying "go slowly, but go"' },
      { prompt: 'A family memory you treasure', example: 'Festival mornings with rangoli at the door' },
      { prompt: 'Someone you can be fully yourself with', example: 'My partner, who lets me be quiet' },
    ],
  },
  {
    label: 'Yourself',
    emoji: '🪷',
    prompts: [
      { prompt: 'Something your body did for you today', example: 'My legs carried me up four floors' },
      { prompt: 'A challenge you handled well', example: 'I stayed calm in a tense conversation' },
      { prompt: 'Something you learned', example: 'A new verse of the Hanuman Chalisa' },
      { prompt: 'A choice you are proud of', example: 'I went for a walk instead of scrolling' },
      { prompt: 'A strength you used today', example: 'Patience with my child at homework time' },
      { prompt: 'Something you are looking forward to', example: 'Visiting home next month' },
      { prompt: 'A way you took care of yourself', example: 'I slept early without guilt' },
      { prompt: 'Something you did better than last time', example: 'I meditated for ten minutes, not five' },
      { prompt: 'A worry that turned out fine', example: 'The test results came back normal' },
      { prompt: 'Something about yourself you appreciate', example: 'I am a good listener' },
      { prompt: 'A small win from today', example: 'I finally cleared my inbox' },
      { prompt: 'An opportunity you have that others may not', example: 'Being able to study what I love' },
    ],
  },
];

export const GRATITUDE_QUOTES: Array<{ text: string; source: string }> = [
  { text: 'When you realize nothing is lacking, the whole world belongs to you.', source: 'Lao Tzu' },
  { text: 'Contentment is the greatest wealth.', source: 'The Buddha' },
  { text: 'Gratitude turns what we have into enough.', source: 'Proverb' },
  { text: 'Whatever is offered with love, a leaf, a flower, a fruit or water, I accept.', source: 'Bhagavad Gita 9.26' },
  { text: 'From contentment comes the highest happiness.', source: 'Yoga Sutras 2.42' },
  { text: 'Let us rise up and be thankful, for if we did not learn a lot today, at least we learned a little.', source: 'The Buddha' },
  { text: 'Enough is a feast.', source: 'Buddhist proverb' },
];

/** Blessing totals and streak lengths worth celebrating. */
export const BLESSING_MILESTONES: Record<number, string> = {
  3: 'Your first three blessings. A beautiful beginning.',
  21: '21 blessings logged. A habit is taking root.',
  54: '54 blessings, half a mala of gratitude.',
  108: '108 blessings, a full mala of gratitude! 📿',
  216: '216 blessings, two full malas.',
  365: '365 blessings, a whole year’s worth of grace.',
  1008: '1008 blessings. Truly sacred.',
};

export const STREAK_MILESTONES: Record<number, string> = {
  3: '3 days in a row. The lamp is lit.',
  7: 'A full week of gratitude! 🪔',
  21: '21 days in a row. Gratitude is now part of you.',
  40: '40 days, a full mandala of practice.',
  108: '108 days in a row. Extraordinary devotion.',
};
