export type Category = 
  | 'all'
  | 'morning'
  | 'abundance'
  | 'peace'
  | 'self-love'
  | 'health'
  | 'beauty'
  | 'manifestation'
  | 'gratitude'
  | 'evening';

export type ScriptLanguage = 'english' | 'telugu' | 'sanskrit';

export type VoiceStyle = 'female-soothing' | 'vedic-chant' | 'indian-authentic' | 'device-default';

export interface Affirmation {
  id: string;
  text: string;
  category: Category;
  intention: string;
  focusArea: string;
  isFavorite: boolean;
  playCount: number;
  isCustom?: boolean;
  createdAt?: string;
}

export interface Shloka {
  id: string;
  title: string;
  teluguTitle: string;
  devanagari: string;
  telugu: string;
  transliteration: string;
  englishMeaning: string;
  spiritualEssence: string;
  recommendedCount: number;
  tradition: string;
  isFavorite: boolean;
  playCount: number;
}

export interface StotramVerse {
  verseNumber: number;
  devanagari: string;
  telugu: string;
  transliteration: string;
  englishMeaning: string;
}

export interface Stotram {
  id: string;
  title: string;
  teluguTitle: string;
  sanskritTitle: string;
  deity: string;
  author: string;
  significance: string;
  benefit: string; // Phalashruti
  englishMeaning?: string;
  category: 'abundance' | 'protection' | 'beauty' | 'vitality' | 'peace';
  /** Language of the text; 'hindi' covers Awadhi (e.g. Hanuman Chalisa). Default Sanskrit. */
  language?: 'sanskrit' | 'hindi';
  recommendedRepetition: number;
  recommendedCount?: number;
  verses: StotramVerse[];
  isFavorite: boolean;
  playCount: number;
}

export type MoodRating = 1 | 2 | 3 | 4 | 5;

export interface DailyReflection {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: number;
  moodRating: MoodRating;
  primaryEmotion: string;
  emotionTags: string[];
  morningIntention: string;
  gratitudeList: string[];
  eveningReflection: string;
  affirmationsListened: number;
  shlokasChanted: number;
  mindfulMinutes: number;
  guidedJournalNotes?: string;
}

export interface GuidedJournalEntry {
  id: string;
  timestamp: number;
  date: string;
  category: Category;
  promptQuestion: string;
  responseContent: string;
  moodRating: MoodRating;
  tags: string[];
  isEncrypted: boolean;
  wordCount: number;
  threeGoodThings?: {
    thing: string;
    why?: string;
  }[];
}

export interface EncryptedVault {
  version: number;
  salt: string; // Base64
  iv: string; // Base64
  ciphertext: string; // Base64
  createdAt: string;
  /** Only on version-1 vaults */
  checksum?: string;
  /** PBKDF2 rounds; missing on version-1 vaults (100k) */
  iterations?: number;
}

export type SoundscapeType = 
  | 'om-drone'
  | 'singing-bowl'
  | 'binaural-432'
  | 'rainfall'
  | 'stream'
  | 'deep-pad'
  | 'none';

export interface SoundscapeOption {
  id: SoundscapeType;
  name: string;
  frequencyLabel: string;
  description: string;
}

export interface AudioSettings {
  speechVolume: number; // 0 to 1
  ambientVolume: number; // 0 to 1
  speechRate: number; // 0.6 to 1.3
  speechPitch: number; // 0.8 to 1.2
  voiceURI: string | null;
  activeSoundscape: SoundscapeType;
}

export interface CloudBackupSnapshot {
  id: string;
  timestamp: number;
  formattedDate: string;
  deviceOrigin: string;
  encryptedVault: EncryptedVault;
  recordsCount: number;
}
