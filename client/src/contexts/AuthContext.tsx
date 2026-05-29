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

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Attempt silent refresh on mount to check if user is already logged in
    const restoreAuth = async () => {
      try {
        const { data } = await api.post('/auth/refresh');
        api.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
        
        // Decode JWT payload or fetch /auth/me (assuming we have a /auth/me endpoint, 
        // if not, we can decode the token or adjust backend)
        // For now, let's assume the refresh response also returns user info:
        if (data.user) {
          setUser(data.user);
        }
      } catch (err) {
        // Not logged in or refresh expired
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };
    
    restoreAuth();
  }, []);

  const login = (token: string, userData: User) => {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(userData);
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Ignore errors on logout
    }
    delete api.defaults.headers.common['Authorization'];
    setUser(null);
    window.location.href = '/';
  };

  const loginWithGoogle = async (credential: string) => {
    const { data } = await api.post('/auth/google', { idToken: credential });
    api.defaults.headers.common['Authorization'] = `Bearer ${data.accessToken}`;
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
