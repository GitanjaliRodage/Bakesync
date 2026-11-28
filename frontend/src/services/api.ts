import axios from 'axios';
import type { ApiError } from '../types';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('bakesync_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError<ApiError>(error) && error.response?.status === 401) {
      setAuthToken(null);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('bakesync:unauthorized'));
      }
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiError>(error)) {
    const payload = error.response?.data;
    if (payload?.message) {
      return payload.message;
    }
    if (payload?.errors && Object.keys(payload.errors).length > 0) {
      return Object.values(payload.errors).join(', ');
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem('bakesync_token', token);
  } else {
    localStorage.removeItem('bakesync_token');
  }
}
