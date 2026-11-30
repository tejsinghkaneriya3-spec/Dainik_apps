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

// Initial Seed Data
const initialNotes: Note[] = [
  {
    id: 'n1',
    title: 'व्यापार बैठक के मुख्य बिंदु (Business Meeting Notes)',
    content: '1. नई तिमाही के लक्ष्य और बजट निर्धारण\n2. डिजिटल मार्केटिंग और सोशल मीडिया कैंपेन\n3. सप्लायर के साथ भुगतान पर चर्चा',
    category: 'Work',
    tags: ['Meeting', 'Quarterly'],
    color: '#EEF2FF',
    isPinned: true,
    isFavorite: true,
    isArchived: false,
    isTrashed: false,
    isLocked: false,
    createdAt: Date.now() - 86400000 * 2,
    updatedAt: Date.now() - 86400000 * 2,
  },
  {
    id: 'n2',
    title: 'किराना और घरेलू सामान सूची (Grocery & Household)',
    content: '- बासमती चावल 5 किलो\n- सरसों का तेल 2 लीटर\n- ताजे फल और सब्जियां\n- मसाले (हल्दी, धनिया, गरम मसाला)',
    category: 'Personal',
    tags: ['Shopping', 'Home'],
    color: '#F0FDF4',
    isPinned: true,
    isFavorite: true,
    isArchived: false,
    isTrashed: false,
    isLocked: false,
    createdAt: Date.now() - 86400000,
    updatedAt: Date.now() - 86400000,
  }
];

const initialTasks: Task[] = [
  {
    id: 't1',
    title: 'बिजली बिल और पानी का बिल भुगतान करना',
    description: 'Electricity and Water bill online payment via UPI',
    dueDate: new Date().toISOString().split('T')[0],
    dueTime: '18:00',
    priority: 'high',
    category: 'Personal',
    recurrence: 'monthly',
    completed: false,
    checklist: [
      { id: 'c1', text: 'Check BSES bill amount', completed: true },
      { id: 'c2', text: 'Pay via Google Pay / Paytm', completed: false }
    ],
    createdAt: Date.now()
  },
  {
    id: 't2',
    title: 'क्लाइंट प्रेजेंटेशन तैयार करना',
    description: 'Prepare slide deck for quarterly review',
    dueDate: new Date().toISOString().split('T')[0],
    dueTime: '14:30',
    priority: 'medium',
    category: 'Work',
    recurrence: 'none',
    completed: false,
    checklist: [],
    createdAt: Date.now()
  },
  {
    id: 't3',
    title: '30 मिनट योग और व्यायाम',
    description: 'Morning workout routine',
    dueDate: new Date().toISOString().split('T')[0],
    dueTime: '06:30',
    priority: 'low',
    category: 'Personal',
    recurrence: 'daily',
    completed: true,
    checklist: [],
    createdAt: Date.now()
  }
];

const initialExpenses: Expense[] = [
  {
    id: 'e1',
    type: 'income',
    amount: 75000,
    date: new Date().toISOString().split('T')[0],
    time: '10:00',
    description: 'मासिक वेतन (Monthly Salary)',
    category: 'Business',
    paymentMode: 'Net Banking'
  },
  {
    id: 'e2',
    type: 'expense',
    amount: 1450,
    date: new Date().toISOString().split('T')[0],
    time: '12:30',
    description: 'सुपरमार्केट किराने का सामान',
    category: 'Food',
    paymentMode: 'UPI'
  },
  {
    id: 'e3',
    type: 'expense',
    amount: 450,
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    time: '19:15',
    description: 'ऑटो और पेट्रोल खर्च',
    category: 'Travel',
    paymentMode: 'Cash'
  }
];

const initialHabits: Habit[] = [
  {
    id: 'h1',
    name: 'रोज़ 8 गिलास पानी पीना (Drink Water)',
    category: 'Health',
    frequency: 'daily',
    streak: 5,
    completedDates: [new Date().toISOString().split('T')[0]],
    createdAt: Date.now()
  },
  {
    id: 'h2',
    name: '30 मिनट किताब पढ़ना (Reading)',
    category: 'Study',
    frequency: 'daily',
    streak: 3,
    completedDates: [],
    createdAt: Date.now()
  }
];

