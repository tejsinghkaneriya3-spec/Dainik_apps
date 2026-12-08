import React, { useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, CheckCircle2, Copy } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Dialog, Button } from './UI';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (Capacitor.isNativePlatform()) {
    if (variant === 'card') {
      return (
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 size={16} />
          <span>Android ऐप इंस्टॉल है</span>
        </div>
      );
    }
    return null;
  }

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 size={16} />
          <span>फ़ोन में इंस्टॉल है</span>
        </div>
      );
    }
    return null;
  }

  const handleAction = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'unavailable') {
        setShowGuideModal(true);
      }
    } else {
      setShowGuideModal(true);
    }
  };

  const handleCopyUrl = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={() => void handleAction()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-xs transition-colors whitespace-nowrap"
        >
          <Download size={14} />
          <span>इंस्टॉल</span>
        </button>
      ) : (
        <Button size="sm" icon={<Download size={14} />} onClick={() => void handleAction()}>
          ऐप इंस्टॉल करें
        </Button>
      )}

      <Dialog
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        title="मोबाइल में Dainik हिसाब किताब इंस्टॉल करें"
      >
        <div className="space-y-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          {isInIframe && (
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 space-y-2">
              <p className="font-bold">प्रीव्यू फ़्रेम के अंदर इंस्टॉल प्रॉम्प्ट नहीं खुलता:</p>
              <p>
                कृपया पहले <strong>Shared App URL</strong> को सीधे मोबाइल के <strong>Chrome</strong> (Android) या{' '}
                <strong>Safari</strong> (iPhone) में खोलें, फिर इंस्टॉल करें।
              </p>
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                icon={<Copy size={13} />}
                onClick={() => void handleCopyUrl()}
              >
                {copiedLink ? 'ऐप लिंक कॉपी हो गया!' : 'ऐप लिंक कॉपी करें'}
              </Button>
            </div>
          )}

          {!isIOS && (
            <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 space-y-2">
              <p className="font-bold text-[#3B26CC] dark:text-indigo-300 flex items-center gap-1.5">
                <Smartphone size={15} /> Android (Chrome Browser) में वेब ऐप:
              </p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>
                  लिंक को सीधे <strong>Google Chrome</strong> टैब में खोलें (WhatsApp/Instagram या प्रीव्यू फ़्रेम में नहीं)।
                </li>
                <li>
                  ऊपर दाईं ओर <strong>⋮ (3 डॉट्स)</strong> मेनू पर टैप करें।
                </li>
                <li>
                  <strong>"Add to Home screen"</strong> या <strong>"Install app"</strong> चुनें और{' '}
                  <strong>Install</strong> दबाएं।
                </li>
              </ol>
            </div>
          )}

          <div className="p-3.5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 space-y-1.5">
            <p className="font-bold text-amber-800 dark:text-amber-300">
              Android APK इंस्टॉल न हो तो क्या जांचें?
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li>
                यदि फ़ोन में पहले से पुराना <strong>Debug APK</strong> इंस्टॉल है, तो नया <strong>Release APK</strong> इंस्टॉल करने से पहले पुराने Dainik हिसाब किताब ऐप को <strong>Uninstall</strong> करें।
              </li>
              <li>
                फ़ोन की <strong>Settings → Install unknown apps</strong> में Chrome/Files को अनुमति दें।
              </li>
            </ul>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
            <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
              <Share size={15} /> iPhone / iPad (Safari) में:
            </p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>
                Safari में नीचे <strong>Share</strong> आइकन पर टैप करें।
              </li>
              <li className="flex items-center gap-1 flex-wrap">
                <span>नीचे स्क्रॉल करें और</span>
                <PlusSquare size={13} className="inline text-[#3B26CC]" />
                <strong>"Add to Home Screen"</strong> पर टैप करें।
              </li>
            </ol>
          </div>

          <div className="flex justify-end pt-1">
            <Button onClick={() => setShowGuideModal(false)}>ठीक है</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
};
