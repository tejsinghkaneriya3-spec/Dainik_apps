import React, { useEffect } from 'react';
import { X, Smartphone } from 'lucide-react';
import { AdMobBridge, isNativeAndroidWrapper } from '../config/admob';
import { db } from '../storage/db';
import { AdMobSettings } from '../types';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center justify-center font-semibold transition-all duration-150 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B26CC]/60 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap';

  const variants = {
    primary:
      'bg-[#3B26CC] text-white hover:bg-[#311FB0] dark:bg-indigo-600 dark:hover:bg-indigo-500 shadow-sm shadow-indigo-500/20 dark:shadow-none',
    secondary:
      'bg-indigo-50 text-[#3B26CC] hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60',
    outline:
      'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800',
    danger:
      'bg-rose-600 text-white hover:bg-rose-700 shadow-sm shadow-rose-500/20 dark:shadow-none',
    ghost:
      'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800',
  };

  const sizes = {
    sm: 'text-xs px-3.5 py-2 min-h-[36px] gap-1.5',
    md: 'text-sm px-4 py-2.5 min-h-[44px] gap-2',
    lg: 'text-base px-6 py-3.5 min-h-[48px] gap-2.5',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </button>
  );
};

interface CardProps {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, className = '', onClick }) => (
  <div
    onClick={onClick}
    className={`bg-white dark:bg-[#141928] border border-slate-200/70 dark:border-slate-800/80 rounded-3xl p-4 sm:p-5 shadow-[0_2px_12px_rgba(30,27,75,0.04)] dark:shadow-none transition-all duration-150 ${
      onClick
        ? 'cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-[0_6px_20px_rgba(59,38,204,0.08)]'
        : ''
    } ${className}`}
  >
    {children}
  </div>
);

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Dialog: React.FC<DialogProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#141928] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end bg-slate-950/60 backdrop-blur-xs animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#141928] border-t border-slate-200 dark:border-slate-800 rounded-t-3xl w-full max-h-[85vh] overflow-y-auto shadow-2xl flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3" />
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: 'indigo' | 'green' | 'amber' | 'rose' | 'gray';
  className?: string;
}> = ({ children, variant = 'indigo', className = '' }) => {
  const variants = {
    indigo:
      'bg-indigo-50 text-[#3B26CC] dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900',
    green:
      'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900',
    amber:
      'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-100 dark:border-amber-900',
    rose: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-100 dark:border-rose-900',
    gray: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-700',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-semibold whitespace-nowrap ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
}> = ({ title, description, icon, action }) => (
  <div className="flex flex-col items-center justify-center p-8 text-center my-4 bg-white dark:bg-[#141928] border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl">
    <div className="w-16 h-16 bg-indigo-50 dark:bg-indigo-950/60 text-[#3B26CC] dark:text-indigo-400 rounded-2xl flex items-center justify-center mb-4">
      {icon}
    </div>
    <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-1">{title}</h4>
    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-4">{description}</p>
    {action}
  </div>
);

interface AdBannerProps {
  slot: 'homeBottomBanner' | 'toolsBanner';
  slotName?: string;
  adMobConfig?: AdMobSettings;
}

export const AdBanner: React.FC<AdBannerProps> = ({
  slot,
  slotName = 'AdMob Banner',
  adMobConfig,
}) => {
  const savedSettings = db.getSettings();
  const config = adMobConfig ?? savedSettings.adMob;
  const npa = savedSettings.adMobPersonalized === false;
  const isSlotEnabled = config.placements[slot];
  const adUnitId = slot === 'homeBottomBanner' ? config.homeBannerId : config.toolsBannerId;
  const isNative = isNativeAndroidWrapper();

  useEffect(() => {
    if (isNative && config.enabled && isSlotEnabled) {
      AdMobBridge.showBanner(adUnitId, config, npa);
      return () => {
        AdMobBridge.hideBanner();
      };
    }
  }, [isNative, config, isSlotEnabled, adUnitId, npa]);

  if (!isSlotEnabled) return null;
  if (isNative && config.enabled) {
    return <div className="h-16 my-2" aria-label={slotName} />;
  }
  if (!config.showWebPreview) {
    return null;
  }

  return (
    <div className="bg-slate-100/90 dark:bg-slate-900 border border-dashed border-indigo-200 dark:border-indigo-800/70 rounded-2xl px-4 py-3 my-4 flex items-center justify-between text-xs">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="bg-[#3B26CC] text-white font-bold px-2 py-0.5 rounded-md text-[10px] tracking-wide uppercase shrink-0">
          Ad
        </span>
        <div className="min-w-0">
          <p className="text-slate-800 dark:text-slate-200 font-semibold truncate">
            {slotName} ({config.testMode ? 'Test Mode' : 'Live Unit'})
          </p>
          <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
            {adUnitId}
          </p>
        </div>
      </div>
      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#3B26CC] dark:text-indigo-400 shrink-0 ml-2">
        <Smartphone size={12} /> AdMob Ready
      </span>
    </div>
  );
};