const initialReminders: Reminder[] = [
  {
    id: 'r1',
    title: 'दवाइयां लेना (Take Medicines)',
    date: new Date().toISOString().split('T')[0],
    time: '21:00',
    recurrence: 'daily',
    category: 'Health',
    completed: false
  }
];

const initialVault: VaultDocument[] = [
  {
    id: 'v1',
    title: 'आधार कार्ड (Aadhaar Card)',
    category: 'Identity',
    expiryDate: '2032-01-01',
    notes: 'Government of India digital ID card',
    isFavorite: true,
    createdAt: Date.now()
  },
  {
    id: 'v2',
    title: 'वाहन बीमा पॉलिसी (Car Insurance)',
    category: 'Vehicle',
    expiryDate: '2027-11-15',
    notes: 'Comprehensive insurance policy valid till Nov 2027',
    isFavorite: true,
    createdAt: Date.now()
  }
];

const initialLists: ShoppingList[] = [
  {
    id: 'l1',
    name: 'साप्ताहिक बाजार सूची (Weekly Market)',
    items: [
      { id: 'li1', text: 'टमाटर', quantity: '2 kg', purchased: true },
      { id: 'li2', text: 'आलू', quantity: '5 kg', purchased: false },
      { id: 'li3', text: 'प्याज', quantity: '3 kg', purchased: false },
      { id: 'li4', text: 'धनिया पत्ती', quantity: '1 बंडल', purchased: true }
    ],
    createdAt: Date.now()
  }
];

const initialSavings: SavingsGoal[] = [
  {
    id: 's1',
    title: 'नया स्मार्टफोन (New Smartphone)',
    targetAmount: 25000,
    currentAmount: 18500,
    deadline: '2026-12-31',
    category: 'Shopping',
    createdAt: Date.now()
  },
  {
    id: 's2',
    title: 'आपातकालीन फंड (Emergency Fund)',
    targetAmount: 100000,
    currentAmount: 45000,
    deadline: '2027-06-30',
    category: 'Savings',
    createdAt: Date.now()
  }
];

const initialKhataAccounts: KhataAccount[] = [
  {
    id: 'k_milk_1',
    name: 'रमेश दूध डेयरी (Doodh Hisab)',
    phone: '9876543210',
    category: 'milk',
    milkRatePerLiter: 66,
    defaultMilkLiters: 1.5,
    createdAt: Date.now() - 86400000 * 5,
  },
  {
    id: 'k_dukan_1',
    name: 'शर्मा किराना स्टोर (Dukan Udhar)',
    phone: '9811223344',
    category: 'dukan',
    createdAt: Date.now() - 86400000 * 4,
  },
  {
    id: 'k_rent_1',
    name: 'कमरा किराया - गुप्ता जी (Kiraya)',
    phone: '9988776655',
    category: 'rent',
    monthlyRentAmount: 6500,
    createdAt: Date.now() - 86400000 * 10,
  },
];

const initialKhataEntries: KhataEntry[] = [
  {
    id: 'ke_1',
    accountId: 'k_milk_1',
    type: 'debit',
    amount: 99,
    liters: 1.5,
    shift: 'morning',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    note: 'सुबह का ताज़ा दूध (1.5 लीटर @ ₹66)',
    createdAt: Date.now() - 86400000,
  },
  {
    id: 'ke_2',
    accountId: 'k_milk_1',
    type: 'debit',
    amount: 99,
    liters: 1.5,
    shift: 'morning',
    date: new Date().toISOString().split('T')[0],
    note: 'सुबह का ताज़ा दूध (1.5 लीटर @ ₹66)',
    createdAt: Date.now() - 3600000,
  },
  {
    id: 'ke_3',
    accountId: 'k_dukan_1',
    type: 'debit',
    amount: 420,
    date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
    note: 'आटा, दाल, चीनी और चाय पत्ती उधार',
    createdAt: Date.now() - 86400000 * 2,
  },
  {
    id: 'ke_4',
    accountId: 'k_dukan_1',
    type: 'credit',
    amount: 200,
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    note: 'UPI से आंशिक जमा किया',
    createdAt: Date.now() - 86400000,
  },
  {
    id: 'ke_5',
    accountId: 'k_rent_1',
    type: 'debit',
    amount: 6500,
    date: new Date().toISOString().slice(0, 7) + '-01',
    note: 'मासिक कमरा किराया',
    createdAt: Date.now() - 86400000 * 5,
  },
];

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
