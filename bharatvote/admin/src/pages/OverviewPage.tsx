import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  Vote,
  MapPin,
  ShieldAlert,
  Clock,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { StatCard } from '../components/StatCard';

export const OverviewPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = async () => {
    try {
      const res = await adminApi.getOverview();
      setData(res.data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  if (loading) {
    return <div className="text-sm text-slate-500 py-10">Loading dashboard metrics...</div>;
  }

  const m = data?.metrics || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142B4A]">
            Election Commission Overview
          </h1>
          <p className="text-sm text-slate-500">
            Monitor simulated elections, candidate verifications, voter eligibility, and audit trails.
          </p>
        </div>
        <Link
          to="/elections"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF9933] text-white font-semibold text-sm hover:bg-[#e68422] transition-colors"
        >
          Manage Elections
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Registered Demo Voters"
          value={m.totalVoters || 0}
          subtitle={`${m.verifiedVoters || 0} verified eligible`}
          icon={<Users className="w-5 h-5" />}
          accent="navy"
        />
        <StatCard
          title="Active Demo Elections"
          value={m.activeElections || 0}
          subtitle={`${m.totalElections || 0} total elections`}
          icon={<Vote className="w-5 h-5" />}
          accent="green"
        />
        <StatCard
          title="Pending Reviews"
          value={(m.pendingCandidates || 0) + (m.pendingNominations || 0)}
          subtitle={`${m.pendingCandidates || 0} candidates · ${m.pendingNominations || 0} nominations`}
          icon={<Clock className="w-5 h-5" />}
          accent="saffron"
        />
        <StatCard
          title="Anonymous Ballots Cast"
          value={m.totalVotesCast || 0}
          subtitle={`${m.totalConstituencies || 0} sample constituencies`}
          icon={<CheckCircle2 className="w-5 h-5" />}
          accent="green"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Admin Actions */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-[#142B4A]">Quick Commission Workflows</h2>
          <div className="space-y-2">
            <Link
              to="/candidates"
              className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9FC] hover:bg-slate-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <UserCheck className="w-4 h-4 text-[#FF9933]" />
                <span className="text-sm font-medium">Review Candidate Nominations</span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
            <Link
              to="/live-turnout"
              className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9FC] hover:bg-slate-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Vote className="w-4 h-4 text-[#138808]" />
                <span className="text-sm font-medium">Live Turnout Monitor</span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
            <Link
              to="/constituencies"
              className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9FC] hover:bg-slate-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <MapPin className="w-4 h-4 text-[#142B4A]" />
                <span className="text-sm font-medium">Manage States & Constituencies</span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
            <Link
              to="/voters"
              className="flex items-center justify-between p-3 rounded-xl bg-[#F7F9FC] hover:bg-slate-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-4 h-4 text-red-600" />
                <span className="text-sm font-medium">
                  Suspended Demo Accounts: {m.suspendedAccounts || 0}
                </span>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400" />
            </Link>
          </div>
        </div>

        {/* Recent System Activity */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#142B4A]">Recent System Activity (Audit Log)</h2>
            <Link to="/reports" className="text-xs font-semibold text-[#FF9933] hover:underline">
              View All Logs
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {(data?.recentLogs || []).map((log: any) => (
              <div key={log._id} className="py-2.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-[#142B4A]">{log.action}</p>
                  <p className="text-[11px] text-slate-500">
                    {log.actorEmail || 'System'} · {log.resourceType}
                  </p>
                </div>
                <span className="text-[11px] text-slate-400 whitespace-nowrap">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
