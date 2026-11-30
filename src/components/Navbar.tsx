import React from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  Home,
  CheckSquare,
  LayoutGrid,
  Wallet,
  User,
  Search,
  WifiOff,
  Wifi,
} from 'lucide-react';
import { TabType } from '../types';
import { DainikLogo } from './DainikLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  currentTab: TabType;
  onTabChange: (tab: TabType) => void;
  onOpenSearch: () => void;
  isOnline: boolean;
  currentUser?: FirebaseUser | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onTabChange,
  onOpenSearch,
  isOnline,
  currentUser,
}) => {
  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'home', label: 'होम', icon: <Home size={20} /> },
    { id: 'productivity', label: 'प्रोडक्टिविटी', icon: <CheckSquare size={20} /> },
    { id: 'tools', label: 'टूल्स', icon: <LayoutGrid size={20} /> },
    { id: 'finance', label: 'वित्त', icon: <Wallet size={20} /> },
    { id: 'profile', label: 'प्रोफ़ाइल', icon: <User size={20} /> },
  ];

  return (
    <>
      {/* Material 3 Royal Purple / Indigo Top App Bar */}
      <header className="print:hidden sticky top-0 z-40 h-14 bg-gradient-to-r from-[#3B26CC] via-[#3420B5] to-[#291996] text-white shadow-md shadow-indigo-950/15 px-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onTabChange('home')}
          className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60 rounded-xl pr-2"
        >
          <DainikLogo size={34} />
          <span className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap">
            DAINIK
          </span>
        </button>

        {/* Desktop inline navigation links */}
        <nav className="hidden md:flex items-center gap-5 text-sm font-semibold text-indigo-100">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`whitespace-nowrap px-2 py-1 rounded-lg transition-colors ${
                currentTab === tab.id ||
                (tab.id === 'profile' && (currentTab === 'admin' || currentTab === 'privacy'))
                  ? 'text-white underline underline-offset-8 decoration-2 decoration-amber-400'
                  : 'hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton variant="header" />
          {!isOnline && (
            <span
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-400/20 text-amber-100 text-[11px] font-semibold"
              title="ऑफ़लाइन मोड सक्रिय"
            >
              <WifiOff size={13} />
              <span className="hidden sm:inline">ऑफ़लाइन</span>
            </span>
          )}
          {isOnline && (
            <span
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 text-indigo-100 text-[11px] font-medium"
              title="ऑनलाइन"
            >
              <Wifi size={13} />
              <span>ऑनलाइन</span>
            </span>
          )}

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="सभी टूल्स में खोजें"
            className="min-w-[40px] min-h-[40px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center gap-1.5 transition-colors"
          >
            <Search size={18} />
            <span className="hidden sm:inline text-xs font-semibold">खोजें</span>
          </button>

          <button
            type="button"
            onClick={() => onTabChange('profile')}
            aria-label="प्रोफ़ाइल खोलें"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {currentUser?.photoURL ? (
              <img
                src={currentUser.photoURL}
                alt={currentUser.displayName || 'Profile'}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border-2 border-white/50"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-white/20 border border-white/30 flex items-center justify-center text-white">
                <User size={16} />
              </div>
            )}
          </button>
        </div>
      </header>

      {/* Material 3 Fixed Bottom Navigation Bar (Mobile) */}
      <nav
        aria-label="मुख्य नेविगेशन"
        className="print:hidden md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#141928]/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 grid grid-cols-5 items-center px-1 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]"
      >
        {tabs.map((tab) => {
          const isActive =
            currentTab === tab.id ||
            (tab.id === 'profile' && (currentTab === 'admin' || currentTab === 'privacy'));
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className="flex flex-col items-center justify-center min-h-[48px] px-1 transition-all duration-150 focus:outline-none"
            >
              <div
                className={`px-3.5 py-1 rounded-full transition-colors ${
                  isActive
                    ? 'bg-indigo-100 dark:bg-indigo-950 text-[#3B26CC] dark:text-indigo-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {tab.icon}
              </div>
              <span
                className={`text-[10px] mt-0.5 tracking-tight whitespace-nowrap ${
                  isActive
                    ? 'font-bold text-[#3B26CC] dark:text-indigo-300'
                    : 'font-medium text-slate-500 dark:text-slate-400'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
