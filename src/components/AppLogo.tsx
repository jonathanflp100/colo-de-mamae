import React, { useId } from 'react';
import { APP_NAME } from '../config/constants';

interface AppLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

/** Símbolo do Colo de Mãe: a mãe aconchegando o bebê no colo. */
export const AppMark: React.FC<{ className?: string; rounded?: boolean }> = ({ className = '', rounded = true }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`bg${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF86AC" />
          <stop offset="0.5" stopColor="#E24A80" />
          <stop offset="1" stopColor="#A3225C" />
        </linearGradient>
        <radialGradient id={`gl${uid}`} cx="0.22" cy="0.12" r="0.85">
          <stop offset="0" stopColor="#fff" stopOpacity=".34" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`bb${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE6EF" />
          <stop offset="1" stopColor="#FFC3D6" />
        </linearGradient>
      </defs>
      <rect width="512" height="512" rx={rounded ? 114 : 0} fill={`url(#bg${uid})`} />
      <rect width="512" height="512" rx={rounded ? 114 : 0} fill={`url(#gl${uid})`} />
      <g transform="translate(26 14)">
        <circle cx="190" cy="148" r="46" fill="#fff" />
        <path
          d="M150 214 C104 268 108 352 168 398 C232 446 338 432 388 360 C404 336 392 312 366 316 C330 322 300 346 262 344 C222 342 196 312 196 276 C196 248 206 230 214 214 Z"
          fill="#fff"
        />
        <circle cx="300" cy="262" r="44" fill={`url(#bb${uid})`} />
      </g>
    </svg>
  );
};

export const AppLogo: React.FC<AppLogoProps> = ({ size = 'md', showText = true, className = '' }) => {
  const sizeMap = {
    sm: { icon: 'w-9 h-9', text: 'text-lg' },
    md: { icon: 'w-14 h-14', text: 'text-2xl' },
    lg: { icon: 'w-24 h-24', text: 'text-3xl' },
  };
  const currentSize = sizeMap[size];

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <AppMark className={`${currentSize.icon} shrink-0 drop-shadow-[0_4px_10px_rgba(201,52,104,0.28)]`} />
      {showText && (
        <div className="flex flex-col">
          <span className={`font-serif font-bold text-[#C93468] dark:text-[#FF8FB3] tracking-tight ${currentSize.text}`}>
            {APP_NAME}
          </span>
          {size === 'lg' && (
            <span className="text-xs text-[#8E7A93] dark:text-[#C4B1C6] font-medium tracking-wide">Sua turma de mães</span>
          )}
        </div>
      )}
    </div>
  );
};
