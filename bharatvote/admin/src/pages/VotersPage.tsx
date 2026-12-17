import React, { useEffect, useState } from 'react';
import { Search, ShieldBan, ShieldCheck } from 'lucide-react';
import { adminApi } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';

export const VotersPage: React.FC = () => {
  const [voters, setVoters] = useState<any[]>([]);
  const [constituencies, setConstituencies] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadData = async () => {
    const [vRes, cRes] = await Promise.all([
      adminApi.getVoters({ search: search || undefined }),
      adminApi.getConstituencies(),
    ]);
    setVoters(vRes.data.data || []);
    setConstituencies(cRes.data.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpdate = async (userId: string, payload: Record<string, unknown>, msg: string) => {
    setFeedback('');
    await adminApi.updateVoter(userId, payload);
    setFeedback(msg);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142B4A]">Voter Management</h1>
          <p className="text-sm text-slate-500">
            Verify demo voter profiles, assign constituencies, and suspend suspicious accounts.
          </p>
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search voter name or email..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
            />
          </div>
          <button
            onClick={loadData}
            className="px-4 py-2 rounded-xl bg-[#142B4A] text-white text-sm font-semibold"
          >
            Search
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#138808]">
          {feedback}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-500">
              <th className="py-3.5 px-4">Voter</th>
              <th className="py-3.5 px-4">Demo EPIC ID</th>
              <th className="py-3.5 px-4">Constituency</th>
              <th className="py-3.5 px-4">Verification</th>
              <th className="py-3.5 px-4">Account Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {voters.map((v) => (
              <tr key={v._id} className="hover:bg-slate-50/70">
                <td className="py-3 px-4">
                  <p className="font-semibold text-[#142B4A]">{v.fullName}</p>
                  <p className="text-xs text-slate-500">{v.email}</p>
                </td>
                <td className="py-3 px-4 font-mono text-xs text-slate-600">
                  {v.voterProfile?.voterIdNumber || 'No Profile'}
                </td>
                <td className="py-3 px-4 text-xs">
                  {v.voterProfile ? (
                    <select
                      value={v.voterProfile.constituencyId?._id || ''}
                      onChange={(e) =>
                        handleUpdate(
                          v._id,
                          { status: v.status, constituencyId: e.target.value },
                          `Updated constituency for ${v.fullName}.`
                        )
                      }
                      className="px-2 py-1 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      {constituencies.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-slate-400">Not assigned</span>
                  )}
                </td>
                <td className="py-3 px-4">
                  <StatusBadge status={v.voterProfile?.verificationStatus || 'pending'} />
                </td>
                <td className="py-3 px-4">
                  <StatusBadge status={v.status} />
                </td>
                <td className="py-3 px-4 text-right space-x-2">
                  {v.voterProfile && v.voterProfile.verificationStatus !== 'verified' && (
                    <button
                      onClick={() =>
                        handleUpdate(
                          v._id,
                          { status: 'active', verificationStatus: 'verified' },
                          `Verified ${v.fullName}.`
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#138808] text-white text-xs font-semibold"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verify
                    </button>
                  )}
                  {v.status === 'active' ? (
                    <button
                      onClick={() =>
                        handleUpdate(
                          v._id,
                          {
                            status: 'suspended',
                            suspensionReason: 'Suspended by Election Commission Admin',
                          },
                          `Suspended ${v.fullName}.`
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold hover:bg-red-100"
                    >
                      <ShieldBan className="w-3.5 h-3.5" />
                      Suspend
                    </button>
                  ) : (
                    <button
                      onClick={() =>
                        handleUpdate(
                          v._id,
                          { status: 'active' },
                          `Reactivated ${v.fullName}.`
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-[#138808] border border-emerald-200 text-xs font-semibold"
                    >
                      Reactivate
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
