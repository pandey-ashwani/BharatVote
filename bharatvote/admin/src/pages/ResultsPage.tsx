import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Award, Lock } from 'lucide-react';
import { adminApi } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';

export const ResultsPage: React.FC = () => {
  const [elections, setElections] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [resultPayload, setResultPayload] = useState<any>(null);
  const [feedback, setFeedback] = useState('');

  const loadElections = async () => {
    const res = await adminApi.getElections();
    const list = res.data.data || [];
    setElections(list);
    const preferred =
      list.find((e: any) => e.status === 'results_published') ||
      list.find((e: any) => e.status === 'ended') ||
      list[0];
    if (preferred) setSelectedId(preferred._id);
  };

  const loadResults = async (id: string) => {
    if (!id) return;
    const res = await adminApi.getResults(id, false);
    setResultPayload(res.data.data);
  };

  useEffect(() => {
    loadElections();
  }, []);

  useEffect(() => {
    if (selectedId) loadResults(selectedId);
  }, [selectedId]);

  const handlePublish = async () => {
    setFeedback('');
    try {
      await adminApi.publishResults(selectedId);
      setFeedback('Results tallied and published!');
      await loadElections();
      await loadResults(selectedId);
    } catch (err: any) {
      setFeedback(err.response?.data?.message || 'Unable to publish results.');
    }
  };

  const selectedElection = elections.find((e) => e._id === selectedId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142B4A]">Election Results Management</h1>
          <p className="text-sm text-slate-500">
            Tally anonymous ballots after polling ends and publish constituency winners.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium"
          >
            {elections.map((e) => (
              <option key={e._id} value={e._id}>
                {e.title} ({e.status})
              </option>
            ))}
          </select>

          {selectedElection?.status === 'ended' && (
            <button
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#138808] text-white text-sm font-semibold"
            >
              <Award className="w-4 h-4" />
              Publish Results
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#138808]">
          {feedback}
        </div>
      )}

      {resultPayload?.turnoutOnly ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
          <Lock className="w-8 h-8 text-[#FF9933] mx-auto" />
          <h2 className="text-base font-bold text-[#142B4A]">Candidate Totals Sealed</h2>
          <p className="text-sm text-slate-600 max-w-lg mx-auto">{resultPayload.message}</p>
          {resultPayload.overallTurnout && (
            <p className="text-xs font-semibold text-[#138808] pt-2">
              Current Turnout: {resultPayload.overallTurnout.totalVotesCast} /{' '}
              {resultPayload.overallTurnout.totalEligibleVoters} voters (
              {resultPayload.overallTurnout.turnoutPercentage}%)
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {(resultPayload?.results || []).map((resItem: any) => (
            <div
              key={resItem._id}
              className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-[#142B4A]">
                    {resItem.constituencyId?.name} ({resItem.constituencyId?.code})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Votes Cast: {resItem.totalVotesCast} / {resItem.totalEligibleVoters} (
                    {resItem.turnoutPercentage}% turnout)
                  </p>
                </div>
                {resItem.winningCandidateId && (
                  <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-[#138808]">
                    <Award className="w-4 h-4" />
                    Winner (Demo): {resItem.winningCandidateId.fullName}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={resItem.candidateTallies}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="partyShortName" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="votesCount" name="Votes" radius={[8, 8, 0, 0]}>
                        {resItem.candidateTallies.map((entry: any, idx: number) => (
                          <Cell key={idx} fill={entry.partyColor || '#142B4A'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={resItem.candidateTallies}
                        dataKey="votesCount"
                        nameKey="candidateName"
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        label
                      >
                        {resItem.candidateTallies.map((entry: any, idx: number) => (
                          <Cell key={idx} fill={entry.partyColor || '#142B4A'} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-500 uppercase">
                      <th className="py-2">Candidate</th>
                      <th className="py-2">Party</th>
                      <th className="py-2">Votes</th>
                      <th className="py-2">Vote Share</th>
                      <th className="py-2">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {resItem.candidateTallies.map((t: any) => (
                      <tr key={t.candidateId}>
                        <td className="py-2.5 font-semibold text-[#142B4A]">{t.candidateName}</td>
                        <td className="py-2.5">{t.partyName}</td>
                        <td className="py-2.5 font-bold">{t.votesCount}</td>
                        <td className="py-2.5">{t.voteSharePercentage}%</td>
                        <td className="py-2.5">
                          {t.isWinner ? (
                            <StatusBadge status="approved" />
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
