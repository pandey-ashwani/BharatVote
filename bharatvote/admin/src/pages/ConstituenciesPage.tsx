import React, { useEffect, useState } from 'react';
import { Plus, MapPin, Flag } from 'lucide-react';
import { adminApi } from '../services/api';

export const ConstituenciesPage: React.FC = () => {
  const [constituencies, setConstituencies] = useState<any[]>([]);
  const [parties, setParties] = useState<any[]>([]);
  const [showAddCon, setShowAddCon] = useState(false);
  const [conForm, setConForm] = useState({
    name: '',
    code: '',
    state: '',
    district: '',
    type: 'Lok Sabha',
    pollingBoothsCount: 15,
    description: '',
  });
  const [feedback, setFeedback] = useState('');

  const loadData = async () => {
    const [cRes, pRes] = await Promise.all([
      adminApi.getConstituencies(),
      adminApi.getParties(),
    ]);
    setConstituencies(cRes.data.data || []);
    setParties(pRes.data.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateConstituency = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    try {
      await adminApi.createConstituency(conForm);
      setShowAddCon(false);
      setConForm({
        name: '',
        code: '',
        state: '',
        district: '',
        type: 'Lok Sabha',
        pollingBoothsCount: 15,
        description: '',
      });
      setFeedback('Constituency added.');
      await loadData();
    } catch (err: any) {
      setFeedback(err.response?.data?.message || 'Could not create constituency.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142B4A]">
            States, Districts, Constituencies & Sample Parties
          </h1>
          <p className="text-sm text-slate-500">
            Configure simulated Indian states, districts, constituencies, and fictional parties.
          </p>
        </div>
        <button
          onClick={() => setShowAddCon(!showAddCon)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#142B4A] text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add Constituency
        </button>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-[#142B4A]">
          {feedback}
        </div>
      )}

      {showAddCon && (
        <form
          onSubmit={handleCreateConstituency}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <input
            required
            placeholder="Constituency Name (Demo)"
            value={conForm.name}
            onChange={(e) => setConForm({ ...conForm, name: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            required
            placeholder="Code (e.g., GJ-DEMO-06)"
            value={conForm.code}
            onChange={(e) => setConForm({ ...conForm, code: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            required
            placeholder="State (e.g., Gujarat)"
            value={conForm.state}
            onChange={(e) => setConForm({ ...conForm, state: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <input
            required
            placeholder="District"
            value={conForm.district}
            onChange={(e) => setConForm({ ...conForm, district: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <select
            value={conForm.type}
            onChange={(e) => setConForm({ ...conForm, type: e.target.value })}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option value="Lok Sabha">Lok Sabha</option>
            <option value="Vidhan Sabha">Vidhan Sabha</option>
            <option value="Municipal">Municipal</option>
            <option value="Panchayat">Panchayat</option>
            <option value="Student">Student</option>
          </select>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#138808] text-white text-sm font-semibold"
          >
            Save Constituency
          </button>
        </form>
      )}

      <div>
        <h2 className="text-base font-bold text-[#142B4A] mb-3 flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#FF9933]" />
          Sample Constituencies ({constituencies.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {constituencies.map((c) => (
            <div
              key={c._id}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#142B4A]/10 text-[#142B4A]">
                  {c.code}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">{c.type}</span>
              </div>
              <h3 className="text-sm font-bold text-[#142B4A]">{c.name}</h3>
              <p className="text-xs text-slate-500">
                {c.district}, {c.state} · {c.pollingBoothsCount} Demo Booths
              </p>
              <p className="text-xs text-slate-600 line-clamp-2">{c.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-base font-bold text-[#142B4A] mb-3 flex items-center gap-2">
          <Flag className="w-4 h-4 text-[#138808]" />
          Fictional Demo Political Parties ({parties.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {parties.map((p) => (
            <div
              key={p._id}
              className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-2"
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-xs font-bold px-2.5 py-1 rounded-lg text-white"
                  style={{ backgroundColor: p.colorHex || '#142B4A' }}
                >
                  {p.shortName}
                </span>
                <span className="text-[11px] text-slate-500">Symbol: {p.symbolName}</span>
              </div>
              <h3 className="text-sm font-bold text-[#142B4A]">{p.name}</h3>
              <p className="text-xs text-slate-600">{p.ideology}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
