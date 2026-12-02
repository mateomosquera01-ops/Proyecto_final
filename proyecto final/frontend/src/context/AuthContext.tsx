import React, { createContext, useContext, useEffect, useState } from 'react';
import { setAuthToken } from '../services/api';
import { authService } from '../services/authService';
import { AuthUserDTO } from '../types/user';

interface AuthContextValue {
  user: AuthUserDTO | null;
  isLoading: boolean;
  isAdmin: boolean;
  isClient: boolean;
  login: (email: string, password: string) => Promise<AuthUserDTO>;
  register: (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
  }) => Promise<AuthUserDTO>;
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
    return response.user;
  };

  const register = async (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
  }) => {
    const response = await authService.register(payload);
    setAuthToken(response.token);
    setUser(response.user);
    return response.user;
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
  const isClient = Boolean(user && !isAdmin);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, isAdmin, isClient, login, register, setupAdmin, logout }}
    >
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
