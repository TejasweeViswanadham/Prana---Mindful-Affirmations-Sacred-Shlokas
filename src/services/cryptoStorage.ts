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
  /** 'passphrase' once the user has protected their journal with a passphrase */
  VAULT_MODE: 'prana_vault_mode_v1',
  /** Small encrypted marker used to verify the passphrase even before any entry exists */
  PASS_CHECK: 'prana_vault_check_v1',
};

/**
 * Without a passphrase, entries are scrambled with this built-in key. That keeps
 * them from being read at a glance, but anyone with this browser profile could
 * decrypt them — so the app offers a personal passphrase for real protection.
 */
const DEVICE_KEY = 'prana-sanctuary-default-key';
/** Older vaults were written with 100k rounds; new ones use the OWASP-recommended count. */
const LEGACY_ITERATIONS = 100_000;
const PBKDF2_ITERATIONS = 600_000;

export class VaultLockedError extends Error {
  constructor() {
    super('The journal is locked. Unlock it with your passphrase first.');
  }
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function parseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export class CryptoStorageService {
  /** null = no personal passphrase in memory (device key, or locked) */
  private currentPassphrase: string | null = null;
  /**
   * Vaults that exist but could not be decrypted this session. Writing to them
   * would destroy the user's entries, so saves are refused until they unlock.
   */
  private unreadable = new Set<string>();

  /** Has the user protected their journal with a personal passphrase? */
  public hasPassphrase(): boolean {
    return readStorage(STORAGE_KEYS.VAULT_MODE) === 'passphrase';
  }

  /** Locked = protected by a passphrase that is not in memory right now. */
  public isLocked(): boolean {
    return this.hasPassphrase() && this.currentPassphrase === null;
  }

  private activePassphrase(): string {
    if (this.isLocked()) throw new VaultLockedError();
    return this.currentPassphrase ?? DEVICE_KEY;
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
  private async deriveKey(passphrase: string, saltBuf: Uint8Array, iterations: number): Promise<CryptoKey> {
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
        iterations,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  // Encrypt payload object
  // (AES-GCM already detects tampering; no plaintext hash is stored next to the data)
  public async encryptPayload(data: unknown, passphrase?: string): Promise<EncryptedVault> {
    const pass = passphrase ?? this.activePassphrase();
    const jsonStr = JSON.stringify(data);

    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    const key = await this.deriveKey(pass, salt, PBKDF2_ITERATIONS);

    const encryptedBuf = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      key,
      this.strToBuf(jsonStr) as unknown as BufferSource
    );

    return {
      version: 2,
      salt: this.bufToBase64(salt),
      iv: this.bufToBase64(iv),
      ciphertext: this.bufToBase64(encryptedBuf),
      createdAt: new Date().toISOString(),
      iterations: PBKDF2_ITERATIONS,
    };
  }

  // Decrypt vault payload
  public async decryptPayload<T>(vault: EncryptedVault, passphrase?: string): Promise<T> {
    const pass = passphrase ?? this.activePassphrase();
    const salt = this.base64ToBuf(vault.salt);
    const iv = this.base64ToBuf(vault.iv);
    const ciphertext = this.base64ToBuf(vault.ciphertext);

    const key = await this.deriveKey(pass, salt, vault.iterations ?? LEGACY_ITERATIONS);

    const decryptedBuf = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as unknown as BufferSource },
      key,
      ciphertext as unknown as BufferSource
    );

    const dec = new TextDecoder();
    const jsonStr = dec.decode(decryptedBuf);
    return JSON.parse(jsonStr) as T;
  }

  private storedVaults(): Array<{ key: string; vault: EncryptedVault }> {
    return [STORAGE_KEYS.VAULT, STORAGE_KEYS.GUIDED_JOURNAL_VAULT]
      .map(key => ({ key, vault: parseJson<EncryptedVault | null>(readStorage(key), null) }))
      .filter((v): v is { key: string; vault: EncryptedVault } => v.vault !== null);
  }

  /** Check a passphrase against the stored journal; true when it opens it. */
  public async unlockVault(passphrase: string): Promise<boolean> {
    if (!this.hasPassphrase()) return true;
    const vaults = this.storedVaults();
    const check = parseJson<EncryptedVault | null>(readStorage(STORAGE_KEYS.PASS_CHECK), null);
    if (check) vaults.push({ key: STORAGE_KEYS.PASS_CHECK, vault: check });
    if (vaults.length === 0) return false;
    try {
      // Every stored vault must open, otherwise saving could overwrite one we cannot read
      for (const { vault } of vaults) await this.decryptPayload(vault, passphrase);
    } catch {
      return false;
    }
    this.currentPassphrase = passphrase;
    this.unreadable.clear();
    return true;
  }

  /** Forget the passphrase. Only meaningful when one has been set. */
  public lockVault(): boolean {
    if (!this.hasPassphrase()) return false;
    this.currentPassphrase = null;
    return true;
  }

  /**
   * Protect (or re-protect) the journal with a new passphrase. Every vault and
   * backup snapshot is decrypted with the current key and re-encrypted with the
   * new one before anything is written, so a failure leaves the old data intact.
   */
  public async setPassphrase(newPassphrase: string): Promise<void> {
    await this.reencryptAll(newPassphrase);
    const check = await this.encryptPayload({ ok: true }, newPassphrase);
    localStorage.setItem(STORAGE_KEYS.PASS_CHECK, JSON.stringify(check));
    localStorage.setItem(STORAGE_KEYS.VAULT_MODE, 'passphrase');
    this.currentPassphrase = newPassphrase;
  }

