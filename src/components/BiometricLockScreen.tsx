import React, { useEffect, useState } from 'react';
import { Fingerprint, KeyRound, ShieldCheck, AlertCircle, Loader2 } from 'lucide-react';
import { DainikLogo } from './DainikLogo';
import { Button } from './UI';
import { verifyBiometricCredential } from '../utils/biometric';

interface BiometricLockScreenProps {
  credentialId: string;
  backupPin?: string;
  onUnlock: () => void;
}

export const BiometricLockScreen: React.FC<BiometricLockScreenProps> = ({
  credentialId,
  backupPin,
  onUnlock,
}) => {
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPinEntry, setShowPinEntry] = useState(false);
  const [pinInput, setPinInput] = useState('');

  const handleBiometricVerify = async (silentOnFail = false) => {
    setError(null);
    setIsVerifying(true);
    try {
      const ok = await verifyBiometricCredential(credentialId);
      if (ok) {
        onUnlock();
      } else if (!silentOnFail) {
        setError('बायोमेट्रिक सत्यापन पूरा नहीं हुआ। कृपया पुनः प्रयास करें।');
      }
    } catch (err: unknown) {
      if (!silentOnFail) {
        setError(
          err instanceof Error ? err.message : 'फ़िंगरप्रिंट / फेस अनलॉक विफल रहा।'
        );
      }
    } finally {
      setIsVerifying(false);
    }
  };

  useEffect(() => {
    void handleBiometricVerify(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!backupPin) return;
    if (pinInput.trim() === backupPin.trim()) {
      onUnlock();
    } else {
      setError('गलत बैकअप पिन दर्ज किया गया है।');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-[#2B1AA6] via-[#3B26CC] to-[#4E38F0] text-white flex items-center justify-center p-5">
      <div className="w-full max-w-sm bg-white dark:bg-[#141928] text-slate-900 dark:text-slate-100 rounded-3xl p-6 sm:p-7 shadow-2xl border border-white/20 space-y-6 text-center">
        <div className="flex flex-col items-center gap-3">
          <DainikLogo size={56} />
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#3B26CC] dark:text-indigo-300 text-[11px] font-bold mb-1.5">
              <ShieldCheck size={13} />
              <span>बायोमेट्रिक सुरक्षा सक्रिय</span>
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Dainik हिसाब किताब लॉक है
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              ऐप खोलने के लिए अपना फ़िंगरप्रिंट या फेस अनलॉक सत्यापित करें
            </p>
          </div>
        </div>

        {!showPinEntry ? (
          <div className="space-y-4">
            <button
              type="button"
              disabled={isVerifying}
              onClick={() => void handleBiometricVerify(false)}
              className="mx-auto w-24 h-24 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border-2 border-[#3B26CC]/30 hover:border-[#3B26CC] text-[#3B26CC] dark:text-indigo-300 flex items-center justify-center transition-all active:scale-95 disabled:opacity-60"
              aria-label="Unlock with Biometrics"
            >
              {isVerifying ? (
                <Loader2 size={40} className="animate-spin" />
              ) : (
                <Fingerprint size={44} />
              )}
            </button>

            <Button
              size="lg"
              className="w-full"
              disabled={isVerifying}
              onClick={() => void handleBiometricVerify(false)}
              icon={<Fingerprint size={18} />}
            >
              {isVerifying ? 'सत्यापित हो रहा है...' : 'फ़िंगरप्रिंट / फेस से अनलॉक करें'}
            </Button>

            {backupPin && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setShowPinEntry(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[#3B26CC] dark:text-slate-400 dark:hover:text-indigo-300"
              >
                <KeyRound size={13} />
                <span>बैकअप PIN से खोलें</span>
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handlePinSubmit} className="space-y-3 text-left">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                4-अंकों का बैकअप PIN दर्ज करें
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                placeholder="••••"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                autoFocus
                className="w-full text-center tracking-[0.5em] text-lg font-extrabold bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 outline-none focus:border-[#3B26CC]"
              />
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setShowPinEntry(false);
                  setPinInput('');
                  setError(null);
                }}
              >
                वापस
              </Button>
              <Button type="submit" className="flex-1">
                खोलें
              </Button>
            </div>
          </form>
        )}

        {error && (
          <div className="flex items-start gap-2 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-2xl p-3">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
};
