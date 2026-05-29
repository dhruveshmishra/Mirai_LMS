import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { api } from '../api/axios';

export type UserRole = 'STUDENT' | 'ADMIN' | 'SUPER_ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  collegeId?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (token: string, userData: User) => void;
  loginWithGoogle: (credential: string) => Promise<void>;
  logout: () => void;
}

const TOKEN_KEY = 'mirai_admin_token';
const USER_KEY = 'mirai_admin_user';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const restoreAuth = async () => {
      // 1. Try restoring from localStorage first (instant, no network)
      const savedToken = localStorage.getItem(TOKEN_KEY);
      const savedUser = localStorage.getItem(USER_KEY);

      if (savedToken && savedUser) {
        try {
          api.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
          const parsed = JSON.parse(savedUser) as User;
          setUser(parsed);
          setIsLoading(false);

          // 2. Silently refresh the token in the background to get a fresh one
          try {
            const { data } = await api.post('/auth/refresh');
            api.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
            localStorage.setItem(TOKEN_KEY, data.accessToken);
            if (data.user) {
              setUser(data.user);
              localStorage.setItem(USER_KEY, JSON.stringify(data.user));
            }
          } catch {
            // Refresh failed — token might have expired. Keep using stored token
            // until it actually fails on a real API call (the axios interceptor will handle it)
          }
          return;
        } catch {
          // Corrupted localStorage data, clear it
          localStorage.removeItem(TOKEN_KEY);
          localStorage.removeItem(USER_KEY);
        }
      }

      // 3. No saved token — try cookie-based refresh as last resort
      try {
        const { data } = await api.post('/auth/refresh');
        api.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
        localStorage.setItem(TOKEN_KEY, data.accessToken);
        if (data.user) {
          setUser(data.user);
          localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        }
      } catch {
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    restoreAuth();
  }, []);

  const login = (token: string, userData: User) => {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    setUser(userData);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore errors on logout
    }
    delete api.defaults.headers.common['Authorization'];
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    window.location.href = '/';
  };

  const loginWithGoogle = async (credential: string) => {
    const { data } = await api.post('/auth/google', { idToken: credential });
    api.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
    localStorage.setItem(TOKEN_KEY, data.accessToken);
    localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    setUser(data.user);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, loginWithGoogle, logout }}>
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
