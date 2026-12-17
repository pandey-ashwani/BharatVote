import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AdminLayout } from './layouts/AdminLayout';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { ElectionsPage } from './pages/ElectionsPage';
import { VotersPage } from './pages/VotersPage';
import { CandidatesPage } from './pages/CandidatesPage';
import { ConstituenciesPage } from './pages/ConstituenciesPage';
import { LiveTurnoutPage } from './pages/LiveTurnoutPage';
import { ResultsPage } from './pages/ResultsPage';
import { ReportsPage } from './pages/ReportsPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const token = localStorage.getItem('bv_admin_token');
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<OverviewPage />} />
          <Route path="elections" element={<ElectionsPage />} />
          <Route path="voters" element={<VotersPage />} />
          <Route path="candidates" element={<CandidatesPage />} />
          <Route path="constituencies" element={<ConstituenciesPage />} />
          <Route path="live-turnout" element={<LiveTurnoutPage />} />
          <Route path="results" element={<ResultsPage />} />
          <Route path="reports" element={<ReportsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
