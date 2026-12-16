import React from 'react';

export default function CompanyLogo({ light = false, compact = false }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div
        className={`flex items-center justify-center rounded-xl shrink-0 shadow-sm ${
          compact ? 'w-9 h-9' : 'w-11 h-11'
        } ${light ? 'bg-white/15 border border-white/25' : 'bg-[#0F294A] border border-[#1E3A5F]'}`}
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className={compact ? 'w-5 h-5' : 'w-6 h-6'}
          aria-hidden="true"
        >
          <path
            d="M20.5 4L9 20H17.5L15.5 32L27 16H18.5L20.5 4Z"
            fill={light ? '#60A5FA' : '#38BDF8'}
            stroke={light ? '#FFFFFF' : '#FFFFFF'}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      <div className="min-w-0">
        <div
          className={`font-bold tracking-tight leading-tight truncate ${
            compact ? 'text-sm' : 'text-base'
          } ${light ? 'text-white' : 'text-[#0F294A]'}`}
        >
          Saravanan Electricals
        </div>
        <div
          className={`text-[11px] font-medium tracking-wide uppercase truncate ${
            light ? 'text-blue-200' : 'text-slate-500'
          }`}
        >
          &amp; Engineering Pvt. Ltd.
        </div>
      </div>
    </div>
  );
}
