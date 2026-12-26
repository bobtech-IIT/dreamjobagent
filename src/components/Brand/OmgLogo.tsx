import React, { useId } from 'react';

interface OmgLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showMission?: boolean;
  inverted?: boolean;
  className?: string;
}

/**
 * Permanent OMG AGENT Vector Brand Logo & 3-Word Mission Statement.
 * Problem-solving emblem: Target ring (dream job) + Envelope (direct outreach) + Precision arrow (referral routed fast).
 */
export const OmgLogo: React.FC<OmgLogoProps> = ({
  size = 'md',
  showMission = true,
  inverted = false,
  className = ''
}) => {
  const gradId = `omgBadgeGrad-${useId().replace(/:/g, '')}`;
  const dims =
    size === 'sm'
      ? { icon: 34, title: 'text-base', mission: 'text-[9px] tracking-[0.16em]' }
      : size === 'lg'
        ? { icon: 52, title: 'text-2xl sm:text-3xl', mission: 'text-[11px] tracking-[0.2em]' }
        : { icon: 40, title: 'text-lg', mission: 'text-[10px] tracking-[0.16em]' };

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={dims.icon}
        height={dims.icon}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-xs"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={inverted ? '#0d9488' : '#0f2a4a'} />
            <stop offset="100%" stopColor={inverted ? '#0f2a4a' : '#134e4a'} />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="15" fill={`url(#${gradId})`} />
        <circle cx="30" cy="34" r="18" stroke="rgba(255,255,255,0.24)" strokeWidth="2.5" />
        <rect x="15" y="24" width="30" height="21" rx="4" stroke="#ffffff" strokeWidth="3" />
        <path
          d="M16 26 L30 37 L44 26"
          stroke="#ffffff"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M35 28 L49 14 M49 14 L40 14 M49 14 L49 23"
          stroke={inverted ? '#99f6e4' : '#2dd4bf'}
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="49" cy="14" r="3" fill={inverted ? '#ffffff' : '#5eead4'} />
      </svg>

      <div className="min-w-0 leading-none">
        <div
          className={`font-extrabold tracking-wide ${dims.title} ${
            inverted ? 'text-white' : 'text-[#0f2a4a] dark:text-white'
          }`}
          style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }}
        >
          OMG <span className={inverted ? 'text-teal-300' : 'text-[#0d9488] dark:text-teal-400'}>AGENT</span>
        </div>
        {showMission && (
          <div
            className={`mt-1 font-bold uppercase ${dims.mission} ${
              inverted ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            Jobs. Referrals. Faster.
          </div>
        )}
      </div>
    </div>
  );
};
