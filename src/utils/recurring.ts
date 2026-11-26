import { Reminder, Task } from '../types';

export interface DailyReminderPreset {
  id: string;
  shortLabel: string;
  title: string;
  defaultTime: string;
  category: Task['category'];
  priority: Task['priority'];
  kind: 'medicine' | 'water' | 'wellness';
}

export const DAILY_REMINDER_PRESETS: DailyReminderPreset[] = [
  {
    id: 'med_morning',
    shortLabel: 'सुबह की दवाई',
    title: 'सुबह की दवाई लेना (Morning Medication)',
    defaultTime: '09:00',
    category: 'Health',
    priority: 'high',
    kind: 'medicine',
  },
  {
    id: 'water_morning',
    shortLabel: 'पानी पीना (सुबह)',
    title: 'पानी पीना (2 गिलास पानी)',
    defaultTime: '10:00',
    category: 'Health',
    priority: 'medium',
    kind: 'water',
  },
  {
    id: 'water_afternoon',
    shortLabel: 'पानी पीना (दोपहर)',
    title: 'दोपहर हाइड्रेशन - पानी पीना',
    defaultTime: '15:00',
    category: 'Health',
    priority: 'low',
    kind: 'water',
  },
  {
    id: 'med_night',
    shortLabel: 'रात की दवाई',
    title: 'रात की दवाई लेना (Night Medication)',
    defaultTime: '21:30',
    category: 'Health',
    priority: 'high',
    kind: 'medicine',
  },
  {
    id: 'walk_yoga',
    shortLabel: 'योग / सैर',
    title: 'सुबह योग और टहलना (Morning Walk)',
    defaultTime: '06:30',
    category: 'Health',
    priority: 'medium',
    kind: 'wellness',
  },
];

export const getLocalDateStr = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getCurrentTimeHHMM = (date: Date = new Date()): string => {
  const hours = String(date.getHours()).padStart(2, '0');
  const mins = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${mins}`;
};

export const formatTime12h = (hhmm?: string): string => {
  if (!hhmm || !hhmm.includes(':')) return '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
};

export const getRecurrenceLabel = (
  recurrence: 'none' | 'daily' | 'weekly' | 'monthly'
): string => {
  switch (recurrence) {
    case 'daily':
      return 'रोज़ाना';
    case 'weekly':
      return 'साप्ताहिक';
    case 'monthly':
      return 'मासिक';
    default:
      return '';
  }
};

export const isTaskDoneForDate = (task: Task, dateStr: string): boolean => {
  if (task.recurrence === 'daily') {
    if (Array.isArray(task.completedDates)) {
      return task.completedDates.includes(dateStr);
    }
    return task.completed && task.dueDate === dateStr;
  }
  if (task.recurrence === 'weekly' || task.recurrence === 'monthly') {
    if (Array.isArray(task.completedDates) && task.completedDates.includes(dateStr)) {
      return true;
    }
    return task.completed && task.dueDate === dateStr;
  }
  return task.completed;
};

export const toggleTaskForDate = (task: Task, dateStr: string): Task => {
  if (task.recurrence === 'none') {
    return { ...task, completed: !task.completed };
  }

  const baseDates = Array.isArray(task.completedDates)
    ? task.completedDates
    : task.completed && task.dueDate
      ? [task.dueDate]
      : [];

  const alreadyDone = baseDates.includes(dateStr);
  const nextDates = alreadyDone
    ? baseDates.filter((d) => d !== dateStr)
    : [...baseDates, dateStr];

  return {
    ...task,
    completedDates: nextDates,
    completed: !alreadyDone,
  };
};

export const isReminderDoneForDate = (reminder: Reminder, dateStr: string): boolean => {
  if (reminder.recurrence === 'daily') {
    if (Array.isArray(reminder.completedDates)) {
      return reminder.completedDates.includes(dateStr);
    }
    return reminder.completed && reminder.date === dateStr;
  }
  if (reminder.recurrence === 'weekly' || reminder.recurrence === 'monthly') {
    if (Array.isArray(reminder.completedDates) && reminder.completedDates.includes(dateStr)) {
      return true;
    }
    return reminder.completed && reminder.date === dateStr;
  }
  return reminder.completed;
};

export const toggleReminderForDate = (reminder: Reminder, dateStr: string): Reminder => {
  if (reminder.recurrence === 'none') {
    return { ...reminder, completed: !reminder.completed };
  }

  const baseDates = Array.isArray(reminder.completedDates)
    ? reminder.completedDates
    : reminder.completed && reminder.date
      ? [reminder.date]
      : [];

  const alreadyDone = baseDates.includes(dateStr);
  const nextDates = alreadyDone
    ? baseDates.filter((d) => d !== dateStr)
    : [...baseDates, dateStr];

  return {
    ...reminder,
    completedDates: nextDates,
    completed: !alreadyDone,
  };
};

export const isBrowserNotificationSupported = (): boolean =>
  typeof window !== 'undefined' && 'Notification' in window;

export const getNotificationPermissionStatus = (): NotificationPermission | 'unsupported' => {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  return Notification.permission;
};

export const requestBrowserNotificationPermission = async (): Promise<
  NotificationPermission | 'unsupported'
> => {
  if (!isBrowserNotificationSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
};
