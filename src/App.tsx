import React, { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { getRedirectResult, onAuthStateChanged, User } from 'firebase/auth';
import { Navbar } from './components/Navbar';
import { UniversalSearchModal } from './components/UniversalSearchModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BiometricLockScreen } from './components/BiometricLockScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ProductivityScreen } from './screens/ProductivityScreen';
import { ToolsScreen } from './screens/ToolsScreen';
import { FinanceScreen } from './screens/FinanceScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { PrivacyPolicyScreen } from './screens/PrivacyPolicyScreen';
import { AdminDashboard } from './components/AdminDashboard';
import { db } from './storage/db';
import { AdMobBridge } from './config/admob';
import { auth, isAdminUser, testConnection } from './firebase';
import {
  fetchAdMobConfigFromFirestore,
  syncUserProfileToFirestore,
} from './services/firebaseSync';
import {
  TabType,
  ProductivitySubTab,
  ToolsSubTab,
  FinanceSubTab,
  AppSettings,
  Note,
  Task,
  Expense,
  Reminder,
} from './types';
import { BellRing, Check, X } from 'lucide-react';
import { Dialog, Button } from './components/UI';
import {
  formatTime12h,
  getCurrentTimeHHMM,
  getLocalDateStr,
  isReminderDoneForDate,
  isTaskDoneForDate,
  toggleReminderForDate,
  toggleTaskForDate,
} from './utils/recurring';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('home');
  const [productivitySub, setProductivitySub] = useState<ProductivitySubTab>('notes');
  const [toolsSub, setToolsSub] = useState<ToolsSubTab>('calculator');
  const [financeSub, setFinanceSub] = useState<FinanceSubTab>('expenses');
  const [privacySub, setPrivacySub] = useState<'privacy' | 'terms' | 'deletion'>('privacy');

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [settings, setSettings] = useState<AppSettings>(() => db.getSettings());
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => {
    const saved = db.getSettings();
    return Boolean(saved.biometricEnabled && saved.biometricCredentialId);
  });

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [redirectAuthError, setRedirectAuthError] = useState<string | null>(null);
  const [dataVersion, setDataVersion] = useState(0);

  // Quick Add Modal state
  const [quickAddType, setQuickAddType] = useState<'note' | 'task' | 'expense' | 'reminder' | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAmount, setQuickAmount] = useState('');
  const [quickTime, setQuickTime] = useState('09:00');
  const [quickRecurrence, setQuickRecurrence] = useState<'daily' | 'none'>('daily');

  // Active Due Reminder Banner
  const [activeDueReminder, setActiveDueReminder] = useState<{
    kind: 'reminder' | 'task';
    id: string;
    title: string;
    time: string;
  } | null>(null);

  useEffect(() => {
    void testConnection();

    if (navigator.onLine) {
      fetchAdMobConfigFromFirestore()
        .then((remoteAdMob) => {
          if (remoteAdMob) {
            setSettings((prev) => {
              const updated = { ...prev, adMob: remoteAdMob };
              db.saveSettings(updated);
              return updated;
            });
          }
        })
        .catch((err) => {
          console.error('Failed to load remote AdMob config:', err);
        });
    }

    if (!Capacitor.isNativePlatform()) {
      getRedirectResult(auth)
        .then(async (result) => {
          const wasRedirecting =
            typeof window !== 'undefined' &&
            sessionStorage.getItem('dainik_redirect_login_in_progress') === '1';
          if (typeof window !== 'undefined') {
            sessionStorage.removeItem('dainik_redirect_login_in_progress');
          }
          if (result?.user && navigator.onLine) {
            syncUserProfileToFirestore(result.user).catch((err) => {
              console.error('Failed to sync user profile after redirect:', err);
            });
          } else if (wasRedirecting) {
            await auth.authStateReady();
            if (!auth.currentUser) {
              setRedirectAuthError(
                'मोबाइल ब्राउज़र में Redirect लॉगिन सेशन पूरा नहीं हो सका (तीसरे-पक्ष की कुकीज़/स्टोरेज ब्लॉक)। कृपया Chrome में मुख्य "Google से लॉगिन करें" (पॉपअप अनुमति के साथ) बटन से लॉगिन करें।'
              );
            }
          }
        })
        .catch((err: unknown) => {
          console.error('Redirect auth result error:', err);
          const wasRedirecting =
            typeof window !== 'undefined' &&
            sessionStorage.getItem('dainik_redirect_login_in_progress');
          if (wasRedirecting) {
            sessionStorage.removeItem('dainik_redirect_login_in_progress');
            const code = (err as { code?: string })?.code || '';
            const msg = (err as { message?: string })?.message || '';
            if (code) {
              if (code === 'auth/unauthorized-domain') {
                setRedirectAuthError(
                  `डोमेन (${window.location.hostname}) Firebase Auth में अधिकृत नहीं है।`
                );
              } else if (
                code === 'auth/web-storage-unsupported' ||
                code === 'auth/operation-not-supported-in-this-environment'
              ) {
                setRedirectAuthError(
                  'मोबाइल ब्राउज़र में कुकीज़/स्टोरेज ब्लॉक होने से Redirect लॉगिन पूरा नहीं हुआ। कृपया Chrome/Safari में 3rd-party cookies चालू करें या मुख्य टैब में खोलें।'
                );
              } else if (code === 'auth/network-request-failed') {
                setRedirectAuthError('नेटवर्क त्रुटि: इंटरनेट कनेक्शन जांचकर पुनः प्रयास करें।');
              } else {
                setRedirectAuthError(`Google Redirect लॉगिन त्रुटि (${code}): ${msg}`);
              }
            }
          }
        });
    }

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (user) {
        setRedirectAuthError(null);
        if (navigator.onLine) {
          syncUserProfileToFirestore(user).catch((err) => {
            console.error('Failed to sync user profile:', err);
          });
        }
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Apply theme
    if (
      settings.theme === 'dark' ||
      (settings.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    ) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    // Initialize AdMob when running inside native Android wrapper
    AdMobBridge.initialize(settings.adMob);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [settings]);

  // Check for due daily/scheduled reminders every 30s while app is open
  useEffect(() => {
    if (!settings.enableNotifications) return;

    const checkDueReminders = () => {
      const today = getLocalDateStr();
      const nowHHMM = getCurrentTimeHHMM();
      const storageKey = 'dainik_notified_alerts_v1';

      let firedToday: Record<string, string[]> = {};
      try {
        firedToday = JSON.parse(localStorage.getItem(storageKey) || '{}');
      } catch {
        firedToday = {};
      }
      const alreadyFired = new Set(firedToday[today] || []);

      const reminders = db.getReminders();
      const dueReminder = reminders.find((r) => {
        if (isReminderDoneForDate(r, today)) return false;
        if (r.recurrence === 'none' && r.date !== today) return false;
        const alertKey = `rem_${r.id}_${r.time}`;
        return r.time === nowHHMM && !alreadyFired.has(alertKey);
      });

      if (dueReminder) {
        const alertKey = `rem_${dueReminder.id}_${dueReminder.time}`;
        alreadyFired.add(alertKey);
        localStorage.setItem(storageKey, JSON.stringify({ [today]: Array.from(alreadyFired) }));

        setActiveDueReminder({
          kind: 'reminder',
          id: dueReminder.id,
          title: dueReminder.title,
          time: dueReminder.time,
        });

        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification('Dainik हिसाब किताब रिमाइंडर', {
              body: `${dueReminder.title} (${formatTime12h(dueReminder.time)})`,
              icon: '/pwa-192x192.png',
            });
          } catch {
            // Ignore browser notification constructor errors in restricted webviews
          }
        }
        return;
      }

      const tasks = db.getTasks();
      const dueTask = tasks.find((t) => {
        if (!t.reminderEnabled || !t.dueTime) return false;
        if (isTaskDoneForDate(t, today)) return false;
        if (t.recurrence === 'none' && t.dueDate !== today) return false;
        const alertKey = `task_${t.id}_${t.dueTime}`;
        return t.dueTime === nowHHMM && !alreadyFired.has(alertKey);
      });

      if (dueTask && dueTask.dueTime) {
        const alertKey = `task_${dueTask.id}_${dueTask.dueTime}`;
        alreadyFired.add(alertKey);
        localStorage.setItem(storageKey, JSON.stringify({ [today]: Array.from(alreadyFired) }));

        setActiveDueReminder({
          kind: 'task',
          id: dueTask.id,
          title: dueTask.title,
          time: dueTask.dueTime,
        });

        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          try {
            new Notification('Dainik हिसाब किताब दैनिक कार्य रिमाइंडर', {
              body: `${dueTask.title} (${formatTime12h(dueTask.dueTime)})`,
              icon: '/pwa-192x192.png',
            });
          } catch {
            // Ignore notification errors
          }
        }
      }
    };

    checkDueReminders();
    const timer = window.setInterval(checkDueReminders, 30000);
    return () => window.clearInterval(timer);
  }, [settings.enableNotifications]);

  const handleCompleteDueBanner = () => {
    if (!activeDueReminder) return;
    const today = getLocalDateStr();
    if (activeDueReminder.kind === 'reminder') {
      const updated = db.getReminders().map((r) =>
        r.id === activeDueReminder.id ? toggleReminderForDate(r, today) : r
      );
      db.saveReminders(updated);
      const toggled = updated.find((r) => r.id === activeDueReminder.id);
      if (toggled?.linkedTaskId) {
        db.saveTasks(
          db.getTasks().map((t) =>
            t.id === toggled.linkedTaskId ? toggleTaskForDate(t, today) : t
          )
        );
      }
    } else {
      db.saveTasks(
        db.getTasks().map((t) =>
          t.id === activeDueReminder.id ? toggleTaskForDate(t, today) : t
        )
      );
    }
    setDataVersion((v) => v + 1);
    setActiveDueReminder(null);
  };

  const handleNavigate = (tab: TabType, sub?: string) => {
    if (tab === 'admin' && !isAdminUser(currentUser)) {
      setCurrentTab('profile');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setCurrentTab(tab);
    if (tab === 'productivity' && sub) setProductivitySub(sub as ProductivitySubTab);
    if (tab === 'tools' && sub) setToolsSub(sub as ToolsSubTab);
    if (tab === 'finance' && sub) setFinanceSub(sub as FinanceSubTab);
    if (tab === 'privacy') {
      setPrivacySub((sub as 'privacy' | 'terms' | 'deletion') || 'privacy');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickAddSubmit = () => {
    if (!quickTitle.trim() && quickAddType !== 'expense') return;
    const uidSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    if (quickAddType === 'note') {
      const notes = db.getNotes();
      const newNote: Note = {
        id: 'n_' + uidSuffix,
        title: quickTitle.trim(),
        content: 'Quick note created from home dashboard.',
        category: 'Personal',
        tags: ['Quick'],
        color: '#FFFFFF',
        isPinned: false,
        isFavorite: false,
        isArchived: false,
        isTrashed: false,
        isLocked: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      db.saveNotes([newNote, ...notes]);
      setCurrentTab('productivity');
      setProductivitySub('notes');
    } else if (quickAddType === 'task') {
      const tasks = db.getTasks();
      const newTask: Task = {
        id: 't_' + uidSuffix,
        title: quickTitle.trim(),
        dueDate: getLocalDateStr(),
        priority: 'medium',
        category: 'Personal',
        recurrence: 'none',
        completed: false,
        checklist: [],
        createdAt: Date.now(),
      };
      db.saveTasks([newTask, ...tasks]);
      setCurrentTab('productivity');
      setProductivitySub('tasks');
    } else if (quickAddType === 'expense') {
      const parsedAmount = parseFloat(quickAmount);
      if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) return;
      const expenses = db.getExpenses();
      const newExp: Expense = {
        id: 'e_' + uidSuffix,
        type: 'expense',
        amount: parsedAmount,
        date: getLocalDateStr(),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        description: quickTitle.trim() || 'दैनिक खर्च (Quick Expense)',
        category: 'Food',
        paymentMode: 'UPI',
      };
      db.saveExpenses([newExp, ...expenses]);
      setCurrentTab('finance');
      setFinanceSub('expenses');
    } else if (quickAddType === 'reminder') {
      const today = getLocalDateStr();
      const newTaskId = 't_' + uidSuffix;
      const newReminder: Reminder = {
        id: 'r_' + uidSuffix,
        title: quickTitle.trim(),
        date: today,
        time: quickTime || '09:00',
        recurrence: quickRecurrence,
        category: 'Health',
        completed: false,
        completedDates: [],
        linkedTaskId: newTaskId,
      };
      db.saveReminders([newReminder, ...db.getReminders()]);

      const newTask: Task = {
        id: newTaskId,
        title: quickTitle.trim(),
        dueDate: today,
        dueTime: quickTime || '09:00',
        priority: 'high',
        category: 'Health',
        recurrence: quickRecurrence,
        completed: false,
        completedDates: [],
        reminderEnabled: true,
        checklist: [],
        createdAt: Date.now(),
      };
      db.saveTasks([newTask, ...db.getTasks()]);

      setCurrentTab('productivity');
      setProductivitySub('tasks');
    }

    setDataVersion((v) => v + 1);
    setQuickTitle('');
    setQuickAmount('');
    setQuickTime('09:00');
    setQuickRecurrence('daily');
    setQuickAddType(null);
  };

  const isAdmin = isAdminUser(currentUser);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F4F5FA] dark:bg-[#0B0E17] text-slate-900 dark:text-slate-100 flex flex-col selection:bg-[#3B26CC] selection:text-white">
        <Navbar
          currentTab={currentTab}
          onTabChange={(t) => handleNavigate(t)}
          onOpenSearch={() => setIsSearchOpen(true)}
          isOnline={isOnline}
          currentUser={currentUser}
        />

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 print:p-0 print:max-w-none">
          {activeDueReminder && (
            <div className="mb-4 rounded-2xl bg-[#3B26CC] text-white p-3.5 shadow-lg flex items-center justify-between gap-3 animate-fade-in print:hidden">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <BellRing size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-indigo-100">
                    रिमाइंडर समय · {formatTime12h(activeDueReminder.time)}
                  </p>
                  <p className="text-sm font-bold truncate">{activeDueReminder.title}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCompleteDueBanner}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors"
                >
                  <Check size={14} />
                  <span>पूर्ण</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDueReminder(null)}
                  aria-label="Dismiss reminder"
                  className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors"
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          )}

          {currentTab === 'home' && (
            <HomeScreen
              onNavigate={handleNavigate}
              onOpenQuickAdd={(type) => {
                setQuickAddType(type);
              }}
              onOpenSearch={() => setIsSearchOpen(true)}
              refreshKey={dataVersion}
            />
          )}
          {currentTab === 'productivity' && (
            <ProductivityScreen initialSubTab={productivitySub} refreshKey={dataVersion} />
          )}
          {currentTab === 'tools' && <ToolsScreen initialSubTab={toolsSub} />}
          {currentTab === 'finance' && (
            <FinanceScreen initialSubTab={financeSub} refreshKey={dataVersion} />
          )}
          {currentTab === 'profile' && (
            <ProfileScreen
              settings={settings}
              onUpdateSettings={(s) => setSettings(s)}
              currentUser={currentUser}
              authReady={authReady}
              isAdmin={isAdmin}
              redirectAuthError={redirectAuthError}
              onLockApp={() => setIsAppLocked(true)}
              onOpenPrivacyScreen={(sub) => handleNavigate('privacy', sub)}
              onOpenAdminDashboard={() => handleNavigate('admin')}
            />
          )}
          {currentTab === 'admin' && (
            isAdmin ? (
              <AdminDashboard
                isAdmin={isAdmin}
                authReady={authReady}
                currentUser={currentUser}
                settings={settings}
                onBack={() => handleNavigate('profile')}
              />
            ) : (
              <ProfileScreen
                settings={settings}
                onUpdateSettings={(s) => setSettings(s)}
                currentUser={currentUser}
                authReady={authReady}
                isAdmin={isAdmin}
                redirectAuthError={redirectAuthError}
                onLockApp={() => setIsAppLocked(true)}
                onOpenPrivacyScreen={(sub) => handleNavigate('privacy', sub)}
              />
            )
          )}
          {currentTab === 'privacy' && (
            <PrivacyPolicyScreen
              initialTab={privacySub}
              currentUser={currentUser}
              onBack={() => handleNavigate('profile')}
            />
          )}
        </main>

        {isAppLocked && settings.biometricEnabled && settings.biometricCredentialId && (
          <BiometricLockScreen
            credentialId={settings.biometricCredentialId}
            backupPin={settings.appLockPin}
            onUnlock={() => setIsAppLocked(false)}
          />
        )}

        <UniversalSearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          onNavigate={handleNavigate}
        />

        {/* Quick Add Modal */}
        <Dialog
          isOpen={quickAddType !== null}
          onClose={() => setQuickAddType(null)}
          title={
            quickAddType === 'note'
              ? 'नया नोट जोड़ें'
              : quickAddType === 'task'
                ? 'नया टास्क जोड़ें'
                : quickAddType === 'expense'
                  ? 'खर्च दर्ज करें'
                  : 'दैनिक रिमाइंडर जोड़ें'
          }
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                {quickAddType === 'expense' ? 'विवरण (Description)' : 'शीर्षक (Title)'}
              </label>
              <input
                type="text"
                placeholder={
                  quickAddType === 'expense'
                    ? 'उदा. चाय और नाश्ता...'
                    : quickAddType === 'reminder'
                      ? 'उदा. सुबह की दवाई लेना...'
                      : 'यहाँ दर्ज करें...'
                }
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm outline-none focus:border-indigo-600"
                autoFocus
              />
            </div>

            {quickAddType === 'expense' && (
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  राशि (Amount in ₹)
                </label>
                <input
                  type="number"
                  placeholder="0.00"
                  value={quickAmount}
                  onChange={(e) => setQuickAmount(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm outline-none focus:border-indigo-600"
                />
              </div>
            )}

            {quickAddType === 'reminder' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    समय (Time)
                  </label>
                  <input
                    type="time"
                    value={quickTime}
                    onChange={(e) => setQuickTime(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-3 text-sm outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                    दोहराव (Repeat)
                  </label>
                  <select
                    value={quickRecurrence}
                    onChange={(e) => setQuickRecurrence(e.target.value as 'daily' | 'none')}
                    className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-3 text-sm outline-none focus:border-indigo-600"
                  >
                    <option value="daily">रोज़ाना (Daily)</option>
                    <option value="none">एक बार (Once)</option>
                  </select>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setQuickAddType(null)}>
                रद्द करें
              </Button>
              <Button onClick={handleQuickAddSubmit}>सहेजें (Save)</Button>
            </div>
          </div>
        </Dialog>
      </div>
    </ErrorBoundary>
  );
}
