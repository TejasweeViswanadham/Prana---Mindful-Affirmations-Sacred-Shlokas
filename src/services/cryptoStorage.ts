import { DailyReflection, EncryptedVault, CloudBackupSnapshot, Affirmation, GuidedJournalEntry, MoodRating } from '../types';
import { Routine, cleanRoutine, loadCustomRoutines, saveCustomRoutines } from './routines';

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
/** Iteration counts read from a vault are kept in this range, so a crafted backup file can't freeze the tab */
const MIN_ITERATIONS = 1_000;
const MAX_ITERATIONS = 2_000_000;

export type ImportProblem = 'not-a-backup' | 'needs-passphrase' | 'wrong-passphrase';

export class BackupImportError extends Error {
  constructor(public problem: ImportProblem) {
    super(problem);
  }
}

export interface ImportSummary {
  reflections: number;
  journals: number;
  favorites: number;
  affirmations: number;
  routines: number;
}

// ---------------------------------------------------------------------------
// Entry clean-up: backups, snapshots and old app versions can hold entries with
// missing or wrongly typed fields. The views assume complete entries, so every
// entry is completed with safe defaults when it is loaded or imported.
// ---------------------------------------------------------------------------

type Loose = Record<string, unknown>;
const str = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);
const num = (v: unknown, fallback = 0): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const mood = (v: unknown): MoodRating => Math.min(5, Math.max(1, Math.round(num(v, 3)))) as MoodRating;
const isEntry = (x: unknown): x is Loose => !!x && typeof x === 'object' && typeof (x as Loose).id === 'string';

function cleanReflection(x: unknown): DailyReflection | null {
  if (!isEntry(x)) return null;
  const timestamp = num(x.timestamp, Date.now());
  return {
    ...(x as unknown as DailyReflection),
    id: x.id as string,
    timestamp,
    date: str(x.date, localDateKey(new Date(timestamp))),
    moodRating: mood(x.moodRating),
    primaryEmotion: str(x.primaryEmotion),
    emotionTags: strList(x.emotionTags),
    morningIntention: str(x.morningIntention),
    gratitudeList: strList(x.gratitudeList),
    eveningReflection: str(x.eveningReflection),
    affirmationsListened: num(x.affirmationsListened),
    shlokasChanted: num(x.shlokasChanted),
    mindfulMinutes: num(x.mindfulMinutes),
    ...(typeof x.guidedJournalNotes === 'string' ? { guidedJournalNotes: x.guidedJournalNotes } : {}),
  };
}

function cleanJournalEntry(x: unknown): GuidedJournalEntry | null {
  if (!isEntry(x)) return null;
  const timestamp = num(x.timestamp, Date.now());
  const responseContent = str(x.responseContent);
  const things = Array.isArray(x.threeGoodThings)
    ? x.threeGoodThings
        .filter((t): t is Loose => !!t && typeof t === 'object' && typeof (t as Loose).thing === 'string')
        .map(t => ({ thing: t.thing as string, ...(typeof t.why === 'string' ? { why: t.why } : {}) }))
    : undefined;
  return {
    ...(x as unknown as GuidedJournalEntry),
    id: x.id as string,
    timestamp,
    date: str(x.date, localDateKey(new Date(timestamp))),
    category: str(x.category, 'peace') as GuidedJournalEntry['category'],
    promptQuestion: str(x.promptQuestion),
    responseContent,
    moodRating: mood(x.moodRating),
    tags: strList(x.tags),
    isEncrypted: x.isEncrypted !== false,
    wordCount: num(x.wordCount, responseContent.split(/\s+/).filter(Boolean).length),
    ...(things ? { threeGoodThings: things } : {}),
  };
}

function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function cleanList<T>(list: unknown, clean: (x: unknown) => T | null): T[] {
  return Array.isArray(list) ? list.map(clean).filter((x): x is T => x !== null) : [];
}

