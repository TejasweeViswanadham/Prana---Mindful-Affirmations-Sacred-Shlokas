import React, { useRef, useState } from 'react';
import {
  X,
  Lock,
  Unlock,
  ShieldCheck,
  HardDrive,
  Download,
  Key,
  Check,
  AlertCircle,
  EyeOff,
  Upload,
} from 'lucide-react';
import { CloudBackupSnapshot } from '../types';
import { BackupImportError, ImportSummary } from '../services/cryptoStorage';
import { useDialog } from '../hooks/useDialog';

interface SecuritySyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  isVaultLocked: boolean;
  hasPassphrase: boolean;
  onLockVault: () => void;
  onUnlockVault: (passphrase: string) => Promise<boolean>;
  onSetPassphrase: (passphrase: string) => Promise<void>;
  onRemovePassphrase: () => Promise<void>;
  onExportBackup: () => void;
  onImportBackup: (fileText: string, passphrase?: string) => Promise<ImportSummary>;
  onCreateCloudSnapshot: () => Promise<void>;
  cloudSnapshots: CloudBackupSnapshot[];
  onRestoreSnapshot: (snapshot: CloudBackupSnapshot) => void;
}

const MIN_PASSPHRASE = 8;

const inputClass =
  'flex-1 min-w-0 px-3 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 rounded-lg text-stone-900 dark:text-stone-100';
const primaryBtn =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white btn-sunrise rounded-lg shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
const quietBtn =
  'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 bg-stone-200/80 dark:bg-stone-800 hover:bg-stone-300 dark:hover:bg-stone-700 rounded-md transition-colors cursor-pointer disabled:opacity-50';

