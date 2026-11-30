import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  ListTodo,
  Lock,
  MessageSquare,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { Button, EmptyState } from './UI';
import { ADMIN_EMAIL } from '../firebase';
import {
  CloudUserRecord,
  deleteFeedbackLogForAdmin,
  FeedbackCategory,
  FeedbackLogRecord,
  FeedbackStatus,
  subscribeAllUsersForAdmin,
  subscribeFeedbackLogsForAdmin,
  updateFeedbackLogStatusForAdmin,
} from '../services/firebaseSync';
import { AppSettings } from '../types';

interface AdminDashboardProps {
  isAdmin: boolean;
  authReady: boolean;
  currentUser: User | null;
  settings: AppSettings;
  onBack: () => void;
}

type DashboardSection = 'users' | 'feedback';
type UserRoleFilter = 'all' | 'admin' | 'user';
type UserSortKey = 'recent' | 'notes' | 'tasks' | 'finance';
type FeedbackStatusFilter = 'all' | FeedbackStatus;
type FeedbackCategoryFilter = 'all' | FeedbackCategory;

const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  bug: 'बग रिपोर्ट',
  feature: 'नया सुझाव',
  support: 'सहायता',
  praise: 'प्रशंसा',
};

const STATUS_LABELS: Record<FeedbackStatus, string> = {
  new: 'नया',
  reviewed: 'समीक्षित',
  resolved: 'समाधान पूर्ण',
};

const STATUS_TEXT_CLASSES: Record<FeedbackStatus, string> = {
  new: 'text-amber-700 dark:text-amber-400',
  reviewed: 'text-[#3B26CC] dark:text-indigo-400',
  resolved: 'text-emerald-700 dark:text-emerald-400',
};

