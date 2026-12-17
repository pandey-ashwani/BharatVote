import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Candidate, User, VoterProfile } from '../types';
import { mobileApi, loadSavedApiUrl } from '../services/api';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  voterProfile: VoterProfile | null;
  candidateProfile: Candidate | null;
  isLoading: boolean;
  hasSeenOnboarding: boolean;
  completeOnboarding: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  register: (payload: Record<string, unknown>) => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [voterProfile, setVoterProfile] = useState<VoterProfile | null>(null);
  const [candidateProfile, setCandidateProfile] = useState<Candidate | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  const bootstrap = async () => {
    try {
      await loadSavedApiUrl();
      const [storedToken, seenOnboarding] = await Promise.all([
        AsyncStorage.getItem('bv_token'),
        AsyncStorage.getItem('bv_onboarding_seen'),
      ]);
      setHasSeenOnboarding(seenOnboarding === 'true');

      if (storedToken) {
        setToken(storedToken);
        const res = await mobileApi.getMe();
        const data = res.data.data;
        setUser(data.user);
        setVoterProfile(data.voterProfile || null);
        setCandidateProfile(data.candidateProfile || null);
      }
    } catch (_err) {
      await AsyncStorage.removeItem('bv_token');
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    bootstrap();
  }, []);

  const completeOnboarding = async () => {
    await AsyncStorage.setItem('bv_onboarding_seen', 'true');
    setHasSeenOnboarding(true);
  };

  const signIn = async (email: string, password: string) => {
    const res = await mobileApi.login(email, password);
    const data = res.data.data;
    await AsyncStorage.setItem('bv_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setVoterProfile(data.voterProfile || null);
    setCandidateProfile(data.candidateProfile || null);
  };

  const register = async (payload: Record<string, unknown>) => {
    const res = await mobileApi.register(payload);
    const data = res.data.data;
    await AsyncStorage.setItem('bv_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setVoterProfile(data.voterProfile || null);
    setCandidateProfile(data.candidateProfile || null);
  };

  const refreshProfile = async () => {
    if (!token) return;
    const res = await mobileApi.getMe();
    const data = res.data.data;
    setUser(data.user);
    setVoterProfile(data.voterProfile || null);
    setCandidateProfile(data.candidateProfile || null);
  };

  const signOut = async () => {
    await AsyncStorage.removeItem('bv_token');
    setToken(null);
    setUser(null);
    setVoterProfile(null);
    setCandidateProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        voterProfile,
        candidateProfile,
        isLoading,
        hasSeenOnboarding,
        completeOnboarding,
        signIn,
        register,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
