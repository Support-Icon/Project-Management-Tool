import React from 'react';

export default function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="min-h-[68vh] flex flex-col items-center justify-center gap-4 px-6 animate-fade-in">
      <div className="relative w-11 h-11">
        <div className="absolute inset-0 rounded-full border-[2.5px] border-slate-900/[0.08]" />
        <div className="absolute inset-0 rounded-full border-[2.5px] border-transparent border-t-brand-ink border-r-brand-green animate-spin" />
      </div>
      <p className="text-[13px] font-medium text-slate-500 tracking-tight">{label}</p>
    </div>
  );
}
