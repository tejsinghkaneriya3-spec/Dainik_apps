import { Note, Task, Expense, Habit, Reminder, VaultDocument, ShoppingList, AppSettings, SavingsGoal, KhataAccount, KhataEntry } from '../types';
import { DEFAULT_ADMOB_CONFIG } from '../config/admob';

const STORAGE_KEYS = {
  NOTES: 'dainik_notes_v1',
  TASKS: 'dainik_tasks_v1',
  EXPENSES: 'dainik_expenses_v1',
  HABITS: 'dainik_habits_v1',
  REMINDERS: 'dainik_reminders_v1',
  VAULT: 'dainik_vault_v1',
  LISTS: 'dainik_lists_v1',
  SETTINGS: 'dainik_settings_v1',
  SAVINGS: 'dainik_savings_v1',
  KHATA_ACCOUNTS: 'dainik_khata_accounts_v1',
  KHATA_ENTRIES: 'dainik_khata_entries_v1',
};

// Clean empty defaults — no dummy data
const initialNotes: Note[] = [];
const initialTasks: Task[] = [];
const initialExpenses: Expense[] = [];
const initialHabits: Habit[] = [];
const initialReminders: Reminder[] = [];
const initialVault: VaultDocument[] = [];
const initialLists: ShoppingList[] = [];
const initialSavings: SavingsGoal[] = [];
const initialKhataAccounts: KhataAccount[] = [];
const initialKhataEntries: KhataEntry[] = [];

const LEGACY_DUMMY_CLEANED_FLAG = 'dainik_dummy_cleaned_v1';
const LEGACY_DUMMY_IDS: Record<string, Set<string>> = {
  [STORAGE_KEYS.NOTES]: new Set(['n1', 'n2']),
  [STORAGE_KEYS.TASKS]: new Set(['t1', 't2', 't3']),
  [STORAGE_KEYS.EXPENSES]: new Set(['e1', 'e2', 'e3']),
  [STORAGE_KEYS.HABITS]: new Set(['h1', 'h2']),
  [STORAGE_KEYS.REMINDERS]: new Set(['r1']),
  [STORAGE_KEYS.VAULT]: new Set(['v1', 'v2']),
  [STORAGE_KEYS.LISTS]: new Set(['l1']),
  [STORAGE_KEYS.SAVINGS]: new Set(['s1', 's2']),
  [STORAGE_KEYS.KHATA_ACCOUNTS]: new Set(['k_milk_1', 'k_dukan_1', 'k_rent_1']),
  [STORAGE_KEYS.KHATA_ENTRIES]: new Set(['ke_1', 'ke_2', 'ke_3', 'ke_4', 'ke_5']),
};

const cleanupLegacyDummySeedData = () => {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
  try {
    if (localStorage.getItem(LEGACY_DUMMY_CLEANED_FLAG) === '1') return;
    Object.entries(LEGACY_DUMMY_IDS).forEach(([storageKey, dummyIds]) => {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const filtered = parsed.filter((item) => !item || !dummyIds.has(String(item.id)));
        if (filtered.length !== parsed.length) {
          localStorage.setItem(storageKey, JSON.stringify(filtered));
        }
      }
    });
    localStorage.setItem(LEGACY_DUMMY_CLEANED_FLAG, '1');
  } catch (e) {
    console.error('Error cleaning legacy dummy data:', e);
  }
};

cleanupLegacyDummySeedData();

const initialSettings: AppSettings = {
  theme: 'system',
  accentColor: 'indigo',
  language: 'hi',
  appLockPin: '',
  biometricEnabled: false,
  biometricCredentialId: '',
  enableNotifications: true,
  widgetsOrder: ['tasks', 'expenses', 'notes', 'summary', 'productivity'],
  adMob: DEFAULT_ADMOB_CONFIG,
  adMobPersonalized: true,
};

export const loadData = <T>(key: string, initial: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : initial;
  } catch (e) {
    console.error('Error loading data for key:', key, e);
    return initial;
  }
};

export const saveData = <T>(key: string, data: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error('Error saving data for key:', key, e);
  }
};

