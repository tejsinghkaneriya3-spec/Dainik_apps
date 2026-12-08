import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen, Milk, Store, Home as HomeIcon, Plus, Trash2, Mic, MicOff,
  Volume2, VolumeX, Share2, ArrowUpRight, ArrowDownLeft, CheckCircle2,
  XCircle, ChevronRight, ArrowLeft, Phone, Calendar
} from 'lucide-react';
import { db } from '../storage/db';
import { KhataAccount, KhataCategory, KhataEntry } from '../types';
import { Card, Button, Dialog, Badge, EmptyState } from './UI';
import { getLocalDateStr } from '../utils/recurring';
import {
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  parseVoiceHisab,
  speakText,
  startVoiceListening,
  stopSpeaking,
} from '../utils/voice';

const CATEGORY_META: Record<
  KhataCategory,
  { label: string; shortLabel: string; icon: React.ReactNode; badgeVariant: 'indigo' | 'amber' | 'green' | 'gray' }
> = {
  milk: {
    label: 'दूध का हिसाब (Milk)',
    shortLabel: 'दूध हिसाब',
    icon: <Milk size={18} className="text-blue-600" />,
    badgeVariant: 'indigo',
  },
  dukan: {
    label: 'दुकान का उधार (Shop)',
    shortLabel: 'दुकान उधार',
    icon: <Store size={18} className="text-amber-600" />,
    badgeVariant: 'amber',
  },
  rent: {
    label: 'किराया व बिल (Rent)',
    shortLabel: 'किराया',
    icon: <HomeIcon size={18} className="text-emerald-600" />,
    badgeVariant: 'green',
  },
  other: {
    label: 'अन्य खाता (Other)',
    shortLabel: 'अन्य',
    icon: <BookOpen size={18} className="text-purple-600" />,
    badgeVariant: 'gray',
  },
};

