import React, { useState } from 'react';
import { 
  X, 
  Smartphone, 
  Share2, 
  Copy, 
  Check, 
  Globe, 
  Wifi, 
  ShieldCheck, 
  QrCode,
  Download
} from 'lucide-react';

interface MobileAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MobileAccessModal: React.FC<MobileAccessModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // The public shared cloud URL accessible from any device or phone worldwide
  const publicAppUrl = typeof window !== 'undefined' && window.location.href
    ? window.location.origin
    : 'https://ais-pre-gyv4462gbf24opchtwqibw-50210711097.asia-northeast1.run.app';

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(publicAppUrl)}&color=161817&bgcolor=ffffff&format=svg`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(publicAppUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-stone-900 border border-stone-200/90 dark:border-stone-800 rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 dark:border-stone-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-stone-900 text-stone-100 dark:bg-stone-100 dark:text-stone-900 shadow-xs">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-serif font-bold text-stone-900 dark:text-stone-100">
                Open &amp; Install on Mobile Phones
              </h3>
              <p className="text-xs text-stone-600 dark:text-stone-400">
                Works worldwide on any iPhone, Android, or tablet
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

        {/* Global Access Badges */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200">
            <Globe className="w-4 h-4 mx-auto mb-1 text-stone-600 dark:text-stone-400" />
            <div className="text-[11px] font-bold">Public Cloud</div>
            <div className="text-[9px] text-stone-600 dark:text-stone-400">Any IP or Wi-Fi</div>
          </div>

          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200">
            <Wifi className="w-4 h-4 mx-auto mb-1 text-stone-600 dark:text-stone-400" />
            <div className="text-[11px] font-bold">Offline First</div>
            <div className="text-[9px] text-stone-600 dark:text-stone-400">Caches to phone</div>
          </div>

          <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 border border-stone-200 dark:border-stone-700 text-stone-800 dark:text-stone-200">
            <ShieldCheck className="w-4 h-4 mx-auto mb-1 text-stone-600 dark:text-stone-400" />
            <div className="text-[11px] font-bold">Private Vault</div>
            <div className="text-[9px] text-stone-600 dark:text-stone-400">AES-256 encrypted</div>
          </div>
        </div>

        {/* QR Code Section for Camera Scan */}
        <div className="p-5 rounded-2xl bg-stone-50 dark:bg-stone-800/40 border border-stone-200 dark:border-stone-700 flex flex-col sm:flex-row items-center gap-5">
          <div className="bg-white p-2.5 rounded-2xl shadow-sm border border-stone-200 shrink-0">
            <img
              src={qrCodeUrl}
              alt="Scan QR code with phone camera"
              className="w-32 h-32 rounded-lg"
              onError={(e) => {
                // Fallback icon if image server is unreachable
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-stone-100 bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-200 rounded-xl shadow-xs transition-all cursor-pointer"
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