export const db = {
  getNotes: (): Note[] => loadData(STORAGE_KEYS.NOTES, initialNotes),
  saveNotes: (notes: Note[]) => saveData(STORAGE_KEYS.NOTES, notes),

  getTasks: (): Task[] => loadData(STORAGE_KEYS.TASKS, initialTasks),
  saveTasks: (tasks: Task[]) => saveData(STORAGE_KEYS.TASKS, tasks),

  getExpenses: (): Expense[] => loadData(STORAGE_KEYS.EXPENSES, initialExpenses),
  saveExpenses: (expenses: Expense[]) => saveData(STORAGE_KEYS.EXPENSES, expenses),

  getHabits: (): Habit[] => loadData(STORAGE_KEYS.HABITS, initialHabits),
  saveHabits: (habits: Habit[]) => saveData(STORAGE_KEYS.HABITS, habits),

  getReminders: (): Reminder[] => loadData(STORAGE_KEYS.REMINDERS, initialReminders),
  saveReminders: (reminders: Reminder[]) => saveData(STORAGE_KEYS.REMINDERS, reminders),

  getVault: (): VaultDocument[] => loadData(STORAGE_KEYS.VAULT, initialVault),
  saveVault: (vault: VaultDocument[]) => saveData(STORAGE_KEYS.VAULT, vault),

  getLists: (): ShoppingList[] => loadData(STORAGE_KEYS.LISTS, initialLists),
  saveLists: (lists: ShoppingList[]) => saveData(STORAGE_KEYS.LISTS, lists),

  getSettings: (): AppSettings => {
    const saved = loadData<Partial<AppSettings>>(STORAGE_KEYS.SETTINGS, initialSettings);
    return {
      ...initialSettings,
      ...saved,
      adMob: {
        ...DEFAULT_ADMOB_CONFIG,
        ...(saved.adMob || {}),
        placements: {
          ...DEFAULT_ADMOB_CONFIG.placements,
          ...(saved.adMob?.placements || {}),
        },
      },
    };
  },
  saveSettings: (settings: AppSettings) => saveData(STORAGE_KEYS.SETTINGS, settings),

  getSavingsGoals: (): SavingsGoal[] => loadData(STORAGE_KEYS.SAVINGS, initialSavings),
  saveSavingsGoals: (savings: SavingsGoal[]) => saveData(STORAGE_KEYS.SAVINGS, savings),

  getKhataAccounts: (): KhataAccount[] => loadData(STORAGE_KEYS.KHATA_ACCOUNTS, initialKhataAccounts),
  saveKhataAccounts: (accounts: KhataAccount[]) => saveData(STORAGE_KEYS.KHATA_ACCOUNTS, accounts),

  getKhataEntries: (): KhataEntry[] => loadData(STORAGE_KEYS.KHATA_ENTRIES, initialKhataEntries),
  saveKhataEntries: (entries: KhataEntry[]) => saveData(STORAGE_KEYS.KHATA_ENTRIES, entries),

  exportAllData: (): string => {
    const backup = {
      notes: db.getNotes(),
      tasks: db.getTasks(),
      expenses: db.getExpenses(),
      habits: db.getHabits(),
      reminders: db.getReminders(),
      vault: db.getVault(),
      lists: db.getLists(),
      settings: db.getSettings(),
      savings: db.getSavingsGoals(),
      khataAccounts: db.getKhataAccounts(),
      khataEntries: db.getKhataEntries(),
      version: '1.0',
      exportedAt: new Date().toISOString()
    };
    return JSON.stringify(backup, null, 2);
  },

  importAllData: (jsonString: string): boolean => {
    try {
      const data = JSON.parse(jsonString);
      if (data.notes) db.saveNotes(data.notes);
      if (data.tasks) db.saveTasks(data.tasks);
      if (data.expenses) db.saveExpenses(data.expenses);
      if (data.habits) db.saveHabits(data.habits);
      if (data.reminders) db.saveReminders(data.reminders);
      if (data.vault) db.saveVault(data.vault);
      if (data.lists) db.saveLists(data.lists);
      if (data.settings) db.saveSettings(data.settings);
      if (data.savings) db.saveSavingsGoals(data.savings);
      if (data.khataAccounts) db.saveKhataAccounts(data.khataAccounts);
      if (data.khataEntries) db.saveKhataEntries(data.khataEntries);
      return true;
    } catch (e) {
      console.error('Invalid backup JSON', e);
      return false;
    }
  },

  clearAllData: () => {
    Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
  }
};
