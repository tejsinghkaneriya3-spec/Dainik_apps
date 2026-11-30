export type TabType = 'home' | 'productivity' | 'tools' | 'finance' | 'profile' | 'privacy' | 'admin';

export type ProductivitySubTab = 'notes' | 'tasks' | 'habits' | 'reminders' | 'lists';
export type ToolsSubTab = 'calculator' | 'qr' | 'pdf' | 'ai' | 'dailyinfo' | 'password' | 'bmi' | 'horoscope';
export type FinanceSubTab = 'expenses' | 'khata' | 'savings' | 'vault';

export type KhataCategory = 'milk' | 'dukan' | 'rent' | 'other';

export interface KhataAccount {
  id: string;
  name: string;
  phone?: string;
  category: KhataCategory;
  milkRatePerLiter?: number;
  defaultMilkLiters?: number;
  monthlyRentAmount?: number;
  createdAt: number;
}

export interface KhataEntry {
  id: string;
  accountId: string;
  type: 'debit' | 'credit'; // debit = bill/udhar added, credit = paid/settled
  amount: number;
  liters?: number;
  shift?: 'morning' | 'evening';
  absent?: boolean;
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: number;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  category: string;
  createdAt: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  color: string;
  isPinned: boolean;
  isFavorite: boolean;
  isArchived: boolean;
  isTrashed: boolean;
  isLocked: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string;
  priority: 'low' | 'medium' | 'high';
  category: 'Personal' | 'Work' | 'Shopping' | 'Study' | 'Health' | 'Custom';
  recurrence: 'none' | 'daily' | 'weekly' | 'monthly';
  completed: boolean;
  completedDates?: string[]; // YYYY-MM-DD history for recurring tasks
  reminderEnabled?: boolean;
  checklist: { id: string; text: string; completed: boolean }[];
  createdAt: number;
}

export interface Expense {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  date: string;
  time: string;
  description: string;
  category: 'Food' | 'Travel' | 'Shopping' | 'Bills' | 'Education' | 'Health' | 'Business' | 'Entertainment' | 'Other';
  paymentMode: 'Cash' | 'UPI' | 'Credit Card' | 'Debit Card' | 'Net Banking' | 'Other';
}

export interface Habit {
  id: string;
  name: string;
  category: string;
  frequency: 'daily' | 'weekly';
  streak: number;
  completedDates: string[]; // ISO date strings YYYY-MM-DD
  createdAt: number;
}

export interface Reminder {
  id: string;
  title: string;
  date: string;
  time: string;
  recurrence: 'none' | 'daily' | 'weekly' | 'monthly';
  category: string;
  completed: boolean;
  completedDates?: string[];
  linkedTaskId?: string;
}

export interface VaultDocument {
  id: string;
  title: string;
  category: 'Identity' | 'Certificate' | 'Education' | 'Vehicle' | 'Insurance' | 'Receipt' | 'Other';
  expiryDate?: string;
  notes?: string;
  fileData?: string; // Base64 or URL
  fileName?: string;
  fileType?: string;
  isFavorite: boolean;
  createdAt: number;
}

export interface ShoppingList {
  id: string;
  name: string;
  items: { id: string; text: string; quantity: string; purchased: boolean }[];
  createdAt: number;
}

export interface AdMobSettings {
  enabled: boolean;
  testMode: boolean;
  showWebPreview: boolean;
  appId: string;
  homeBannerId: string;
  toolsBannerId: string;
  interstitialId: string;
  rewardedId: string;
  placements: {
    homeBottomBanner: boolean;
    toolsBanner: boolean;
    optionalRewarded: boolean;
  };
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  accentColor: string;
  language: 'hi' | 'en';
  appLockPin: string;
  biometricEnabled?: boolean;
  biometricCredentialId?: string;
  biometricEnrolledAt?: number;
  enableNotifications: boolean;
  widgetsOrder: string[];
  adMob: AdMobSettings;
  adMobPersonalized?: boolean;
}

