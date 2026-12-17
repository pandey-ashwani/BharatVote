import axios from 'axios';
import { io, Socket } from 'socket.io-client';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bv_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('bv_admin_token');
      localStorage.removeItem('bv_admin_user');
    }
    return Promise.reject(error);
  }
);

export function createAdminSocket(): Socket {
  const token = localStorage.getItem('bv_admin_token') || '';
  return io(SOCKET_URL, {
    auth: { token },
    transports: ['websocket', 'polling'],
  });
}

export const adminApi = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
  getOverview: () => api.get('/admin/overview'),
  getVoters: (params?: { search?: string; status?: string }) => api.get('/admin/voters', { params }),
  updateVoter: (userId: string, payload: Record<string, unknown>) =>
    api.put(`/admin/voters/${userId}/status`, payload),
  getCandidates: (params?: { verificationStatus?: string }) =>
    api.get('/admin/candidates', { params }),
  verifyCandidate: (id: string, payload: Record<string, unknown>) =>
    api.put(`/admin/candidates/${id}/verify`, payload),
  getNominations: (params?: { electionId?: string; status?: string }) =>
    api.get('/admin/nominations', { params }),
  reviewNomination: (id: string, payload: Record<string, unknown>) =>
    api.put(`/admin/nominations/${id}/review`, payload),
  getElections: () => api.get('/elections'),
  createElection: (payload: Record<string, unknown>) => api.post('/admin/elections', payload),
  startElection: (id: string) => api.post(`/admin/elections/${id}/start`),
  endElection: (id: string) => api.post(`/admin/elections/${id}/end`),
  getTurnout: (id: string) => api.get(`/admin/elections/${id}/turnout`),
  publishResults: (id: string) => api.post(`/admin/elections/${id}/publish-results`),
  getResults: (id: string, preview = false) =>
    api.get(`/results/${id}`, { params: preview ? { preview: 'true' } : {} }),
  getReport: (id: string) => api.get(`/admin/elections/${id}/report`),
  getReportCsvUrl: (id: string) => `${API_BASE_URL}/admin/elections/${id}/report?format=csv`,
  getConstituencies: () => api.get('/constituencies'),
  createConstituency: (payload: Record<string, unknown>) => api.post('/constituencies', payload),
  getParties: () => api.get('/parties'),
  createParty: (payload: Record<string, unknown>) => api.post('/parties', payload),
  getAuditLogs: (limit = 60) => api.get('/admin/audit-logs', { params: { limit } }),
  broadcastNotification: (payload: Record<string, unknown>) =>
    api.post('/admin/notifications', payload),
};