export const KhataBookModule: React.FC<{ refreshKey?: number }> = ({ refreshKey = 0 }) => {
  const [accounts, setAccounts] = useState<KhataAccount[]>(db.getKhataAccounts());
  const [entries, setEntries] = useState<KhataEntry[]>(db.getKhataEntries());

  useEffect(() => {
    if (refreshKey === 0) return;
    setAccounts(db.getKhataAccounts());
    setEntries(db.getKhataEntries());
  }, [refreshKey]);
  const [categoryFilter, setCategoryFilter] = useState<KhataCategory | 'all'>('all');
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(null);

  // Voice states
  const [isListening, setIsListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Add Account Dialog
  const [isAddAccountOpen, setIsAddAccountOpen] = useState(false);
  const [accName, setAccName] = useState('');
  const [accPhone, setAccPhone] = useState('');
  const [accCategory, setAccCategory] = useState<KhataCategory>('milk');
  const [accMilkRate, setAccMilkRate] = useState('66');
  const [accDefaultLiters, setAccDefaultLiters] = useState('1.5');
  const [accMonthlyRent, setAccMonthlyRent] = useState('6500');

  // Add Entry Dialog
  const [entryModalAccount, setEntryModalAccount] = useState<KhataAccount | null>(null);
  const [entryType, setEntryType] = useState<'debit' | 'credit'>('debit');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryLiters, setEntryLiters] = useState('');
  const [entryShift, setEntryShift] = useState<'morning' | 'evening'>('morning');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
  const [entryNote, setEntryNote] = useState('');

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === selectedAccountId) || null,
    [accounts, selectedAccountId]
  );

  const getAccountStats = (accountId: string) => {
    const accEntries = entries.filter((e) => e.accountId === accountId);
    const totalDebit = accEntries.filter((e) => e.type === 'debit').reduce((sum, e) => sum + e.amount, 0);
    const totalCredit = accEntries.filter((e) => e.type === 'credit').reduce((sum, e) => sum + e.amount, 0);
    const balance = totalDebit - totalCredit; // positive = बकाया (due to pay / bill), negative = अग्रिम जमा
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthlyLiters = accEntries
      .filter((e) => e.date.startsWith(currentMonth) && typeof e.liters === 'number')
      .reduce((sum, e) => sum + (e.liters || 0), 0);
    return { totalDebit, totalCredit, balance, monthlyLiters, count: accEntries.length };
  };

  const overallSummary = useMemo(() => {
    const totalPending = accounts.reduce((sum, acc) => {
      const bal = getAccountStats(acc.id).balance;
      return sum + (bal > 0 ? bal : 0);
    }, 0);
    const currentMonth = new Date().toISOString().slice(0, 7);
    const totalMilkLiters = entries
      .filter((e) => e.date.startsWith(currentMonth) && typeof e.liters === 'number')
      .reduce((sum, e) => sum + (e.liters || 0), 0);
    return { totalPending, totalMilkLiters };
  }, [accounts, entries]);

  const filteredAccounts = useMemo(
    () => (categoryFilter === 'all' ? accounts : accounts.filter((a) => a.category === categoryFilter)),
    [accounts, categoryFilter]
  );

  const saveAccounts = (next: KhataAccount[]) => {
    setAccounts(next);
    db.saveKhataAccounts(next);
  };

  const saveEntries = (next: KhataEntry[]) => {
    setEntries(next);
    db.saveKhataEntries(next);
  };

  const handleCreateAccount = () => {
    if (!accName.trim()) return;
    const newAcc: KhataAccount = {
      id: 'kh_' + Date.now(),
      name: accName.trim(),
      phone: accPhone.trim() || undefined,
      category: accCategory,
      milkRatePerLiter: accCategory === 'milk' ? parseFloat(accMilkRate) || 60 : undefined,
      defaultMilkLiters: accCategory === 'milk' ? parseFloat(accDefaultLiters) || 1 : undefined,
      monthlyRentAmount: accCategory === 'rent' ? parseFloat(accMonthlyRent) || 5000 : undefined,
      createdAt: Date.now(),
    };
    saveAccounts([newAcc, ...accounts]);
    setAccName('');
    setAccPhone('');
    setIsAddAccountOpen(false);
  };

  const handleDeleteAccount = (id: string) => {
    saveAccounts(accounts.filter((a) => a.id !== id));
    saveEntries(entries.filter((e) => e.accountId !== id));
    if (selectedAccountId === id) setSelectedAccountId(null);
  };

  const openEntryModal = (account: KhataAccount, type: 'debit' | 'credit') => {
    setEntryModalAccount(account);
    setEntryType(type);
    setEntryDate(new Date().toISOString().split('T')[0]);
    if (account.category === 'milk' && type === 'debit') {
      const liters = account.defaultMilkLiters || 1;
      const rate = account.milkRatePerLiter || 60;
      setEntryLiters(String(liters));
      setEntryAmount(String(Math.round(liters * rate)));
      setEntryNote(`ताज़ा दूध (${liters} लीटर @ ₹${rate})`);
    } else if (account.category === 'rent' && type === 'debit') {
      setEntryLiters('');
      setEntryAmount(String(account.monthlyRentAmount || 5000));
      setEntryNote('मासिक किराया व बिल');
    } else {
      setEntryLiters('');
      setEntryAmount('');
      setEntryNote(type === 'credit' ? 'भुगतान / जमा किया' : '');
    }
  };

  const handleSaveEntry = () => {
    if (!entryModalAccount) return;
    const amt = parseFloat(entryAmount);
    if (isNaN(amt) || amt < 0) return;

    const litersNum = entryLiters ? parseFloat(entryLiters) : undefined;
    const newEntry: KhataEntry = {
      id: 'ke_' + Date.now(),
      accountId: entryModalAccount.id,
      type: entryType,
      amount: amt,
      liters: entryModalAccount.category === 'milk' && entryType === 'debit' ? litersNum : undefined,
      shift: entryModalAccount.category === 'milk' && entryType === 'debit' ? entryShift : undefined,
      date: entryDate,
      note: entryNote.trim() || (entryType === 'debit' ? 'हिसाब जोड़ा' : 'भुगतान जमा'),
      createdAt: Date.now(),
    };
    saveEntries([newEntry, ...entries]);
    setEntryModalAccount(null);
    setEntryAmount('');
    setEntryNote('');
  };

  const handleQuickMilkToday = (account: KhataAccount, absent = false) => {
    const liters = absent ? 0 : account.defaultMilkLiters || 1;
    const rate = account.milkRatePerLiter || 60;
    const amt = absent ? 0 : Math.round(liters * rate);
    const today = getLocalDateStr();

    const newEntry: KhataEntry = {
      id: 'ke_' + Date.now(),
      accountId: account.id,
      type: 'debit',
      amount: amt,
      liters,
      shift: 'morning',
      absent,
      date: today,
      note: absent ? 'नागा / आज दूध नहीं आया (0 लीटर)' : `ताज़ा दूध (${liters} लीटर @ ₹${rate})`,
      createdAt: Date.now(),
    };
    saveEntries([newEntry, ...entries]);
  };

  const handleDeleteEntry = (entryId: string) => {
    saveEntries(entries.filter((e) => e.id !== entryId));
  };

  const handleSpeakText = (text: string) => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    const ok = speakText(text, 'hi-IN', () => setIsSpeaking(false));
    if (!ok) {
      setIsSpeaking(false);
      setVoiceMessage('आपके ब्राउज़र में बोलकर सुनाने (TTS) की सुविधा उपलब्ध नहीं है।');
    }
  };

  const handleVoiceInputForHisab = () => {
    if (isListening) return;
    setVoiceMessage('सुन रहा हूँ... बोलें (जैसे: "2 लीटर दूध 132" या "किराना 250 उधार" या "किराया 6500 जमा")');
    setIsListening(true);

    startVoiceListening({
      lang: 'hi-IN',
      onResult: (transcript) => {
        const parsed = parseVoiceHisab(transcript);
        setVoiceMessage(`आपने बोला: "${transcript}"`);

        // Pick best matching account
        const targetAccount =
          selectedAccount ||
          accounts.find((a) => a.category === parsed.category) ||
          accounts[0];

        if (!targetAccount) {
          setAccName(transcript);
          setAccCategory(parsed.category);
          setIsAddAccountOpen(true);
          return;
        }

        setEntryModalAccount(targetAccount);
        setEntryType(parsed.type);
        setEntryDate(new Date().toISOString().split('T')[0]);
        setEntryNote(parsed.note);

        if (targetAccount.category === 'milk' && parsed.liters !== null && parsed.type === 'debit') {
          const rate = targetAccount.milkRatePerLiter || 65;
          setEntryLiters(String(parsed.liters));
          setEntryAmount(String(parsed.amount ?? Math.round(parsed.liters * rate)));
        } else {
          setEntryLiters('');
          setEntryAmount(parsed.amount !== null ? String(parsed.amount) : '');
        }
      },
      onError: (msg) => setVoiceMessage(msg),
      onEnd: () => setIsListening(false),
    });
  };

  const handleShareAccount = async (account: KhataAccount) => {
    const stats = getAccountStats(account.id);
    const recent = entries
      .filter((e) => e.accountId === account.id)
      .slice(0, 5)
      .map((e) => `• ${e.date}: ${e.type === 'debit' ? '+' : '-'}₹${e.amount} (${e.note})`)
      .join('\n');

    const text = `Dainik हिसाब किताब खाता विवरण — ${account.name}\nकुल बकाया: ₹${stats.balance.toLocaleString('en-IN')}\n${
      account.category === 'milk' ? `इस माह दूध: ${stats.monthlyLiters} लीटर\n` : ''
    }\nताज़ा एंट्री:\n${recent || 'कोई एंट्री नहीं'}`;

    if (navigator.share) {
      try {
        await navigator.share({ title: account.name, text });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setVoiceMessage('खाता विवरण क्लिपबोर्ड पर कॉपी हो गया!');
  };

  // --- DETAIL VIEW FOR ONE ACCOUNT ---
  if (selectedAccount) {
    const stats = getAccountStats(selectedAccount.id);
    const accountEntries = entries.filter((e) => e.accountId === selectedAccount.id);
    const meta = CATEGORY_META[selectedAccount.category];

    return (
      <div className="space-y-5 animate-fade-in">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setSelectedAccountId(null)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            <ArrowLeft size={16} /> सभी खाते (All Khata)
          </button>
          <div className="flex items-center gap-2">
            {isSpeechSynthesisSupported() && (
              <Button
                size="sm"
                variant="outline"
                icon={isSpeaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
                onClick={() =>
                  handleSpeakText(
                    `${selectedAccount.name} का कुल बकाया ${Math.abs(stats.balance)} रुपये है।` +
                      (selectedAccount.category === 'milk'
                        ? ` इस महीने कुल ${stats.monthlyLiters} लीटर दूध आया है।`
                        : '')
                  )
                }
              >
                {isSpeaking ? 'रोकें' : 'बोलकर सुनें'}
              </Button>
            )}
            <Button size="sm" variant="outline" icon={<Share2 size={14} />} onClick={() => handleShareAccount(selectedAccount)}>
              शेयर
            </Button>
          </div>
        </div>

        <Card className="bg-gradient-to-r from-indigo-700 to-purple-800 text-white border-transparent">
          <div className="flex items-start justify-between mb-3">
            <div>
              <Badge variant="indigo" className="bg-white/20 text-white border-transparent mb-2">
                {meta.shortLabel}
              </Badge>
              <h3 className="text-xl font-black">{selectedAccount.name}</h3>
              {selectedAccount.phone && (
                <p className="text-xs text-indigo-200 flex items-center gap-1 mt-1">
                  <Phone size={12} /> {selectedAccount.phone}
                </p>
              )}
            </div>
            <div className="text-right">
              <span className="text-xs text-indigo-200 block">कुल बकाया (Net Balance)</span>
              <span className="text-2xl font-black">₹{stats.balance.toLocaleString('en-IN')}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-white/15 text-xs">
            <div>
              <span className="text-indigo-200 block">कुल बिल / उधार</span>
              <span className="font-bold text-sm">₹{stats.totalDebit.toLocaleString('en-IN')}</span>
            </div>
            <div>
              <span className="text-indigo-200 block">कुल जमा / भुगतान</span>
              <span className="font-bold text-sm">₹{stats.totalCredit.toLocaleString('en-IN')}</span>
            </div>
            {selectedAccount.category === 'milk' && (
              <div className="col-span-2 sm:col-span-1">
                <span className="text-indigo-200 block">इस माह दूध</span>
                <span className="font-bold text-sm">
                  {stats.monthlyLiters} लीटर (₹{selectedAccount.milkRatePerLiter || 65}/L)
                </span>
              </div>
            )}
          </div>
        </Card>

        {/* Quick Actions inside Account */}
        <div className="flex flex-wrap gap-2">
          {selectedAccount.category === 'milk' && (
            <>
              <Button size="sm" icon={<Plus size={15} />} onClick={() => handleQuickMilkToday(selectedAccount, false)}>
                आज का दूध ({selectedAccount.defaultMilkLiters || 1}L)
              </Button>
              <Button size="sm" variant="outline" icon={<XCircle size={15} />} onClick={() => handleQuickMilkToday(selectedAccount, true)}>
                नागा / नहीं आया (0L)
              </Button>
            </>
          )}
          <Button
            size="sm"
            variant={selectedAccount.category === 'milk' ? 'secondary' : 'primary'}
            icon={<ArrowUpRight size={15} />}
            onClick={() => openEntryModal(selectedAccount, 'debit')}
          >
            {selectedAccount.category === 'milk'
              ? 'कस्टम दूध जोड़ें'
              : selectedAccount.category === 'rent'
                ? 'किराया / बिल जोड़ें'
                : 'उधार / बिल लिखें'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            icon={<ArrowDownLeft size={15} className="text-emerald-600" />}
            onClick={() => openEntryModal(selectedAccount, 'credit')}
          >
            जमा / भुगतान किया
          </Button>
        </div>

        {/* Entries List */}
        <div className="space-y-2.5">
          <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200">लेन-देन विवरण ({accountEntries.length})</h4>
          {accountEntries.length === 0 ? (
            <EmptyState
              title="कोई एंट्री नहीं है"
              description="ऊपर दिए गए बटन से दूध, उधार या भुगतान की पहली एंट्री दर्ज करें।"
              icon={<BookOpen size={26} />}
            />
          ) : (
            accountEntries.map((entry) => (
              <div
                key={entry.id}
                className="p-3.5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      entry.absent
                        ? 'bg-gray-100 text-gray-500 dark:bg-gray-800'
                        : entry.type === 'debit'
                          ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/50'
                          : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50'
                    }`}
                  >
                    {entry.type === 'debit' ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{entry.note}</p>
                    <p className="text-[11px] text-gray-500 flex items-center gap-1.5 mt-0.5">
                      <Calendar size={11} /> {entry.date}
                      {entry.shift && <span>• {entry.shift === 'morning' ? 'सुबह' : 'शाम'}</span>}
                      {typeof entry.liters === 'number' && <span>• {entry.liters}L</span>}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-sm font-black ${
                      entry.absent
                        ? 'text-gray-400'
                        : entry.type === 'debit'
                          ? 'text-rose-600'
                          : 'text-emerald-600'
                    }`}
                  >
                    {entry.type === 'debit' ? '+' : '-'}₹{entry.amount.toLocaleString('en-IN')}
                  </span>
                  <button
                    onClick={() => handleDeleteEntry(entry.id)}
                    className="p-1.5 text-gray-400 hover:text-rose-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // --- MAIN KHATA BOOK LIST ---
  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top Summary Banner */}
      <div className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-purple-900 text-white rounded-3xl p-5 shadow-lg">
        <div className="flex items-center justify-between mb-3">
          <div>
            <span className="text-xs font-semibold text-indigo-200 block">खाता बुक (Khata & Daily Hisab)</span>
            <h3 className="text-xl font-black mt-0.5">दूध, दुकान उधार और किराया</h3>
          </div>
          {isSpeechSynthesisSupported() && (
            <button
              onClick={() =>
                handleSpeakText(
                  `आपका कुल बकाया खाता ${overallSummary.totalPending} रुपये है। इस महीने कुल ${overallSummary.totalMilkLiters} लीटर दूध दर्ज हुआ है।`
                )
              }
              className="p-2.5 bg-white/15 hover:bg-white/25 rounded-2xl transition-colors flex items-center gap-1.5 text-xs font-bold"
              title="बोलकर हिसाब सुनें"
            >
              {isSpeaking ? <VolumeX size={16} /> : <Volume2 size={16} />}
              <span className="hidden sm:inline">{isSpeaking ? 'रोकें' : 'सुनें'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/15">
          <div className="bg-white/10 rounded-2xl p-3">
            <span className="text-[11px] text-indigo-200 block">कुल बकाया हिसाब</span>
            <span className="text-xl font-black">₹{overallSummary.totalPending.toLocaleString('en-IN')}</span>
          </div>
          <div className="bg-white/10 rounded-2xl p-3">
            <span className="text-[11px] text-indigo-200 block">इस माह कुल दूध</span>
            <span className="text-xl font-black">{overallSummary.totalMilkLiters} लीटर</span>
          </div>
        </div>
      </div>

      {/* Bol-Chalne Wala Voice Hisab Bar */}
      <Card className="bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900/50">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Mic size={16} className="text-indigo-600" /> बोलकर हिसाब लिखें (Voice Hisab)
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
              {voiceMessage || 'माइक दबाएं और बोलें: "2 लीटर दूध 132" या "दुकान 250 उधार" या "किराया 6500 जमा"'}
            </p>
          </div>
          <div className="flex gap-2 shrink-0">
            {isSpeechRecognitionSupported() && (
              <Button
                size="sm"
                variant={isListening ? 'danger' : 'primary'}
                icon={isListening ? <MicOff size={15} /> : <Mic size={15} />}
                onClick={handleVoiceInputForHisab}
              >
                {isListening ? 'सुन रहा है...' : 'बोलकर जोड़ें'}
              </Button>
            )}
            <Button size="sm" variant="outline" icon={<Plus size={15} />} onClick={() => setIsAddAccountOpen(true)}>
              नया खाता
            </Button>
          </div>
        </div>
      </Card>

      {/* Category Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
        {[
          { id: 'all', label: 'सभी खाते' },
          { id: 'milk', label: 'दूध का हिसाब' },
          { id: 'dukan', label: 'दुकान उधार' },
          { id: 'rent', label: 'किराया / बिल' },
          { id: 'other', label: 'अन्य' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setCategoryFilter(f.id as KhataCategory | 'all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              categoryFilter === f.id
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 text-gray-600 dark:text-gray-300'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Accounts List */}
      {filteredAccounts.length === 0 ? (
        <EmptyState
          title="कोई खाता नहीं मिला"
          description="दूध वाले, किराना दुकानदार या कमरा किराया जोड़ने के लिए 'नया खाता' पर क्लिक करें।"
          icon={<BookOpen size={28} />}
          action={
            <Button size="sm" onClick={() => setIsAddAccountOpen(true)}>
              खाता जोड़ें
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAccounts.map((acc) => {
            const stats = getAccountStats(acc.id);
            const meta = CATEGORY_META[acc.category];
            return (
              <Card key={acc.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div
                    onClick={() => setSelectedAccountId(acc.id)}
                    className="flex items-start gap-3 cursor-pointer flex-1 min-w-0"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center shrink-0">
                      {meta.icon}
                    </div>
                    <div className="min-w-0">
                      <Badge variant={meta.badgeVariant} className="mb-1">
                        {meta.shortLabel}
                      </Badge>
                      <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">{acc.name}</h4>
                      <p className="text-[11px] text-gray-500">
                        {acc.category === 'milk'
                          ? `रेट: ₹${acc.milkRatePerLiter || 60}/L • इस माह: ${stats.monthlyLiters}L`
                          : acc.category === 'rent'
                            ? `मासिक किराया: ₹${(acc.monthlyRentAmount || 0).toLocaleString('en-IN')}`
                            : `${stats.count} लेन-देन`}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-gray-400 block">बकाया</span>
                    <span className={`text-base font-black ${stats.balance > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      ₹{Math.abs(stats.balance).toLocaleString('en-IN')}
                    </span>
                    <div className="flex justify-end gap-1 mt-1">
                      {isSpeechSynthesisSupported() && (
                        <button
                          onClick={() =>
                            handleSpeakText(`${acc.name} का बकाया ${Math.abs(stats.balance)} रुपये है`)
                          }
                          className="p-1 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950 rounded-lg"
                          title="बोलकर सुनें"
                        >
                          <Volume2 size={14} />
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteAccount(acc.id)}
                        className="p-1 text-gray-400 hover:text-rose-500 rounded-lg"
                        title="खाता हटाएं"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Quick 1-Tap Actions */}
                <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-2">
                  {acc.category === 'milk' ? (
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="sm" onClick={() => handleQuickMilkToday(acc, false)}>
                        + {acc.defaultMilkLiters || 1}L दूध
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleQuickMilkToday(acc, true)}>
                        नागा (0L)
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => openEntryModal(acc, 'credit')}>
                        भुगतान
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      <Button size="sm" onClick={() => openEntryModal(acc, 'debit')}>
                        {acc.category === 'rent' ? '+ किराया/बिल' : '+ उधार'}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => openEntryModal(acc, 'credit')}>
                        ✓ जमा/भुगतान
                      </Button>
                    </div>
                  )}

                  <button
                    onClick={() => setSelectedAccountId(acc.id)}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-0.5 hover:underline"
                  >
                    पूरा खाता <ChevronRight size={14} />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Account Dialog */}
      <Dialog isOpen={isAddAccountOpen} onClose={() => setIsAddAccountOpen(false)} title="नया खाता जोड़ें (Add Khata)">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">खाता प्रकार (Category)</label>
            <div className="grid grid-cols-2 gap-2">
              {(['milk', 'dukan', 'rent', 'other'] as KhataCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setAccCategory(cat)}
                  className={`p-2.5 rounded-xl text-xs font-bold border flex items-center gap-2 ${
                    accCategory === cat
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300'
                  }`}
                >
                  {CATEGORY_META[cat].shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">नाम (Name / Shop / Landlord)</label>
            <input
              type="text"
              placeholder="उदा. राजू दूध वाला / गुप्ता किराना / कमरा किराया"
              value={accName}
              onChange={(e) => setAccName(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">मोबाइल नंबर (वैकल्पिक)</label>
            <input
              type="tel"
              placeholder="9876543210"
              value={accPhone}
              onChange={(e) => setAccPhone(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-600"
            />
          </div>

          {accCategory === 'milk' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">दूध रेट (₹ प्रति लीटर)</label>
                <input
                  type="number"
                  value={accMilkRate}
                  onChange={(e) => setAccMilkRate(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">रोज़ की मात्रा (लीटर)</label>
                <input
                  type="number"
                  step="0.5"
                  value={accDefaultLiters}
                  onChange={(e) => setAccDefaultLiters(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-600"
                />
              </div>
            </div>
          )}

          {accCategory === 'rent' && (
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">मासिक किराया (₹)</label>
              <input
                type="number"
                value={accMonthlyRent}
                onChange={(e) => setAccMonthlyRent(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-600"
              />
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setIsAddAccountOpen(false)}>रद्द करें</Button>
            <Button onClick={handleCreateAccount}>खाता बनाएं</Button>
          </div>
        </div>
      </Dialog>

      {/* Add Entry Dialog */}
      <Dialog
        isOpen={entryModalAccount !== null}
        onClose={() => setEntryModalAccount(null)}
        title={`${entryModalAccount?.name || ''} — हिसाब दर्ज करें`}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setEntryType('debit')}
              className={`py-2.5 rounded-xl text-xs font-bold ${
                entryType === 'debit' ? 'bg-rose-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600'
              }`}
            >
              {entryModalAccount?.category === 'milk' ? 'दूध लिया (+बिल)' : 'उधार / बिल (+)'}
            </button>
            <button
              type="button"
              onClick={() => setEntryType('credit')}
              className={`py-2.5 rounded-xl text-xs font-bold ${
                entryType === 'credit' ? 'bg-emerald-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-600'
              }`}
            >
              जमा / भुगतान किया (-)
            </button>
          </div>

          {entryModalAccount?.category === 'milk' && entryType === 'debit' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">मात्रा (लीटर)</label>
                <input
                  type="number"
                  step="0.5"
                  value={entryLiters}
                  onChange={(e) => {
                    const val = e.target.value;
                    setEntryLiters(val);
                    const rate = entryModalAccount.milkRatePerLiter || 65;
                    const l = parseFloat(val);
                    if (!isNaN(l)) {
                      setEntryAmount(String(Math.round(l * rate)));
                      setEntryNote(`ताज़ा दूध (${l} लीटर @ ₹${rate})`);
                    }
                  }}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">समय (Shift)</label>
                <select
                  value={entryShift}
                  onChange={(e) => setEntryShift(e.target.value as 'morning' | 'evening')}
                  className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-indigo-600"
                >
                  <option value="morning">सुबह (Morning)</option>
                  <option value="evening">शाम (Evening)</option>
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">राशि (₹)</label>
              <input
                type="number"
                placeholder="0"
                value={entryAmount}
                onChange={(e) => setEntryAmount(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">तिथि (Date)</label>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">विवरण (Note)</label>
            <input
              type="text"
              placeholder="सामान या भुगतान विवरण..."
              value={entryNote}
              onChange={(e) => setEntryNote(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-indigo-600"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => setEntryModalAccount(null)}>रद्द करें</Button>
            <Button onClick={handleSaveEntry}>सहेजें (Save)</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};
