import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { Organization } from '../types';

interface AuthContextValue {
  org: Organization | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<Organization>;
  signup: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    description?: string;
    logoUrl?: string | null;
  }) => Promise<Organization>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setOrg: React.Dispatch<React.SetStateAction<Organization | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await apiRequest<{ organization: Organization }>('/api/auth/me');
      setOrg(data.organization);
    } catch {
      setOrg(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{ organization: Organization }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setOrg(data.organization);
    return data.organization;
  };

  const signup = async (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    description?: string;
    logoUrl?: string | null;
  }) => {
    const data = await apiRequest<{ organization: Organization }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setOrg(data.organization);
    return data.organization;
  };

  const logout = async () => {
    await apiRequest('/api/auth/logout', { method: 'POST' });
    setOrg(null);
  };

  return (
    <AuthContext.Provider value={{ org, loading, login, signup, logout, refresh, setOrg }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
