import React, { useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Dialog, Button } from './UI';

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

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
      await install();
    } else {
      setShowGuideModal(true);
    }
  };

  return (
    <>
      {variant === 'header' ? (
        isInstallable || isIOS ? (
          <button
            type="button"
            onClick={handleAction}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-xs transition-colors whitespace-nowrap"
          >
            <Download size={14} />
            <span>इंस्टॉल</span>
          </button>
        ) : null
      ) : (
        <Button size="sm" icon={<Download size={14} />} onClick={handleAction}>
          ऐप इंस्टॉल करें
        </Button>
      )}

      <Dialog
        isOpen={showGuideModal}
        onClose={() => setShowGuideModal(false)}
        title="मोबाइल में DAINIK इंस्टॉल करें"
      >
        <div className="space-y-4 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
          <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50 space-y-2">
            <p className="font-bold text-[#3B26CC] dark:text-indigo-300 flex items-center gap-1.5">
              <Smartphone size={15} /> Android (Chrome Browser) में:
            </p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>
                यदि आप AI Studio के अंदर प्रीव्यू देख रहे हैं, तो पहले <strong>Shared App URL</strong> को सीधे{' '}
                <strong>Chrome ब्राउज़र</strong> में खोलें।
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
