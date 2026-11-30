import React, { useState } from 'react';
import { BarChart3, TrendingUp, ArrowUpRight, ArrowDownLeft, Calendar } from 'lucide-react';
import { Card, Button, Badge } from './UI';
import { Expense } from '../types';

interface MonthlyFinancialReportProps {
  expenses: Expense[];
}

export const MonthlyFinancialReport: React.FC<MonthlyFinancialReportProps> = ({ expenses }) => {
  // Generate last 6 months list (YYYY-MM)
  const now = new Date();
  const monthsList: { key: string; label: string; yearMonth: string }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth();
    const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('hi-IN', { month: 'short', year: 'numeric' });
    monthsList.push({ key: monthKey, label, yearMonth: monthKey });
  }

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(
    monthsList[monthsList.length - 1].key
  );

  // Compute stats for each month
  const monthlyData = monthsList.map((m) => {
    const mExpenses = expenses.filter((e) => e.date.startsWith(m.key));
    const income = mExpenses.filter((e) => e.type === 'income').reduce((s, e) => s + e.amount, 0);
    const expense = mExpenses.filter((e) => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
    const net = income - expense;
    return {
      ...m,
      income,
      expense,
      net,
    };
  });

  const selectedData =
    monthlyData.find((m) => m.key === selectedMonthKey) || monthlyData[monthlyData.length - 1];

  // Find max value across all months for bar scaling
  const maxVal = Math.max(
    ...monthlyData.map((m) => Math.max(m.income, m.expense, 100)),
    1000
  );

  return (
    <Card className="p-5 space-y-5 bg-gradient-to-br from-white to-slate-50/50 dark:from-slate-900 dark:to-slate-900/80 border border-slate-200/80 dark:border-slate-800 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-[#3B26CC] dark:text-indigo-400 flex items-center justify-center shrink-0">
            <BarChart3 size={20} />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              मासिक वित्तीय रिपोर्ट (Monthly Financial Report)
            </h3>
            <p className="text-xs text-slate-500">पिछले 6 महीनों की आय बनाम खर्च की तुलना</p>
          </div>
        </div>
        <Badge variant="amber">AI & Bar Chart Ready</Badge>
      </div>

      {/* Month selector pills */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-none">
        {monthlyData.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setSelectedMonthKey(m.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedMonthKey === m.key
                ? 'bg-[#3B26CC] text-white shadow-xs'
                : 'bg-[#F4F5FA] dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Selected Month Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/50 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 mb-1">
            <ArrowDownLeft size={13} /> कुल आय
          </div>
          <p className="text-sm sm:text-lg font-extrabold text-emerald-800 dark:text-emerald-200 tabular-nums">
            ₹{selectedData.income.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/50 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-rose-700 dark:text-rose-300 mb-1">
            <ArrowUpRight size={13} /> कुल खर्च
          </div>
          <p className="text-sm sm:text-lg font-extrabold text-rose-800 dark:text-rose-200 tabular-nums">
            ₹{selectedData.expense.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="p-3 rounded-2xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/50 text-center">
          <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-sky-700 dark:text-sky-300 mb-1">
            <TrendingUp size={13} /> शुद्ध बचत
          </div>
          <p
            className={`text-sm sm:text-lg font-extrabold tabular-nums ${
              selectedData.net >= 0 ? 'text-sky-800 dark:text-sky-200' : 'text-rose-600'
            }`}
          >
            ₹{selectedData.net.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Simple Bar Chart Visualization */}
      <div className="p-4 rounded-3xl bg-[#F4F5FA] dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500">
          <span>मासिक तुलना बार चार्ट</span>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" /> आय
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" /> खर्च
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-44 pt-6 pb-2 border-b border-slate-200 dark:border-slate-800">
          {monthlyData.map((m) => {
            const incomeHeight = Math.max(6, Math.round((m.income / maxVal) * 120));
            const expenseHeight = Math.max(6, Math.round((m.expense / maxVal) * 120));
            const isSelected = m.key === selectedMonthKey;

            return (
              <div
                key={m.key}
                onClick={() => setSelectedMonthKey(m.key)}
                className={`flex flex-col items-center h-full justify-end cursor-pointer group rounded-2xl p-1 transition-all ${
                  isSelected ? 'bg-indigo-50/70 dark:bg-indigo-950/40 ring-1 ring-indigo-300 dark:ring-indigo-700' : 'hover:bg-slate-200/40 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="w-full flex items-end justify-center gap-1 h-32">
                  {/* Income bar */}
                  <div
                    style={{ height: `${incomeHeight}px` }}
                    className="w-3 sm:w-4 bg-emerald-500 rounded-t-lg transition-all group-hover:bg-emerald-400 relative"
                    title={`आय: ₹${m.income.toLocaleString('en-IN')}`}
                  />
                  {/* Expense bar */}
                  <div
                    style={{ height: `${expenseHeight}px` }}
                    className="w-3 sm:w-4 bg-rose-500 rounded-t-lg transition-all group-hover:bg-rose-400 relative"
                    title={`खर्च: ₹${m.expense.toLocaleString('en-IN')}`}
                  />
                </div>
                <span className="text-[10px] sm:text-xs font-bold text-slate-600 dark:text-slate-400 mt-2 truncate max-w-full">
                  {m.label.split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-slate-500 text-center">
          चार्ट पर किसी भी महीने के कॉलम को क्लिक करके उसकी विस्तृत आय-खर्च रिपोर्ट देखें।
        </p>
      </div>
    </Card>
  );
};