const formatTimestamp = (ts?: { toDate?: () => Date } | null): string => {
  if (!ts || typeof ts.toDate !== 'function') return '—';
  try {
    return ts.toDate().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
};

const getTimestampMillis = (ts?: { toMillis?: () => number } | null): number => {
  if (!ts || typeof ts.toMillis !== 'function') return 0;
  try {
    return ts.toMillis();
  } catch {
    return 0;
  }
};

const escapeCsvField = (value: string | number): string => {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  isAdmin,
  authReady,
  currentUser,
  settings,
  onBack,
}) => {
  const [activeSection, setActiveSection] = useState<DashboardSection>('users');

  const [users, setUsers] = useState<CloudUserRecord[]>([]);
  const [usersLoading, setUsersLoading] = useState<boolean>(true);
  const [usersError, setUsersError] = useState<string | null>(null);

  const [feedbackLogs, setFeedbackLogs] = useState<FeedbackLogRecord[]>([]);
  const [feedbackLoading, setFeedbackLoading] = useState<boolean>(true);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  // Filters & search
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRoleFilter>('all');
  const [userSort, setUserSort] = useState<UserSortKey>('recent');

  const [feedbackSearch, setFeedbackSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FeedbackStatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<FeedbackCategoryFilter>('all');

  // Admin triage note state keyed by feedback ID
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyFeedbackId, setBusyFeedbackId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const notify = (type: 'success' | 'error', text: string) => {
    setActionToast({ type, text });
    window.setTimeout(() => setActionToast(null), 4000);
  };

  useEffect(() => {
    if (!authReady || !currentUser || !isAdmin) {
      setUsers([]);
      setFeedbackLogs([]);
      setUsersLoading(false);
      setFeedbackLoading(false);
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const offlineMsg = 'लाइव Admin डेटा लोड करने के लिए इंटरनेट कनेक्शन आवश्यक है।';
      setUsersError(offlineMsg);
      setFeedbackError(offlineMsg);
      setUsersLoading(false);
      setFeedbackLoading(false);
      return;
    }

    setUsersLoading(true);
    setUsersError(null);
    const unsubUsers = subscribeAllUsersForAdmin(
      (records) => {
        setUsers(records);
        setUsersLoading(false);
        setUsersError(null);
      },
      (err) => {
        console.error('AdminDashboard users subscription error:', err);
        setUsersLoading(false);
        setUsersError(
          err instanceof Error ? err.message : 'यूज़र आँकड़े लोड करने में समस्या आई।'
        );
      }
    );

    setFeedbackLoading(true);
    setFeedbackError(null);
    const unsubFeedback = subscribeFeedbackLogsForAdmin(
      (logs) => {
        setFeedbackLogs(logs);
        setNoteDrafts((prev) => {
          const next = { ...prev };
          for (const log of logs) {
            if (next[log.id] === undefined) {
              next[log.id] = log.adminNote || '';
            }
          }
          return next;
        });
        setFeedbackLoading(false);
        setFeedbackError(null);
      },
      (err) => {
        console.error('AdminDashboard feedback subscription error:', err);
        setFeedbackLoading(false);
        setFeedbackError(
          err instanceof Error ? err.message : 'फ़ीडबैक लॉग्स लोड करने में समस्या आई।'
        );
      }
    );

    return () => {
      unsubUsers();
      unsubFeedback();
    };
  }, [authReady, currentUser, isAdmin]);

  // Application-wide aggregate user statistics
  const appStats = useMemo(() => {
    const now = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    let totalNotes = 0;
    let totalTasks = 0;
    let totalExpenses = 0;
    let totalKhata = 0;
    let adminCount = 0;
    let activeLast7Days = 0;

    for (const u of users) {
      totalNotes += u.notesCount || 0;
      totalTasks += u.tasksCount || 0;
      totalExpenses += u.expensesCount || 0;
      totalKhata += u.khataCount || 0;
      if (u.role === 'admin') adminCount += 1;
      const updatedMs = getTimestampMillis(u.updatedAt);
      if (updatedMs > 0 && now - updatedMs <= sevenDaysMs) {
        activeLast7Days += 1;
      }
    }

    const totalItems = totalNotes + totalTasks + totalExpenses + totalKhata;

    let openFeedback = 0;
    let resolvedFeedback = 0;
    let ratingSum = 0;
    for (const log of feedbackLogs) {
      if (log.status === 'new') openFeedback += 1;
      if (log.status === 'resolved') resolvedFeedback += 1;
      ratingSum += Number(log.rating || 0);
    }
    const avgRating =
      feedbackLogs.length > 0 ? (ratingSum / feedbackLogs.length).toFixed(1) : '—';

    return {
      totalUsers: users.length,
      adminCount,
      standardUsersCount: Math.max(0, users.length - adminCount),
      activeLast7Days,
      totalNotes,
      totalTasks,
      totalExpenses,
      totalKhata,
      totalItems,
      totalFeedback: feedbackLogs.length,
      openFeedback,
      resolvedFeedback,
      avgRating,
    };
  }, [users, feedbackLogs]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    const list = users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (userSort === 'notes') return (b.notesCount || 0) - (a.notesCount || 0);
      if (userSort === 'tasks') return (b.tasksCount || 0) - (a.tasksCount || 0);
      if (userSort === 'finance') {
        return (
          (b.expensesCount || 0) +
          (b.khataCount || 0) -
          ((a.expensesCount || 0) + (a.khataCount || 0))
        );
      }
      return getTimestampMillis(b.updatedAt) - getTimestampMillis(a.updatedAt);
    });
  }, [users, userSearch, roleFilter, userSort]);

  const filteredFeedback = useMemo(() => {
    const q = feedbackSearch.trim().toLowerCase();
    return feedbackLogs.filter((log) => {
      if (statusFilter !== 'all' && log.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && log.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        log.userName.toLowerCase().includes(q) ||
        log.userEmail.toLowerCase().includes(q) ||
        log.message.toLowerCase().includes(q) ||
        log.adminNote.toLowerCase().includes(q)
      );
    });
  }, [feedbackLogs, feedbackSearch, statusFilter, categoryFilter]);

  const handleUpdateFeedbackStatus = async (log: FeedbackLogRecord, nextStatus: FeedbackStatus) => {
    setBusyFeedbackId(log.id);
    try {
      const note = noteDrafts[log.id] ?? log.adminNote ?? '';
      await updateFeedbackLogStatusForAdmin(log.id, nextStatus, note);
      notify('success', `फ़ीडबैक स्थिति "${STATUS_LABELS[nextStatus]}" अपडेट की गई।`);
    } catch (err) {
      console.error('Update feedback status failed:', err);
      notify('error', 'फ़ीडबैक स्थिति अपडेट करने में त्रुटि हुई।');
    } finally {
      setBusyFeedbackId(null);
    }
  };

  const handleDeleteFeedback = async (feedbackId: string) => {
    setBusyFeedbackId(feedbackId);
    try {
      await deleteFeedbackLogForAdmin(feedbackId);
      setConfirmDeleteId(null);
      notify('success', 'फ़ीडबैक लॉग हटाया गया।');
    } catch (err) {
      console.error('Delete feedback failed:', err);
      notify('error', 'फ़ीडबैक लॉग हटाने में त्रुटि हुई।');
    } finally {
      setBusyFeedbackId(null);
    }
  };

  const handleExportCsv = () => {
    let csvContent = '';
    let filename = '';

    if (activeSection === 'users') {
      const headers = [
        'UID',
        'Name',
        'Email',
        'Role',
        'Notes',
        'Tasks',
        'Expenses',
        'Khata Accounts',
        'Last Synced',
      ];
      const rows = filteredUsers.map((u) => [
        u.uid,
        u.displayName,
        u.email,
        u.role,
        u.notesCount,
        u.tasksCount,
        u.expensesCount,
        u.khataCount,
        formatTimestamp(u.updatedAt),
      ]);
      csvContent = [headers, ...rows]
        .map((row) => row.map(escapeCsvField).join(','))
        .join('\n');
      filename = `dainik-user-stats-${new Date().toISOString().slice(0, 10)}.csv`;
    } else {
      const headers = [
        'ID',
        'User Name',
        'Email',
        'Category',
        'Rating',
        'Status',
        'Platform',
        'Version',
        'Message',
        'Admin Note',
        'Submitted At',
      ];
      const rows = filteredFeedback.map((f) => [
        f.id,
        f.userName,
        f.userEmail,
        f.category,
        f.rating,
        f.status,
        f.platform,
        f.appVersion,
        f.message,
        f.adminNote,
        formatTimestamp(f.createdAt),
      ]);
      csvContent = [headers, ...rows]
        .map((row) => row.map(escapeCsvField).join(','))
        .join('\n');
      filename = `dainik-feedback-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notify('success', `${filename} डाउनलोड हो गया।`);
  };

  // Strict authorization guard
  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto pb-24 md:pb-10 space-y-4">
        <div className="h-12 w-48 bg-slate-200 dark:bg-slate-800 rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-2xl bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!isAdmin || !currentUser) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4">
        <div className="bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <Lock size={22} />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
              प्रवेश प्रतिबंधित (Admin Only)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Admin Dashboard केवल सत्यापित एडमिन खाता ({ADMIN_EMAIL}) के लिए उपलब्ध है।
            </p>
          </div>
          <Button variant="primary" icon={<ArrowLeft size={16} />} onClick={onBack}>
            प्रोफ़ाइल पर वापस जाएं
          </Button>
        </div>
      </div>
    );
  }

  const adoptionModules = [
    {
      id: 'notes',
      label: 'नोट्स',
      count: appStats.totalNotes,
      icon: <FileText size={15} className="text-emerald-600 dark:text-emerald-400" />,
      barClass: 'bg-emerald-600 dark:bg-emerald-500',
    },
    {
      id: 'tasks',
      label: 'टास्क',
      count: appStats.totalTasks,
      icon: <ListTodo size={15} className="text-[#3B26CC] dark:text-indigo-400" />,
      barClass: 'bg-[#3B26CC] dark:bg-indigo-500',
    },
    {
      id: 'expenses',
      label: 'खर्च व आय',
      count: appStats.totalExpenses,
      icon: <Wallet size={15} className="text-amber-600 dark:text-amber-400" />,
      barClass: 'bg-amber-500',
    },
    {
      id: 'khata',
      label: 'खाता बुक',
      count: appStats.totalKhata,
      icon: <BookOpen size={15} className="text-sky-600 dark:text-sky-400" />,
      barClass: 'bg-sky-600 dark:bg-sky-500',
    },
  ];

  return (
    <div className="space-y-6 pb-24 md:pb-10 max-w-5xl mx-auto animate-fade-in">
      {/* Top Bar Contract */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            size="sm"
            variant="outline"
            icon={<ArrowLeft size={15} />}
            onClick={onBack}
            className="whitespace-nowrap shrink-0"
          >
            प्रोफ़ाइल
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight truncate">
              Admin Dashboard
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {currentUser.email} <span aria-hidden="true">·</span> Live Firestore Console
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant="primary"
          icon={<Download size={14} />}
          onClick={handleExportCsv}
          className="whitespace-nowrap shrink-0"
        >
          CSV निर्यात
        </Button>
      </div>

      {/* Action Toast */}
      {actionToast && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            actionToast.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
          }`}
        >
          {actionToast.type === 'success' ? (
            <CheckCircle2 size={15} className="shrink-0" />
          ) : (
            <AlertCircle size={15} className="shrink-0" />
          )}
          <span>{actionToast.text}</span>
        </div>
      )}

      {/* Application-Wide KPI Grid (Single-Elevation, Tabular Numerals) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
        <div className="bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>पंजीकृत यूज़र्स</span>
            <Users size={15} className="text-[#3B26CC] dark:text-indigo-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {appStats.totalUsers}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            सक्रिय (7 दिन): {appStats.activeLast7Days} <span aria-hidden="true">·</span> Admin:{' '}
            {appStats.adminCount}
          </p>
        </div>

        <div className="bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>प्रोडक्टिविटी एंट्रीज़</span>
            <ListTodo size={15} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {appStats.totalNotes + appStats.totalTasks}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            नोट्स: {appStats.totalNotes} <span aria-hidden="true">·</span> टास्क:{' '}
            {appStats.totalTasks}
          </p>
        </div>

        <div className="bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>फाइनेंस और खाता</span>
            <Wallet size={15} className="text-amber-600 dark:text-amber-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {appStats.totalExpenses + appStats.totalKhata}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            खर्च: {appStats.totalExpenses} <span aria-hidden="true">·</span> खाता:{' '}
            {appStats.totalKhata}
          </p>
        </div>

        <div className="bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>फ़ीडबैक लॉग्स</span>
            <MessageSquare size={15} className="text-sky-600 dark:text-sky-400" />
          </div>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white">
            {appStats.totalFeedback}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            नया: {appStats.openFeedback} <span aria-hidden="true">·</span> औसत रेटिंग:{' '}
            {appStats.avgRating}★
          </p>
        </div>
      </div>

      {/* Application-Wide Module Usage Breakdown */}
      <div className="bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            ऐप-स्तरीय मॉड्यूल उपयोग वितरण
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            कुल रिकॉर्ड: {appStats.totalItems} <span aria-hidden="true">·</span> AdMob:{' '}
            {settings.adMob.enabled ? 'सक्रिय' : 'बंद'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
          {adoptionModules.map((mod) => {
            const pct =
              appStats.totalItems > 0
                ? Math.round((mod.count / appStats.totalItems) * 100)
                : 0;
            return (
              <div key={mod.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                    {mod.icon}
                    <span>{mod.label}</span>
                  </span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-white">
                    {mod.count} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${mod.barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Segmented Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/75 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveSection('users')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeSection === 'users'
                ? 'bg-white dark:bg-[#141928] text-[#3B26CC] dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Users size={14} />
            <span>यूज़र आँकड़े ({users.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('feedback')}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              activeSection === 'feedback'
                ? 'bg-white dark:bg-[#141928] text-[#3B26CC] dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <MessageSquare size={14} />
            <span>
              फ़ीडबैक लॉग्स ({feedbackLogs.length}
              {appStats.openFeedback > 0 ? ` · ${appStats.openFeedback} नया` : ''})
            </span>
          </button>
        </div>
      </div>

      {/* SECTION 1: USERS & APPLICATION STATS */}
      {activeSection === 'users' && (
        <div className="bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="नाम, ईमेल या UID से खोजें..."
                className="w-full pl-9 pr-3 py-2 bg-[#F4F5FA] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white outline-none focus:border-[#3B26CC]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 bg-[#F4F5FA] dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                {(
                  [
                    { id: 'all', label: 'सभी' },
                    { id: 'admin', label: 'Admin' },
                    { id: 'user', label: 'यूज़र्स' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoleFilter(r.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      roleFilter === r.id
                        ? 'bg-white dark:bg-slate-800 text-[#3B26CC] dark:text-indigo-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <select
                value={userSort}
                onChange={(e) => setUserSort(e.target.value as UserSortKey)}
                aria-label="यूज़र क्रमबद्ध करें"
                className="px-3 py-2 bg-[#F4F5FA] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-[#3B26CC]"
              >
                <option value="recent">हाल ही में सक्रिय</option>
                <option value="notes">सर्वाधिक नोट्स</option>
                <option value="tasks">सर्वाधिक टास्क</option>
                <option value="finance">सर्वाधिक फाइनेंस</option>
              </select>
            </div>
          </div>

          {usersError && (
            <div className="m-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{usersError}</span>
            </div>
          )}

          {usersLoading ? (
            <div className="p-4 space-y-2.5">
              {[1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="h-11 bg-slate-100 dark:bg-slate-800/60 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<Users size={26} />}
                title="कोई यूज़र रिकॉर्ड नहीं मिला"
                description={
                  userSearch || roleFilter !== 'all'
                    ? 'खोज शब्द या फ़िल्टर बदलकर पुनः प्रयास करें।'
                    : 'जब उपयोगकर्ता Google से लॉगिन करेंगे, तो उनके आंकड़े यहाँ लाइव दिखेंगे।'
                }
                action={
                  (userSearch || roleFilter !== 'all') && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setUserSearch('');
                        setRoleFilter('all');
                      }}
                    >
                      फ़िल्टर साफ़ करें
                    </Button>
                  )
                }
              />
            </div>
          ) : (
            <>
              {/* Desktop Data Grid */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      <th className="py-3 px-4">उपयोगकर्ता</th>
                      <th className="py-3 px-3">भूमिका</th>
                      <th className="py-3 px-3 text-right">नोट्स</th>
                      <th className="py-3 px-3 text-right">टास्क</th>
                      <th className="py-3 px-3 text-right">खर्च</th>
                      <th className="py-3 px-3 text-right">खाता</th>
                      <th className="py-3 px-4 text-right">अंतिम सिंक</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {filteredUsers.map((u) => (
                      <tr
                        key={u.uid}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {u.photoURL ? (
                              <img
                                src={u.photoURL}
                                alt={u.displayName}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-full object-cover shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-[#3B26CC] dark:text-indigo-300 flex items-center justify-center text-xs font-bold shrink-0">
                                {u.displayName.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]">
                                {u.displayName}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[240px]">
                                {u.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`text-xs font-semibold ${
                              u.role === 'admin'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {u.role === 'admin' ? 'Admin' : 'User'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {u.notesCount}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {u.tasksCount}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {u.expensesCount}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-slate-900 dark:text-white">
                          {u.khataCount}
                        </td>
                        <td className="py-2.5 px-4 text-right text-[11px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {formatTimestamp(u.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Compact List */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
                {filteredUsers.map((u) => (
                  <div key={u.uid} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {u.photoURL ? (
                          <img
                            src={u.photoURL}
                            alt={u.displayName}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-full object-cover shrink-0"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-[#3B26CC] dark:text-indigo-300 flex items-center justify-center text-xs font-bold shrink-0">
                            {u.displayName.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {u.displayName}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {u.email}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold shrink-0 ${
                          u.role === 'admin'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {u.role === 'admin' ? 'Admin' : 'User'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        नोट्स {u.notesCount} <span aria-hidden="true">·</span> टास्क{' '}
                        {u.tasksCount} <span aria-hidden="true">·</span> खर्च {u.expensesCount}{' '}
                        <span aria-hidden="true">·</span> खाता {u.khataCount}
                      </span>
                      <span className="font-mono">{formatTimestamp(u.updatedAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* SECTION 2: FEEDBACK LOGS */}
      {activeSection === 'feedback' && (
        <div className="bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={feedbackSearch}
                onChange={(e) => setFeedbackSearch(e.target.value)}
                placeholder="संदेश, नाम या ईमेल से फ़ीडबैक खोजें..."
                className="w-full pl-9 pr-3 py-2 bg-[#F4F5FA] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white outline-none focus:border-[#3B26CC]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 p-1 bg-[#F4F5FA] dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                {(
                  [
                    { id: 'all', label: 'सभी' },
                    { id: 'new', label: 'नया' },
                    { id: 'reviewed', label: 'समीक्षित' },
                    { id: 'resolved', label: 'हल' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusFilter(st.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === st.id
                        ? 'bg-white dark:bg-slate-800 text-[#3B26CC] dark:text-indigo-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as FeedbackCategoryFilter)}
                aria-label="फ़ीडबैक श्रेणी चुनें"
                className="px-3 py-2 bg-[#F4F5FA] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 outline-none focus:border-[#3B26CC]"
              >
                <option value="all">सभी श्रेणियाँ</option>
                <option value="bug">बग रिपोर्ट</option>
                <option value="feature">नया सुझाव</option>
                <option value="support">सहायता</option>
                <option value="praise">प्रशंसा</option>
              </select>
            </div>
          </div>

          {feedbackError && (
            <div className="m-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{feedbackError}</span>
            </div>
          )}

          {feedbackLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-24 bg-slate-100 dark:bg-slate-800/60 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : filteredFeedback.length === 0 ? (
            <div className="p-4">
              <EmptyState
                icon={<MessageSquare size={26} />}
                title="कोई फ़ीडबैक लॉग नहीं मिला"
                description={
                  feedbackSearch || statusFilter !== 'all' || categoryFilter !== 'all'
                    ? 'वर्तमान फ़िल्टर से कोई लॉग मेल नहीं खाता।'
                    : 'जब उपयोगकर्ता प्रोफ़ाइल स्क्रीन के "Send Feedback" विकल्प से रिपोर्ट या सुझाव भेजेंगे, तो वे यहाँ दिखेंगे।'
                }
                action={
                  (feedbackSearch || statusFilter !== 'all' || categoryFilter !== 'all') && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setFeedbackSearch('');
                        setStatusFilter('all');
                        setCategoryFilter('all');
                      }}
                    >
                      फ़िल्टर रीसेट करें
                    </Button>
                  )
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredFeedback.map((log) => {
                const isBusy = busyFeedbackId === log.id;
                const draftNote = noteDrafts[log.id] ?? log.adminNote ?? '';
                return (
                  <div key={log.id} className="p-4 sm:p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {log.userName}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">
                            ·
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 truncate">
                            {log.userEmail}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">
                            ·
                          </span>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {CATEGORY_LABELS[log.category]}
                          </span>
                          <span aria-hidden="true" className="text-slate-400">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                            <Star size={12} className="fill-current" />
                            <span>{log.rating}/5</span>
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} />
                            <span>{formatTimestamp(log.createdAt)}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>प्लेटफ़ॉर्म: {log.platform.toUpperCase()}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">v{log.appVersion}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs font-bold shrink-0">
                        <ShieldCheck size={14} className={STATUS_TEXT_CLASSES[log.status]} />
                        <span className={STATUS_TEXT_CLASSES[log.status]}>
                          {STATUS_LABELS[log.status]}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {log.message}
                    </p>

                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-2">
                      <input
                        type="text"
                        maxLength={500}
                        value={draftNote}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [log.id]: e.target.value }))
                        }
                        placeholder="Admin समीक्षा नोट लिखें (वैकल्पिक)..."
                        className="flex-1 bg-[#F4F5FA] dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-[#3B26CC]"
                      />
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <Button
                          size="sm"
                          variant={log.status === 'reviewed' ? 'secondary' : 'outline'}
                          disabled={isBusy}
                          onClick={() => void handleUpdateFeedbackStatus(log, 'reviewed')}
                        >
                          समीक्षित
                        </Button>
                        <Button
                          size="sm"
                          variant={log.status === 'resolved' ? 'primary' : 'outline'}
                          disabled={isBusy}
                          onClick={() => void handleUpdateFeedbackStatus(log, 'resolved')}
                        >
                          हल चिह्नित करें
                        </Button>
                        {confirmDeleteId === log.id ? (
                          <>
                            <Button
                              size="sm"
                              variant="danger"
                              disabled={isBusy}
                              onClick={() => void handleDeleteFeedback(log.id)}
                            >
                              पुष्टि करें
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              रद्द
                            </Button>
                          </>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={<Trash2 size={13} />}
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(log.id)}
                            aria-label="फ़ीडबैक हटाएं"
                          >
                            हटाएं
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
