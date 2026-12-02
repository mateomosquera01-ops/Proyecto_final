import React, { createContext, useContext, useEffect, useState } from 'react';
import { setAuthToken } from '../services/api';
import { authService } from '../services/authService';
import { AuthUserDTO } from '../types/user';

interface AuthContextValue {
  user: AuthUserDTO | null;
  isLoading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  setupAdmin: (payload: { email: string; fullName: string; password: string }) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    authService
      .getProfile()
      .then((profile) => setUser(profile))
      .catch(() => {
        setAuthToken(null);
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const response = await authService.login(email, password);
    setAuthToken(response.token);
    setUser(response.user);
  };

  const setupAdmin = async (payload: { email: string; fullName: string; password: string }) => {
    const response = await authService.setupAdmin(payload);
    setAuthToken(response.token);
    setUser(response.user);
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
    authService.logout().catch(() => {});
  };

  const isAdmin = Boolean(user?.roles.includes('ADMIN'));

  return (
    <AuthContext.Provider value={{ user, isLoading, isAdmin, login, setupAdmin, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}
