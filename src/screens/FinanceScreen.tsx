import React, { useState, useEffect } from 'react';
import {
  Wallet,
  Plus,
  Trash2,
  ArrowUpRight,
  ArrowDownLeft,
  Shield,
  Download,
  Target,
  PlusCircle,
  BookOpen,
  TrendingUp,
} from 'lucide-react';
import { db } from '../storage/db';
import { Card, Button, Dialog, EmptyState } from '../components/UI';
import { KhataBookModule } from '../components/KhataBookModule';
import { MonthlyFinancialReport } from '../components/MonthlyFinancialReport';
import { getLocalDateStr } from '../utils/recurring';
import { Expense, VaultDocument, SavingsGoal, FinanceSubTab } from '../types';

interface FinanceScreenProps {
  initialSubTab?: FinanceSubTab;
  refreshKey?: number;
}

const CATEGORY_META: Record<string, { label: string; color: string }> = {
  Food: { label: 'खाना', color: '#10B981' },
  Travel: { label: 'यात्रा', color: '#F59E0B' },
  Shopping: { label: 'खरीदारी', color: '#EF4444' },
  Bills: { label: 'बिल', color: '#3B82F6' },
  Education: { label: 'शिक्षा', color: '#8B5CF6' },
  Health: { label: 'स्वास्थ्य', color: '#EC4899' },
  Business: { label: 'व्यापार', color: '#6366F1' },
  Entertainment: { label: 'मनोरंजन', color: '#14B8A6' },
  Other: { label: 'अन्य', color: '#64748B' },
};

