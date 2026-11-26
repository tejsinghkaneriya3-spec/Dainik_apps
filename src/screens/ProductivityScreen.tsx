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
} from 'lucide-react';
import { db } from '../storage/db';
import { Card, Button, Dialog, EmptyState } from '../components/UI';
import { Note, Task, Habit, Reminder, ShoppingList, ProductivitySubTab } from '../types';

interface ProductivityScreenProps {
  initialSubTab?: ProductivitySubTab;
}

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

  // Tasks state
  const [tasks, setTasks] = useState<Task[]>(db.getTasks());
  const [taskFilter, setTaskFilter] = useState<'today' | 'upcoming' | 'completed'>('today');
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [taskCategory, setTaskCategory] = useState<'Personal' | 'Work' | 'Shopping' | 'Study' | 'Custom'>('Personal');
  const [taskDueDate, setTaskDueDate] = useState(new Date().toISOString().split('T')[0]);

  // Habits state
  const [habits, setHabits] = useState<Habit[]>(db.getHabits());
  const [newHabitName, setNewHabitName] = useState('');

  // Lists state
  const [lists, setLists] = useState<ShoppingList[]>(db.getLists());
  const [newListItemText, setNewListItemText] = useState('');
  const [newListItemQty, setNewListItemQty] = useState('');

  // Reminders state
  const [reminders, setReminders] = useState<Reminder[]>(db.getReminders());
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderTime, setReminderTime] = useState('09:00');

  const todayStr = new Date().toISOString().split('T')[0];

  // Note Handlers
  const handleSaveNote = () => {
    if (!noteTitle.trim()) return;
    if (editingNote) {
      const updated = notes.map((n) =>
        n.id === editingNote.id
          ? {
              ...n,
              title: noteTitle,
              content: noteContent,
              category: noteCategory,
              color: noteColor,
              updatedAt: Date.now(),
            }
          : n
      );
      setNotes(updated);
      db.saveNotes(updated);
    } else {
      const newN: Note = {
        id: 'n_' + Date.now(),
        title: noteTitle,
        content: noteContent,
        category: noteCategory,
        tags: ['General'],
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
    setNoteTitle('');
    setNoteContent('');
    setEditingNote(null);
    setIsNoteDialogOpen(false);
  };

  const handleDeleteNote = (id: string) => {
    const updated = notes.filter((n) => n.id !== id);
    setNotes(updated);
    db.saveNotes(updated);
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
  const handleSaveTask = () => {
    if (!taskTitle.trim()) return;
    const newT: Task = {
      id: 't_' + Date.now(),
      title: taskTitle,
      dueDate: taskDueDate,
      priority: taskPriority,
      category: taskCategory,
      recurrence: 'none',
      completed: false,
      checklist: [],
      createdAt: Date.now(),
    };
    const updated = [newT, ...tasks];
    setTasks(updated);
    db.saveTasks(updated);
    setTaskTitle('');
    setIsTaskDialogOpen(false);
  };

  const handleToggleTask = (id: string) => {
    const updated = tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t));
    setTasks(updated);
    db.saveTasks(updated);
  };

  const handleDeleteTask = (id: string) => {
    const updated = tasks.filter((t) => t.id !== id);
    setTasks(updated);
    db.saveTasks(updated);
  };

  // Habit Handlers
  const handleToggleHabitToday = (id: string) => {
    const updated = habits.map((h) => {
      const alreadyDone = h.completedDates.includes(todayStr);
      const newDates = alreadyDone
        ? h.completedDates.filter((d) => d !== todayStr)
        : [...h.completedDates, todayStr];
      const newStreak = alreadyDone ? Math.max(0, h.streak - 1) : h.streak + 1;
      return h.id === id ? { ...h, completedDates: newDates, streak: newStreak } : h;
    });
    setHabits(updated);
    db.saveHabits(updated);
  };

  const handleAddHabit = () => {
    if (!newHabitName.trim()) return;
    const newH: Habit = {
      id: 'h_' + Date.now(),
      name: newHabitName,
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

  // List Handlers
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
    if (!newListItemText.trim()) return;
    const updated = lists.map((list) =>
      list.id === listId
        ? {
            ...list,
            items: [
              ...list.items,
              {
                id: 'li_' + Date.now(),
                text: newListItemText.trim(),
                quantity: newListItemQty.trim() || '1',
                purchased: false,
              },
            ],
          }
        : list
    );
    setLists(updated);
    db.saveLists(updated);
    setNewListItemText('');
    setNewListItemQty('');
  };

  // Reminder Handlers
  const handleAddReminder = () => {
    if (!reminderTitle.trim()) return;
    const newR: Reminder = {
      id: 'r_' + Date.now(),
      title: reminderTitle.trim(),
      date: todayStr,
      time: reminderTime,
      recurrence: 'daily',
      category: 'Personal',
      completed: false,
    };
    const updated = [newR, ...reminders];
    setReminders(updated);
    db.saveReminders(updated);
    setReminderTitle('');
  };

  const handleToggleReminder = (id: string) => {
    const updated = reminders.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r));
    setReminders(updated);
    db.saveReminders(updated);
  };

  const handleDeleteReminder = (id: string) => {
    const updated = reminders.filter((r) => r.id !== id);
    setReminders(updated);
    db.saveReminders(updated);
  };

  const activeNotes = notes.filter((n) => !n.isArchived && !n.isTrashed);
  const pinnedNotesCount = activeNotes.filter((n) => n.isPinned).length;
  const favNotesCount = activeNotes.filter((n) => n.isFavorite).length;
  const filteredNotes = activeNotes.filter((n) => {
    if (noteFilter === 'pinned') return n.isPinned;
    if (noteFilter === 'favorite') return n.isFavorite;
    return true;
  });

  const todayTasks = tasks.filter((t) => !t.completed && t.dueDate <= todayStr);
  const upcomingTasks = tasks.filter((t) => !t.completed && t.dueDate > todayStr);
  const completedTasks = tasks.filter((t) => t.completed);
  const displayedTasks =
    taskFilter === 'today'
      ? todayTasks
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

            <Button
              size="sm"
              icon={<Plus size={16} />}
              onClick={() => {
                setEditingNote(null);
                setNoteTitle('');
                setNoteContent('');
                setNoteCategory('Personal');
                setNoteColor('#EEF2FF');
                setIsNoteDialogOpen(true);
              }}
            >
              नया नोट
            </Button>
          </div>

          {filteredNotes.length === 0 ? (
            <EmptyState
              title="कोई नोट नहीं मिला"
              description="महत्वपूर्ण विचार, मीटिंग बिंदु या घरेलू सूची यहाँ सहेजें।"
              icon={<FileText size={28} />}
              action={
                <Button size="sm" onClick={() => setIsNoteDialogOpen(true)}>
                  नोट बनाएं
                </Button>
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
                      <span className="text-xs font-bold text-[#3B26CC] dark:text-indigo-300">
                        {note.category}
                      </span>
                      <div className="flex items-center gap-0.5">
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
                          onClick={() => {
                            setEditingNote(note);
                            setNoteTitle(note.title);
                            setNoteContent(note.content);
                            setNoteCategory(note.category);
                            setNoteColor(note.color || '#EEF2FF');
                            setIsNoteDialogOpen(true);
                          }}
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
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800 flex-1">
              {[
                { id: 'today', label: `आज (${todayTasks.length})` },
                { id: 'upcoming', label: `आने वाले (${upcomingTasks.length})` },
                { id: 'completed', label: `पूर्ण (${completedTasks.length})` },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTaskFilter(f.id as 'today' | 'upcoming' | 'completed')}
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

            <Button size="sm" icon={<Plus size={16} />} onClick={() => setIsTaskDialogOpen(true)}>
              नया टास्क
            </Button>
          </div>

          {displayedTasks.length === 0 ? (
            <EmptyState
              title="इस सूची में कोई टास्क नहीं"
              description="नया कार्य जोड़कर अपना दिन व्यवस्थित करें।"
              icon={<CheckSquare size={28} />}
              action={
                <Button size="sm" onClick={() => setIsTaskDialogOpen(true)}>
                  टास्क जोड़ें
                </Button>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {displayedTasks.map((task) => (
                <Card
                  key={task.id}
                  className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 ${
                    task.completed ? 'opacity-65' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task.id)}
                      aria-label="Toggle Task"
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-2xl hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors shrink-0"
                    >
                      {task.completed ? (
                        <CheckCircle2 size={24} className="text-emerald-600" />
                      ) : (
                        <Circle size={24} className="text-[#3B26CC] dark:text-indigo-400" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <h4
                        className={`text-sm font-bold text-slate-900 dark:text-slate-100 ${
                          task.completed ? 'line-through text-slate-400' : ''
                        }`}
                      >
                        {task.title}
                      </h4>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        <span>{task.dueDate}</span>
                        <span aria-hidden="true">·</span>
                        <span>{task.category}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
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
                      onClick={() => handleDeleteTask(task.id)}
                      aria-label="Delete Task"
                      className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-rose-500 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"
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
              className="flex-1 bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
            />
            <Button onClick={handleAddHabit}>जोड़ें</Button>
          </div>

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
                  <button
                    type="button"
                    onClick={() => handleToggleHabitToday(habit.id)}
                    aria-label="Toggle Habit"
                    className={`min-w-[48px] min-h-[48px] rounded-2xl flex items-center justify-center transition-all shrink-0 ${
                      isCompletedToday
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 hover:bg-slate-200'
                    }`}
                  >
                    <CheckCircle2 size={24} />
                  </button>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* --- REMINDERS SUB-TAB --- */}
      {subTab === 'reminders' && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">दैनिक रिमाइंडर</h3>
          <Card className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              placeholder="रिमाइंडर लिखें (उदा. दवाई लेना)..."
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
            <Button onClick={handleAddReminder} icon={<Plus size={16} />}>
              जोड़ें
            </Button>
          </Card>

          <div className="space-y-2.5">
            {reminders.map((r) => (
              <Card key={r.id} className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleToggleReminder(r.id)}
                  className="flex items-center gap-3 text-left flex-1 min-w-0"
                >
                  {r.completed ? (
                    <CheckCircle2 size={22} className="text-emerald-600 shrink-0" />
                  ) : (
                    <Circle size={22} className="text-[#3B26CC] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-bold truncate ${
                        r.completed
                          ? 'line-through text-slate-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {r.title}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {r.date} · {r.time} · {r.recurrence}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteReminder(r.id)}
                  className="p-2 text-slate-400 hover:text-rose-500 rounded-xl"
                >
                  <Trash2 size={16} />
                </button>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* --- LISTS SUB-TAB --- */}
      {subTab === 'lists' && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">खरीदारी और सूचियां</h3>
          <div className="space-y-4">
            {lists.map((list) => (
              <Card key={list.id} className="space-y-3">
                <h4 className="text-base font-bold text-slate-900 dark:text-white pb-2 border-b border-slate-100 dark:border-slate-800">
                  {list.name}
                </h4>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="नया सामान जोड़ें..."
                    value={newListItemText}
                    onChange={(e) => setNewListItemText(e.target.value)}
                    className="flex-1 bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#3B26CC]"
                  />
                  <input
                    type="text"
                    placeholder="मात्रा"
                    value={newListItemQty}
                    onChange={(e) => setNewListItemQty(e.target.value)}
                    className="w-20 bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs outline-none focus:border-[#3B26CC]"
                  />
                  <Button size="sm" onClick={() => handleAddListItem(list.id)}>
                    जोड़ें
                  </Button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {list.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleToggleListItem(list.id, item.id)}
                      className="w-full flex items-center justify-between text-sm py-2.5 px-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl"
                    >
                      <div className="flex items-center gap-2.5">
                        {item.purchased ? (
                          <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                        ) : (
                          <Circle size={18} className="text-slate-400 shrink-0" />
                        )}
                        <span
                          className={
                            item.purchased
                              ? 'line-through text-slate-400 font-medium'
                              : 'text-slate-800 dark:text-slate-200 font-medium'
                          }
                        >
                          {item.text}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-slate-500 tabular-nums">
                        {item.quantity}
                      </span>
                    </button>
                  ))}
                </div>
              </Card>
            ))}
          </div>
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
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              सामग्री (Content)
            </label>
            <textarea
              rows={5}
              placeholder="यहाँ अपने विचार या नोट्स लिखें..."
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC] resize-none"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsNoteDialogOpen(false)}>
              रद्द करें
            </Button>
            <Button onClick={handleSaveNote}>सहेजें</Button>
          </div>
        </div>
      </Dialog>

      {/* Task Dialog */}
      <Dialog
        isOpen={isTaskDialogOpen}
        onClose={() => setIsTaskDialogOpen(false)}
        title="नया टास्क जोड़ें"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              टास्क शीर्षक
            </label>
            <input
              type="text"
              placeholder="उदा. बिजली बिल भरना..."
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
            />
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
                onChange={(e) =>
                  setTaskCategory(e.target.value as 'Personal' | 'Work' | 'Shopping' | 'Study' | 'Custom')
                }
                className="w-full bg-[#F4F5FA] dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm outline-none focus:border-[#3B26CC]"
              >
                <option value="Personal">Personal</option>
                <option value="Work">Work</option>
                <option value="Shopping">Shopping</option>
                <option value="Study">Study</option>
              </select>
            </div>
          </div>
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
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsTaskDialogOpen(false)}>
              रद्द करें
            </Button>
            <Button onClick={handleSaveTask}>टास्क जोड़ें</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};
