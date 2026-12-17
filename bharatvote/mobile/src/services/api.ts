import axios from 'axios';
import { NativeModules, Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { io, Socket } from 'socket.io-client';

function resolveDevHostOrigin(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/api\/?$/, '');
  }

  // Extract the Metro bundler host IP (works automatically on physical phones via Expo Go)
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest2?.extra?.expoGo?.debuggerHost ||
    (Constants as any).manifest?.debuggerHost;

  if (typeof hostUri === 'string' && hostUri.length > 0) {
    const host = hostUri.split(':')[0];
    if (host && !host.includes('exp.direct')) {
      return `http://${host}:5000`;
    }
  }

  const scriptURL: string | undefined = NativeModules?.SourceCode?.scriptURL;
  if (typeof scriptURL === 'string' && scriptURL.startsWith('http')) {
    const match = scriptURL.match(/^https?:\/\/([^:/]+)/);
    if (match?.[1] && !match[1].includes('exp.direct')) {
      return `http://${match[1]}:5000`;
    }
  }

  return Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
}

const BASE_ORIGIN = resolveDevHostOrigin();
export const API_URL = `${BASE_ORIGIN}/api`;

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

apiClient.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('bv_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function createSocketConnection(token?: string): Socket {
  return io(BASE_ORIGIN, {
    auth: { token: token || '' },
    transports: ['websocket', 'polling'],
  });
}

export const mobileApi = {
  // Auth
  login: (email: string, password: string) =>
    apiClient.post('/auth/login', { email, password }),
  register: (payload: Record<string, unknown>) =>
    apiClient.post('/auth/register', payload),
  getMe: () => apiClient.get('/auth/me'),

  // Voter
  getDashboard: () => apiClient.get('/voters/dashboard'),
  getVoterProfile: () => apiClient.get('/voters/profile'),
  updateVoterProfile: (payload: Record<string, unknown>) =>
    apiClient.put('/voters/profile', payload),
  getVotingHistory: () => apiClient.get('/voters/history'),

  // Elections & Constituencies & Parties
  getElections: (params?: Record<string, string>) => apiClient.get('/elections', { params }),
  getElectionDetails: (id: string, constituencyId?: string) =>
    apiClient.get(`/elections/${id}`, { params: constituencyId ? { constituencyId } : {} }),
  getElectionStats: (id: string) => apiClient.get(`/elections/${id}/statistics`),
  getConstituencies: (params?: Record<string, string>) =>
    apiClient.get('/constituencies', { params }),
  getConstituencyDetails: (id: string) => apiClient.get(`/constituencies/${id}`),
  getParties: () => apiClient.get('/parties'),

  // Candidates & Nominations
  getCandidates: (params?: Record<string, string>) => apiClient.get('/candidates', { params }),
  getCandidateDetails: (id: string) => apiClient.get(`/candidates/${id}`),
  compareCandidates: (ids: string[]) =>
    apiClient.get('/candidates/compare', { params: { ids: ids.join(',') } }),
  getMyCandidateProfile: () => apiClient.get('/candidates/me/profile'),
  saveMyCandidateProfile: (payload: Record<string, unknown>) =>
    apiClient.post('/candidates/me/profile', payload),
  uploadCandidatePhoto: (formData: FormData) =>
    apiClient.post('/candidates/me/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  submitNomination: (payload: Record<string, unknown>) =>
    apiClient.post('/nominations', payload),

  // Voting
  getVotingStatus: (electionId: string) => apiClient.get(`/voting/status/${electionId}`),
  castDemoVote: (electionId: string, candidateId: string) =>
    apiClient.post('/voting/cast', { electionId, candidateId }),

  // Results & Notifications
  getResultsOverview: () => apiClient.get('/results'),
  getElectionResults: (electionId: string) => apiClient.get(`/results/${electionId}`),
  getNotifications: () => apiClient.get('/notifications'),
  markNotificationRead: (id: string) => apiClient.put(`/notifications/${id}/read`),
  markAllNotificationsRead: () => apiClient.put('/notifications/read-all'),

  // Election Commission (Admin)
  getAdminOverview: () => apiClient.get('/admin/overview'),
  getAdminVoters: (params?: { search?: string; status?: string }) =>
    apiClient.get('/admin/voters', { params }),
  updateAdminVoter: (userId: string, payload: Record<string, unknown>) =>
    apiClient.put(`/admin/voters/${userId}/status`, payload),
  getAdminCandidates: (params?: { verificationStatus?: string }) =>
    apiClient.get('/admin/candidates', { params }),
  verifyAdminCandidate: (id: string, payload: Record<string, unknown>) =>
    apiClient.put(`/admin/candidates/${id}/verify`, payload),
  getAdminNominations: (params?: { electionId?: string; status?: string }) =>
    apiClient.get('/admin/nominations', { params }),
  reviewAdminNomination: (id: string, payload: Record<string, unknown>) =>
    apiClient.put(`/admin/nominations/${id}/review`, payload),
  createAdminElection: (payload: Record<string, unknown>) =>
    apiClient.post('/admin/elections', payload),
  startAdminElection: (id: string) => apiClient.post(`/admin/elections/${id}/start`),
  endAdminElection: (id: string) => apiClient.post(`/admin/elections/${id}/end`),
  publishAdminResults: (id: string) => apiClient.post(`/admin/elections/${id}/publish-results`),
  getAdminAuditLogs: (limit = 30) => apiClient.get('/admin/audit-logs', { params: { limit } }),
  broadcastAdminNotification: (payload: Record<string, unknown>) =>
    apiClient.post('/admin/notifications', payload),
};
