import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: 'navy' | 'saffron' | 'green' | 'red';
}

const ACCENT_MAP = {
  navy: 'bg-[#142B4A]/10 text-[#142B4A]',
  saffron: 'bg-[#FF9933]/15 text-[#C86B00]',
  green: 'bg-[#138808]/15 text-[#138808]',
  red: 'bg-red-100 text-red-700',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  accent = 'navy',
}) => {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold text-[#142B4A]">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-xl ${ACCENT_MAP[accent]}`}>{icon}</div>
      </div>
    </div>
  );
};
