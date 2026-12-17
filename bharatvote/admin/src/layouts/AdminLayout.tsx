import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Vote,
  Users,
  UserCheck,
  MapPin,
  Activity,
  BarChart3,
  FileText,
  LogOut,
  ShieldAlert,
  Menu,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/elections', label: 'Elections', icon: Vote },
  { to: '/voters', label: 'Voters', icon: Users },
  { to: '/candidates', label: 'Candidates & Nominations', icon: UserCheck },
  { to: '/constituencies', label: 'States & Constituencies', icon: MapPin },
  { to: '/live-turnout', label: 'Live Turnout', icon: Activity },
  { to: '/results', label: 'Election Results', icon: BarChart3 },
  { to: '/reports', label: 'Reports & Audit Logs', icon: FileText },
];

export const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const userJson = localStorage.getItem('bv_admin_user');
  const user = userJson ? JSON.parse(userJson) : { fullName: 'Admin Simulator', email: '' };

  const handleLogout = () => {
    localStorage.removeItem('bv_admin_token');
    localStorage.removeItem('bv_admin_user');
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F9FC]">
      <div className="tricolor-bar w-full fixed top-0 left-0 z-50" />

      {/* Educational Demo Warning Banner */}
      <div className="mt-1 bg-[#142B4A] text-white px-4 py-2 text-xs flex items-center justify-center gap-2 text-center">
        <ShieldAlert className="w-4 h-4 text-[#FF9933] shrink-0" />
        <span>
          <strong>DEMO SIMULATION CONSOLE:</strong> BharatVote is an educational platform only — NOT
          an official ECI, EVM, or VVPAT system.
        </span>
      </div>

      <div className="flex flex-1">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 transform transition-transform duration-200 lg:static lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#FF9933]" />
                <span className="text-lg font-extrabold tracking-tight text-[#142B4A]">
                  BharatVote
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                Election Commission Console
              </p>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-slate-500 hover:text-[#142B4A]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#142B4A] text-white shadow-sm'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#142B4A]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-auto p-4 border-t border-slate-100">
            <div className="mb-3 px-2">
              <p className="text-xs font-semibold text-[#142B4A] truncate">{user.fullName}</p>
              <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-lg text-[#142B4A] hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-bold text-[#142B4A]">BharatVote Admin</span>
            <span className="w-8" />
          </header>

          <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
