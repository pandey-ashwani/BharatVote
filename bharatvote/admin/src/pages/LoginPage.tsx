import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, AlertTriangle } from 'lucide-react';
import { adminApi } from '../services/api';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@bharatvote.demo');
  const [password, setPassword] = useState('Admin@1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await adminApi.login(email, password);
      const { token, user } = res.data.data;
      if (user.role !== 'admin') {
        setError('Only Election Commission (Admin) accounts can access this console.');
        setLoading(false);
        return;
      }
      localStorage.setItem('bv_admin_token', token);
      localStorage.setItem('bv_admin_user', JSON.stringify(user));
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to sign in. Check API server status.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] flex flex-col">
      <div className="tricolor-bar w-full" />
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-200/80 p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-[#142B4A] flex items-center justify-center text-[#FF9933]">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#142B4A]">BharatVote Admin</h1>
              <p className="text-xs font-medium text-slate-500">
                Election Commission Simulation Console
              </p>
            </div>
          </div>

          <div className="mb-6 rounded-2xl bg-amber-50 border border-amber-200 p-3.5 flex gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-[#FF9933] shrink-0 mt-0.5" />
            <span>
              <strong>Educational Demo Only:</strong> This simulator does not conduct legally valid
              public elections and never exposes individual voter choices.
            </span>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#142B4A]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-[#142B4A] hover:bg-[#1e3d66] text-white font-semibold text-sm transition-colors disabled:opacity-60"
            >
              {loading ? 'Signing In...' : 'Sign In to Admin Console'}
            </button>
          </form>

          <p className="mt-5 text-[11px] text-center text-slate-500">
            Pre-filled Demo Credentials: <code>admin@bharatvote.demo</code> / <code>Admin@1234</code>
          </p>
        </div>
      </div>
    </div>
  );
};