  /** Go back to the built-in device key (anyone using this browser can read entries again). */
  public async removePassphrase(): Promise<void> {
    await this.reencryptAll(DEVICE_KEY);
    localStorage.removeItem(STORAGE_KEYS.VAULT_MODE);
    localStorage.removeItem(STORAGE_KEYS.PASS_CHECK);
    this.currentPassphrase = null;
  }

  private async reencryptAll(newPassphrase: string): Promise<void> {
    const current = this.activePassphrase();
    if (this.unreadable.size > 0) throw new VaultLockedError();
    const writes: Array<[string, string]> = [];
    for (const { key, vault } of this.storedVaults()) {
      const data = await this.decryptPayload<unknown>(vault, current);
      writes.push([key, JSON.stringify(await this.encryptPayload(data, newPassphrase))]);
    }
    const snapshots: CloudBackupSnapshot[] = [];
    for (const snap of this.loadCloudBackups()) {
      try {
        const data = await this.decryptPayload<unknown>(snap.encryptedVault, current);
        snapshots.push({ ...snap, encryptedVault: await this.encryptPayload(data, newPassphrase) });
      } catch {
        /* a snapshot made with an older key cannot be carried over; drop it */
      }
    }
    writes.push([STORAGE_KEYS.CLOUD_BACKUPS, JSON.stringify(snapshots)]);
    writes.forEach(([key, value]) => localStorage.setItem(key, value));
  }

  private assertWritable(key: string) {
    if (this.isLocked() || this.unreadable.has(key)) throw new VaultLockedError();
  }

  // Save reflections encrypted
  public async saveReflections(reflections: DailyReflection[]): Promise<void> {
    this.assertWritable(STORAGE_KEYS.VAULT);
    const vault = await this.encryptPayload(reflections);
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
    return this.loadVault(STORAGE_KEYS.VAULT, () => this.getInitialSampleReflections());
  }

  // Save Guided Journal Entries encrypted
  public async saveGuidedJournals(entries: GuidedJournalEntry[]): Promise<void> {
    this.assertWritable(STORAGE_KEYS.GUIDED_JOURNAL_VAULT);
    const vault = await this.encryptPayload(entries);
    localStorage.setItem(STORAGE_KEYS.GUIDED_JOURNAL_VAULT, JSON.stringify(vault));
  }

  // Load Guided Journal Entries
  public async loadGuidedJournals(): Promise<GuidedJournalEntry[]> {
    return this.loadVault(STORAGE_KEYS.GUIDED_JOURNAL_VAULT, () => this.getInitialSampleJournals());
  }

  /** Locked or unreadable vaults load as empty AND are marked read-only, so they are never overwritten. */
  private async loadVault<T>(key: string, sample: () => T[]): Promise<T[]> {
    const stored = readStorage(key);
    if (!stored) return sample();
    if (this.isLocked()) return [];
    try {
      const data = await this.decryptPayload<T[]>(JSON.parse(stored));
      this.unreadable.delete(key);
      return Array.isArray(data) ? data : [];
    } catch {
      this.unreadable.add(key);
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
    const list = parseJson<unknown>(readStorage(STORAGE_KEYS.CUSTOM_AFFIRMATIONS), []);
    // Only keep well-formed entries; anything else in storage is ignored
    return Array.isArray(list)
      ? (list as Affirmation[]).filter(a => a && typeof a.id === 'string' && typeof a.text === 'string')
      : [];
  }

  // Favorites
  public saveFavorites(favoriteIds: string[]): void {
    localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favoriteIds));
  }

  public loadFavorites(): string[] {
    const list = parseJson<unknown>(readStorage(STORAGE_KEYS.FAVORITES), []);
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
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
      deviceOrigin: 'Saved in this browser',
      encryptedVault: vault,
      recordsCount: reflections.length
    };

    const existing = this.loadCloudBackups();
    const updated = [snapshot, ...existing].slice(0, 10); // Keep last 10 backups
    localStorage.setItem(STORAGE_KEYS.CLOUD_BACKUPS, JSON.stringify(updated));
    return snapshot;
  }

  public loadCloudBackups(): CloudBackupSnapshot[] {
    const list = parseJson<unknown>(readStorage(STORAGE_KEYS.CLOUD_BACKUPS), []);
    return Array.isArray(list) ? (list as CloudBackupSnapshot[]).filter(s => s && s.encryptedVault) : [];
  }

  // Export encrypted backup vault file
  public async exportBackupFile(): Promise<void> {
    const favorites = this.loadFavorites();
    const customAffirmations = this.loadCustomAffirmations();

    // Reflections and journal stay encrypted inside the file
    const exportPackage = {
      app: 'Prana Sanctuary',
      exportDate: new Date().toISOString(),
      protectedWithPassphrase: this.hasPassphrase(),
      vault: parseJson<EncryptedVault | null>(readStorage(STORAGE_KEYS.VAULT), null),
      guidedJournalVault: parseJson<EncryptedVault | null>(readStorage(STORAGE_KEYS.GUIDED_JOURNAL_VAULT), null),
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
