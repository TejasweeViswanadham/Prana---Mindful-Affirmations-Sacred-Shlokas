import React, { useEffect, useRef, useState } from 'react';
import { useDialog } from '../hooks/useDialog';
import QRCode from 'qrcode';
import { X, Smartphone, Copy, Check, Globe, WifiOff, ShieldCheck, QrCode, Download, CheckCircle2 } from 'lucide-react';
import { promptInstall, usePwa } from '../pwa/pwa';

import { copyText } from '../services/clipboard';
interface MobileAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileAccessModal: React.FC<MobileAccessModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const pwa = usePwa();

  // The address this app is being served from (no hard-coded server)
  const publicAppUrl = typeof window !== 'undefined' ? window.location.origin : '';

  // The QR code is drawn on this device; the link is never sent to a QR service
  useEffect(() => {
    if (!isOpen || !publicAppUrl) return;
    let cancelled = false;
    QRCode.toDataURL(publicAppUrl, { width: 256, margin: 1, color: { dark: '#161817', light: '#ffffff' } })
      .then(url => {
        if (!cancelled) setQrCodeUrl(url);
      })
      .catch(() => setQrCodeUrl(null));
    return () => {
      cancelled = true;
    };
  }, [isOpen, publicAppUrl]);

  const dialogRef = useRef<HTMLDivElement>(null);
  useDialog(dialogRef, isOpen, onClose);

  if (!isOpen) return null;

  const handleCopyLink = () => {
    void copyText(publicAppUrl).then(ok => {
      if (!ok) return;
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Install Prana" className="bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl btn-sunrise shadow-xs text-white">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-stone-100">
                Install Prana
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                On this device, or on your phone with the QR code
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-stone-200 rounded-md cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Install on this device */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-rose-50 dark:from-stone-800/60 dark:to-stone-800/40 border border-orange-200/70 dark:border-stone-700 space-y-2">
          {pwa.installed ? (
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-5 h-5" /> Installed on this device
            </div>
          ) : pwa.canInstall ? (
            <button
              onClick={() => promptInstall()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white btn-sunrise rounded-xl shadow-xs cursor-pointer"
            >
              <Download className="w-4 h-4" /> Install Prana on this device
            </button>
          ) : (
            <div className="text-xs text-stone-700 dark:text-stone-300">
              {pwa.isIos
                ? 'On iPhone or iPad: tap Share, then "Add to Home Screen" (steps below).'
                : 'Use your browser menu → "Install app" or "Add to Home screen" (steps below).'}
            </div>
          )}
          <p className="text-[11px] text-stone-600 dark:text-stone-400">
            {pwa.offlineReady
              ? 'Saved on this device: once installed, Prana opens and works without internet.'
              : 'After the first visit, Prana is saved on the device and opens without internet.'}
          </p>
        </div>

        {/* Global Access Badges */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200">
            <Globe className="w-4 h-4 mx-auto mb-1 text-stone-600 dark:text-stone-400" />
            <div className="text-[11px] font-bold">Any Device</div>
            <div className="text-[9px] text-stone-600 dark:text-stone-400">Phone, tablet, computer</div>
          </div>

          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200">
            <WifiOff className="w-4 h-4 mx-auto mb-1 text-stone-600 dark:text-stone-400" />
            <div className="text-[11px] font-bold">Works Offline</div>
            <div className="text-[9px] text-stone-600 dark:text-stone-400">Once installed</div>
          </div>

          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200">
            <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-stone-600 dark:text-stone-400" />
            <div className="text-[11px] font-bold">Private</div>
            <div className="text-[9px] text-stone-600 dark:text-stone-400">No accounts, no tracking</div>
          </div>
        </div>

        {/* QR Code Section for Camera Scan */}
        <div className="p-5 rounded-2xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200 dark:border-stone-700 flex flex-col sm:flex-row items-center gap-5">
          <div className="bg-white p-2.5 rounded-2xl shadow-sm border border-stone-200 shrink-0">
            {qrCodeUrl ? (
              <img src={qrCodeUrl} alt="Scan QR code with phone camera" className="w-32 h-32 rounded-lg" />
            ) : (
              <div className="w-32 h-32 flex items-center justify-center text-stone-400">
                <QrCode className="w-10 h-10" />
              </div>
            )}
          </div>

          <div className="space-y-2 text-center sm:text-left">
            <div className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider flex items-center justify-center sm:justify-start gap-1.5">
              <QrCode className="w-3.5 h-3.5" />
              <span>Instant Phone Scan</span>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
              Open your iPhone or Android camera app and point it at the QR code to open <strong>Prana Sanctuary</strong> directly on your mobile device.
            </p>
          </div>
        </div>

        {/* Link Copy Box */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-wider">
            Public Web App Link
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={publicAppUrl}
              className="flex-1 px-3 py-2 text-xs bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-xl text-stone-800 dark:text-stone-200 font-mono truncate select-all"
            />
            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold btn-sunrise rounded-xl shadow-xs transition-all cursor-pointer text-white"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Installation Instructions (iOS & Android) */}
        <div className="space-y-3 pt-2 border-t border-stone-200 dark:border-stone-800">
          <div className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wider">
            How to Install on Your Home Screen (PWA)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-950/50 border border-stone-200/80 dark:border-stone-800 space-y-1">
              <span className="font-bold text-amber-800 dark:text-amber-400">Apple iPhone (Safari):</span>
              <p className="text-stone-600 dark:text-stone-400 text-[11px] leading-relaxed">
                1. Open link in <strong>Safari</strong>.<br />
                2. Tap the <strong>Share</strong> button (box with up arrow).<br />
                3. Select <strong>"Add to Home Screen"</strong>.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-stone-50 dark:bg-stone-950/50 border border-stone-200/80 dark:border-stone-800 space-y-1">
              <span className="font-bold text-emerald-800 dark:text-emerald-400">Android (Chrome):</span>
              <p className="text-stone-600 dark:text-stone-400 text-[11px] leading-relaxed">
                1. Open link in <strong>Chrome</strong>.<br />
                2. Tap the <strong>⋮ (three dots)</strong> menu.<br />
                3. Tap <strong>"Install App"</strong> or <strong>"Add to Home screen"</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
