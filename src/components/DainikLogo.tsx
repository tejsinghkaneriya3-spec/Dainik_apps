import React from 'react';

interface DainikLogoProps {
  size?: number;
  className?: string;
}

export const DainikLogo: React.FC<DainikLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="DAINIK Logo"
    >
      <defs>
        <linearGradient id="dainikBgGrad" x1="8" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F32E8" />
          <stop offset="55%" stopColor="#3B26CC" />
          <stop offset="100%" stopColor="#1D1272" />
        </linearGradient>
        <linearGradient id="dainikSwoosh" x1="12" y1="44" x2="54" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
      </defs>

      {/* Rounded-square Android app icon container */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#dainikBgGrad)" />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="15.25" stroke="white" strokeOpacity="0.22" strokeWidth="1.5" />

      {/* Top-right warm accent squares */}
      <rect x="43" y="13" width="5.5" height="5.5" rx="1.4" fill="#FBBF24" />
      <rect x="50" y="13" width="4" height="4" rx="1" fill="#F59E0B" fillOpacity="0.9" />
      <rect x="43" y="20" width="4.5" height="4.5" rx="1.2" fill="#FDE68A" fillOpacity="0.95" />

      {/* Bold lowercase 'd' */}
      <path
        d="M36.5 14V45.5H29.8V42.4C27.9 44.7 25.1 46 21.8 46C15.5 46 11 41.2 11 34.4C11 27.6 15.5 22.8 21.8 22.8C25 22.8 27.7 24 29.6 26.1V14H36.5ZM23.9 28.6C20.2 28.6 17.8 31 17.8 34.4C17.8 37.8 20.2 40.2 23.9 40.2C27.6 40.2 29.8 37.8 29.8 34.4C29.8 31 27.6 28.6 23.9 28.6Z"
        fill="white"
      />

      {/* Golden dynamic arc swoop */}
      <path
        d="M11 45.5C21.5 52.5 39.5 48.5 52.5 29.5C43 42.5 26 47.2 11 45.5Z"
        fill="url(#dainikSwoosh)"
      />
      <path
        d="M11 45.5C23 50.8 41.2 45.2 52.5 29.5"
        stroke="url(#dainikSwoosh)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
};
