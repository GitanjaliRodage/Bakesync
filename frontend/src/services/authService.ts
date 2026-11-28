import { api } from './api';
import type { AuthResponse, LoginRequest, RegisterRequest, UpdateProfileRequest, UserResponse } from '../types';

export const authService = {
  async register(data: RegisterRequest): Promise<AuthResponse> {
    const { data: result } = await api.post<AuthResponse>('/auth/register', data);
    return result;
  },

  async login(emailOrRequest: string | LoginRequest, password?: string): Promise<AuthResponse> {
    const payload: LoginRequest = typeof emailOrRequest === 'string'
      ? { email: emailOrRequest, password: password ?? '' }
      : emailOrRequest;
    const { data } = await api.post<AuthResponse>('/auth/login', payload);
    return data;
  },

  async me(): Promise<UserResponse> {
    const { data } = await api.get<UserResponse>('/auth/me');
    return data;
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },

  async updateMe(updates: UpdateProfileRequest): Promise<UserResponse> {
    const { data } = await api.put<UserResponse>('/users/me', updates);
    return data;
  },

  async listUsers(): Promise<UserResponse[]> {
    const { data } = await api.get<UserResponse[]>('/admin/users');
    return data;
  },

  async setActive(id: number, active: boolean): Promise<UserResponse> {
    const { data } = await api.patch<UserResponse>(`/admin/users/${id}/active`, null, {
      params: { active },
    });
    return data;
  },
};

export default authService;
