import React, { useState, useMemo } from 'react';
import { Search, X, FileText, CheckSquare, DollarSign, Shield, ListTodo, ChevronRight, BookOpen } from 'lucide-react';
import { db } from '../storage/db';
import { TabType } from '../types';

interface UniversalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: TabType, sub?: string) => void;
}

export const UniversalSearchModal: React.FC<UniversalSearchModalProps> = ({ isOpen, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');

  const notes = useMemo(() => (isOpen ? db.getNotes() : []), [isOpen]);
  const tasks = useMemo(() => (isOpen ? db.getTasks() : []), [isOpen]);
  const expenses = useMemo(() => (isOpen ? db.getExpenses() : []), [isOpen]);
  const vault = useMemo(() => (isOpen ? db.getVault() : []), [isOpen]);
  const lists = useMemo(() => (isOpen ? db.getLists() : []), [isOpen]);
  const khataAccounts = useMemo(() => (isOpen ? db.getKhataAccounts() : []), [isOpen]);

  const results = useMemo(() => {
    if (!query.trim()) return { notes: [], tasks: [], expenses: [], vault: [], lists: [], khata: [] };
    const q = query.toLowerCase();

    return {
      notes: notes.filter(n => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.category.toLowerCase().includes(q)),
      tasks: tasks.filter(t => t.title.toLowerCase().includes(q) || (t.description && t.description.toLowerCase().includes(q))),
      expenses: expenses.filter(e => e.description.toLowerCase().includes(q) || e.category.toLowerCase().includes(q)),
      vault: vault.filter(v => v.title.toLowerCase().includes(q) || (v.notes && v.notes.toLowerCase().includes(q))),
      lists: lists.filter(l => l.name.toLowerCase().includes(q) || l.items.some(i => i.text.toLowerCase().includes(q))),
      khata: khataAccounts.filter(k => k.name.toLowerCase().includes(q) || k.category.toLowerCase().includes(q))
    };
  }, [query, notes, tasks, expenses, vault, lists, khataAccounts]);

  const totalCount = results.notes.length + results.tasks.length + results.expenses.length + results.vault.length + results.lists.length + results.khata.length;

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 sm:pt-24 bg-black/60 backdrop-blur-xs animate-fade-in"
    >
      <div 
        className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl w-full max-w-2xl max-h-[80vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center gap-3 sticky top-0 bg-white dark:bg-gray-900 z-10">
          <Search size={22} className="text-indigo-600 shrink-0" />
          <input
            type="text"
            placeholder="सभी टूल्स, नोट्स, टास्क और खर्चों में खोजें..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full bg-transparent border-none outline-none text-base text-gray-900 dark:text-gray-100 placeholder-gray-400 font-medium"
          />
          {query && (
            <button onClick={() => setQuery('')} className="p-1 text-gray-400 hover:text-gray-600">
              <X size={18} />
            </button>
          )}
          <button onClick={onClose} className="px-3 py-1.5 text-xs font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 rounded-xl hover:bg-gray-200">
            रद्द करें
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-6">
          {!query.trim() ? (
            <div className="text-center py-12 text-gray-400">
              <Search size={48} className="mx-auto mb-3 opacity-40 text-indigo-600" />
              <p className="text-sm font-medium">खोजने के लिए कुछ टाइप करें (Type to search notes, tasks, expenses...)</p>
            </div>
          ) : totalCount === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <p className="text-base font-semibold text-gray-700 dark:text-gray-300">कोई परिणाम नहीं मिला (No results found)</p>
              <p className="text-xs text-gray-400 mt-1">शब्दावली बदलकर पुनः प्रयास करें</p>
            </div>
          ) : (
            <div className="space-y-6">
              {results.notes.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <FileText size={14} /> नोट्स ({results.notes.length})
                  </h4>
                  {results.notes.map(n => (
                    <div 
                      key={n.id}
                      onClick={() => { onNavigate('productivity', 'notes'); onClose(); }}
                      className="p-3 bg-gray-50 dark:bg-gray-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded-xl cursor-pointer flex items-center justify-between transition-colors border border-gray-100 dark:border-gray-800"
                    >
                      <div>
                        <h5 className="text-sm font-bold text-gray-900 dark:text-gray-100">{n.title}</h5>
                        <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 mt-0.5">{n.content}</p>
                      </div>
                      <ChevronRight size={16} className="text-gray-400 shrink-0" />
                    </div>
                  ))}
                </div>
              )}

              {results.tasks.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckSquare size={14} /> टास्क ({results.tasks.length})
                  </h4>
                  {results.tasks.map(t => (
                    <div 
                      key={t.id}
                      onClick={() => { onNavigate('productivity', 'tasks'); onClose(); }}
                      className="p-3 bg-gray-50 dark:bg-gray-800/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-xl cursor-pointer flex items-center justify-between transition-colors border border-gray-100 dark:border-gray-800"
                    >
                      <div>
                        <h5 className="text-sm font-bold text-gray-900 dark:text-gray-100">{t.title}</h5>
                        <p className="text-xs text-gray-500 dark:text-gray-400">नियत तिथि: {t.dueDate} • प्राथमिकता: {t.priority}</p>
                      </div>
                      <ChevronRight size={16} className="text-gray-400 shrink-0" />
                    </div>
                  ))}
                </div>
              )}

              {results.khata.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
                    <BookOpen size={14} /> खाता बुक ({results.khata.length})
                  </h4>
                  {results.khata.map(k => (
                    <div 
                      key={k.id}
                      onClick={() => { onNavigate('finance', 'khata'); onClose(); }}
                      className="p-3 bg-gray-50 dark:bg-gray-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 rounded-xl cursor-pointer flex items-center justify-between transition-colors border border-gray-100 dark:border-gray-800"
                    >
                      <div>
                        <h5 className="text-sm font-bold text-gray-900 dark:text-gray-100">{k.name}</h5>
                        <p className="text-xs text-gray-500 dark:text-gray-400">श्रेणी: {k.category}</p>
                      </div>
                      <ChevronRight size={16} className="text-gray-400 shrink-0" />
                    </div>
                  ))}
                </div>
              )}

              {results.expenses.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                    <DollarSign size={14} /> खर्चे ({results.expenses.length})
                  </h4>
                  {results.expenses.map(e => (
                    <div 
                      key={e.id}
                      onClick={() => { onNavigate('finance', 'expenses'); onClose(); }}
                      className="p-3 bg-gray-50 dark:bg-gray-800/50 hover:bg-amber-50 dark:hover:bg-amber-950/30 rounded-xl cursor-pointer flex items-center justify-between transition-colors border border-gray-100 dark:border-gray-800"
                    >
                      <div>
                        <h5 className="text-sm font-bold text-gray-900 dark:text-gray-100">{e.description}</h5>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{e.category} • ₹{e.amount} • {e.date}</p>
                      </div>
                      <ChevronRight size={16} className="text-gray-400 shrink-0" />
                    </div>
                  ))}
                </div>
              )}

              {results.vault.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                    <Shield size={14} /> पर्सनल दस्तावेज़ ({results.vault.length})
                  </h4>
                  {results.vault.map(v => (
                    <div 
                      key={v.id}
                      onClick={() => { onNavigate('finance', 'vault'); onClose(); }}
                      className="p-3 bg-gray-50 dark:bg-gray-800/50 hover:bg-purple-50 dark:hover:bg-purple-950/30 rounded-xl cursor-pointer flex items-center justify-between transition-colors border border-gray-100 dark:border-gray-800"
                    >
                      <div>
                        <h5 className="text-sm font-bold text-gray-900 dark:text-gray-100">{v.title}</h5>
                        <p className="text-xs text-gray-500 dark:text-gray-400">श्रेणी: {v.category}</p>
                      </div>
                      <ChevronRight size={16} className="text-gray-400 shrink-0" />
                    </div>
                  ))}
                </div>
              )}

              {results.lists.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                    <ListTodo size={14} /> सूचियां ({results.lists.length})
                  </h4>
                  {results.lists.map(l => (
                    <div 
                      key={l.id}
                      onClick={() => { onNavigate('productivity', 'lists'); onClose(); }}
                      className="p-3 bg-gray-50 dark:bg-gray-800/50 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-xl cursor-pointer flex items-center justify-between transition-colors border border-gray-100 dark:border-gray-800"
                    >
                      <div>
                        <h5 className="text-sm font-bold text-gray-900 dark:text-gray-100">{l.name}</h5>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{l.items.length} आइटम</p>
                      </div>
                      <ChevronRight size={16} className="text-gray-400 shrink-0" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
