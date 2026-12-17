import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { Radio, RefreshCw, ShieldCheck } from 'lucide-react';
import { adminApi, createAdminSocket } from '../services/api';

export const LiveTurnoutPage: React.FC = () => {
  const [elections, setElections] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [turnoutData, setTurnoutData] = useState<any>(null);
  const [lastLivePing, setLastLivePing] = useState<string>('');

  const loadElections = async () => {
    const res = await adminApi.getElections();
    const list = res.data.data || [];
    setElections(list);
    const active = list.find((e: any) => e.status === 'active') || list[0];
    if (active) setSelectedId(active._id);
  };

  const loadTurnout = async (id: string) => {
    if (!id) return;
    const res = await adminApi.getTurnout(id);
    setTurnoutData(res.data.data);
  };

  useEffect(() => {
    loadElections();
  }, []);

  useEffect(() => {
    if (selectedId) loadTurnout(selectedId);
  }, [selectedId]);

  useEffect(() => {
    const socket = createAdminSocket();
    socket.on('election:turnout_updated', (payload: any) => {
      if (payload.electionId === selectedId) {
        setLastLivePing(new Date(payload.updatedAt).toLocaleTimeString());
        loadTurnout(selectedId);
      }
    });
    return () => {
      socket.disconnect();
    };
  }, [selectedId]);

  const chartData = (turnoutData?.constituencyTurnouts || []).map((c: any) => ({
    name: c.constituency?.code || c.constituency?.name,
    votesCast: c.totalVotesCast,
    eligible: c.totalEligibleVoters,
    turnoutPct: c.turnoutPercentage,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142B4A] flex items-center gap-2">
            <Radio className="w-5 h-5 text-[#138808]" />
            Live Voting Participation Monitor
          </h1>
          <p className="text-sm text-slate-500">
            Real-time aggregate voter turnout via Socket.IO. Individual ballot choices are never
            accessible.
          </p>
        </div>

        <div className="flex items-center gap-2">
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
          <button
            onClick={() => loadTurnout(selectedId)}
            className="p-2.5 rounded-xl bg-[#142B4A] text-white hover:bg-[#1e3d66]"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-between text-xs text-[#138808]">
        <span className="flex items-center gap-2 font-semibold">
          <ShieldCheck className="w-4 h-4" />
          Ballot Anonymity Enforced: Only aggregate participation counts are displayed while polling
          is active.
        </span>
        {lastLivePing && <span>Last Socket.IO update: {lastLivePing}</span>}
      </div>

      {turnoutData && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-semibold text-slate-500 uppercase">Eligible Demo Voters</p>
              <p className="text-3xl font-extrabold text-[#142B4A] mt-1">
                {turnoutData.overallTurnout.totalEligibleVoters}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-semibold text-slate-500 uppercase">Total Ballots Cast</p>
              <p className="text-3xl font-extrabold text-[#138808] mt-1">
                {turnoutData.overallTurnout.totalVotesCast}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <p className="text-xs font-semibold text-slate-500 uppercase">Turnout Percentage</p>
              <p className="text-3xl font-extrabold text-[#FF9933] mt-1">
                {turnoutData.overallTurnout.turnoutPercentage}%
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-base font-bold text-[#142B4A] mb-4">
              Constituency-wise Turnout (%)
            </h2>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="turnoutPct" name="Turnout %" fill="#FF9933" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
