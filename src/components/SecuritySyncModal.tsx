import React, { useState } from 'react';
import { 
  X, 
  Lock, 
  Unlock, 
  ShieldCheck, 
  Cloud, 
  Download, 
  Upload, 
  Key, 
  Check, 
  RefreshCw, 
  AlertCircle 
} from 'lucide-react';
import { CloudBackupSnapshot } from '../types';

interface SecuritySyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  isVaultLocked: boolean;
  onLockVault: () => void;
  onUnlockVault: (passphrase: string) => Promise<boolean>;
  onExportBackup: () => void;
  onCreateCloudSnapshot: () => Promise<void>;
  cloudSnapshots: CloudBackupSnapshot[];
  onRestoreSnapshot: (snapshot: CloudBackupSnapshot) => void;
}

export const SecuritySyncModal: React.FC<SecuritySyncModalProps> = ({
  isOpen,
  onClose,
  isVaultLocked,
  onLockVault,
  onUnlockVault,
  onExportBackup,
  onCreateCloudSnapshot,
  cloudSnapshots,
  onRestoreSnapshot,
}) => {
  const [passphrase, setPassphrase] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase.trim()) {
      setErrorMsg('Please enter your vault passphrase.');
      return;
    }
    setErrorMsg('');
    setIsProcessing(true);
    const success = await onUnlockVault(passphrase);
    setIsProcessing(false);
    if (success) {
      setSuccessMsg('Vault successfully decrypted and unlocked.');
      setPassphrase('');
      setTimeout(() => setSuccessMsg(''), 2500);
    } else {
      setErrorMsg('Invalid passphrase. Unable to decrypt local vault.');
    }
  };

  const handleCreateBackup = async () => {
    setIsProcessing(true);
    await onCreateCloudSnapshot();
    setIsProcessing(false);
    setSuccessMsg('Encrypted cloud backup snapshot created.');
    setTimeout(() => setSuccessMsg(''), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
      <div className="bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-2xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-serif font-medium text-stone-900 dark:text-stone-100">
                Privacy, Encryption &amp; Cloud Sync
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Local AES-GCM 256-bit client encryption for unconditional privacy
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Alerts */}
        {errorMsg && (
          <div className="flex items-center gap-2 p-3 text-xs rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
        {successMsg && (
          <div className="flex items-center gap-2 p-3 text-xs rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900">
            <Check className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Section 1: Local Vault Encryption Control */}
        <section className="space-y-4 p-5 rounded-xl bg-stone-100/70 dark:bg-stone-950/60 border border-stone-200/80 dark:border-stone-800/80">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
                Vault Security State
              </div>
              <p className="text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                {isVaultLocked
                  ? 'Locked: Reflections and custom affirmations are encrypted with AES-GCM.'
                  : 'Unlocked: Active session key in memory. You can set a custom PIN or lock immediately.'}
              </p>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-stone-200 dark:bg-stone-800 text-stone-800 dark:text-stone-200">
              {isVaultLocked ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <Unlock className="w-3.5 h-3.5 text-emerald-500" />}
              <span>{isVaultLocked ? 'Locked' : 'Unlocked'}</span>
            </div>
          </div>

          {isVaultLocked ? (
            <form onSubmit={handleUnlock} className="flex gap-2">
              <input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Enter vault passphrase or PIN"
                className="flex-1 px-3 py-2 text-xs bg-white dark:bg-stone-900 border border-stone-300 dark:border-stone-700 rounded-lg text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-1 focus:ring-stone-400"
              />
              <button
                type="submit"
                disabled={isProcessing}
                className="px-4 py-2 text-xs font-semibold text-stone-900 bg-stone-200 dark:bg-stone-100 dark:text-stone-900 hover:bg-stone-300 dark:hover:bg-white rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Unlock
              </button>
            </form>
          ) : (
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-stone-600 dark:text-stone-400">
                PBKDF2 SHA-256 (100k rounds) + AES-GCM-256 active
              </span>
              <button
                onClick={onLockVault}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 dark:text-stone-300 bg-stone-200/80 dark:bg-stone-800 hover:bg-stone-300 dark:hover:bg-stone-700 rounded-md transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock Vault Now</span>
              </button>
            </div>
          )}
        </section>

        {/* Section 2: Robust Cloud Backup & Multi-Device Sync Options */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                Cloud Backup &amp; Device Synchronization
              </h4>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Create timestamped encrypted snapshots to restore across multiple devices
              </p>
            </div>

            <button
              onClick={handleCreateBackup}
              disabled={isProcessing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-900 bg-stone-200 dark:bg-stone-100 dark:text-stone-900 hover:bg-stone-300 dark:hover:bg-white rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Create Cloud Snapshot</span>
            </button>
          </div>

          {/* Cloud Snapshots list */}
          <div className="space-y-2 max-h-48 overflow-y-auto no-scrollbar">
            {cloudSnapshots.length === 0 ? (
              <div className="p-4 text-center rounded-lg border border-dashed border-stone-300 dark:border-stone-700 text-xs text-stone-600 dark:text-stone-400">
                No cloud backup snapshots created yet. Tap "Create Cloud Snapshot" to store a verified backup.
              </div>
            ) : (
              cloudSnapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="p-3 rounded-lg bg-stone-100/50 dark:bg-stone-950/40 border border-stone-200/70 dark:border-stone-800/70 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-stone-800 dark:text-stone-200">
                      {snap.formattedDate}
                    </div>
                    <div className="text-[11px] text-stone-600 dark:text-stone-400">
                      {snap.recordsCount} encrypted reflections · {snap.deviceOrigin}
                    </div>
                  </div>

                  <button
                    onClick={() => onRestoreSnapshot(snap)}
                    className="px-2.5 py-1 text-[11px] font-medium text-stone-700 dark:text-stone-300 hover:bg-stone-200 dark:hover:bg-stone-800 rounded transition-colors"
                  >
                    Restore
                  </button>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Section 3: Hard Disk Export & Import */}
        <section className="space-y-3 pt-2 border-t border-stone-200 dark:border-stone-800">
          <div className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
            Cold Storage &amp; Manual Export
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onExportBackup}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-stone-800 dark:text-stone-200 bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 border border-stone-300 dark:border-stone-700 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Encrypted .JSON Vault</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