/** Complete every reflection with safe defaults and drop anything that isn't one. */
export function cleanReflections(list: unknown): DailyReflection[] {
  return cleanList(list, cleanReflection);
}

/** Add items whose id is not there yet; existing entries are never replaced. */
function mergeById<T extends { id: string }>(current: T[], incoming: unknown, clean?: (x: unknown) => T | null): { list: T[]; added: number } {
  if (!Array.isArray(incoming)) return { list: current, added: 0 };
  const have = new Set(current.map(x => x.id));
  const valid = clean ? cleanList(incoming, clean) : (incoming as T[]).filter(x => x && typeof x.id === 'string');
  const fresh = valid.filter(x => !have.has(x.id));
  return { list: [...fresh, ...current], added: fresh.length };
}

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

    const rounds = Number.isFinite(vault.iterations) ? (vault.iterations as number) : LEGACY_ITERATIONS;
    const key = await this.deriveKey(pass, salt, Math.min(MAX_ITERATIONS, Math.max(MIN_ITERATIONS, Math.round(rounds))));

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
    const check = await this.encryptPayload({ ok: true }, newPassphrase);
    await this.reencryptAll(newPassphrase, [
      [STORAGE_KEYS.PASS_CHECK, JSON.stringify(check)],
      [STORAGE_KEYS.VAULT_MODE, 'passphrase'],
    ]);
    this.currentPassphrase = newPassphrase;
  }

  /** Go back to the built-in device key (anyone using this browser can read entries again). */
  public async removePassphrase(): Promise<void> {
    await this.reencryptAll(DEVICE_KEY, [
      [STORAGE_KEYS.VAULT_MODE, null],
      [STORAGE_KEYS.PASS_CHECK, null],
    ]);
    this.currentPassphrase = null;
  }

  /**
   * Re-encrypt everything with a new key, together with `extra` writes (null removes a key).
   * All writes happen as one unit: if storage fills up partway, every key is put back as it
   * was, so the journal never ends up half on the old key and half on the new one.
   */
  private async reencryptAll(newPassphrase: string, extra: Array<[string, string | null]> = []): Promise<void> {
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
    const all: Array<[string, string | null]> = [...writes, ...extra];
    const before = all.map(([key]) => [key, localStorage.getItem(key)] as const);
    try {
      for (const [key, value] of all) {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
      }
    } catch (err) {
      for (const [key, value] of before) {
        try {
          if (value === null) localStorage.removeItem(key);
          else localStorage.setItem(key, value);
        } catch {
          /* the old values fitted before, so this normally succeeds */
        }
      }
      throw err;
    }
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
    return cleanReflections(await this.loadVault<unknown>(STORAGE_KEYS.VAULT));
  }

  // Save Guided Journal Entries encrypted
  public async saveGuidedJournals(entries: GuidedJournalEntry[]): Promise<void> {
    this.assertWritable(STORAGE_KEYS.GUIDED_JOURNAL_VAULT);
    const vault = await this.encryptPayload(entries);
    localStorage.setItem(STORAGE_KEYS.GUIDED_JOURNAL_VAULT, JSON.stringify(vault));
  }

  // Load Guided Journal Entries
  public async loadGuidedJournals(): Promise<GuidedJournalEntry[]> {
    return cleanList(await this.loadVault<unknown>(STORAGE_KEYS.GUIDED_JOURNAL_VAULT), cleanJournalEntry);
  }

  /**
   * A new user starts with an empty journal (no invented sample entries).
   * Locked or unreadable vaults load as empty AND are marked read-only, so they are never overwritten.
   */
  private async loadVault<T>(key: string): Promise<T[]> {
    const stored = readStorage(key);
    if (!stored) return [];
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
    // Keep the last 10 snapshots; when storage is full, drop the oldest ones until the new one fits
    const updated = [snapshot, ...existing].slice(0, 10);
    for (;;) {
      try {
        localStorage.setItem(STORAGE_KEYS.CLOUD_BACKUPS, JSON.stringify(updated));
        return snapshot;
      } catch (err) {
        if (updated.length <= 1) throw err;
        updated.pop();
      }
    }
  }

  public loadCloudBackups(): CloudBackupSnapshot[] {
    const list = parseJson<unknown>(readStorage(STORAGE_KEYS.CLOUD_BACKUPS), []);
    return Array.isArray(list) ? (list as CloudBackupSnapshot[]).filter(s => s && s.encryptedVault) : [];
  }

  /**
   * Restore a file made by "Download backup". Entries are merged in: nothing on
   * this device is deleted or overwritten. A backup made while a passphrase was
   * set needs that passphrase (the one in use when it was downloaded).
   */
  public async importBackup(fileText: string, backupPassphrase?: string): Promise<ImportSummary> {
    if (this.isLocked()) throw new VaultLockedError();
    const data = parseJson<Record<string, unknown> | null>(fileText, null);
    if (!data || data.app !== 'Prana Sanctuary') throw new BackupImportError('not-a-backup');

    const isVault = (v: unknown): v is EncryptedVault =>
      !!v && typeof v === 'object' && typeof (v as EncryptedVault).ciphertext === 'string';
    const vaults = [data.vault, data.guidedJournalVault].filter(isVault);
    let key = DEVICE_KEY;
    if (vaults.length > 0) {
      // Try the built-in key first, then the passphrase the user typed
      const candidates = [DEVICE_KEY, backupPassphrase, this.currentPassphrase].filter((k): k is string => !!k);
      const found = await (async () => {
        for (const k of candidates) {
          try {
            await this.decryptPayload(vaults[0], k);
            return k;
          } catch {
            /* try the next one */
          }
        }
        return null;
      })();
      if (!found) throw new BackupImportError(backupPassphrase ? 'wrong-passphrase' : 'needs-passphrase');
      key = found;
    }

    const summary: ImportSummary = { reflections: 0, journals: 0, favorites: 0, affirmations: 0, routines: 0 };

    if (isVault(data.vault)) {
      const incoming = await this.decryptPayload<unknown>(data.vault, key);
      const merged = mergeById(await this.loadReflections(), incoming, cleanReflection);
      if (merged.added) {
        merged.list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        await this.saveReflections(merged.list);
      }
      summary.reflections = merged.added;
    }
    if (isVault(data.guidedJournalVault)) {
      const incoming = await this.decryptPayload<unknown>(data.guidedJournalVault, key);
      const merged = mergeById(await this.loadGuidedJournals(), incoming, cleanJournalEntry);
      if (merged.added) {
        merged.list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        await this.saveGuidedJournals(merged.list);
      }
      summary.journals = merged.added;
    }

    if (Array.isArray(data.favorites)) {
      const current = this.loadFavorites();
      const fresh = (data.favorites as unknown[]).filter((x): x is string => typeof x === 'string' && !current.includes(x));
      if (fresh.length) this.saveFavorites([...current, ...fresh]);
      summary.favorites = fresh.length;
    }

    if (Array.isArray(data.customAffirmations)) {
      const valid = (data.customAffirmations as Affirmation[]).filter(
        a => a && typeof a.id === 'string' && typeof a.text === 'string' && a.text.length <= 1000
      );
      const merged = mergeById(this.loadCustomAffirmations(), valid.map(a => ({ ...a, isCustom: true })));
      if (merged.added) this.saveCustomAffirmations(merged.list);
      summary.affirmations = merged.added;
    }

    if (Array.isArray(data.routines)) {
      const valid = (data.routines as unknown[]).map(cleanRoutine).filter((r): r is Routine => r !== null);
      const merged = mergeById(loadCustomRoutines(), valid);
      if (merged.added) saveCustomRoutines(merged.list);
      summary.routines = merged.added;
    }

    return summary;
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
      customAffirmations,
      routines: loadCustomRoutines(),
    };

    const blob = new Blob([JSON.stringify(exportPackage, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `prana-encrypted-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

export const cryptoStorage = new CryptoStorageService();
