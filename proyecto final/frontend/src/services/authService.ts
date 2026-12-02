import { AuthResponseDTO, AuthUserDTO, RegisteredUserDTO } from '../types/user';
import { apiRequest } from './api';

export const authService = {
  getSetupStatus() {
    return apiRequest<{ requiresSetup: boolean }>('/auth/setup-status');
  },
  setupAdmin(payload: { email: string; fullName: string; password: string }) {
    return apiRequest<AuthResponseDTO>('/auth/setup-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(email: string, password: string) {
    return apiRequest<AuthResponseDTO>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },
  logout() {
    return apiRequest<void>('/auth/logout', {
      method: 'POST',
    });
  },
  getProfile() {
    return apiRequest<AuthUserDTO>('/auth/me');
  },
  getUsers() {
    return apiRequest<RegisteredUserDTO[]>('/auth/users');
  },
};
