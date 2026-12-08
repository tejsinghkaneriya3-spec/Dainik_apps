import React from 'react';

interface DainikLogoProps {
  size?: number;
  className?: string;
}

export const DainikLogo: React.FC<DainikLogoProps> = ({ size = 40, className = '' }) => {
  return (
    <img
      src="/app-icon.png"
      alt="Dainik हिसाब किताब"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-xl object-cover shadow-xs ${className}`}
    />
  );
};
