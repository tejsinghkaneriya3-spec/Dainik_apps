import React, { useEffect, useRef, useState } from 'react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  Moon,
  Sun,
  Download,
  Upload,
  Trash2,
  Info,
  RefreshCw,
  Megaphone,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  LogIn,
  LogOut,
  ShieldCheck,
  Users,
  Save,
  Cloud,
  Languages,
  ChevronRight,
  Lock,
  Smartphone,
} from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { db } from '../storage/db';
import { DEFAULT_ADMOB_CONFIG, isNativeAndroidWrapper } from '../config/admob';
import { auth, googleProvider } from '../firebase';
import {
  CloudUserRecord,
  saveAdMobConfigToFirestore,
  subscribeAllUsersForAdmin,
  syncUserProfileToFirestore,
} from '../services/firebaseSync';
import { Card, Button, Dialog, Badge } from '../components/UI';
import { AppSettings, AdMobSettings } from '../types';

interface ProfileScreenProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => void;
  currentUser: User | null;
  authReady: boolean;
  isAdmin: boolean;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  settings,
  onUpdateSettings,
  currentUser,
  authReady,
  isAdmin,
}) => {
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isAuthBusy, setIsAuthBusy] = useState(false);
  const [isSavingAdMob, setIsSavingAdMob] = useState(false);
  const [isAdminAdMobOpen, setIsAdminAdMobOpen] = useState(false);
  const [cloudUsers, setCloudUsers] = useState<CloudUserRecord[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setStatusMessage({ type, text });
    setTimeout(() => setStatusMessage(null), 4500);
  };

  useEffect(() => {
    if (!authReady || !currentUser || !isAdmin || !navigator.onLine) {
      setCloudUsers([]);
      setUsersLoading(false);
      return;
    }

    setUsersLoading(true);
    const unsubscribe = subscribeAllUsersForAdmin(
      (users) => {
        setCloudUsers(users);
        setUsersLoading(false);
      },
      (err) => {
        console.error('Admin user list error:', err);
        setUsersLoading(false);
      }
    );

    return () => unsubscribe();
  }, [authReady, currentUser, isAdmin]);

  const handleGoogleSignIn = async () => {
    if (!navigator.onLine) {
      showToast('error', 'लॉगिन करने के लिए इंटरनेट कनेक्शन आवश्यक है।');
      return;
    }
    setIsAuthBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await syncUserProfileToFirestore(cred.user);
      showToast('success', `स्वागत है, ${cred.user.displayName || cred.user.email}!`);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        showToast('error', 'लॉगिन पॉपअप बंद कर दिया गया।');
      } else if (code === 'auth/popup-blocked') {
        showToast('error', 'ब्राउज़र ने लॉगिन पॉपअप ब्लॉक किया है। कृपया अनुमति दें।');
      } else {
        showToast('error', 'Google लॉगिन में समस्या आई। कृपया पुनः प्रयास करें।');
      }
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setIsAuthBusy(true);
    try {
      await signOut(auth);
      showToast('success', 'आप सफलतापूर्वक लॉगआउट हो गए हैं।');
    } catch {
      showToast('error', 'लॉगआउट करने में समस्या आई।');
    } finally {
      setIsAuthBusy(false);
    }
  };

  const handleManualSync = async () => {
    if (!currentUser || !navigator.onLine) {
      showToast('error', 'सिंक के लिए ऑनलाइन लॉगिन होना आवश्यक है।');
      return;
    }
    try {
      await syncUserProfileToFirestore(currentUser);
      showToast('success', 'प्रोफ़ाइल क्लाउड पर अपडेट हो गया!');
    } catch {
      showToast('error', 'सिंक करने में त्रुटि आई।');
    }
  };

  const handleThemeChange = (theme: 'light' | 'dark' | 'system') => {
    const updated = { ...settings, theme };
    onUpdateSettings(updated);
    db.saveSettings(updated);
  };

  const handleLanguageChange = (language: 'hi' | 'en') => {
    const updated = { ...settings, language };
    onUpdateSettings(updated);
    db.saveSettings(updated);
  };

  const handleDownloadBackup = () => {
    const json = db.exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dainik-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('success', 'बैकअप फाइल फोन में डाउनलोड हो गई!');
  };

  const handleBackupFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const success = db.importAllData(text);
      if (success) {
        showToast('success', 'बैकअप सफलतापूर्वक रीस्टोर हो गया! ऐप रीलोड हो रहा है...');
        setTimeout(() => window.location.reload(), 1000);
      } else {
        showToast('error', 'अमान्य बैकअप फाइल! कृपया सही DAINIK .json फाइल चुनें।');
      }
    } catch {
      showToast('error', 'फाइल पढ़ने में समस्या आई।');
    }
  };

  const handleClearAllData = () => {
    db.clearAllData();
    setIsConfirmClearOpen(false);
    window.location.reload();
  };

  const updateAdMob = (patch: Partial<AdMobSettings>) => {
    const updated: AppSettings = {
      ...settings,
      adMob: {
        ...settings.adMob,
        ...patch,
      },
    };
    onUpdateSettings(updated);
    db.saveSettings(updated);
  };

  const updateAdMobPlacement = (key: keyof AdMobSettings['placements'], value: boolean) => {
    updateAdMob({
      placements: {
        ...settings.adMob.placements,
        [key]: value,
      },
    });
  };

  const handleSaveAdMobToCloud = async () => {
    if (!currentUser || !isAdmin) return;
    setIsSavingAdMob(true);
    try {
      await saveAdMobConfigToFirestore(settings.adMob, currentUser.uid);
      showToast('success', 'AdMob कॉन्फ़िगरेशन क्लाउड पर सुरक्षित हो गया!');
      setIsAdminAdMobOpen(false);
    } catch {
      showToast('error', 'AdMob कॉन्फ़िगरेशन सेव करने में समस्या आई।');
    } finally {
      setIsSavingAdMob(false);
    }
  };

  const totalNotesAll = cloudUsers.reduce((sum, u) => sum + u.notesCount, 0);
  const totalTasksAll = cloudUsers.reduce((sum, u) => sum + u.tasksCount, 0);
  const totalFinanceAll = cloudUsers.reduce((sum, u) => sum + u.expensesCount + u.khataCount, 0);

  return (
    <div className="space-y-5 max-w-2xl mx-auto pb-24 md:pb-8 animate-fade-in">
      {statusMessage && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 border ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
              : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
          }`}
        >
          {statusMessage.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* User Profile Card matching screen #8 */}
      <Card className="p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          {currentUser?.photoURL ? (
            <img
              src={currentUser.photoURL}
              alt={currentUser.displayName || 'Profile'}
              referrerPolicy="no-referrer"
              className="w-14 h-14 rounded-full object-cover border-2 border-indigo-200 dark:border-indigo-800 shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-[#3B26CC] dark:text-indigo-300 flex items-center justify-center font-extrabold text-xl shrink-0">
              {(currentUser?.displayName || 'D').charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white truncate">
                {currentUser?.displayName || 'DAINIK उपयोगकर्ता'}
              </h2>
              {isAdmin && <Badge variant="amber">Admin</Badge>}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {currentUser?.email || 'ऑफ़लाइन / गेस्ट प्रोफ़ाइल'}
            </p>
          </div>
        </div>

        {currentUser && (
          <Button size="sm" variant="outline" icon={<RefreshCw size={14} />} onClick={handleManualSync}>
            सिंक
          </Button>
        )}
      </Card>

      {/* ADMIN-ONLY CONTROL PANEL (Strictly verified tejsinghkaneriya3@gmail.com) */}
      {isAdmin && (
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-sm font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <ShieldCheck size={16} /> Admin कंट्रोल पैनल
            </h3>
            <Button
              size="sm"
              variant="outline"
              icon={<Megaphone size={14} />}
              onClick={() => setIsAdminAdMobOpen(true)}
            >
              AdMob सेटअप
            </Button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
            <Card className="p-3.5 text-center">
              <p className="text-[11px] font-bold text-slate-500">कुल यूज़र्स</p>
              <p className="text-xl font-extrabold text-[#3B26CC] dark:text-indigo-400 mt-1">
                {cloudUsers.length}
              </p>
            </Card>
            <Card className="p-3.5 text-center">
              <p className="text-[11px] font-bold text-slate-500">कुल नोट्स</p>
              <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
                {totalNotesAll}
              </p>
            </Card>
            <Card className="p-3.5 text-center">
              <p className="text-[11px] font-bold text-slate-500">कुल टास्क</p>
              <p className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
                {totalTasksAll}
              </p>
            </Card>
            <Card className="p-3.5 text-center">
              <p className="text-[11px] font-bold text-slate-500">खर्च + खाता</p>
              <p className="text-xl font-extrabold text-purple-600 dark:text-purple-400 mt-1">
                {totalFinanceAll}
              </p>
            </Card>
          </div>

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Users size={16} className="text-[#3B26CC]" /> पंजीकृत यूज़र्स (Live Data)
              </h4>
              <Badge variant={settings.adMob.enabled ? 'green' : 'amber'}>
                AdMob: {settings.adMob.enabled ? 'ON' : 'OFF'}
              </Badge>
            </div>

            {usersLoading ? (
              <p className="text-xs text-slate-500 py-3">डेटा लोड हो रहा है...</p>
            ) : cloudUsers.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">अभी तक कोई अन्य यूज़र लॉगिन नहीं हुआ है।</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto">
                {cloudUsers.map((u) => (
                  <div key={u.uid} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {u.photoURL ? (
                        <img
                          src={u.photoURL}
                          alt={u.displayName}
                          referrerPolicy="no-referrer"
                          className="w-8 h-8 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-[#3B26CC] dark:text-indigo-300 flex items-center justify-center text-xs font-extrabold shrink-0">
                          {u.displayName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate flex items-center gap-1.5">
                          <span>{u.displayName}</span>
                          {u.role === 'admin' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                              Admin
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                      </div>
                    </div>
                    <div className="text-right text-[11px] text-slate-500 shrink-0 tabular-nums">
                      <span>नोट्स {u.notesCount}</span> · <span>टास्क {u.tasksCount}</span>
                      <div className="text-[10px]">
                        खर्च {u.expensesCount} · खाता {u.khataCount}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Material 3 Settings List matching screen #8 */}
      <Card className="p-0 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
        {/* Theme Row */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-[#3B26CC] dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Sun size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">थीम (Theme)</h4>
              <p className="text-xs text-slate-500">लाइट, डार्क या सिस्टम मोड</p>
            </div>
          </div>
          <div className="flex gap-1 bg-[#F4F5FA] dark:bg-slate-800 p-1 rounded-xl shrink-0">
            {[
              { id: 'light', label: 'लाइट', icon: <Sun size={13} /> },
              { id: 'dark', label: 'डार्क', icon: <Moon size={13} /> },
              { id: 'system', label: 'सिस्टम', icon: <RefreshCw size={13} /> },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleThemeChange(t.id as 'light' | 'dark' | 'system')}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  settings.theme === t.id
                    ? 'bg-white dark:bg-slate-900 text-[#3B26CC] dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Language Row */}
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Languages size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">भाषा (Language)</h4>
              <p className="text-xs text-slate-500">हिंदी या English चुनें</p>
            </div>
          </div>
          <div className="flex gap-1 bg-[#F4F5FA] dark:bg-slate-800 p-1 rounded-xl shrink-0">
            {[
              { id: 'hi', label: 'हिंदी' },
              { id: 'en', label: 'English' },
            ].map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => handleLanguageChange(l.id as 'hi' | 'en')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  settings.language === l.id
                    ? 'bg-white dark:bg-slate-900 text-[#3B26CC] dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Privacy Row */}
        <button
          type="button"
          onClick={() => setIsPrivacyOpen(true)}
          className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
              <Lock size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">गोपनीयता और सुरक्षा</h4>
              <p className="text-xs text-slate-500">स्थानीय ऑफ़लाइन डेटा सुरक्षा विवरण</p>
            </div>
          </div>
          <ChevronRight size={18} className="text-slate-400 shrink-0" />
        </button>

        {/* Clean File Backup & Restore Row */}
        <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Cloud size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">बैकअप और रीस्टोर</h4>
              <p className="text-xs text-slate-500">ऑफ़लाइन डेटा की .json फाइल सेव या लोड करें</p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button size="sm" variant="outline" icon={<Download size={14} />} onClick={handleDownloadBackup}>
              फ़ाइल सेव
            </Button>
            <Button size="sm" icon={<Upload size={14} />} onClick={() => fileInputRef.current?.click()}>
              रीस्टोर
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleBackupFileSelected}
              className="hidden"
            />
          </div>
        </div>

        {/* Install on Mobile (PWA) Row */}
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-[#3B26CC] dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Smartphone size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">मोबाइल में इंस्टॉल करें</h4>
              <p className="text-xs text-slate-500">होम स्क्रीन पर ऐप आइकन जोड़ें और ऑफ़लाइन चलाएं</p>
            </div>
          </div>
          <PWAInstallButton variant="card" />
        </div>

        {/* About Row */}
        <div className="p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Info size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              DAINIK ऐप के बारे में (v1.0.0)
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              रोज़ के काम, एक ही ऐप में — नोट्स, टास्क, खाता बुक, फाइनेंस, कैलकुलेटर, QR और AI सहायक।
            </p>
          </div>
        </div>

        {/* Reset Data Row */}
        <div className="p-4 flex items-center justify-between gap-3 bg-rose-50/40 dark:bg-rose-950/15">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center shrink-0">
              <Trash2 size={18} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-rose-600 dark:text-rose-400">सभी डेटा मिटाएं</h4>
              <p className="text-xs text-slate-500">डिवाइस से स्थानीय डेटा साफ़ करें</p>
            </div>
          </div>
          <Button size="sm" variant="danger" onClick={() => setIsConfirmClearOpen(true)}>
            रीसेट
          </Button>
        </div>
      </Card>

      {/* Full-Width Primary Google Auth CTA Button matching screen #8 */}
      {currentUser ? (
        <Button
          size="lg"
          variant="primary"
          className="w-full rounded-2xl"
          icon={<LogOut size={18} />}
          onClick={handleSignOut}
          disabled={isAuthBusy}
        >
          लॉग आउट (Sign Out)
        </Button>
      ) : (
        <Button
          size="lg"
          variant="primary"
          className="w-full rounded-2xl"
          icon={<LogIn size={18} />}
          onClick={handleGoogleSignIn}
          disabled={!authReady || isAuthBusy}
        >
          {isAuthBusy ? 'कनेक्ट हो रहा है...' : 'Google से लॉगिन करें'}
        </Button>
      )}

      {/* Privacy Dialog */}
      <Dialog isOpen={isPrivacyOpen} onClose={() => setIsPrivacyOpen(false)} title="गोपनीयता और डेटा सुरक्षा">
        <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            DAINIK ऑफ़लाइन-फर्स्ट (Offline-First) सिद्धांत पर काम करता है। आपके नोट्स, टास्क, खाता बुक, खर्च और
            दस्तावेज़ वॉल्ट का डेटा आपके डिवाइस के स्थानीय स्टोरेज में ही रहता है।
          </p>
          <p>
            Google से लॉगिन करने पर केवल आपकी बुनियादी प्रोफ़ाइल और कुल आइटम गिनती क्लाउड में सुरक्षित होती है। आप
            कभी भी डेटा बैकअप फाइल डाउनलोड या रीसेट कर सकते हैं।
          </p>
          <div className="flex justify-end pt-2">
            <Button onClick={() => setIsPrivacyOpen(false)}>समझ गया</Button>
          </div>
        </div>
      </Dialog>

      {/* Admin-Only AdMob Configuration Modal */}
      {isAdmin && (
        <Dialog
          isOpen={isAdminAdMobOpen}
          onClose={() => setIsAdminAdMobOpen(false)}
          title="Admin AdMob Setup"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-[#3B26CC] dark:text-indigo-400">
                <Megaphone size={16} />
                <span>केवल Admin के लिए (Live Firestore Config)</span>
              </div>
              <Badge variant={isNativeAndroidWrapper() ? 'green' : 'amber'}>
                {isNativeAndroidWrapper() ? 'Android SDK सक्रिय' : 'Web / Dev Mode'}
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => updateAdMob({ enabled: !settings.adMob.enabled })}
                className={`p-2.5 rounded-xl border text-left text-xs font-bold ${
                  settings.adMob.enabled
                    ? 'border-emerald-300 bg-emerald-50/60 dark:bg-emerald-950/30 dark:border-emerald-800'
                    : 'border-slate-200 dark:border-slate-800 bg-[#F4F5FA] dark:bg-slate-800/50'
                }`}
              >
                Ads: {settings.adMob.enabled ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => updateAdMob({ testMode: !settings.adMob.testMode })}
                className={`p-2.5 rounded-xl border text-left text-xs font-bold ${
                  settings.adMob.testMode
                    ? 'border-amber-300 bg-amber-50/60 dark:bg-amber-950/30 dark:border-amber-800'
                    : 'border-slate-200 dark:border-slate-800 bg-[#F4F5FA] dark:bg-slate-800/50'
                }`}
              >
                Test: {settings.adMob.testMode ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => updateAdMob({ showWebPreview: !settings.adMob.showWebPreview })}
                className={`p-2.5 rounded-xl border text-left text-xs font-bold ${
                  settings.adMob.showWebPreview
                    ? 'border-indigo-300 bg-indigo-50/60 dark:bg-indigo-950/30 dark:border-indigo-800'
                    : 'border-slate-200 dark:border-slate-800 bg-[#F4F5FA] dark:bg-slate-800/50'
                }`}
              >
                Preview: {settings.adMob.showWebPreview ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  AdMob App ID
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={settings.adMob.appId}
                  onChange={(e) => updateAdMob({ appId: e.target.value })}
                  className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#3B26CC]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Home Banner Ad Unit ID
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={settings.adMob.homeBannerId}
                  onChange={(e) => updateAdMob({ homeBannerId: e.target.value })}
                  className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#3B26CC]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Tools Banner Ad Unit ID
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={settings.adMob.toolsBannerId}
                  onChange={(e) => updateAdMob({ toolsBannerId: e.target.value })}
                  className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#3B26CC]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Rewarded ID
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={settings.adMob.rewardedId}
                    onChange={(e) => updateAdMob({ rewardedId: e.target.value })}
                    className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#3B26CC]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Interstitial ID
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={settings.adMob.interstitialId}
                    onChange={(e) => updateAdMob({ interstitialId: e.target.value })}
                    className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-mono outline-none focus:border-[#3B26CC]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateAdMobPlacement('homeBottomBanner', !settings.adMob.placements.homeBottomBanner)
                  }
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    settings.adMob.placements.homeBottomBanner
                      ? 'bg-[#3B26CC] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  Home Banner
                </button>
                <button
                  type="button"
                  onClick={() => updateAdMobPlacement('toolsBanner', !settings.adMob.placements.toolsBanner)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    settings.adMob.placements.toolsBanner
                      ? 'bg-[#3B26CC] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  Tools Banner
                </button>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  icon={<RotateCcw size={13} />}
                  onClick={() => updateAdMob(DEFAULT_ADMOB_CONFIG)}
                >
                  रीसेट
                </Button>
                <Button
                  size="sm"
                  icon={<Save size={13} />}
                  onClick={handleSaveAdMobToCloud}
                  disabled={isSavingAdMob}
                >
                  {isSavingAdMob ? 'सेव हो रहा...' : 'क्लाउड सेव'}
                </Button>
              </div>
            </div>
          </div>
        </Dialog>
      )}

      {/* Confirm Clear Dialog */}
      <Dialog
        isOpen={isConfirmClearOpen}
        onClose={() => setIsConfirmClearOpen(false)}
        title="क्या आप वाकई सभी डेटा मिटाना चाहते हैं?"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            यह क्रिया आपके सभी नोट्स, खाता बुक, टास्क, खर्च और दस्तावेज़ हमेशा के लिए हटा देगी। इसे पूर्ववत नहीं किया
            जा सकता।
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsConfirmClearOpen(false)}>
              रद्द करें
            </Button>
            <Button variant="danger" onClick={handleClearAllData}>
              हाँ, सब मिटाएं
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};
