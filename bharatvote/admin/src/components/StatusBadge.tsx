import React from 'react';

const STYLE_MAP: Record<string, string> = {
  active: 'bg-emerald-50 text-[#138808] border-emerald-200',
  verified: 'bg-emerald-50 text-[#138808] border-emerald-200',
  approved: 'bg-emerald-50 text-[#138808] border-emerald-200',
  results_published: 'bg-blue-50 text-[#142B4A] border-blue-200',
  upcoming: 'bg-amber-50 text-amber-700 border-amber-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  submitted: 'bg-amber-50 text-amber-700 border-amber-200',
  under_review: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  ended: 'bg-slate-100 text-slate-700 border-slate-300',
  suspended: 'bg-red-50 text-red-700 border-red-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
  draft: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const cls = STYLE_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${cls}`}
    >
      {status.replace(/_/g, ' ').toUpperCase()}
    </span>
  );
};
