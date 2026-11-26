import React, { useState, useEffect } from 'react';
import {
  FileText,
  CheckSquare,
  Flame,
  Bell,
  ListTodo,
  Plus,
  Trash2,
  Edit3,
  Pin,
  Star,
  CheckCircle2,
  Circle,
  Calendar as CalendarIcon,
  Mic,
  Volume2,
  VolumeX,
  Clock,
  Repeat,
  Pill,
  Droplets,
  BellRing,
  HeartPulse,
} from 'lucide-react';
import { db } from '../storage/db';
import { auth } from '../firebase';
import { syncUserProfileToFirestore } from '../services/firebaseSync';
import { Card, Button, Dialog, EmptyState } from '../components/UI';
import { VoiceNoteRecorder } from '../components/VoiceNoteRecorder';
import {
  isAudioRecordingSupported,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
} from '../utils/voice';
import {
  DAILY_REMINDER_PRESETS,
  DailyReminderPreset,
  formatTime12h,
  getLocalDateStr,
  getNotificationPermissionStatus,
  getRecurrenceLabel,
  isBrowserNotificationSupported,
  isReminderDoneForDate,
  isTaskDoneForDate,
  requestBrowserNotificationPermission,
  toggleReminderForDate,
  toggleTaskForDate,
} from '../utils/recurring';
import { Note, Task, Habit, Reminder, ShoppingList, ProductivitySubTab } from '../types';

interface ProductivityScreenProps {
  initialSubTab?: ProductivitySubTab;
  refreshKey?: number;
}

const makeId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

const NOTE_PALETTES = [
  { hex: '#EEF2FF', lightBg: 'bg-sky-50/90 border-sky-200/80 dark:bg-sky-950/30 dark:border-sky-900/50', label: 'नीला' },
  { hex: '#FEF3C7', lightBg: 'bg-amber-50/90 border-amber-200/80 dark:bg-amber-950/30 dark:border-amber-900/50', label: 'सुनहरा' },
  { hex: '#F0FDF4', lightBg: 'bg-emerald-50/90 border-emerald-200/80 dark:bg-emerald-950/30 dark:border-emerald-900/50', label: 'हरा' },
  { hex: '#FFF1F2', lightBg: 'bg-rose-50/90 border-rose-200/80 dark:bg-rose-950/30 dark:border-rose-900/50', label: 'गुलाबी' },
  { hex: '#FFFFFF', lightBg: 'bg-white border-slate-200/80 dark:bg-[#141928] dark:border-slate-800', label: 'सफेद' },
];

const getNoteCardClass = (hex: string) => {
  const match = NOTE_PALETTES.find((p) => p.hex.toLowerCase() === (hex || '').toLowerCase());
  return match ? match.lightBg : NOTE_PALETTES[4].lightBg;
};