export const SecuritySyncModal: React.FC<SecuritySyncModalProps> = ({
  isOpen,
  onClose,
  isVaultLocked,
  hasPassphrase,
  onLockVault,
  onUnlockVault,
  onSetPassphrase,
  onRemovePassphrase,
  onExportBackup,
  onImportBackup,
  onCreateCloudSnapshot,
  cloudSnapshots,
  onRestoreSnapshot,
}) => {
  const fileInput = useRef<HTMLInputElement>(null);
  const [importText, setImportText] = useState<string | null>(null);
  const [importPass, setImportPass] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [showChange, setShowChange] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, isOpen, () => close());

  if (!isOpen) return null;

  const flash = (msg: string) => {
    setErrorMsg('');
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const close = () => {
    // Never keep typed passphrases around after the dialog closes
    setPassphrase('');
    setNewPass('');
    setConfirmPass('');
    setShowChange(false);
    setErrorMsg('');
    setImportText(null);
    setImportPass('');
    onClose();
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase) {
      setErrorMsg('Please enter your passphrase.');
      return;
    }
    setIsProcessing(true);
    const success = await onUnlockVault(passphrase);
    setIsProcessing(false);
    setPassphrase('');
    if (success) flash('Unlocked.');
    else setErrorMsg('That passphrase did not open your journal.');
  };

  const handleSetPassphrase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < MIN_PASSPHRASE) {
      setErrorMsg(`Use at least ${MIN_PASSPHRASE} characters.`);
      return;
    }
    if (newPass !== confirmPass) {
      setErrorMsg('The two passphrases do not match.');
      return;
    }
    setIsProcessing(true);
    try {
      await onSetPassphrase(newPass);
      setNewPass('');
      setConfirmPass('');
      setShowChange(false);
      flash(hasPassphrase ? 'Passphrase changed.' : 'Your journal is now protected by your passphrase.');
    } catch {
      setErrorMsg('Could not re-encrypt your entries. Nothing was changed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemove = async () => {
    if (!window.confirm('Remove your passphrase? Anyone using this browser will be able to read your journal again.')) return;
    setIsProcessing(true);
    try {
      await onRemovePassphrase();
      flash('Passphrase removed.');
    } catch {
      setErrorMsg('Could not remove the passphrase. Nothing was changed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const runImport = async (text: string, pass?: string) => {
    setIsProcessing(true);
    try {
      const s = await onImportBackup(text, pass);
      setImportText(null);
      setImportPass('');
      const parts = [
        s.reflections && `${s.reflections} reflection${s.reflections === 1 ? '' : 's'}`,
        s.journals && `${s.journals} journal entr${s.journals === 1 ? 'y' : 'ies'}`,
        s.favorites && `${s.favorites} favourite${s.favorites === 1 ? '' : 's'}`,
        s.affirmations && `${s.affirmations} affirmation${s.affirmations === 1 ? '' : 's'}`,
        s.routines && `${s.routines} routine${s.routines === 1 ? '' : 's'}`,
      ].filter(Boolean);
      flash(parts.length ? `Restored ${parts.join(', ')}.` : 'Everything in that backup is already here.');
    } catch (err) {
      const problem = err instanceof BackupImportError ? err.problem : null;
      if (problem === 'needs-passphrase' || problem === 'wrong-passphrase') {
        setImportText(text); // keep the file and ask for its passphrase
        setErrorMsg(
          problem === 'needs-passphrase'
            ? 'This backup is protected. Enter the passphrase you had when you downloaded it.'
            : 'That passphrase did not open the backup.'
        );
      } else if (problem === 'not-a-backup') {
        setImportText(null);
        setErrorMsg('That file is not a Prana backup.');
      } else {
        setErrorMsg(isVaultLocked ? 'Unlock your journal first, then restore.' : 'Could not restore that backup. Nothing was changed.');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const onPickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // allow picking the same file again
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      setErrorMsg('That file is too large to be a Prana backup.');
      return;
    }
    await runImport(await file.text());
  };

  const handleCreateBackup = async () => {
    setIsProcessing(true);
    try {
      await onCreateCloudSnapshot();
      flash('Snapshot saved in this browser.');
    } catch {
      setErrorMsg('Could not save a snapshot: this browser’s storage is full. Download a backup file instead.');
    } finally {
      setIsProcessing(false);
    }
  };

  const passphraseForm = (
    <form onSubmit={handleSetPassphrase} className="space-y-2">
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="password"
          autoComplete="new-password"
          value={newPass}
          onChange={e => setNewPass(e.target.value)}
          placeholder={`New passphrase (${MIN_PASSPHRASE}+ characters)`}
          className={inputClass}
        />
        <input
          type="password"
          autoComplete="new-password"
          value={confirmPass}
          onChange={e => setConfirmPass(e.target.value)}
          placeholder="Type it again"
          className={inputClass}
        />
        <button type="submit" disabled={isProcessing} className={primaryBtn}>
          <Key className="w-3.5 h-3.5" />
          {isProcessing ? 'Encrypting…' : hasPassphrase ? 'Change' : 'Set passphrase'}
        </button>
      </div>
      <p className="text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-1.5">
        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-px" />
        There is no reset: if you forget this passphrase, your journal cannot be recovered by anyone.
      </p>
    </form>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Privacy and backups"
        className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-serif font-medium text-stone-900 dark:text-stone-100">Privacy &amp; Backups</h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Your journal never leaves this device. No account, no tracking.
              </p>
            </div>
          </div>
          <button
            onClick={close}
            aria-label="Close settings"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Alerts */}
        {errorMsg && (
          <div role="alert" className="flex items-center gap-2 p-3 text-xs rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div role="status" className="flex items-center gap-2 p-3 text-xs rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
            <Check className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Section 1: Journal protection */}
        <section className="space-y-4 p-5 rounded-xl bg-stone-100/70 dark:bg-stone-950/60 border border-stone-200/80 dark:border-stone-800/80">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                Journal protection
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-1 leading-relaxed">
                {!hasPassphrase
                  ? 'Your reflections and journal are stored only in this browser and scrambled with a built-in key. That stops casual reading, but anyone using this browser could open them. Set a passphrase so only you can.'
                  : isVaultLocked
                    ? 'Locked. Your reflections and journal are encrypted with your passphrase and hidden until you unlock them.'
                    : 'Unlocked for now. Entries are encrypted with your passphrase (AES-256-GCM, PBKDF2 600k rounds). Lock when you step away.'}
              </p>
            </div>
            <div className="shrink-0 flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200">
              {!hasPassphrase ? (
                <EyeOff className="w-3.5 h-3.5 text-stone-500" />
              ) : isVaultLocked ? (
                <Lock className="w-3.5 h-3.5 text-amber-500" />
              ) : (
                <Unlock className="w-3.5 h-3.5 text-emerald-500" />
              )}
              <span>{!hasPassphrase ? 'No passphrase' : isVaultLocked ? 'Locked' : 'Unlocked'}</span>
            </div>
          </div>

          {!hasPassphrase && passphraseForm}

          {hasPassphrase && isVaultLocked && (
            <form onSubmit={handleUnlock} className="flex gap-2">
              <input
                type="password"
                autoComplete="current-password"
                value={passphrase}
                onChange={e => setPassphrase(e.target.value)}
                placeholder="Enter your passphrase"
                className={inputClass}
              />
              <button type="submit" disabled={isProcessing} className={primaryBtn}>
                <Unlock className="w-3.5 h-3.5" />
                {isProcessing ? 'Checking…' : 'Unlock'}
              </button>
            </form>
          )}

          {hasPassphrase && !isVaultLocked && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={onLockVault} className={quietBtn}>
                  <Lock className="w-3.5 h-3.5" /> Lock now
                </button>
                <button onClick={() => setShowChange(s => !s)} className={quietBtn}>
                  <Key className="w-3.5 h-3.5" /> Change passphrase
                </button>
                <button onClick={handleRemove} disabled={isProcessing} className={quietBtn}>
                  Remove passphrase
                </button>
              </div>
              {showChange && passphraseForm}
            </div>
          )}
        </section>

        {/* Section 2: Snapshots kept in this browser */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">Snapshots in this browser</h4>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Encrypted restore points for your reflections. They live in this browser only — use the download below to keep a copy elsewhere.
              </p>
            </div>
            <button
              onClick={handleCreateBackup}
              disabled={isProcessing || isVaultLocked}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-900 bg-stone-200 dark:bg-stone-100 dark:text-stone-900 hover:bg-stone-300 dark:hover:bg-white rounded-lg shadow-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>Create snapshot</span>
            </button>
          </div>

          <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar">
            {cloudSnapshots.length === 0 ? (
              <div className="p-4 text-center rounded-lg border border-dashed border-stone-300 dark:border-stone-700 text-xs text-stone-600 dark:text-stone-400">
                No snapshots yet.
              </div>
            ) : (
              cloudSnapshots.map(snap => (
                <div
                  key={snap.id}
                  className="p-3 rounded-lg bg-stone-100/50 dark:bg-stone-950/40 border border-stone-200/70 dark:border-stone-800/70 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-stone-800 dark:text-stone-200">{snap.formattedDate}</div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400">
                      {snap.recordsCount} encrypted reflections · {snap.deviceOrigin}
                    </div>
                  </div>
                  <button
                    onClick={() => onRestoreSnapshot(snap)}
                    disabled={isVaultLocked}
                    className="px-2.5 py-1 text-[11px] font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-800 rounded transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Restore
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Section 3: Export */}
        <section className="space-y-3 pt-2 border-t border-stone-200 dark:border-stone-800">
          <div className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">Backup file</div>
          <p className="text-xs text-stone-600 dark:text-stone-400">
            Reflections and journal stay encrypted inside the file. Favourites, your own affirmations and routines are included as plain text.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onExportBackup}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 border border-stone-300 dark:border-stone-700 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download backup (.json)</span>
            </button>
            <button
              onClick={() => fileInput.current?.click()}
              disabled={isProcessing || isVaultLocked}
              title={isVaultLocked ? 'Unlock your journal first' : undefined}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 border border-stone-300 dark:border-stone-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Restore from file</span>
            </button>
            <input ref={fileInput} type="file" accept=".json,application/json" onChange={onPickFile} className="hidden" />
          </div>
          <p className="text-[11px] text-stone-500 dark:text-stone-400">
            Restoring adds what is in the file; nothing on this device is deleted.
          </p>
          {importText && (
            <form
              onSubmit={e => {
                e.preventDefault();
                if (importPass) runImport(importText, importPass);
              }}
              className="flex gap-2"
            >
              <input
                type="password"
                autoComplete="off"
                value={importPass}
                onChange={e => setImportPass(e.target.value)}
                placeholder="Passphrase used for this backup"
                className={inputClass}
              />
              <button type="submit" disabled={isProcessing || !importPass} className={primaryBtn}>
                Restore
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
};
