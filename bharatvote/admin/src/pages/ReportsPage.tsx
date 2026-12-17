import React, { useEffect, useState } from 'react';
import { Download, Send, FileText } from 'lucide-react';
import { adminApi } from '../services/api';

export const ReportsPage: React.FC = () => {
  const [elections, setElections] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [report, setReport] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [notif, setNotif] = useState({ title: '', message: '', audienceRole: 'all' });
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    Promise.all([adminApi.getElections(), adminApi.getAuditLogs(60)]).then(([elRes, logRes]) => {
      const list = elRes.data.data || [];
      setElections(list);
      if (list[0]) setSelectedId(list[0]._id);
      setLogs(logRes.data.data || []);
    });
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    adminApi.getReport(selectedId).then((res) => setReport(res.data.data));
  }, [selectedId]);

  const handleDownloadCsv = () => {
    if (!report?.csv) return;
    const blob = new Blob([report.csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bharatvote-demo-report-${selectedId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback('');
    await adminApi.broadcastNotification(notif);
    setNotif({ title: '', message: '', audienceRole: 'all' });
    setFeedback('Announcement broadcast sent to mobile users.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#142B4A]">
          Reports, Announcements & Audit Logs
        </h1>
        <p className="text-sm text-slate-500">
          Generate downloadable demo election reports, broadcast civic announcements, and audit
          system actions.
        </p>
      </div>

      {feedback && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-[#138808]">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Election Report Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#142B4A] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#FF9933]" />
              Election Summary Report
            </h2>
            <button
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#142B4A] text-white text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          >
            {elections.map((e) => (
              <option key={e._id} value={e._id}>
                {e.title} ({e.status})
              </option>
            ))}
          </select>

          {report && (
            <div className="rounded-xl bg-[#F7F9FC] p-4 text-xs space-y-1.5">
              <p>
                <strong>Election:</strong> {report.summary.title}
              </p>
              <p>
                <strong>Constituencies:</strong> {report.summary.constituenciesCount} ·{' '}
                <strong>Approved Nominations:</strong> {report.summary.approvedNominations}
              </p>
              <p>
                <strong>Eligible Voters:</strong> {report.summary.totalEligibleVoters} ·{' '}
                <strong>Votes Cast:</strong> {report.summary.totalVotesCast} (
                {report.summary.turnoutPercentage}%)
              </p>
              <p className="text-[11px] text-slate-500 pt-1">{report.disclaimer}</p>
            </div>
          )}
        </div>

        {/* Broadcast Announcement */}
        <form
          onSubmit={handleBroadcast}
          className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3"
        >
          <h2 className="text-base font-bold text-[#142B4A] flex items-center gap-2">
            <Send className="w-4 h-4 text-[#138808]" />
            Broadcast Election Announcement
          </h2>
          <input
            required
            placeholder="Notification Title"
            value={notif.title}
            onChange={(e) => setNotif({ ...notif, title: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <textarea
            required
            rows={2}
            placeholder="Announcement message for voters/candidates..."
            value={notif.message}
            onChange={(e) => setNotif({ ...notif, message: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <div className="flex items-center justify-between gap-3">
            <select
              value={notif.audienceRole}
              onChange={(e) => setNotif({ ...notif, audienceRole: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
            >
              <option value="all">All Users</option>
              <option value="voter">Voters Only</option>
              <option value="candidate">Candidates Only</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#FF9933] text-white text-xs font-semibold"
            >
              Send Broadcast
            </button>
          </div>
        </form>
      </div>

      {/* Audit Logs */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <h2 className="text-base font-bold text-[#142B4A] mb-3">
          System Activity Audit Trail (Latest 60)
        </h2>
        <div className="overflow-x-auto max-h-96">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500 uppercase">
                <th className="py-2">Timestamp</th>
                <th className="py-2">Action</th>
                <th className="py-2">Actor</th>
                <th className="py-2">Resource</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="py-2 text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2 font-bold text-[#142B4A]">{log.action}</td>
                  <td className="py-2">{log.actorEmail || log.actorRole}</td>
                  <td className="py-2">{log.resourceType}</td>
                  <td className="py-2 uppercase font-semibold text-[#138808]">{log.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
