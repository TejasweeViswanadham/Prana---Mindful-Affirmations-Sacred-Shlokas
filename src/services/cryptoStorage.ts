import { DailyReflection, EncryptedVault, CloudBackupSnapshot, Affirmation, GuidedJournalEntry } from '../types';

const STORAGE_KEYS = {
  VAULT: 'prana_encrypted_vault_v1',
  GUIDED_JOURNAL_VAULT: 'prana_guided_journal_vault_v1',
  LOCAL_META: 'prana_local_metadata_v1',
  FAVORITES: 'prana_favorites_v1',
  CUSTOM_AFFIRMATIONS: 'prana_custom_affirmations_v1',
  CLOUD_BACKUPS: 'prana_cloud_backups_v1',
  AUDIO_SETTINGS: 'prana_audio_settings_v1',
  DARK_MODE: 'prana_dark_mode_v1',
};

// Default master passphrase for seamless out-of-the-box local encryption
// Users can also define their own custom privacy PIN / passphrase to lock their vault!
const DEFAULT_SALT = 'prana-mindful-sanctuary-salt-v1';

export class CryptoStorageService {
  private cachedKey: CryptoKey | null = null;
  private currentPassphrase: string | null = null;
  private isUnlocked: boolean = false;

  constructor() {
    // Check if default or custom vault is initialized
  }

  // Convert string to Uint8Array buffer
  private strToBuf(str: string): Uint8Array {
    return new TextEncoder().encode(str);
  }

  // Convert buffer to Base64
  private bufToBase64(buf: ArrayBuffer | Uint8Array): string {
    const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  // Convert Base64 to Uint8Array
  private base64ToBuf(b64: string): Uint8Array {
    const binary = window.atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  // Derive AES-GCM 256-bit key using PBKDF2 (100,000 rounds)
  private async deriveKey(passphrase: string, saltBuf: Uint8Array): Promise<CryptoKey> {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      enc.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );

    return window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBuf as unknown as BufferSource,
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  // Compute SHA-256 checksum for tamper detection
  private async computeChecksum(dataStr: string): Promise<string> {
    const buf = this.strToBuf(dataStr);
    const hashBuf = await window.crypto.subtle.digest('SHA-256', buf as unknown as BufferSource);
    return this.bufToBase64(hashBuf);
  }

  // Encrypt payload object
  public async encryptPayload(data: unknown, passphrase?: string): Promise<EncryptedVault> {
    const pass = passphrase || this.currentPassphrase || 'prana-sanctuary-default-key';
    const jsonStr = JSON.stringify(data);
    const checksum = await this.computeChecksum(jsonStr);

    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const key = await this.deriveKey(pass, salt);

    const encryptedBuf = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      key,
      this.strToBuf(jsonStr) as unknown as BufferSource
    );

    return {
      version: 1,
      salt: this.bufToBase64(salt),
      iv: this.bufToBase64(iv),
      ciphertext: this.bufToBase64(encryptedBuf),
      createdAt: new Date().toISOString(),
      checksum
    };
  }

  // Decrypt vault payload
  public async decryptPayload<T>(vault: EncryptedVault, passphrase?: string): Promise<T> {
    const pass = passphrase || this.currentPassphrase || 'prana-sanctuary-default-key';
    const salt = this.base64ToBuf(vault.salt);
    const iv = this.base64ToBuf(vault.iv);
    const ciphertext = this.base64ToBuf(vault.ciphertext);

    const key = await this.deriveKey(pass, salt);

    const decryptedBuf = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      key,
      ciphertext as unknown as BufferSource
    );

    const dec = new TextDecoder();
    const jsonStr = dec.decode(decryptedBuf);
    return JSON.parse(jsonStr) as T;
  }

  // Unlock vault with passphrase
  public async unlockVault(passphrase: string): Promise<boolean> {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.VAULT);
      if (!stored) {
        // First time initialization
        this.currentPassphrase = passphrase;
        this.isUnlocked = true;
        return true;
      }

