import React, { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Star } from 'lucide-react';
import { adminApi } from '../services/api';
import { StatusBadge } from '../components/StatusBadge';

export const CandidatesPage: React.FC = () => {
  const [candidates, setCandidates] = useState<any[]>([]);
  const [nominations, setNominations] = useState<any[]>([]);
  const [tab, setTab] = useState<'nominations' | 'candidates'>('nominations');
  const [feedback, setFeedback] = useState('');

  const loadData = async () => {
    const [cRes, nRes] = await Promise.all([
      adminApi.getCandidates(),
      adminApi.getNominations(),
    ]);
    setCandidates(cRes.data.data || []);
    setNominations(nRes.data.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleVerifyCandidate = async (id: string, verificationStatus: string, isFeatured?: boolean) => {
    setFeedback('');
    await adminApi.verifyCandidate(id, { verificationStatus, isFeatured });
    setFeedback(`Candidate updated to ${verificationStatus}.`);
    await loadData();
  };

  const handleReviewNomination = async (id: string, status: 'approved' | 'rejected') => {
    setFeedback('');
    await adminApi.reviewNomination(id, {
      status,
      reviewRemarks: status === 'approved' ? 'Approved by Demo Commission' : 'Rejected by Demo Commission',
    });
    setFeedback(`Nomination ${status}.`);
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#142B4A]">
            Candidates & Nomination Verification
          </h1>
          <p className="text-sm text-slate-500">
            Verify candidate applications and approve or reject election nominations.
          </p>
        </div>

        <div className="inline-flex bg-white p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setTab('nominations')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'nominations' ? 'bg-[#142B4A] text-white' : 'text-slate-600'
            }`}
          >
            Nominations ({nominations.length})
          </button>
          <button
            onClick={() => setTab('candidates')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              tab === 'candidates' ? 'bg-[#142B4A] text-white' : 'text-slate-600'
            }`}
          >
            Candidate Profiles ({candidates.length})
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#138808]">
          {feedback}
        </div>
      )}

      {tab === 'nominations' ? (
        <div className="grid grid-cols-1 gap-4">
          {nominations.map((nom) => (
            <div
              key={nom._id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-bold text-[#142B4A]">
                    {nom.candidateId?.fullName || 'Candidate'}
                  </h3>
                  <StatusBadge status={nom.status} />
                  <span
                    className="text-[11px] font-bold px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: nom.partyId?.colorHex || '#142B4A' }}
                  >
                    {nom.partyId?.shortName || 'IND'}
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  Election: <strong>{nom.electionId?.title}</strong> · Constituency:{' '}
                  <strong>{nom.constituencyId?.name}</strong>
                </p>
                {nom.statement && <p className="text-xs text-slate-500">"{nom.statement}"</p>}
              </div>

              <div className="flex items-center gap-2">
                {nom.status !== 'approved' && (
                  <button
                    onClick={() => handleReviewNomination(nom._id, 'approved')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#138808] text-white text-xs font-semibold"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Approve
                  </button>
                )}
                {nom.status !== 'rejected' && (
                  <button
                    onClick={() => handleReviewNomination(nom._id, 'rejected')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 text-red-700 border border-red-200 text-xs font-semibold"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {candidates.map((cand) => (
            <div
              key={cand._id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={
                      cand.photoUrl ||
                      `https://ui-avatars.com/api/?name=${encodeURIComponent(cand.fullName)}`
                    }
                    alt={cand.fullName}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                  />
                  <div>
                    <h3 className="text-sm font-bold text-[#142B4A]">{cand.fullName}</h3>
                    <p className="text-xs text-slate-500">
                      {cand.partyId?.name} ({cand.partyId?.shortName}) ·{' '}
                      {cand.constituencyId?.name}
                    </p>
                  </div>
                </div>
                <StatusBadge status={cand.verificationStatus} />
              </div>

              <p className="text-xs text-slate-600 line-clamp-2">{cand.biography}</p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {cand.verificationStatus !== 'verified' && (
                  <button
                    onClick={() => handleVerifyCandidate(cand._id, 'verified', cand.isFeatured)}
                    className="px-3 py-1.5 rounded-lg bg-[#138808] text-white text-xs font-semibold"
                  >
                    Verify Candidate
                  </button>
                )}
                {cand.verificationStatus !== 'rejected' && (
                  <button
                    onClick={() => handleVerifyCandidate(cand._id, 'rejected', false)}
                    className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold"
                  >
                    Reject
                  </button>
                )}
                <button
                  onClick={() =>
                    handleVerifyCandidate(cand._id, cand.verificationStatus, !cand.isFeatured)
                  }
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                    cand.isFeatured
                      ? 'bg-amber-50 text-[#C86B00] border-amber-200'
                      : 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  <Star className="w-3.5 h-3.5" />
                  {cand.isFeatured ? 'Featured' : 'Feature'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