export const ProductivityScreen: React.FC<ProductivityScreenProps> = ({
  initialSubTab = 'notes',
  refreshKey = 0,
}) => {
  const [subTab, setSubTab] = useState<ProductivitySubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Notes state
  const [notes, setNotes] = useState<Note[]>(db.getNotes());
  const [noteFilter, setNoteFilter] = useState<'all' | 'pinned' | 'favorite'>('all');
  const [isNoteDialogOpen, setIsNoteDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteCategory, setNoteCategory] = useState('Personal');
  const [noteColor, setNoteColor] = useState('#EEF2FF');
  const [usedVoiceInNote, setUsedVoiceInNote] = useState(false);
  const [voiceAutoTrigger, setVoiceAutoTrigger] = useState(0);
  const [speakingNoteId, setSpeakingNoteId] = useState<string | null>(null);

  const canUseVoiceNotes = isSpeechRecognitionSupported() || isAudioRecordingSupported();

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  // Tasks state
  const [tasks, setTasks] = useState<Task[]>(db.getTasks());
  const [taskFilter, setTaskFilter] = useState<'today' | 'daily' | 'upcoming' | 'completed'>('today');
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [taskCategory, setTaskCategory] = useState<Task['category']>('Personal');
  const [taskDueDate, setTaskDueDate] = useState(getLocalDateStr());
  const [taskDueTime, setTaskDueTime] = useState('09:00');
  const [taskRecurrence, setTaskRecurrence] = useState<Task['recurrence']>('none');
  const [taskReminderEnabled, setTaskReminderEnabled] = useState(false);

  // Notification permission state
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(
    getNotificationPermissionStatus()
  );

  // Habits state
  const [habits, setHabits] = useState<Habit[]>(db.getHabits());
  const [newHabitName, setNewHabitName] = useState('');

  // Lists state
  const [lists, setLists] = useState<ShoppingList[]>(db.getLists());
  const [newListName, setNewListName] = useState('');
  const [listItemDrafts, setListItemDrafts] = useState<Record<string, { text: string; qty: string }>>({});

  // Reminders state
  const [reminders, setReminders] = useState<Reminder[]>(db.getReminders());
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderTime, setReminderTime] = useState('09:00');
  const [reminderRecurrence, setReminderRecurrence] = useState<Reminder['recurrence']>('daily');
  const [reminderCategory, setReminderCategory] = useState('Health');

  const todayStr = getLocalDateStr();

  useEffect(() => {
    if (refreshKey === 0) return;
    setNotes(db.getNotes());
    setTasks(db.getTasks());
    setHabits(db.getHabits());
    setLists(db.getLists());
    setReminders(db.getReminders());
  }, [refreshKey]);

  const syncProfileCountsIfSignedIn = () => {
    if (auth.currentUser && typeof navigator !== 'undefined' && navigator.onLine) {
      void syncUserProfileToFirestore(auth.currentUser).catch(() => {});
    }
  };

  const handleEnableNotifications = async () => {
    const status = await requestBrowserNotificationPermission();
    setNotifPermission(status);
  };

  const openNoteDialog = (noteToEdit: Note | null = null, startWithVoice = false) => {
    stopSpeaking();
    setSpeakingNoteId(null);

    if (noteToEdit) {
      setEditingNote(noteToEdit);
      setNoteTitle(noteToEdit.title);
      setNoteContent(noteToEdit.content);
      setNoteCategory(noteToEdit.category);
      setNoteColor(noteToEdit.color || '#EEF2FF');
      setUsedVoiceInNote(noteToEdit.tags?.includes('Voice') ?? false);
    } else {
      setEditingNote(null);
      setNoteTitle('');
      setNoteContent('');
      setNoteCategory('Personal');
      setNoteColor('#EEF2FF');
      setUsedVoiceInNote(startWithVoice);
    }

    if (startWithVoice) {
      setVoiceAutoTrigger((prev) => prev + 1);
    }
    setIsNoteDialogOpen(true);
  };

  const handleAppendVoiceText = (chunk: string) => {
    const clean = chunk.trim();
    if (!clean) return;
    setNoteContent((prev) => {
      if (!prev) return clean;
      return /\s$/.test(prev) ? `${prev}${clean}` : `${prev} ${clean}`;
    });
    setUsedVoiceInNote(true);
  };

  const handleToggleSpeakNote = (note: Note) => {
    if (speakingNoteId === note.id) {
      stopSpeaking();
      setSpeakingNoteId(null);
      return;
    }
    const textToRead = [note.title, note.content].filter(Boolean).join('. ');
    if (!textToRead.trim()) return;
    const isHindi = /[\u0900-\u097F]/.test(textToRead);
    setSpeakingNoteId(note.id);
    speakText(textToRead, isHindi ? 'hi-IN' : 'en-IN', () => {
      setSpeakingNoteId(null);
    });
  };

  // Note Handlers
  const handleSaveNote = () => {
    const trimmedTitle = noteTitle.trim();
    const trimmedContent = noteContent.trim();
    if (!trimmedTitle && !trimmedContent) return;

    const autoTitleWords = trimmedContent.split(/\s+/).slice(0, 6).join(' ');
    const effectiveTitle =
      trimmedTitle ||
      (autoTitleWords.length > 42 ? `${autoTitleWords.slice(0, 42)}...` : autoTitleWords) ||
      'वॉइस नोट';

    if (editingNote) {
      const existingTags = editingNote.tags?.length ? editingNote.tags : ['General'];
      const updatedTags =
        usedVoiceInNote && !existingTags.includes('Voice')
          ? [...existingTags, 'Voice']
          : existingTags;
      const updated = notes.map((n) =>
        n.id === editingNote.id
          ? {
              ...n,
              title: effectiveTitle,
              content: noteContent,
              category: noteCategory,
              color: noteColor,
              tags: updatedTags,
              updatedAt: Date.now(),
            }
          : n
      );
      setNotes(updated);
      db.saveNotes(updated);
    } else {
      const newN: Note = {
        id: makeId('n'),
        title: effectiveTitle,
        content: noteContent,
        category: noteCategory,
        tags: usedVoiceInNote ? ['Voice', 'General'] : ['General'],
        color: noteColor,
        isPinned: false,
        isFavorite: false,
        isArchived: false,
        isTrashed: false,
        isLocked: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      const updated = [newN, ...notes];
      setNotes(updated);
      db.saveNotes(updated);
    }
    syncProfileCountsIfSignedIn();
    setNoteTitle('');
    setNoteContent('');
    setUsedVoiceInNote(false);
    setEditingNote(null);
    setIsNoteDialogOpen(false);
  };

  const handleDeleteNote = (id: string) => {
    if (speakingNoteId === id) {
      stopSpeaking();
      setSpeakingNoteId(null);
    }
    const updated = notes.filter((n) => n.id !== id);
    setNotes(updated);
    db.saveNotes(updated);
    syncProfileCountsIfSignedIn();
  };

  const handleTogglePinNote = (id: string) => {
    const updated = notes.map((n) => (n.id === id ? { ...n, isPinned: !n.isPinned } : n));
    setNotes(updated);
    db.saveNotes(updated);
  };

  const handleToggleFavNote = (id: string) => {
    const updated = notes.map((n) => (n.id === id ? { ...n, isFavorite: !n.isFavorite } : n));
    setNotes(updated);
    db.saveNotes(updated);
  };

  // Task Handlers
  const openTaskDialog = (options?: {
    task?: Task;
    preset?: DailyReminderPreset;
    dailyDefault?: boolean;
  }) => {
    if (options?.task) {
      const t = options.task;
      setEditingTask(t);
      setTaskTitle(t.title);
      setTaskPriority(t.priority);
      setTaskCategory(t.category);
      setTaskDueDate(t.dueDate || todayStr);
      setTaskDueTime(t.dueTime || '09:00');
      setTaskRecurrence(t.recurrence || 'none');
      setTaskReminderEnabled(Boolean(t.reminderEnabled));
    } else if (options?.preset) {
      const p = options.preset;
      setEditingTask(null);
      setTaskTitle(p.title);
      setTaskPriority(p.priority);
      setTaskCategory(p.category);
      setTaskDueDate(todayStr);
      setTaskDueTime(p.defaultTime);
      setTaskRecurrence('daily');
      setTaskReminderEnabled(true);
    } else {
      const daily = Boolean(options?.dailyDefault);
      setEditingTask(null);
      setTaskTitle('');
      setTaskPriority(daily ? 'high' : 'medium');
      setTaskCategory(daily ? 'Health' : 'Personal');
      setTaskDueDate(todayStr);
      setTaskDueTime('09:00');
      setTaskRecurrence(daily ? 'daily' : 'none');
      setTaskReminderEnabled(daily);
    }
    setIsTaskDialogOpen(true);
  };

  const handleSaveTask = () => {
    if (!taskTitle.trim()) return;

    const cleanTitle = taskTitle.trim();
    const shouldRemind = taskReminderEnabled || taskRecurrence === 'daily';

    if (editingTask) {
      const updatedTasks = tasks.map((t) =>
        t.id === editingTask.id
          ? {
              ...t,
              title: cleanTitle,
              dueDate: taskDueDate,
              dueTime: shouldRemind || taskDueTime ? taskDueTime : undefined,
              priority: taskPriority,
              category: taskCategory,
              recurrence: taskRecurrence,
              reminderEnabled: shouldRemind,
            }
          : t
      );
      setTasks(updatedTasks);
      db.saveTasks(updatedTasks);

      // Sync linked reminder
      const existingLinked = reminders.find((r) => r.linkedTaskId === editingTask.id);
      let updatedReminders = reminders;
      if (shouldRemind) {
        if (existingLinked) {
          updatedReminders = reminders.map((r) =>
            r.linkedTaskId === editingTask.id
              ? {
                  ...r,
                  title: cleanTitle,
                  date: taskDueDate,
                  time: taskDueTime || '09:00',
                  recurrence: taskRecurrence,
                  category: taskCategory,
                }
              : r
          );
        } else {
          updatedReminders = [
            {
              id: makeId('r'),
              title: cleanTitle,
              date: taskDueDate,
              time: taskDueTime || '09:00',
              recurrence: taskRecurrence,
              category: taskCategory,
              completed: isTaskDoneForDate(editingTask, todayStr),
              completedDates: editingTask.completedDates,
              linkedTaskId: editingTask.id,
            },
            ...reminders,
          ];
        }
      } else if (existingLinked) {
        updatedReminders = reminders.filter((r) => r.linkedTaskId !== editingTask.id);
      }
      setReminders(updatedReminders);
      db.saveReminders(updatedReminders);
    } else {
      const newTaskId = makeId('t');
      const newT: Task = {
        id: newTaskId,
        title: cleanTitle,
        dueDate: taskDueDate,
        dueTime: shouldRemind || taskDueTime ? taskDueTime : undefined,
        priority: taskPriority,
        category: taskCategory,
        recurrence: taskRecurrence,
        completed: false,
        completedDates: [],
        reminderEnabled: shouldRemind,
        checklist: [],
        createdAt: Date.now(),
      };
      const updatedTasks = [newT, ...tasks];
      setTasks(updatedTasks);
      db.saveTasks(updatedTasks);

      if (shouldRemind) {
        const newReminder: Reminder = {
          id: makeId('r'),
          title: cleanTitle,
          date: taskDueDate,
          time: taskDueTime || '09:00',
          recurrence: taskRecurrence,
          category: taskCategory,
          completed: false,
          completedDates: [],
          linkedTaskId: newTaskId,
        };
        const updatedReminders = [newReminder, ...reminders];
        setReminders(updatedReminders);
        db.saveReminders(updatedReminders);
      }
    }

    syncProfileCountsIfSignedIn();
    setTaskTitle('');
    setEditingTask(null);
    setIsTaskDialogOpen(false);
  };

  const handleToggleTask = (id: string) => {
    const updatedTasks = tasks.map((t) => (t.id === id ? toggleTaskForDate(t, todayStr) : t));
    setTasks(updatedTasks);
    db.saveTasks(updatedTasks);

    const hasLinkedReminder = reminders.some((r) => r.linkedTaskId === id);
    if (hasLinkedReminder) {
      const targetTask = updatedTasks.find((t) => t.id === id);
      const doneToday = targetTask ? isTaskDoneForDate(targetTask, todayStr) : false;
      const updatedReminders = reminders.map((r) => {
        if (r.linkedTaskId !== id) return r;
        const dates = Array.isArray(r.completedDates) ? r.completedDates : [];
        const nextDates = doneToday
          ? Array.from(new Set([...dates, todayStr]))
          : dates.filter((d) => d !== todayStr);
        return { ...r, completed: doneToday, completedDates: nextDates };
      });
      setReminders(updatedReminders);
      db.saveReminders(updatedReminders);
    }
  };

  const handleDeleteTask = (id: string) => {
    const updatedTasks = tasks.filter((t) => t.id !== id);
    setTasks(updatedTasks);
    db.saveTasks(updatedTasks);

    if (reminders.some((r) => r.linkedTaskId === id)) {
      const updatedReminders = reminders.filter((r) => r.linkedTaskId !== id);
      setReminders(updatedReminders);
      db.saveReminders(updatedReminders);
    }
    syncProfileCountsIfSignedIn();
  };

  // Habit Handlers
  const handleToggleHabitToday = (id: string) => {
    const updated = habits.map((h) => {
      if (h.id !== id) return h;
      const alreadyDone = h.completedDates.includes(todayStr);
      const newDates = alreadyDone
        ? h.completedDates.filter((d) => d !== todayStr)
        : [...h.completedDates, todayStr];
      const newStreak = alreadyDone ? Math.max(0, h.streak - 1) : h.streak + 1;
      return { ...h, completedDates: newDates, streak: newStreak };
    });
    setHabits(updated);
    db.saveHabits(updated);
  };

  const handleAddHabit = () => {
    if (!newHabitName.trim()) return;
    const newH: Habit = {
      id: makeId('h'),
      name: newHabitName.trim(),
      category: 'General',
      frequency: 'daily',
      streak: 0,
      completedDates: [],
      createdAt: Date.now(),
    };
    const updated = [...habits, newH];
    setHabits(updated);
    db.saveHabits(updated);
    setNewHabitName('');
  };

  const handleDeleteHabit = (id: string) => {
    const updated = habits.filter((h) => h.id !== id);
    setHabits(updated);
    db.saveHabits(updated);
  };

  // List Handlers
  const handleCreateList = () => {
    if (!newListName.trim()) return;
    const newList: ShoppingList = {
      id: makeId('l'),
      name: newListName.trim(),
      items: [],
      createdAt: Date.now(),
    };
    const updated = [newList, ...lists];
    setLists(updated);
    db.saveLists(updated);
    setNewListName('');
  };

  const handleDeleteList = (listId: string) => {
    const updated = lists.filter((l) => l.id !== listId);
    setLists(updated);
    db.saveLists(updated);
  };

  const handleToggleListItem = (listId: string, itemId: string) => {
    const updated = lists.map((list) =>
      list.id === listId
        ? {
            ...list,
            items: list.items.map((item) =>
              item.id === itemId ? { ...item, purchased: !item.purchased } : item
            ),
          }
        : list
    );
    setLists(updated);
    db.saveLists(updated);
  };

  const handleAddListItem = (listId: string) => {
    const draft = listItemDrafts[listId] || { text: '', qty: '' };
    if (!draft.text.trim()) return;
    const updated = lists.map((list) =>
      list.id === listId
        ? {
            ...list,
            items: [
              ...list.items,
              {
                id: makeId('li'),
                text: draft.text.trim(),
                quantity: draft.qty.trim() || '1',
                purchased: false,
              },
            ],
          }
        : list
    );
    setLists(updated);
    db.saveLists(updated);
    setListItemDrafts((prev) => ({ ...prev, [listId]: { text: '', qty: '' } }));
  };

  const handleDeleteListItem = (listId: string, itemId: string) => {
    const updated = lists.map((list) =>
      list.id === listId
        ? { ...list, items: list.items.filter((item) => item.id !== itemId) }
        : list
    );
    setLists(updated);
    db.saveLists(updated);
  };

  // Reminder Handlers
  const handleAddReminder = (override?: {
    title?: string;
    time?: string;
    recurrence?: Reminder['recurrence'];
    category?: string;
  }) => {
    const finalTitle = (override?.title ?? reminderTitle).trim();
    if (!finalTitle) return;
    const finalTime = override?.time ?? reminderTime;
    const finalRecurrence = override?.recurrence ?? reminderRecurrence;
    const finalCategory = override?.category ?? reminderCategory;

    const newTaskId = makeId('t');
    const newR: Reminder = {
      id: makeId('r'),
      title: finalTitle,
      date: todayStr,
      time: finalTime,
      recurrence: finalRecurrence,
      category: finalCategory,
      completed: false,
      completedDates: [],
      linkedTaskId: newTaskId,
    };
    const updatedReminders = [newR, ...reminders];
    setReminders(updatedReminders);
    db.saveReminders(updatedReminders);

    // Also add into Tasks so recurring daily reminders appear in Productivity/Tasks
    const newTask: Task = {
      id: newTaskId,
      title: finalTitle,
      dueDate: todayStr,
      dueTime: finalTime,
      priority: finalCategory === 'Health' ? 'high' : 'medium',
      category: (['Personal', 'Work', 'Shopping', 'Study', 'Health', 'Custom'].includes(finalCategory)
        ? finalCategory
        : 'Personal') as Task['category'],
      recurrence: finalRecurrence,
      completed: false,
      completedDates: [],
      reminderEnabled: true,
      checklist: [],
      createdAt: Date.now(),
    };
    const updatedTasks = [newTask, ...tasks];
    setTasks(updatedTasks);
    db.saveTasks(updatedTasks);
    syncProfileCountsIfSignedIn();

    if (!override?.title) {
      setReminderTitle('');
    }
  };

  const handleToggleReminder = (id: string) => {
    const updatedReminders = reminders.map((r) =>
      r.id === id ? toggleReminderForDate(r, todayStr) : r
    );
    setReminders(updatedReminders);
    db.saveReminders(updatedReminders);

    const toggled = updatedReminders.find((r) => r.id === id);
    if (toggled?.linkedTaskId) {
      const doneToday = isReminderDoneForDate(toggled, todayStr);
      const updatedTasks = tasks.map((t) => {
        if (t.id !== toggled.linkedTaskId) return t;
        const dates = Array.isArray(t.completedDates) ? t.completedDates : [];
        const nextDates = doneToday
          ? Array.from(new Set([...dates, todayStr]))
          : dates.filter((d) => d !== todayStr);
        return { ...t, completed: doneToday, completedDates: nextDates };
      });
      setTasks(updatedTasks);
      db.saveTasks(updatedTasks);
    }
  };

  const handleDeleteReminder = (id: string) => {
    const target = reminders.find((r) => r.id === id);
    const updated = reminders.filter((r) => r.id !== id);
    setReminders(updated);
    db.saveReminders(updated);

    if (target?.linkedTaskId) {
      const updatedTasks = tasks.filter((t) => t.id !== target.linkedTaskId);
      setTasks(updatedTasks);
      db.saveTasks(updatedTasks);
      syncProfileCountsIfSignedIn();
    }
  };

  const activeNotes = notes.filter((n) => !n.isArchived && !n.isTrashed);
  const pinnedNotesCount = activeNotes.filter((n) => n.isPinned).length;
  const favNotesCount = activeNotes.filter((n) => n.isFavorite).length;
  const filteredNotes = activeNotes
    .filter((n) => {
      if (noteFilter === 'pinned') return n.isPinned;
      if (noteFilter === 'favorite') return n.isFavorite;
      return true;
    })
    .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) || b.updatedAt - a.updatedAt);

  const todayTasks = tasks.filter(
    (t) => !isTaskDoneForDate(t, todayStr) && (t.recurrence === 'daily' || t.dueDate <= todayStr)
  );
  const dailyTasks = [...tasks]
    .filter((t) => t.recurrence === 'daily')
    .sort((a, b) => (a.dueTime || '99:99').localeCompare(b.dueTime || '99:99'));
  const upcomingTasks = tasks.filter(
    (t) => !isTaskDoneForDate(t, todayStr) && t.recurrence !== 'daily' && t.dueDate > todayStr
  );
  const completedTasks = tasks.filter((t) => isTaskDoneForDate(t, todayStr));
  const displayedTasks =
    taskFilter === 'today'
      ? todayTasks
      : taskFilter === 'daily'
        ? dailyTasks
        : taskFilter === 'upcoming'
          ? upcomingTasks
          : completedTasks;

  return (
    <div className="space-y-5 pb-24 md:pb-8 animate-fade-in">
      {/* Sub-tab Navigation */}
      <div className="flex overflow-x-auto gap-2 py-1 scrollbar-none">
        {[
          { id: 'notes' as ProductivitySubTab, label: 'मेरे नोट्स', icon: <FileText size={16} /> },
          { id: 'tasks' as ProductivitySubTab, label: 'मेरे टास्क', icon: <CheckSquare size={16} /> },
          { id: 'habits' as ProductivitySubTab, label: 'आदतें', icon: <Flame size={16} /> },
          { id: 'reminders' as ProductivitySubTab, label: 'रिमाइंडर', icon: <Bell size={16} /> },
          { id: 'lists' as ProductivitySubTab, label: 'सूचियां', icon: <ListTodo size={16} /> },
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

      {/* --- NOTES SUB-TAB --- */}
      {subTab === 'notes' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800 flex-1">
              {[
                { id: 'all', label: `सभी (${activeNotes.length})` },
                { id: 'pinned', label: `पिन (${pinnedNotesCount})` },
                { id: 'favorite', label: `पसंदीदा (${favNotesCount})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setNoteFilter(f.id as 'all' | 'pinned' | 'favorite')}
                  className={`pb-2.5 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${
                    noteFilter === f.id
                      ? 'border-[#3B26CC] text-[#3B26CC] dark:text-indigo-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {canUseVoiceNotes && (
                <Button
                  size="sm"
                  variant="secondary"
                  icon={<Mic size={15} />}
                  onClick={() => openNoteDialog(null, true)}
                >
                  बोलकर नोट
                </Button>
              )}
              <Button
                size="sm"
                icon={<Plus size={16} />}
                onClick={() => openNoteDialog(null, false)}
              >
                नया नोट
              </Button>
            </div>
          </div>

          {filteredNotes.length === 0 ? (
            <EmptyState
              title="कोई नोट नहीं मिला"
              description="महत्वपूर्ण विचार, मीटिंग बिंदु या बोलकर त्वरित वॉइस नोट यहाँ सहेजें।"
              icon={<FileText size={28} />}
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {canUseVoiceNotes && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<Mic size={15} />}
                      onClick={() => openNoteDialog(null, true)}
                    >
                      बोलकर नोट बनाएं
                    </Button>
                  )}
                  <Button size="sm" onClick={() => openNoteDialog(null, false)}>
                    नोट बनाएं
                  </Button>
                </div>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredNotes.map((note) => (
                <div
                  key={note.id}
                  className={`rounded-3xl p-4 sm:p-5 border flex flex-col justify-between transition-all ${getNoteCardClass(
                    note.color
                  )}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-bold text-[#3B26CC] dark:text-indigo-300 truncate">
                          {note.category}
                        </span>
                        {note.tags?.includes('Voice') && (
                          <span
                            title="वॉइस नोट"
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-indigo-100/80 dark:bg-indigo-950/70 text-[#3B26CC] dark:text-indigo-300 text-[10px] font-bold"
                          >
                            <Mic size={10} />
                            <span>Voice</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-0.5">
                        {isSpeechSynthesisSupported() && (
                          <button
                            type="button"
                            onClick={() => handleToggleSpeakNote(note)}
                            aria-label={speakingNoteId === note.id ? 'Stop reading note' : 'Read note aloud'}
                            title={speakingNoteId === note.id ? 'रोकें' : 'सुनें'}
                            className={`p-1.5 rounded-xl transition-colors ${
                              speakingNoteId === note.id
                                ? 'text-rose-600 bg-white/80 dark:bg-rose-950/40'
                                : 'text-slate-500 hover:text-[#3B26CC] dark:hover:text-indigo-300'
                            }`}
                          >
                            {speakingNoteId === note.id ? <VolumeX size={15} /> : <Volume2 size={15} />}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleTogglePinNote(note.id)}
                          aria-label="Pin Note"
                          className={`p-1.5 rounded-xl transition-colors ${
                            note.isPinned
                              ? 'text-[#3B26CC] bg-white/80 dark:bg-indigo-950'
                              : 'text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          <Pin size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFavNote(note.id)}
                          aria-label="Favorite Note"
                          className={`p-1.5 rounded-xl transition-colors ${
                            note.isFavorite
                              ? 'text-amber-500 bg-white/80 dark:bg-amber-950/50'
                              : 'text-slate-400 hover:text-amber-500'
                          }`}
                        >
                          <Star size={15} fill={note.isFavorite ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openNoteDialog(note, false)}
                          aria-label="Edit Note"
                          className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-xl"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteNote(note.id)}
                          aria-label="Delete Note"
                          className="p-1.5 text-rose-500 hover:bg-rose-100/60 dark:hover:bg-rose-950/40 rounded-xl"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                    <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1.5">
                      {note.title}
                    </h4>
                    <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap line-clamp-4 leading-relaxed">
                      {note.content}
                    </p>
                  </div>
                  <div className="mt-4 pt-2.5 border-t border-black/5 dark:border-white/10 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <CalendarIcon size={12} />
                      {new Date(note.updatedAt).toLocaleDateString('hi-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </span>
                    {note.isPinned && (
                      <span className="text-[#3B26CC] dark:text-indigo-300 font-semibold">पिन</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* --- TASKS SUB-TAB --- */}
      {subTab === 'tasks' && (
        <div className="space-y-4">
          {/* Quick Setup Bar for Recurring Daily Reminders */}
          <Card className="bg-indigo-50/75 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900/50 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-[#3B26CC] text-white flex items-center justify-center shrink-0">
                  <BellRing size={17} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    दैनिक रिमाइंडर सेटअप (Daily Routine & Health)
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    दवाई, पानी पीने और रोज़मर्रा के कामों के लिए 1-टैप रिमाइंडर लगाएं
                  </p>
                </div>
              </div>

              {isBrowserNotificationSupported() && (
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                    notifPermission === 'granted'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-white dark:bg-slate-900 text-[#3B26CC] dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50'
                  }`}
                >
                  <Bell size={13} />
                  <span>
                    {notifPermission === 'granted' ? 'बेल अलर्ट सक्रिय' : 'अलर्ट अनुमति दें'}
                  </span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {DAILY_REMINDER_PRESETS.map((preset) => {
                const alreadyAdded = tasks.some(
                  (t) =>
                    t.recurrence === 'daily' &&
                    t.title.toLowerCase().includes(preset.shortLabel.toLowerCase().slice(0, 6))
                );
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => openTaskDialog({ preset })}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold whitespace-nowrap border transition-all shrink-0 ${
                      alreadyAdded
                        ? 'bg-white dark:bg-slate-900 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#3B26CC]'
                    }`}
                  >
                    {preset.kind === 'medicine' ? (
                      <Pill size={14} className="text-rose-500" />
                    ) : preset.kind === 'water' ? (
                      <Droplets size={14} className="text-sky-500" />
                    ) : (
                      <HeartPulse size={14} className="text-emerald-500" />
                    )}
                    <span>{preset.shortLabel}</span>
                    <span className="text-[10px] text-slate-400 font-semibold tabular-nums">
                      {formatTime12h(preset.defaultTime)}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => openTaskDialog({ dailyDefault: true })}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold whitespace-nowrap bg-[#3B26CC] text-white hover:bg-[#311FB0] transition-colors shrink-0"
              >
                <Repeat size={13} />
                <span>+ कस्टम दैनिक रिमाइंडर</span>
              </button>
            </div>
          </Card>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 sm:gap-4 border-b border-slate-200 dark:border-slate-800 flex-1 overflow-x-auto scrollbar-none">
              {[
                { id: 'today', label: `आज (${todayTasks.length})` },
                { id: 'daily', label: `दैनिक (${dailyTasks.length})` },
                { id: 'upcoming', label: `आने वाले (${upcomingTasks.length})` },
                { id: 'completed', label: `पूर्ण (${completedTasks.length})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() =>
                    setTaskFilter(f.id as 'today' | 'daily' | 'upcoming' | 'completed')
                  }
                  className={`pb-2.5 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition-colors ${
                    taskFilter === f.id
                      ? 'border-[#3B26CC] text-[#3B26CC] dark:text-indigo-400'
                      : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <Button size="sm" icon={<Plus size={16} />} onClick={() => openTaskDialog()}>
              नया टास्क
            </Button>
          </div>

          {displayedTasks.length === 0 ? (
            <EmptyState
              title="इस सूची में कोई टास्क नहीं"
              description={
                taskFilter === 'daily'
                  ? 'ऊपर दिए गए दवाई या पानी रिमाइंडर बटन दबाकर रोज़ाना का रूटीन सेट करें।'
                  : 'नया कार्य या दैनिक रिमाइंडर जोड़कर अपना दिन व्यवस्थित करें।'
              }
              icon={<CheckSquare size={28} />}
              action={
                <Button
                  size="sm"
                  onClick={() => openTaskDialog({ dailyDefault: taskFilter === 'daily' })}
                >
                  {taskFilter === 'daily' ? 'दैनिक रिमाइंडर जोड़ें' : 'टास्क जोड़ें'}
                </Button>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {displayedTasks.map((task) => {
                const isDoneToday = isTaskDoneForDate(task, todayStr);
                const recurrenceText = getRecurrenceLabel(task.recurrence);
                const completedCount = task.completedDates?.length || 0;
                return (
                  <Card
                    key={task.id}
                    className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 ${
                      isDoneToday ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleToggleTask(task.id)}
                        aria-label="Toggle Task"
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors shrink-0"
                      >
                        {isDoneToday ? (
                          <CheckCircle2 size={24} className="text-emerald-600" />
                        ) : (
                          <Circle size={24} className="text-[#3B26CC] dark:text-indigo-400" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <h4
                          className={`text-sm font-bold text-slate-900 dark:text-slate-100 ${
                            isDoneToday ? 'line-through text-slate-400' : ''
                          }`}
                        >
                          {task.title}
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {recurrenceText ? (
                            <span className="inline-flex items-center gap-1 text-[#3B26CC] dark:text-indigo-300 font-bold">
                              <Repeat size={11} />
                              {recurrenceText}
                            </span>
                          ) : (
                            <span>{task.dueDate}</span>
                          )}
                          {task.dueTime && (
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                              <Clock size={11} />
                              {formatTime12h(task.dueTime)}
                            </span>
                          )}
                          {task.reminderEnabled && (
                            <span
                              title="रिमाइंडर अलर्ट चालू"
                              className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-semibold"
                            >
                              <Bell size={11} />
                            </span>
                          )}
                          <span aria-hidden="true">·</span>
                          <span>{task.category}</span>
                          {task.recurrence === 'daily' && completedCount > 0 && (
                            <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400 font-bold">
                              <Flame size={11} /> {completedCount} दिन
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-xl text-[11px] font-bold ${
                          task.priority === 'high'
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                            : task.priority === 'medium'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        }`}
                      >
                        {task.priority === 'high'
                          ? 'उच्च'
                          : task.priority === 'medium'
                            ? 'मध्यम'
                            : 'कम'}
                      </span>
                      <button
                        type="button"
                        onClick={() => openTaskDialog({ task })}
                        aria-label="Edit Task"
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-[#3B26CC] rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTask(task.id)}
                        aria-label="Delete Task"
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-rose-500 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --- HABITS SUB-TAB --- */}
      {subTab === 'habits' && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">आदत ट्रैकर</h3>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="नई आदत जोड़ें (उदा. 30 मिनट चलना)..."
              value={newHabitName}
              onChange={(e) => setNewHabitName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddHabit()}
              className="flex-1 bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
            />
            <Button onClick={handleAddHabit} disabled={!newHabitName.trim()}>
              जोड़ें
            </Button>
          </div>

          {habits.length === 0 ? (
            <EmptyState
              title="कोई आदत नहीं जोड़ी गई"
              description="रोज़ाना की अच्छी आदतें ऊपर जोड़कर अपनी स्ट्रीक ट्रैक करें।"
              icon={<Flame size={28} />}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {habits.map((habit) => {
                const isCompletedToday = habit.completedDates.includes(todayStr);
                return (
                  <Card key={habit.id} className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                        <span>{habit.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-bold text-amber-600 inline-flex items-center gap-1 tabular-nums">
                          <Flame size={13} /> {habit.streak} दिन स्ट्रीक
                        </span>
                      </div>
                      <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                        {habit.name}
                      </h4>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleHabitToday(habit.id)}
                        aria-label="Toggle Habit"
                        className={`min-w-[44px] min-h-[44px] rounded-2xl flex items-center justify-center transition-all ${
                          isCompletedToday
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200'
                        }`}
                      >
                        <CheckCircle2 size={22} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHabit(habit.id)}
                        aria-label="Delete Habit"
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-rose-500 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* --- REMINDERS SUB-TAB --- */}
      {subTab === 'reminders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">दैनिक रिमाइंडर</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                दवाई, पानी और रोज़ाना के रिमाइंडर हर दिन अपने आप रीसेट होते हैं
              </p>
            </div>
            {isBrowserNotificationSupported() && notifPermission !== 'granted' && (
              <Button
                size="sm"
                variant="secondary"
                icon={<BellRing size={15} />}
                onClick={handleEnableNotifications}
              >
                अलर्ट चालू करें
              </Button>
            )}
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {DAILY_REMINDER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  handleAddReminder({
                    title: preset.title,
                    time: preset.defaultTime,
                    recurrence: 'daily',
                    category: preset.category,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl text-xs font-bold whitespace-nowrap bg-white dark:bg-[#141928] border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-[#3B26CC] transition-colors shrink-0"
              >
                {preset.kind === 'medicine' ? (
                  <Pill size={14} className="text-rose-500" />
                ) : preset.kind === 'water' ? (
                  <Droplets size={14} className="text-sky-500" />
                ) : (
                  <HeartPulse size={14} className="text-emerald-500" />
                )}
                <span>+ {preset.shortLabel} ({formatTime12h(preset.defaultTime)})</span>
              </button>
            ))}
          </div>

          <Card className="space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                placeholder="रिमाइंडर लिखें (उदा. दवाई लेना या पानी पीना)..."
                value={reminderTitle}
                onChange={(e) => setReminderTitle(e.target.value)}
                className="flex-1 bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-2.5 text-sm outline-none focus:border-[#3B26CC]"
              />
              <input
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTime(e.target.value)}
                className="bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-3 py-2.5 text-sm outline-none focus:border-[#3B26CC]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <select
                  value={reminderRecurrence}
                  onChange={(e) => setReminderRecurrence(e.target.value as Reminder['recurrence'])}
                  className="bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-[#3B26CC]"
                >
                  <option value="daily">रोज़ाना (Daily)</option>
                  <option value="weekly">साप्ताहिक (Weekly)</option>
                  <option value="monthly">मासिक (Monthly)</option>
                  <option value="none">केवल एक बार</option>
                </select>
                <select
                  value={reminderCategory}
                  onChange={(e) => setReminderCategory(e.target.value)}
                  className="bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold outline-none focus:border-[#3B26CC]"
                >
                  <option value="Health">स्वास्थ्य (Health)</option>
                  <option value="Personal">व्यक्तिगत (Personal)</option>
                  <option value="Work">कार्य (Work)</option>
                  <option value="Study">पढ़ाई (Study)</option>
                </select>
              </div>
              <Button size="sm" onClick={() => handleAddReminder()} icon={<Plus size={16} />}>
                रिमाइंडर जोड़ें
              </Button>
            </div>
          </Card>

          <div className="space-y-2.5">
            {reminders.map((r) => {
              const isDoneToday = isReminderDoneForDate(r, todayStr);
              const recLabel = getRecurrenceLabel(r.recurrence);
              return (
                <Card key={r.id} className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleReminder(r.id)}
                    className="flex items-center gap-3 text-left flex-1 min-w-0"
                  >
                    {isDoneToday ? (
                      <CheckCircle2 size={22} className="text-emerald-600 shrink-0" />
                    ) : (
                      <Circle size={22} className="text-[#3B26CC] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-bold truncate ${
                          isDoneToday
                            ? 'line-through text-slate-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {r.title}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums flex items-center gap-2 mt-0.5">
                        <span className="font-semibold text-[#3B26CC] dark:text-indigo-300">
                          {formatTime12h(r.time) || r.time}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{recLabel || r.date}</span>
                        <span aria-hidden="true">·</span>
                        <span>{r.category}</span>
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteReminder(r.id)}
                    aria-label="Delete Reminder"
                    className="p-2 text-slate-400 hover:text-rose-500 rounded-xl"
                  >
                    <Trash2 size={16} />
                  </button>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* --- LISTS SUB-TAB --- */}
      {subTab === 'lists' && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">खरीदारी और सूचियां</h3>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="नई सूची का नाम (उदा. घर का राशन, यात्रा पैकिंग)..."
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateList()}
              className="flex-1 bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
            />
            <Button onClick={handleCreateList} disabled={!newListName.trim()} icon={<Plus size={16} />}>
              नई सूची
            </Button>
          </div>

          {lists.length === 0 ? (
            <EmptyState
              title="कोई सूची नहीं मिली"
              description="खरीदारी या कामों की नई सूची ऊपर बनाएं।"
              icon={<ListTodo size={28} />}
            />
          ) : (
            <div className="space-y-4">
              {lists.map((list) => {
                const draft = listItemDrafts[list.id] || { text: '', qty: '' };
                return (
                  <Card key={list.id} className="space-y-3">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h4 className="text-base font-bold text-slate-900 dark:text-white truncate">
                        {list.name}
                      </h4>
                      <button
                        type="button"
                        onClick={() => handleDeleteList(list.id)}
                        aria-label="Delete List"
                        className="p-1.5 text-slate-400 hover:text-rose-500 rounded-xl"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="नया सामान जोड़ें..."
                        value={draft.text}
                        onChange={(e) =>
                          setListItemDrafts((prev) => ({
                            ...prev,
                            [list.id]: { ...draft, text: e.target.value },
                          }))
                        }
                        onKeyDown={(e) => e.key === 'Enter' && handleAddListItem(list.id)}
                        className="flex-1 bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#3B26CC]"
                      />
                      <input
                        type="text"
                        placeholder="मात्रा"
                        value={draft.qty}
                        onChange={(e) =>
                          setListItemDrafts((prev) => ({
                            ...prev,
                            [list.id]: { ...draft, qty: e.target.value },
                          }))
                        }
                        onKeyDown={(e) => e.key === 'Enter' && handleAddListItem(list.id)}
                        className="w-20 bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#3B26CC]"
                      />
                      <Button
                        size="sm"
                        disabled={!draft.text.trim()}
                        onClick={() => handleAddListItem(list.id)}
                      >
                        जोड़ें
                      </Button>
                    </div>

                    {list.items.length === 0 ? (
                      <p className="text-xs text-slate-400 py-2 text-center">इस सूची में कोई आइटम नहीं है।</p>
                    ) : (
                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {list.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-2 py-2 px-1 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl"
                          >
                            <button
                              type="button"
                              onClick={() => handleToggleListItem(list.id, item.id)}
                              className="flex items-center gap-2.5 text-sm text-left flex-1 min-w-0"
                            >
                              {item.purchased ? (
                                <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                              ) : (
                                <Circle size={18} className="text-slate-400 shrink-0" />
                              )}
                              <span
                                className={`truncate ${
                                  item.purchased
                                    ? 'line-through text-slate-400 font-medium'
                                    : 'text-slate-800 dark:text-slate-200 font-medium'
                                }`}
                              >
                                {item.text}
                              </span>
                            </button>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-xs font-semibold text-slate-500 tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDeleteListItem(list.id, item.id)}
                                aria-label="Delete Item"
                                className="p-1 text-slate-400 hover:text-rose-500 rounded-lg"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Note Dialog */}
      <Dialog
        isOpen={isNoteDialogOpen}
        onClose={() => setIsNoteDialogOpen(false)}
        title={editingNote ? 'नोट संपादित करें' : 'नया नोट बनाएं'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              शीर्षक (Title)
            </label>
            <input
              type="text"
              placeholder="नोट का शीर्षक दर्ज करें..."
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                श्रेणी (Category)
              </label>
              <select
                value={noteCategory}
                onChange={(e) => setNoteCategory(e.target.value)}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              >
                <option value="Personal">Personal</option>
                <option value="Work">Work</option>
                <option value="Study">Study</option>
                <option value="Ideas">Ideas</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                कार्ड रंग (Color)
              </label>
              <div className="flex items-center gap-2 pt-2">
                {NOTE_PALETTES.map((p) => (
                  <button
                    key={p.hex}
                    type="button"
                    onClick={() => setNoteColor(p.hex)}
                    title={p.label}
                    style={{ backgroundColor: p.hex }}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      noteColor.toLowerCase() === p.hex.toLowerCase()
                        ? 'border-[#3B26CC] scale-110'
                        : 'border-slate-300'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
          <VoiceNoteRecorder
            isOpen={isNoteDialogOpen}
            autoStartTrigger={voiceAutoTrigger}
            onAppendText={handleAppendVoiceText}
            onVoiceCaptured={() => setUsedVoiceInNote(true)}
          />

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              सामग्री (Content)
            </label>
            <textarea
              rows={5}
              placeholder="यहाँ अपने विचार लिखें या ऊपर माइक दबाकर बोलें..."
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC] resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsNoteDialogOpen(false)}>
              रद्द करें
            </Button>
            <Button
              disabled={!noteTitle.trim() && !noteContent.trim()}
              onClick={handleSaveNote}
            >
              सहेजें
            </Button>
          </div>
        </div>
      </Dialog>

      {/* Task / Recurring Reminder Dialog */}
      <Dialog
        isOpen={isTaskDialogOpen}
        onClose={() => {
          setIsTaskDialogOpen(false);
          setEditingTask(null);
        }}
        title={editingTask ? 'टास्क / रिमाइंडर संपादित करें' : 'नया टास्क या दैनिक रिमाइंडर जोड़ें'}
      >
        <div className="space-y-4">
          {!editingTask && (
            <div>
              <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                त्वरित दैनिक प्रीसेट चुनें (Quick Presets):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DAILY_REMINDER_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setTaskTitle(p.title);
                      setTaskDueTime(p.defaultTime);
                      setTaskCategory(p.category);
                      setTaskPriority(p.priority);
                      setTaskRecurrence('daily');
                      setTaskReminderEnabled(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-indigo-50 text-[#3B26CC] hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 transition-colors"
                  >
                    {p.kind === 'medicine' ? (
                      <Pill size={12} />
                    ) : p.kind === 'water' ? (
                      <Droplets size={12} />
                    ) : (
                      <HeartPulse size={12} />
                    )}
                    <span>{p.shortLabel}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              टास्क / रिमाइंडर शीर्षक
            </label>
            <input
              type="text"
              placeholder="उदा. सुबह की दवाई लेना या पानी पीना..."
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                दोहराव (Recurrence)
              </label>
              <select
                value={taskRecurrence}
                onChange={(e) => {
                  const val = e.target.value as Task['recurrence'];
                  setTaskRecurrence(val);
                  if (val === 'daily') {
                    setTaskReminderEnabled(true);
                  }
                }}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              >
                <option value="none">एक बार (Once)</option>
                <option value="daily">रोज़ाना (Daily)</option>
                <option value="weekly">साप्ताहिक (Weekly)</option>
                <option value="monthly">मासिक (Monthly)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                रिमाइंडर समय (Time)
              </label>
              <input
                type="time"
                value={taskDueTime}
                onChange={(e) => setTaskDueTime(e.target.value)}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                प्राथमिकता
              </label>
              <select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as 'low' | 'medium' | 'high')}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              >
                <option value="low">कम (Low)</option>
                <option value="medium">मध्यम (Medium)</option>
                <option value="high">उच्च (High)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                श्रेणी
              </label>
              <select
                value={taskCategory}
                onChange={(e) => setTaskCategory(e.target.value as Task['category'])}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              >
                <option value="Health">स्वास्थ्य (Health)</option>
                <option value="Personal">व्यक्तिगत (Personal)</option>
                <option value="Work">कार्य (Work)</option>
                <option value="Shopping">खरीदारी (Shopping)</option>
                <option value="Study">पढ़ाई (Study)</option>
                <option value="Custom">अन्य (Custom)</option>
              </select>
            </div>
          </div>

          {taskRecurrence !== 'daily' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                नियत तिथि
              </label>
              <input
                type="date"
                value={taskDueDate}
                onChange={(e) => setTaskDueDate(e.target.value)}
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              />
            </div>
          )}

          <label className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-100 dark:border-indigo-900/50 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <Bell size={16} className="text-[#3B26CC] dark:text-indigo-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  रिमाइंडर अलर्ट चालू रखें
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  निर्धारित समय पर ऐप अलर्ट और रिमाइंडर सूची में दिखाएं
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={taskReminderEnabled || taskRecurrence === 'daily'}
              onChange={(e) => setTaskReminderEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#3B26CC] rounded"
            />
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setIsTaskDialogOpen(false);
                setEditingTask(null);
              }}
            >
              रद्द करें
            </Button>
            <Button disabled={!taskTitle.trim()} onClick={handleSaveTask}>
              {editingTask ? 'अपडेट करें' : 'सहेजें'}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};
