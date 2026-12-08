import React, { useEffect, useState } from 'react';
import {
  Plus,
  CheckSquare,
  IndianRupee,
  FileText,
  Calculator,
  QrCode,
  Sparkles,
  FileStack,
  ArrowRight,
  Calendar,
  BookOpen,
  Search,
  Sun,
  TrendingUp,
  Flame,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { db } from '../storage/db';
import { Card, AdBanner } from '../components/UI';
import { TabType } from '../types';
import {
  formatTime12h,
  getLocalDateStr,
  getRecurrenceLabel,
  isTaskDoneForDate,
  toggleTaskForDate,
} from '../utils/recurring';

interface HomeScreenProps {
  onNavigate: (tab: TabType, sub?: string) => void;
  onOpenQuickAdd: (type: 'note' | 'task' | 'expense' | 'reminder') => void;
  onOpenSearch: () => void;
  refreshKey?: number;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onNavigate,
  onOpenQuickAdd,
  onOpenSearch,
  refreshKey = 0,
}) => {
  const [tasks, setTasks] = useState(db.getTasks());
  const [habits, setHabits] = useState(db.getHabits());
  const [notesList, setNotesList] = useState(db.getNotes());
  const [expenses, setExpenses] = useState(db.getExpenses());

  const notes = notesList
    .filter((n) => !n.isArchived && !n.isTrashed)
    .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) || b.updatedAt - a.updatedAt);

  const [weatherInfo, setWeatherInfo] = useState<{ temp: string; condition: string } | null>(() => {
    try {
      const cached = localStorage.getItem('dainik_daily_info_cache');
      const parsed = cached ? JSON.parse(cached) : null;
      if (parsed?.weather?.temp) {
        return {
          temp: String(parsed.weather.temp),
          condition: String(parsed.weather.condition || ''),
        };
      }
      return null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (refreshKey === 0) return;
    setTasks(db.getTasks());
    setHabits(db.getHabits());
    setNotesList(db.getNotes());
    setExpenses(db.getExpenses());
  }, [refreshKey]);

  useEffect(() => {
    if (!navigator.onLine) return;
    fetch('/api/daily-info')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('HTTP error'))))
      .then((data) => {
        if (data?.weather?.temp) {
          localStorage.setItem('dainik_daily_info_cache', JSON.stringify(data));
          setWeatherInfo({
            temp: String(data.weather.temp),
            condition: String(data.weather.condition || ''),
          });
        }
      })
      .catch(() => {});
  }, []);

  const todayStr = getLocalDateStr();
  const pendingTasks = tasks.filter((t) => !isTaskDoneForDate(t, todayStr));

  const hour = new Date().getHours();
  let greeting = 'नमस्ते!';
  let subGreeting = 'आपका दिन शुभ हो!';
  if (hour < 12) {
    greeting = 'सुप्रभात!';
    subGreeting = 'आज का दिन ऊर्जा से भरपूर हो!';
  } else if (hour < 17) {
    greeting = 'नमस्ते!';
    subGreeting = 'आज का दिन शुभ हो!';
  } else {
    greeting = 'शुभ संध्या!';
    subGreeting = 'आज के कामों की समीक्षा करें';
  }

  const hindiDate = new Date().toLocaleDateString('hi-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const totalIncome = expenses
    .filter((e) => e.type === 'income')
    .reduce((acc, curr) => acc + curr.amount, 0);
  const totalExpense = expenses
    .filter((e) => e.type === 'expense')
    .reduce((acc, curr) => acc + curr.amount, 0);
  const todayExpense = expenses
    .filter((e) => e.type === 'expense' && e.date === todayStr)
    .reduce((acc, curr) => acc + curr.amount, 0);
  const balance = totalIncome - totalExpense;

  const handleToggleHomeTask = (id: string) => {
    const updated = tasks.map((t) => (t.id === id ? toggleTaskForDate(t, todayStr) : t));
    setTasks(updated);
    db.saveTasks(updated);

    const toggled = updated.find((t) => t.id === id);
    const reminders = db.getReminders();
    if (toggled && reminders.some((r) => r.linkedTaskId === id)) {
      const doneToday = isTaskDoneForDate(toggled, todayStr);
      db.saveReminders(
        reminders.map((r) => {
          if (r.linkedTaskId !== id) return r;
          const dates = Array.isArray(r.completedDates) ? r.completedDates : [];
          const nextDates = doneToday
            ? Array.from(new Set([...dates, todayStr]))
            : dates.filter((d) => d !== todayStr);
          return { ...r, completed: doneToday, completedDates: nextDates };
        })
      );
    }
  };

  const handleToggleHomeHabit = (id: string) => {
    const updated = habits.map((h) => {
      if (h.id !== id) return h;
      const done = h.completedDates.includes(todayStr);
      const nextDates = done
        ? h.completedDates.filter((d) => d !== todayStr)
        : [...h.completedDates, todayStr];
      const nextStreak = done ? Math.max(0, h.streak - 1) : h.streak + 1;
      return { ...h, completedDates: nextDates, streak: nextStreak };
    });
    setHabits(updated);
    db.saveHabits(updated);
  };

  const quickActions = [
    {
      label: 'नोट्स',
      icon: <FileText size={22} className="text-white" />,
      bg: 'bg-gradient-to-br from-[#6D4AFF] to-[#4323D8]',
      onClick: () => onNavigate('productivity', 'notes'),
    },
    {
      label: 'टास्क',
      icon: <CheckSquare size={22} className="text-white" />,
      bg: 'bg-gradient-to-br from-emerald-500 to-emerald-600',
      onClick: () => onNavigate('productivity', 'tasks'),
    },
    {
      label: 'खर्च हिसाब',
      icon: <IndianRupee size={22} className="text-white" />,
      bg: 'bg-gradient-to-br from-amber-400 to-orange-500',
      onClick: () => onNavigate('finance', 'expenses'),
    },
    {
      label: 'कैलकुलेटर',
      icon: <Calculator size={22} className="text-white" />,
      bg: 'bg-gradient-to-br from-violet-500 to-purple-700',
      onClick: () => onNavigate('tools', 'calculator'),
    },
    {
      label: 'QR स्कैन',
      icon: <QrCode size={22} className="text-white" />,
      bg: 'bg-gradient-to-br from-sky-500 to-blue-600',
      onClick: () => onNavigate('tools', 'qr'),
    },
    {
      label: 'खाता बुक',
      icon: <BookOpen size={22} className="text-white" />,
      bg: 'bg-gradient-to-br from-orange-500 to-rose-500',
      onClick: () => onNavigate('finance', 'khata'),
    },
    {
      label: 'PDF टूल्स',
      icon: <FileStack size={22} className="text-white" />,
      bg: 'bg-gradient-to-br from-rose-500 to-red-600',
      onClick: () => onNavigate('tools', 'pdf'),
    },
    {
      label: 'AI सहायक',
      icon: <Sparkles size={22} className="text-white" />,
      bg: 'bg-gradient-to-br from-indigo-500 to-blue-600',
      onClick: () => onNavigate('tools', 'ai'),
    },
  ];

  return (
    <div className="space-y-5 pb-24 md:pb-8 animate-fade-in">
      {/* Main Material 3 White Dashboard Hero Card */}
      <Card className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {greeting}
            </h2>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300 mt-0.5">
              {subGreeting}
            </p>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 mt-2">
              <Calendar size={14} className="text-[#3B26CC] dark:text-indigo-400 shrink-0" />
              <span className="truncate">{hindiDate}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('tools', 'dailyinfo')}
            className="flex flex-col items-center justify-center px-3 py-2 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-100 dark:border-amber-900/40 shrink-0 hover:bg-amber-100/70 transition-colors"
            title="दैनिक मौसम और जानकारी देखें"
          >
            <Sun size={22} className="text-amber-500" />
            <span className="text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
              {weatherInfo?.temp || '24°C'}
            </span>
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 max-w-[72px] truncate">
              {weatherInfo?.condition || 'दैनिक जानकारी'}
            </span>
          </button>
        </div>

        {/* Interactive Search Trigger */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="mt-4 w-full flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#F4F5FA] dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70 text-left text-sm text-slate-500 dark:text-slate-400 hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors"
        >
          <Search size={17} className="text-slate-400 shrink-0" />
          <span className="truncate">सभी टूल्स, नोट्स, टास्क और खाते खोजें...</span>
        </button>

        {/* 3 Material 3 Summary KPI Cards */}
        <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-4">
          <button
            type="button"
            onClick={() => onNavigate('productivity', 'tasks')}
            className="bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white rounded-2xl p-3 sm:p-4 text-center shadow-sm hover:opacity-95 transition-opacity"
          >
            <div className="w-8 h-8 mx-auto rounded-xl bg-white/20 flex items-center justify-center mb-1.5">
              <CheckSquare size={16} />
            </div>
            <span className="block text-[11px] font-medium text-blue-100">आज के काम</span>
            <span className="block text-lg sm:text-xl font-extrabold tabular-nums mt-0.5">
              {pendingTasks.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('finance', 'expenses')}
            className="bg-gradient-to-br from-[#6D28D9] to-[#4C1D95] text-white rounded-2xl p-3 sm:p-4 text-center shadow-sm hover:opacity-95 transition-opacity"
          >
            <div className="w-8 h-8 mx-auto rounded-xl bg-white/20 flex items-center justify-center mb-1.5">
              <IndianRupee size={16} />
            </div>
            <span className="block text-[11px] font-medium text-purple-100">आज का खर्च</span>
            <span className="block text-lg sm:text-xl font-extrabold tabular-nums mt-0.5">
              ₹{todayExpense.toLocaleString('en-IN')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('finance', 'expenses')}
            className="bg-gradient-to-br from-[#4F46E5] to-[#3730A3] text-white rounded-2xl p-3 sm:p-4 text-center shadow-sm hover:opacity-95 transition-opacity"
          >
            <div className="w-8 h-8 mx-auto rounded-xl bg-white/20 flex items-center justify-center mb-1.5">
              <TrendingUp size={16} />
            </div>
            <span className="block text-[11px] font-medium text-indigo-100">बैलेंस</span>
            <span className="block text-lg sm:text-xl font-extrabold tabular-nums mt-0.5">
              ₹{balance.toLocaleString('en-IN')}
            </span>
          </button>
        </div>
      </Card>

      {/* Quick Actions 4x2 Icon Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">त्वरित कार्य</h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenQuickAdd('note')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-[#3B26CC] dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Plus size={13} /> नोट
            </button>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('task')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Plus size={13} /> टास्क
            </button>
            <button
              type="button"
              onClick={() => onOpenQuickAdd('expense')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 text-xs font-semibold text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-slate-800 transition-colors"
            >
              <Plus size={13} /> खर्च
            </button>
          </div>
        </div>

        <Card className="p-3.5 sm:p-4">
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 sm:gap-3">
            {quickActions.map((action, idx) => (
              <button
                key={idx}
                type="button"
                onClick={action.onClick}
                className="flex flex-col items-center justify-center py-2 px-1 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors group"
              >
                <div
                  className={`w-12 h-12 rounded-2xl ${action.bg} shadow-sm flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform duration-150`}
                >
                  {action.icon}
                </div>
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 text-center leading-tight line-clamp-1">
                  {action.label}
                </span>
              </button>
            ))}
          </div>
        </Card>
      </section>

      {/* Dashboard Bento Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Today's Tasks */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CheckSquare size={16} className="text-emerald-600" />
              <span>आज के मुख्य टास्क</span>
            </h4>
            <button
              type="button"
              onClick={() => onNavigate('productivity', 'tasks')}
              className="text-xs font-bold text-[#3B26CC] dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
            >
              सभी देखें <ArrowRight size={13} />
            </button>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">
              {tasks.length === 0 ? 'अभी कोई कार्य नहीं जोड़ा गया है!' : 'आज के सभी कार्य पूरे हो गए हैं!'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {pendingTasks.slice(0, 3).map((t) => {
                const doneToday = isTaskDoneForDate(t, todayStr);
                const recLabel = getRecurrenceLabel(t.recurrence);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleToggleHomeTask(t.id)}
                    className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-xl px-1 transition-colors"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {doneToday ? (
                        <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                      ) : (
                        <Circle size={18} className="text-[#3B26CC] dark:text-indigo-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate block">
                          {t.title}
                        </span>
                        {(recLabel || t.dueTime) && (
                          <span className="text-[10px] font-semibold text-[#3B26CC] dark:text-indigo-300 block">
                            {[recLabel, formatTime12h(t.dueTime)].filter(Boolean).join(' · ')}
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-bold shrink-0 ${
                        t.priority === 'high'
                          ? 'text-rose-600'
                          : t.priority === 'medium'
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                      }`}
                    >
                      {t.priority === 'high' ? 'उच्च' : t.priority === 'medium' ? 'मध्यम' : 'कम'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* Pinned Notes */}
        <Card className="flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText size={16} className="text-[#3B26CC] dark:text-indigo-400" />
              <span>पिन किए गए नोट्स</span>
            </h4>
            <button
              type="button"
              onClick={() => onNavigate('productivity', 'notes')}
              className="text-xs font-bold text-[#3B26CC] dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
            >
              सभी देखें <ArrowRight size={13} />
            </button>
          </div>
          {notes.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">कोई नोट उपलब्ध नहीं है!</p>
          ) : (
            <div className="space-y-2.5">
              {notes.slice(0, 2).map((n, i) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onNavigate('productivity', 'notes')}
                  className={`w-full text-left p-3 rounded-2xl border transition-colors ${
                    i === 0
                      ? 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-100 dark:border-sky-900/40'
                      : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-100 dark:border-amber-900/40'
                  }`}
                >
                  <h5 className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    {n.title}
                  </h5>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                    {n.content}
                  </p>
                </button>
              ))}
            </div>
          )}
        </Card>

        {/* Daily Habits Widget */}
        <Card className="flex flex-col justify-between md:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Flame size={16} className="text-amber-500" />
              <span>दैनिक आदतें</span>
            </h4>
            <button
              type="button"
              onClick={() => onNavigate('productivity', 'habits')}
              className="text-xs font-bold text-[#3B26CC] dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
            >
              ट्रैक करें <ArrowRight size={13} />
            </button>
          </div>
          {habits.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">कोई आदत नहीं जोड़ी गई।</p>
          ) : (
            <div className="space-y-2">
              {habits.slice(0, 3).map((habit) => {
                const done = habit.completedDates.includes(todayStr);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => handleToggleHomeHabit(habit.id)}
                    className="w-full flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-[#F4F5FA] dark:bg-slate-800/60 hover:bg-indigo-50/70 dark:hover:bg-slate-800 transition-colors text-left"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                        {habit.name}
                      </p>
                      <p className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold tabular-nums">
                        {habit.streak} दिन स्ट्रीक
                      </p>
                    </div>
                    {done ? (
                      <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
                    ) : (
                      <Circle size={20} className="text-slate-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* AdMob Placement 1: Home Screen Bottom Banner */}
      <AdBanner slot="homeBottomBanner" slotName="Home Bottom Banner" />
    </div>
  );
};