export const FinanceScreen: React.FC<FinanceScreenProps> = ({
  initialSubTab = 'expenses',
  refreshKey = 0,
}) => {
  const [subTab, setSubTab] = useState<FinanceSubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Expense States
  const [expenses, setExpenses] = useState<Expense[]>(db.getExpenses());
  const [periodFilter, setPeriodFilter] = useState<'thisMonth' | 'lastMonth' | 'all'>('thisMonth');
  const [isExpenseDialogOpen, setIsExpenseDialogOpen] = useState(false);
  const [expType, setExpType] = useState<'income' | 'expense'>('expense');
  const [expAmount, setExpAmount] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [expCategory, setExpCategory] = useState<Expense['category']>('Food');
  const [expMode, setExpMode] = useState<Expense['paymentMode']>('UPI');

  // Vault States
  const [vault, setVault] = useState<VaultDocument[]>(db.getVault());
  const [isVaultDialogOpen, setIsVaultDialogOpen] = useState(false);
  const [vaultTitle, setVaultTitle] = useState('');
  const [vaultCategory, setVaultCategory] = useState<VaultDocument['category']>('Identity');
  const [vaultExpiry, setVaultExpiry] = useState('');
  const [vaultNotes, setVaultNotes] = useState('');

  // Savings Goals States
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(db.getSavingsGoals());
  const [isSavingsDialogOpen, setIsSavingsDialogOpen] = useState(false);
  const [savingsTitle, setSavingsTitle] = useState('');
  const [savingsTarget, setSavingsTarget] = useState('');
  const [savingsCurrent, setSavingsCurrent] = useState('');
  const [savingsDeadline, setSavingsDeadline] = useState('');
  const [savingsCategory, setSavingsCategory] = useState('Shopping');

  // Deposit dialog state
  const [depositGoal, setDepositGoal] = useState<SavingsGoal | null>(null);
  const [depositAmount, setDepositAmount] = useState('');

  useEffect(() => {
    if (refreshKey === 0) return;
    setExpenses(db.getExpenses());
    setVault(db.getVault());
    setSavingsGoals(db.getSavingsGoals());
  }, [refreshKey]);

  const now = new Date();
  const thisMonthKey = getLocalDateStr(now).slice(0, 7);
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = getLocalDateStr(prevMonthDate).slice(0, 7);

  const filteredExpenses = expenses.filter((e) => {
    if (periodFilter === 'thisMonth') return e.date.startsWith(thisMonthKey);
    if (periodFilter === 'lastMonth') return e.date.startsWith(lastMonthKey);
    return true;
  });

  const totalIncome = filteredExpenses
    .filter((e) => e.type === 'income')
    .reduce((acc, curr) => acc + curr.amount, 0);
  const totalExpense = filteredExpenses
    .filter((e) => e.type === 'expense')
    .reduce((acc, curr) => acc + curr.amount, 0);
  const balance = totalIncome - totalExpense;

  // Compute Category Breakdown for SVG Donut Chart
  const expenseOnly = filteredExpenses.filter((e) => e.type === 'expense');
  const categoryTotalsMap: Record<string, number> = {};
  expenseOnly.forEach((e) => {
    categoryTotalsMap[e.category] = (categoryTotalsMap[e.category] || 0) + e.amount;
  });
  const breakdownItems = Object.entries(categoryTotalsMap)
    .map(([cat, amount]) => ({
      category: cat,
      label: CATEGORY_META[cat]?.label || cat,
      color: CATEGORY_META[cat]?.color || '#6366F1',
      amount,
      percent: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const handleSaveExpense = () => {
    const parsedAmt = parseFloat(expAmount);
    if (!Number.isFinite(parsedAmt) || parsedAmt <= 0 || !expDesc.trim()) return;
    const newE: Expense = {
      id: 'e_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
      type: expType,
      amount: parsedAmt,
      date: getLocalDateStr(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      description: expDesc.trim(),
      category: expCategory,
      paymentMode: expMode,
    };
    const updated = [newE, ...expenses];
    setExpenses(updated);
    db.saveExpenses(updated);
    setExpAmount('');
    setExpDesc('');
    setIsExpenseDialogOpen(false);
  };

  const handleDeleteExpense = (id: string) => {
    const updated = expenses.filter((e) => e.id !== id);
    setExpenses(updated);
    db.saveExpenses(updated);
  };

  const handleExportCsv = () => {
    const header = 'Date,Time,Type,Category,PaymentMode,Amount,Description\n';
    const rows = filteredExpenses
      .map(
        (e) =>
          `${e.date},${e.time},${e.type},${e.category},${e.paymentMode},${e.amount},"${e.description.replace(
            /"/g,
            '""'
          )}"`
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dainik-finance-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSaveVault = () => {
    if (!vaultTitle.trim()) return;
    const newV: VaultDocument = {
      id: 'v_' + Date.now(),
      title: vaultTitle,
      category: vaultCategory,
      expiryDate: vaultExpiry,
      notes: vaultNotes,
      isFavorite: false,
      createdAt: Date.now(),
    };
    const updated = [newV, ...vault];
    setVault(updated);
    db.saveVault(updated);
    setVaultTitle('');
    setVaultNotes('');
    setIsVaultDialogOpen(false);
  };

  const handleDeleteVault = (id: string) => {
    const updated = vault.filter((v) => v.id !== id);
    setVault(updated);
    db.saveVault(updated);
  };

  const handleSaveSavings = () => {
    const targetAmt = parseFloat(savingsTarget);
    const currentAmt = parseFloat(savingsCurrent) || 0;
    if (!savingsTitle.trim() || !Number.isFinite(targetAmt) || targetAmt <= 0) return;
    const newS: SavingsGoal = {
      id: 's_' + Date.now(),
      title: savingsTitle.trim(),
      targetAmount: targetAmt,
      currentAmount: Math.max(0, currentAmt),
      deadline: savingsDeadline || getLocalDateStr(),
      category: savingsCategory,
      createdAt: Date.now(),
    };
    const updated = [newS, ...savingsGoals];
    setSavingsGoals(updated);
    db.saveSavingsGoals(updated);
    setSavingsTitle('');
    setSavingsTarget('');
    setSavingsCurrent('');
    setIsSavingsDialogOpen(false);
  };

  const handleDeleteSavings = (id: string) => {
    const updated = savingsGoals.filter((s) => s.id !== id);
    setSavingsGoals(updated);
    db.saveSavingsGoals(updated);
  };

  const handleDepositSubmit = () => {
    if (!depositGoal || !depositAmount) return;
    const addAmt = parseFloat(depositAmount);
    if (!Number.isFinite(addAmt) || addAmt <= 0) return;
    const updated = savingsGoals.map((s) =>
      s.id === depositGoal.id ? { ...s, currentAmount: s.currentAmount + addAmt } : s
    );
    setSavingsGoals(updated);
    db.saveSavingsGoals(updated);
    setDepositGoal(null);
    setDepositAmount('');
  };

  // Donut Chart geometry
  const donutRadius = 46;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let cumulativePercent = 0;

  return (
    <div className="space-y-5 pb-24 md:pb-8 animate-fade-in">
      {/* Sub-tab Navigation */}
      <div className="flex gap-2 py-1 overflow-x-auto scrollbar-none">
        {[
          { id: 'expenses' as FinanceSubTab, label: 'खर्च हिसाब', icon: <Wallet size={16} /> },
          {
            id: 'khata' as FinanceSubTab,
            label: 'खाता बुक (दूध/उधार/किराया)',
            icon: <BookOpen size={16} />,
          },
          { id: 'savings' as FinanceSubTab, label: 'बचत लक्ष्य', icon: <Target size={16} /> },
          { id: 'vault' as FinanceSubTab, label: 'दस्तावेज़ वॉल्ट', icon: <Shield size={16} /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all ${
              subTab === tab.id
                ? 'bg-[#3B26CC] text-white shadow-sm'
                : 'bg-white dark:bg-[#141928] border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* --- KHATA BOOK MODULE --- */}
      {subTab === 'khata' && <KhataBookModule refreshKey={refreshKey} />}

      {/* --- EXPENSE MANAGER --- */}
      {subTab === 'expenses' && (
        <div className="space-y-5">
          {/* Period Filter Tabs */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-5 border-b border-slate-200 dark:border-slate-800 flex-1">
              {[
                { id: 'thisMonth', label: 'इस माह' },
                { id: 'lastMonth', label: 'पिछला माह' },
                { id: 'all', label: 'सभी' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriodFilter(p.id as 'thisMonth' | 'lastMonth' | 'all')}
                  className={`pb-2.5 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${
                    periodFilter === p.id
                      ? 'border-[#3B26CC] text-[#3B26CC] dark:text-indigo-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <Button size="sm" variant="outline" icon={<Download size={14} />} onClick={handleExportCsv}>
              CSV
            </Button>
          </div>

          {/* 3 Tinted Material 3 Summary Tiles */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <div className="rounded-3xl p-3.5 sm:p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/50 text-center">
              <div className="w-8 h-8 mx-auto rounded-full bg-emerald-500 text-white flex items-center justify-center mb-1.5">
                <ArrowDownLeft size={16} />
              </div>
              <span className="block text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                आय
              </span>
              <span className="block text-base sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                ₹{totalIncome.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="rounded-3xl p-3.5 sm:p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/50 text-center">
              <div className="w-8 h-8 mx-auto rounded-full bg-rose-500 text-white flex items-center justify-center mb-1.5">
                <ArrowUpRight size={16} />
              </div>
              <span className="block text-xs font-semibold text-rose-700 dark:text-rose-300">
                खर्च
              </span>
              <span className="block text-base sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                ₹{totalExpense.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="rounded-3xl p-3.5 sm:p-4 bg-sky-50 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/50 text-center">
              <div className="w-8 h-8 mx-auto rounded-full bg-sky-500 text-white flex items-center justify-center mb-1.5">
                <TrendingUp size={16} />
              </div>
              <span className="block text-xs font-semibold text-sky-700 dark:text-sky-300">
                बचत
              </span>
              <span className="block text-base sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                ₹{balance.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Monthly Financial Report with Bar Chart Visualization */}
          <MonthlyFinancialReport expenses={expenses} />

          {/* Category Donut Chart Card */}
          <Card className="p-5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
              श्रेणी अनुसार खर्च (Category Breakdown)
            </h3>
            {breakdownItems.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                इस अवधि में कोई खर्च दर्ज नहीं है।
              </p>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                  <svg viewBox="0 0 120 120" className="w-32 h-32 -rotate-90">
                    {breakdownItems.map((item) => {
                      const ratio = totalExpense > 0 ? item.amount / totalExpense : 0;
                      const dashLength = ratio * donutCircumference;
                      const dashOffset = -(cumulativePercent * donutCircumference);
                      cumulativePercent += ratio;
                      return (
                        <circle
                          key={item.category}
                          cx="60"
                          cy="60"
                          r={donutRadius}
                          fill="transparent"
                          stroke={item.color}
                          strokeWidth="16"
                          strokeDasharray={`${dashLength} ${donutCircumference}`}
                          strokeDashoffset={dashOffset}
                        />
                      );
                    })}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-[10px] text-slate-400 font-medium">कुल खर्च</span>
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white tabular-nums">
                      ₹{totalExpense.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="flex-1 w-full space-y-2">
                  {breakdownItems.map((item) => (
                    <div
                      key={item.category}
                      className="flex items-center justify-between text-xs sm:text-sm"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {item.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="text-slate-500 text-xs">
                          ₹{item.amount.toLocaleString('en-IN')}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-white w-9 text-right">
                          {item.percent}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Recent Transactions Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">हाल का लेन-देन</h3>
            <Button size="sm" icon={<Plus size={16} />} onClick={() => setIsExpenseDialogOpen(true)}>
              नया लेन-देन
            </Button>
          </div>

          {filteredExpenses.length === 0 ? (
            <EmptyState
              title="कोई लेन-देन नहीं"
              description="अपनी आय और खर्चों को ट्रैक करना शुरू करें।"
              icon={<Wallet size={28} />}
              action={
                <Button size="sm" onClick={() => setIsExpenseDialogOpen(true)}>
                  लेन-देन जोड़ें
                </Button>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {filteredExpenses.map((exp) => (
                <Card key={exp.id} className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                        exp.type === 'income'
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-950/60'
                      }`}
                    >
                      {exp.type === 'income' ? (
                        <ArrowDownLeft size={19} />
                      ) : (
                        <ArrowUpRight size={19} />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {exp.description}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums truncate">
                        {CATEGORY_META[exp.category]?.label || exp.category} · {exp.paymentMode} ·{' '}
                        {exp.date}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-sm sm:text-base font-extrabold tabular-nums ${
                        exp.type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {exp.type === 'income' ? '+' : '-'}₹{exp.amount.toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteExpense(exp.id)}
                      aria-label="Delete Transaction"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-rose-500 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- SAVINGS GOALS MODULE --- */}
      {subTab === 'savings' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">बचत लक्ष्य</h3>
              <p className="text-xs text-slate-500">
                अपने लक्ष्यों की खरीदारी और फंड के लिए बचत ट्रैक करें
              </p>
            </div>
            <Button size="sm" icon={<Plus size={16} />} onClick={() => setIsSavingsDialogOpen(true)}>
              नया लक्ष्य
            </Button>
          </div>

          {savingsGoals.length === 0 ? (
            <EmptyState
              title="कोई बचत लक्ष्य नहीं"
              description="नया लक्ष्य बनाएं और अपनी प्रगति ट्रैक करें।"
              icon={<Target size={28} />}
              action={
                <Button size="sm" onClick={() => setIsSavingsDialogOpen(true)}>
                  लक्ष्य जोड़ें
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {savingsGoals.map((goal) => {
                const percent =
                  goal.targetAmount > 0
                    ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
                    : 0;
                const radius = 38;
                const circumference = 2 * Math.PI * radius;
                const strokeDashoffset = circumference - (percent / 100) * circumference;

                return (
                  <Card key={goal.id} className="flex flex-col justify-between space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#3B26CC] dark:text-indigo-400">
                        {goal.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteSavings(goal.id)}
                        className="p-1.5 text-rose-500 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                        <svg className="w-24 h-24 transform -rotate-90">
                          <circle
                            cx="48"
                            cy="48"
                            r={radius}
                            stroke="currentColor"
                            strokeWidth="8"
                            className="text-slate-100 dark:text-slate-800 fill-transparent"
                          />
                          <circle
                            cx="48"
                            cy="48"
                            r={radius}
                            stroke="currentColor"
                            strokeWidth="8"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            strokeLinecap="round"
                            className="text-[#3B26CC] dark:text-indigo-400 fill-transparent transition-all duration-500"
                          />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <span className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                            {percent}%
                          </span>
                        </div>
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="text-base font-bold text-slate-900 dark:text-white truncate">
                          {goal.title}
                        </h4>
                        <div className="mt-2 space-y-1 text-xs tabular-nums">
                          <div className="flex justify-between">
                            <span className="text-slate-500">बचत:</span>
                            <span className="font-bold text-emerald-600">
                              ₹{goal.currentAmount.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">लक्ष्य:</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              ₹{goal.targetAmount.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="flex justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                            <span className="text-slate-400">समय सीमा:</span>
                            <span className="text-slate-600 dark:text-slate-300 font-medium">
                              {goal.deadline}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                      <Button
                        size="sm"
                        variant="secondary"
                        icon={<PlusCircle size={14} />}
                        onClick={() => setDepositGoal(goal)}
                      >
                        रुपये जमा करें
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --- VAULT MODULE --- */}
      {subTab === 'vault' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield size={20} className="text-[#3B26CC]" />
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                दस्तावेज़ वॉल्ट
              </h3>
            </div>
            <Button size="sm" icon={<Plus size={16} />} onClick={() => setIsVaultDialogOpen(true)}>
              दस्तावेज़ जोड़ें
            </Button>
          </div>

          {vault.length === 0 ? (
            <EmptyState
              title="कोई दस्तावेज़ वॉल्ट में नहीं है"
              description="आधार, पैन, बीमा पॉलिसी या अन्य महत्वपूर्ण विवरण यहाँ सुरक्षित रखें।"
              icon={<Shield size={28} />}
              action={
                <Button size="sm" onClick={() => setIsVaultDialogOpen(true)}>
                  दस्तावेज़ जोड़ें
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {vault.map((doc) => (
                <Card key={doc.id} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-[#3B26CC] dark:text-indigo-400">
                        {doc.category}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteVault(doc.id)}
                        className="p-1.5 text-rose-500 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                      {doc.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{doc.notes}</p>
                  </div>
                  {doc.expiryDate && (
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400 tabular-nums">
                      वैधता समाप्ति: {doc.expiryDate}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Expense Dialog */}
      <Dialog
        isOpen={isExpenseDialogOpen}
        onClose={() => setIsExpenseDialogOpen(false)}
        title="नया लेन-देन दर्ज करें"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setExpType('expense')}
              className={`py-2.5 rounded-2xl text-xs font-bold transition-all ${
                expType === 'expense'
                  ? 'bg-rose-600 text-white'
                  : 'bg-[#F4F5FA] dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              खर्च (Expense)
            </button>
            <button
              type="button"
              onClick={() => setExpType('income')}
              className={`py-2.5 rounded-2xl text-xs font-bold transition-all ${
                expType === 'income'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-[#F4F5FA] dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              आय (Income)
            </button>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              राशि (₹)
            </label>
            <input
              type="number"
              placeholder="0.00"
              value={expAmount}
              onChange={(e) => setExpAmount(e.target.value)}
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              विवरण
            </label>
            <input
              type="text"
              placeholder="उदा. सुपरमार्केट किराने का सामान..."
              value={expDesc}
              onChange={(e) => setExpDesc(e.target.value)}
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                श्रेणी
              </label>
              <select
                value={expCategory}
                onChange={(e) => setExpCategory(e.target.value as Expense['category'])}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              >
                <option value="Food">Food (भोजन)</option>
                <option value="Travel">Travel (यात्रा)</option>
                <option value="Shopping">Shopping (खरीदारी)</option>
                <option value="Bills">Bills (बिल)</option>
                <option value="Education">Education (शिक्षा)</option>
                <option value="Health">Health (स्वास्थ्य)</option>
                <option value="Business">Business (व्यापार)</option>
                <option value="Entertainment">Entertainment</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                भुगतान माध्यम
              </label>
              <select
                value={expMode}
                onChange={(e) => setExpMode(e.target.value as Expense['paymentMode'])}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              >
                <option value="UPI">UPI</option>
                <option value="Cash">Cash (नकद)</option>
                <option value="Credit Card">Credit Card</option>
                <option value="Debit Card">Debit Card</option>
                <option value="Net Banking">Net Banking</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsExpenseDialogOpen(false)}>
              रद्द करें
            </Button>
            <Button onClick={handleSaveExpense}>सहेजें</Button>
          </div>
        </div>
      </Dialog>

      {/* Savings Goal Dialog */}
      <Dialog
        isOpen={isSavingsDialogOpen}
        onClose={() => setIsSavingsDialogOpen(false)}
        title="नया बचत लक्ष्य बनाएं"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              लक्ष्य शीर्षक
            </label>
            <input
              type="text"
              placeholder="उदा. नई बाइक / लैपटॉप..."
              value={savingsTitle}
              onChange={(e) => setSavingsTitle(e.target.value)}
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                लक्ष्य राशि (₹)
              </label>
              <input
                type="number"
                placeholder="50000"
                value={savingsTarget}
                onChange={(e) => setSavingsTarget(e.target.value)}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                प्रारंभिक बचत (₹)
              </label>
              <input
                type="number"
                placeholder="5000"
                value={savingsCurrent}
                onChange={(e) => setSavingsCurrent(e.target.value)}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                श्रेणी
              </label>
              <select
                value={savingsCategory}
                onChange={(e) => setSavingsCategory(e.target.value)}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              >
                <option value="Shopping">Shopping (खरीदारी)</option>
                <option value="Savings">Savings (फंड)</option>
                <option value="Travel">Travel (यात्रा)</option>
                <option value="Education">Education</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                समय सीमा
              </label>
              <input
                type="date"
                value={savingsDeadline}
                onChange={(e) => setSavingsDeadline(e.target.value)}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsSavingsDialogOpen(false)}>
              रद्द करें
            </Button>
            <Button onClick={handleSaveSavings}>लक्ष्य सहेजें</Button>
          </div>
        </div>
      </Dialog>

      {/* Deposit Funds Dialog */}
      <Dialog
        isOpen={depositGoal !== null}
        onClose={() => setDepositGoal(null)}
        title={`रुपये जमा करें - ${depositGoal?.title}`}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              जमा राशि (₹)
            </label>
            <input
              type="number"
              placeholder="1000"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setDepositGoal(null)}>
              रद्द करें
            </Button>
            <Button onClick={handleDepositSubmit}>जमा करें</Button>
          </div>
        </div>
      </Dialog>

      {/* Vault Dialog */}
      <Dialog
        isOpen={isVaultDialogOpen}
        onClose={() => setIsVaultDialogOpen(false)}
        title="दस्तावेज़ सुरक्षित जोड़ें"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              दस्तावेज़ नाम
            </label>
            <input
              type="text"
              placeholder="उदा. आधार कार्ड / पैन कार्ड..."
              value={vaultTitle}
              onChange={(e) => setVaultTitle(e.target.value)}
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                श्रेणी
              </label>
              <select
                value={vaultCategory}
                onChange={(e) => setVaultCategory(e.target.value as VaultDocument['category'])}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              >
                <option value="Identity">Identity (पहचान पत्र)</option>
                <option value="Certificate">Certificate (प्रमाण पत्र)</option>
                <option value="Education">Education (शिक्षा)</option>
                <option value="Vehicle">Vehicle (वाहन)</option>
                <option value="Insurance">Insurance (बीमा)</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                वैधता समाप्ति तिथि
              </label>
              <input
                type="date"
                value={vaultExpiry}
                onChange={(e) => setVaultExpiry(e.target.value)}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              नोट्स / विवरण
            </label>
            <textarea
              rows={3}
              placeholder="संख्या या अन्य विवरण..."
              value={vaultNotes}
              onChange={(e) => setVaultNotes(e.target.value)}
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC] resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsVaultDialogOpen(false)}>
              रद्द करें
            </Button>
            <Button onClick={handleSaveVault}>सुरक्षित सहेजें</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};
