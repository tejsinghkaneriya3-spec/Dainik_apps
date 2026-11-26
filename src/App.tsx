import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Navbar } from './components/Navbar';
import { UniversalSearchModal } from './components/UniversalSearchModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeScreen } from './screens/HomeScreen';
import { ProductivityScreen } from './screens/ProductivityScreen';
import { ToolsScreen } from './screens/ToolsScreen';
import { FinanceScreen } from './screens/FinanceScreen';
import { ProfileScreen } from './screens/ProfileScreen';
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
} from './types';
import { Dialog, Button } from './components/UI';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('home');
  const [productivitySub, setProductivitySub] = useState<ProductivitySubTab>('notes');
  const [toolsSub, setToolsSub] = useState<ToolsSubTab>('calculator');
  const [financeSub, setFinanceSub] = useState<FinanceSubTab>('expenses');

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [settings, setSettings] = useState<AppSettings>(db.getSettings());

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Quick Add Modal state
  const [quickAddType, setQuickAddType] = useState<'note' | 'task' | 'expense' | 'reminder' | null>(null);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAmount, setQuickAmount] = useState('');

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

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (user && navigator.onLine) {
        syncUserProfileToFirestore(user).catch((err) => {
          console.error('Failed to sync user profile:', err);
        });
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

  const handleNavigate = (tab: TabType, sub?: string) => {
    setCurrentTab(tab);
    if (tab === 'productivity' && sub) setProductivitySub(sub as ProductivitySubTab);
    if (tab === 'tools' && sub) setToolsSub(sub as ToolsSubTab);
    if (tab === 'finance' && sub) setFinanceSub(sub as FinanceSubTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickAddSubmit = () => {
    if (!quickTitle.trim() && quickAddType !== 'expense') return;

    if (quickAddType === 'note') {
      const notes = db.getNotes();
      const newNote: Note = {
        id: 'n_' + Date.now(),
        title: quickTitle,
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
        id: 't_' + Date.now(),
        title: quickTitle,
        dueDate: new Date().toISOString().split('T')[0],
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
      const expenses = db.getExpenses();
      const newExp: Expense = {
        id: 'e_' + Date.now(),
        type: 'expense',
        amount: parseFloat(quickAmount) || 100,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        description: quickTitle || 'दैनिक खर्च (Quick Expense)',
        category: 'Food',
        paymentMode: 'UPI',
      };
      db.saveExpenses([newExp, ...expenses]);
      setCurrentTab('finance');
      setFinanceSub('expenses');
    }

    setQuickTitle('');
    setQuickAmount('');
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

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4">
          {currentTab === 'home' && (
            <HomeScreen
              onNavigate={handleNavigate}
              onOpenQuickAdd={(type) => {
                setQuickAddType(type);
              }}
              onOpenSearch={() => setIsSearchOpen(true)}
            />
          )}
          {currentTab === 'productivity' && <ProductivityScreen initialSubTab={productivitySub} />}
          {currentTab === 'tools' && <ToolsScreen initialSubTab={toolsSub} />}
          {currentTab === 'finance' && <FinanceScreen initialSubTab={financeSub} />}
          {currentTab === 'profile' && (
            <ProfileScreen
              settings={settings}
              onUpdateSettings={(s) => setSettings(s)}
              currentUser={currentUser}
              authReady={authReady}
              isAdmin={isAdmin}
            />
          )}
        </main>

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
                  : 'रिमाइंडर जोड़ें'
          }
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                {quickAddType === 'expense' ? 'विवरण (Description)' : 'शीर्षक (Title)'}
              </label>
              <input
                type="text"
                placeholder={quickAddType === 'expense' ? 'उदा. चाय और नाश्ता...' : 'यहाँ दर्ज करें...'}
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
