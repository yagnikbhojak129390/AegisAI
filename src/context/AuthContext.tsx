import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

// Monkey patch fetch to automatically add Authorization header globally
const originalFetch = window.fetch;
window.fetch = async (...args) => {
  let [resource, config] = args;
  const currentToken = localStorage.getItem('aegis_token');

  if (currentToken) {
    let isApiRequest = false;
    if (typeof resource === 'string' && resource.startsWith('/api/')) {
      isApiRequest = true;
    } else if (
      resource instanceof Request &&
      new URL(resource.url, window.location.origin).pathname.startsWith('/api/')
    ) {
      isApiRequest = true;
    }

    if (isApiRequest) {
      config = config ? { ...config } : {};
      if (config.headers instanceof Headers) {
        const newHeaders = new Headers(config.headers);
        newHeaders.set('Authorization', `Bearer ${currentToken}`);
        config.headers = newHeaders;
      } else {
        config.headers = {
          ...config.headers,
          Authorization: `Bearer ${currentToken}`,
        };
      }
    }
  }
  return originalFetch.call(window, resource, config);
};

export interface UserProfile {
  id: number;
  email: string;
  full_name: string;
  role: string;
  experience: string;
  education: string;
}

interface AuthContextType {
  token: string | null;
  user: UserProfile | null;
  login: (token: string) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
  isAuthenticated: boolean;
  authLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('aegis_token'));
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const fetchUserProfile = useCallback(async (currentToken: string) => {
    setAuthLoading(true);
    try {
      const res = await fetch('/api/me', {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
        }
      } else if (res.status === 401) {
        // Token expired or invalid
        localStorage.removeItem('aegis_token');
        setToken(null);
        setUser(null);
      }
    } catch (err) {
      console.error('Failed to fetch user profile:', err);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    const storedToken = localStorage.getItem('aegis_token');
    if (storedToken) {
      fetchUserProfile(storedToken);
    } else {
      setAuthLoading(false);
    }
  }, [fetchUserProfile]);

  const login = async (newToken: string) => {
    localStorage.setItem('aegis_token', newToken);
    setToken(newToken);
    await fetchUserProfile(newToken);
  };

  const logout = () => {
    localStorage.removeItem('aegis_token');
    setToken(null);
    setUser(null);
    setAuthLoading(false);
  };

  const refreshUser = async () => {
    const currentToken = localStorage.getItem('aegis_token');
    if (currentToken) await fetchUserProfile(currentToken);
  };

  return (
    <AuthContext.Provider
      value={{ token, user, login, logout, refreshUser, isAuthenticated: !!token, authLoading }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
