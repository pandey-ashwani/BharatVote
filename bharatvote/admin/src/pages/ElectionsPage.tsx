import React, { useEffect, useState } from 'react';
import { Plus, Play, Square, Award, Calendar } from 'lucide-react';
import { adminApi } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';

const ELECTION_TYPES = [
  { value: 'lok_sabha', label: 'Lok Sabha (Simulation)' },
  { value: 'vidhan_sabha', label: 'Vidhan Sabha (Simulation)' },
  { value: 'municipal', label: 'Municipal Elections' },
  { value: 'panchayat', label: 'Panchayat Elections' },
  { value: 'student', label: 'Student Elections' },
];

export const ElectionsPage: React.FC = () => {
  const [elections, setElections] = useState<any[]>([]);
  const [constituencies, setConstituencies] = useState<any[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [feedback, setFeedback] = useState('');

  const [form, setForm] = useState({
    title: '',
    description: '',
    electionType: 'lok_sabha',
    nominationStartDate: new Date().toISOString().slice(0, 16),
    nominationEndDate: new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 16),
    votingStartDate: new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 16),
    votingEndDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 16),
    constituencyIds: [] as string[],
    allowLiveTurnout: true,
  });

  const loadData = async () => {
    const [elRes, conRes] = await Promise.all([
      adminApi.getElections(),
      adminApi.getConstituencies(),
    ]);
    setElections(elRes.data.data || []);
    setConstituencies(conRes.data.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleConstituency = (id: string) => {
    setForm((prev) => ({
      ...prev,
      constituencyIds: prev.constituencyIds.includes(id)
        ? prev.constituencyIds.filter((c) => c !== id)
        : [...prev.constituencyIds, id],
    }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    try {
      await adminApi.createElection(form);
      setShowCreate(false);
      setForm((p) => ({ ...p, title: '', description: '', constituencyIds: [] }));
      setFeedback('Demo election created successfully.');
      await loadData();
    } catch (err: any) {
      setFeedback(err.response?.data?.message || 'Failed to create election.');
    }
  };

  const handleAction = async (fn: () => Promise<any>, successMsg: string) => {
    setFeedback('');
    try {
      await fn();
      setFeedback(successMsg);
      await loadData();
    } catch (err: any) {
      setFeedback(err.response?.data?.message || 'Action failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142B4A]">Election Management</h1>
          <p className="text-sm text-slate-500">
            Create simulated elections, configure schedules, start/end polling, and publish results.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#142B4A] text-white text-sm font-semibold hover:bg-[#1e3d66]"
        >
          <Plus className="w-4 h-4" />
          New Demo Election
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-[#142B4A]">
          {feedback}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-bold text-[#142B4A]">Create New Demo Election</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., 2026 Youth Civic Simulation"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Election Type
              </label>
              <select
                value={form.electionType}
                onChange={(e) => setForm({ ...form, electionType: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
              >
                {ELECTION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
            <textarea
              required
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nomination Start
              </label>
              <input
                type="datetime-local"
                value={form.nominationStartDate}
                onChange={(e) => setForm({ ...form, nominationStartDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Nomination End
              </label>
              <input
                type="datetime-local"
                value={form.nominationEndDate}
                onChange={(e) => setForm({ ...form, nominationEndDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Voting Start
              </label>
              <input
                type="datetime-local"
                value={form.votingStartDate}
                onChange={(e) => setForm({ ...form, votingStartDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Voting End</label>
              <input
                type="datetime-local"
                value={form.votingEndDate}
                onChange={(e) => setForm({ ...form, votingEndDate: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Select Participating Constituencies
            </label>
            <div className="flex flex-wrap gap-2">
              {constituencies.map((c) => {
                const selected = form.constituencyIds.includes(c._id);
                return (
                  <button
                    type="button"
                    key={c._id}
                    onClick={() => toggleConstituency(c._id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                      selected
                        ? 'bg-[#142B4A] text-white border-[#142B4A]'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {c.name} ({c.code})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#138808] text-white text-sm font-semibold"
            >
              Create Election
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4">
        {elections.map((el) => (
          <div
            key={el._id}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold text-[#142B4A]">{el.title}</h3>
                <StatusBadge status={el.status} />
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 uppercase">
                  {el.electionType.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs text-slate-600 max-w-2xl">{el.description}</p>
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Voting: {new Date(el.votingStartDate).toLocaleDateString()} –{' '}
                  {new Date(el.votingEndDate).toLocaleDateString()}
                </span>
                <span>Constituencies: {el.constituencyIds?.length || 0}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(el.status === 'upcoming' || el.status === 'draft') && (
                <button
                  onClick={() =>
                    handleAction(() => adminApi.startElection(el._id), `Started "${el.title}".`)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#138808] text-white text-xs font-semibold hover:opacity-90"
                >
                  <Play className="w-3.5 h-3.5" />
                  Start Election
                </button>
              )}
              {el.status === 'active' && (
                <button
                  onClick={() =>
                    handleAction(() => adminApi.endElection(el._id), `Ended "${el.title}".`)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
                >
                  <Square className="w-3.5 h-3.5" />
                  End Election
                </button>
              )}
              {el.status === 'ended' && (
                <button
                  onClick={() =>
                    handleAction(
                      () => adminApi.publishResults(el._id),
                      `Published results for "${el.title}".`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF9933] text-white text-xs font-semibold hover:opacity-90"
                >
                  <Award className="w-3.5 h-3.5" />
                  Publish Results
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