      const vault: EncryptedVault = JSON.parse(stored);
      // Try decrypting to verify passphrase
      await this.decryptPayload(vault, passphrase);
      this.currentPassphrase = passphrase;
      this.isUnlocked = true;
      return true;
    } catch {
      return false;
    }
  }

  public lockVault() {
    this.isUnlocked = false;
    this.currentPassphrase = null;
    this.cachedKey = null;
  }

  public isVaultUnlocked(): boolean {
    return this.isUnlocked || !localStorage.getItem(STORAGE_KEYS.VAULT);
  }

  // Save reflections encrypted
  public async saveReflections(reflections: DailyReflection[], customPassphrase?: string): Promise<void> {
    const vault = await this.encryptPayload(reflections, customPassphrase);
    localStorage.setItem(STORAGE_KEYS.VAULT, JSON.stringify(vault));
    
    // Save lightweight public metadata for dashboard summaries without exposing thoughts
    const meta = {
      totalReflections: reflections.length,
      lastDate: reflections[0]?.date || null,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEYS.LOCAL_META, JSON.stringify(meta));
  }

  // Load reflections
  public async loadReflections(): Promise<DailyReflection[]> {
    const stored = localStorage.getItem(STORAGE_KEYS.VAULT);
    if (!stored) {
      return this.getInitialSampleReflections();
    }

    try {
      const vault: EncryptedVault = JSON.parse(stored);
      return await this.decryptPayload<DailyReflection[]>(vault);
    } catch {
      // If encrypted with custom password and currently locked
      return [];
    }
  }

  // Save Guided Journal Entries encrypted
  public async saveGuidedJournals(entries: GuidedJournalEntry[], customPassphrase?: string): Promise<void> {
    const vault = await this.encryptPayload(entries, customPassphrase);
    localStorage.setItem(STORAGE_KEYS.GUIDED_JOURNAL_VAULT, JSON.stringify(vault));
  }

  // Load Guided Journal Entries
  public async loadGuidedJournals(): Promise<GuidedJournalEntry[]> {
    const stored = localStorage.getItem(STORAGE_KEYS.GUIDED_JOURNAL_VAULT);
    if (!stored) {
      return this.getInitialSampleJournals();
    }

    try {
      const vault: EncryptedVault = JSON.parse(stored);
      return await this.decryptPayload<GuidedJournalEntry[]>(vault);
    } catch {
      return [];
    }
  }

  // Sample initial guided journal reflections
  public getInitialSampleJournals(): GuidedJournalEntry[] {
    const now = Date.now();
    const oneDay = 86400000;
    return [
      {
        id: 'journal_sample_1',
        timestamp: now - oneDay,
        date: new Date(now - oneDay).toISOString().slice(0, 10),
        category: 'beauty',
        promptQuestion: 'Where in your body or countenance do you feel the most luminous grace today?',
        responseContent: 'I noticed an effortless glow around my eyes after the morning meditation. Instead of scrutinizing imperfections in the mirror, I smiled at my reflection with genuine warmth. My posture felt regal and relaxed, and that feeling of self-reverence stayed with me throughout the afternoon meetings.',
        moodRating: 5,
        tags: ['Radiant', 'Luminous', 'Peaceful'],
        isEncrypted: true,
        wordCount: 52
      },
      {
        id: 'journal_sample_2',
        timestamp: now - 3 * oneDay,
        date: new Date(now - 3 * oneDay).toISOString().slice(0, 10),
        category: 'abundance',
        promptQuestion: 'What subtle scarcity fear surfaced today, and what truth of abundance replaces it?',
        responseContent: 'I caught myself worrying about the timeline of my career project. I paused, chanted the Karadarshanam shloka, and remembered that abundance is not a race—it is an alignment. When I operate from trust rather than panic, synchronicities effortlessly open up.',
        moodRating: 4,
        tags: ['Abundant', 'Grounded', 'Receptive'],
        isEncrypted: true,
        wordCount: 46
      },
      {
        id: 'journal_sample_3gt',
        timestamp: now - 2 * oneDay,
        date: new Date(now - 2 * oneDay).toISOString().slice(0, 10),
        category: 'gratitude',
        promptQuestion: '3 Good Things: Three Daily Blessings & Why They Happened',
        responseContent: '🌟 1. Morning sunlight and warm jasmine tea\n   └ Why it was good: Gave me 15 unhurried minutes of sacred stillness.\n\n🌟 2. Seamless progress on my creative endeavor\n   └ Why it was good: Reaffirmed my trust in creative flow without tension.\n\n🌟 3. A compliment about my peaceful, radiant countenance\n   └ Why it was good: Reminded me that inner serenity reflects as visible beauty.',
        moodRating: 5,
        tags: ['3 Good Things', 'Daily Gratitude', 'Grateful', 'Radiant Glow'],
        isEncrypted: true,
        wordCount: 58,
        threeGoodThings: [
          { thing: 'Morning sunlight and warm jasmine tea', why: 'Gave me 15 unhurried minutes of sacred stillness.' },
          { thing: 'Seamless progress on my creative endeavor', why: 'Reaffirmed my trust in creative flow without tension.' },
          { thing: 'A compliment about my peaceful, radiant countenance', why: 'Reminded me that inner serenity reflects as visible beauty.' }
        ]
      }
    ];
  }

  // Custom Affirmations
  public saveCustomAffirmations(items: Affirmation[]): void {
    localStorage.setItem(STORAGE_KEYS.CUSTOM_AFFIRMATIONS, JSON.stringify(items));
  }

  public loadCustomAffirmations(): Affirmation[] {
    const stored = localStorage.getItem(STORAGE_KEYS.CUSTOM_AFFIRMATIONS);
    return stored ? JSON.parse(stored) : [];
  }

  // Favorites
  public saveFavorites(favoriteIds: string[]): void {
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favoriteIds));
  }

  public loadFavorites(): string[] {
    const stored = localStorage.getItem(STORAGE_KEYS.FAVORITES);
    return stored ? JSON.parse(stored) : [];
  }

  // Cloud Backup Snapshots Management
  public async createCloudBackupSnapshot(reflections: DailyReflection[]): Promise<CloudBackupSnapshot> {
    const vault = await this.encryptPayload(reflections);
    const snapshot: CloudBackupSnapshot = {
      id: 'snapshot_' + Date.now(),
      timestamp: Date.now(),
      formattedDate: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      deviceOrigin: 'Current Device (Encrypted Client Vault)',
      encryptedVault: vault,
      recordsCount: reflections.length
    };

    const existing = this.loadCloudBackups();
    const updated = [snapshot, ...existing].slice(0, 10); // Keep last 10 backups
    localStorage.setItem(STORAGE_KEYS.CLOUD_BACKUPS, JSON.stringify(updated));
    return snapshot;
  }

  public loadCloudBackups(): CloudBackupSnapshot[] {
    const stored = localStorage.getItem(STORAGE_KEYS.CLOUD_BACKUPS);
    return stored ? JSON.parse(stored) : [];
  }

  // Export encrypted backup vault file
  public async exportBackupFile(): Promise<void> {
    const storedVault = localStorage.getItem(STORAGE_KEYS.VAULT);
    const favorites = this.loadFavorites();
    const customAffirmations = this.loadCustomAffirmations();

    const exportPackage = {
      app: 'Prana Sanctuary',
      exportDate: new Date().toISOString(),
      vault: storedVault ? JSON.parse(storedVault) : null,
      favorites,
      customAffirmations
    };

    const blob = new Blob([JSON.stringify(exportPackage, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prana-encrypted-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Sample data for emotional trajectory demo on initial start (30 days of reflections)
  public getInitialSampleReflections(): DailyReflection[] {
    const now = Date.now();
    const oneDay = 86400000;
    
    const sampleThemes = [
      { mood: 5 as const, emotion: 'Radiant & Glowing', tags: ['Luminous', 'Radiant', 'Peaceful'], intention: 'My skin glows with divine vitality, and my spirit shines with peaceful beauty.', grat: ['Golden morning sunbeams', 'Fresh rosewater and pure water', 'Serene unhurried breath'] },
      { mood: 4 as const, emotion: 'Abundant Grace', tags: ['Abundant', 'Grateful', 'Receptive'], intention: 'Abundance flows to me naturally; wealth and opportunities arrive in divine timing.', grat: ['Unexpected financial blessing', 'Loving family conversation', 'Warm jasmine tea'] },
      { mood: 5 as const, emotion: 'Blissful Presence', tags: ['Blissful', 'Joyous', 'Inspired'], intention: 'My body is an altar of beauty, youthfulness, and celestial calm.', grat: ['Restorative 8-hour sleep', 'Deep morning meditation', 'Walk in the fragrant garden'] },
      { mood: 4 as const, emotion: 'Tranquil & Grounded', tags: ['Peaceful', 'Grounded', 'Calm'], intention: 'I rest deeply in the stillness of my sacred center.', grat: ['Quiet morning silence', 'Singing bowl resonance', 'Comforting homemade soup'] },
      { mood: 4 as const, emotion: 'Magnetic Aura', tags: ['Empowered', 'Radiant', 'Graceful'], intention: 'I carry an effortless magnetic charm and treat everyone with kindness.', grat: ['Laughter with a dear friend', 'Feeling confident and poised', 'Gentle evening rain'] },
      { mood: 3 as const, emotion: 'Reflective & Soft', tags: ['Gentle', 'Seeking Clarity'], intention: 'Surrendering self-judgment and bathing my soul in gentle forgiveness.', grat: ['A cozy warm blanket', 'A book of sacred Upanishads', 'Time to rest and recharge'] },
      { mood: 4 as const, emotion: 'Heart Coherence', tags: ['Grateful', 'Content', 'Serene'], intention: 'Today my heart is wide open to receive miracles and express pure love.', grat: ['Kind smile from a stranger', 'Clear luminous sky', 'Physical vitality'] },
      { mood: 5 as const, emotion: 'Luminous Glow', tags: ['Radiant', 'Luminous', 'Blissful'], intention: 'My cells rejuvenate in joy; my eyes shine with boundless wonder.', grat: ['The glow of dawn light', 'Hydrating fruit and fresh water', 'Peaceful heart rate'] }
    ];

    const results: DailyReflection[] = [];
    for (let i = 0; i < 30; i++) {
      const theme = sampleThemes[i % sampleThemes.length];
      const dayTimestamp = now - i * oneDay;
      const dateStr = new Date(dayTimestamp).toISOString().slice(0, 10);
      
      // Add natural gentle variation
      const moodVariation = ((i * 3 + 2) % 5 === 0) ? (theme.mood === 5 ? 4 : 5) : theme.mood;

      results.push({
        id: `ref_day_${30 - i}`,
        date: dateStr,
        timestamp: dayTimestamp,
        moodRating: moodVariation,
        primaryEmotion: theme.emotion,
        emotionTags: theme.tags,
        morningIntention: theme.intention,
        gratitudeList: theme.grat,
        eveningReflection: `Completed ${10 + (i % 6)} minutes of soundscape reflection. Peace settled deeply into the night.`,
        affirmationsListened: 8 + (i % 8),
        shlokasChanted: 2 + (i % 3),
        mindfulMinutes: 15 + (i % 15)
      });
    }

    return results;
  }
}

export const cryptoStorage = new CryptoStorageService();
