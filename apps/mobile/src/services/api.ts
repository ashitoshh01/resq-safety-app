import { Platform } from 'react-native';
import Constants from 'expo-constants';

/**
 * API base URL resolution for different environments.
 *
 * - Expo Go on physical device: uses the debuggerHost IP from Expo constants
 *   to connect to the backend running on your dev machine.
 * - Android emulator: 10.0.2.2 is the host machine loopback.
 * - iOS simulator: localhost works directly.
 * - Production: set your production URL.
 */
const getBaseUrl = (): string => {
  if (__DEV__) {
    // In Expo Go, Constants.expoConfig?.hostUri gives us "IP:PORT"
    const debuggerHost = Constants.expoConfig?.hostUri?.split(':')[0];

    if (debuggerHost) {
      // Expo Go on physical device — use the same IP as the dev server
      return `http://${debuggerHost}:3001/v1`;
    }

    // Fallback for emulators
    return Platform.OS === 'android'
      ? 'http://10.0.2.2:3001/v1'
      : 'http://localhost:3001/v1';
  }

  // Production URL
  return 'https://api.resq.app/v1';
};

const BASE_URL = getBaseUrl();

interface RequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  path: string;
  body?: Record<string, unknown>;
  token?: string;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}

/**
 * API client for RESQ backend services.
 * Handles request/response formatting and auth token injection.
 */
export async function apiRequest<T>(options: RequestOptions): Promise<ApiResponse<T>> {
  const { method, path, body, token } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json();
    return data;
  } catch {
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message: 'Unable to connect to server. Please check your connection.',
      },
    };
  }
}

// --- Auth API ---
export const authApi = {
  requestOtp: (phoneNumber: string, countryCode: string) =>
    apiRequest<{ message: string; expiresIn: number }>({
      method: 'POST',
      path: '/auth/otp/request',
      body: { phoneNumber, countryCode },
    }),

  verifyOtp: (phoneNumber: string, countryCode: string, otp: string) =>
    apiRequest<{
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
      user: { id: string; phoneNumber: string; name: string | null; email: string | null };
      isNewUser: boolean;
    }>({
      method: 'POST',
      path: '/auth/otp/verify',
      body: { phoneNumber, countryCode, otp },
    }),

  refresh: (refreshToken: string) =>
    apiRequest<{ accessToken: string; refreshToken: string; expiresIn: number }>({
      method: 'POST',
      path: '/auth/refresh',
      body: { refreshToken },
    }),

  logout: (refreshToken: string) =>
    apiRequest<{ message: string }>({
      method: 'POST',
      path: '/auth/logout',
      body: { refreshToken },
    }),
};

// --- User API ---
export const userApi = {
  getProfile: (token: string) =>
    apiRequest<{ id: string; phoneNumber: string; name: string | null; email: string | null }>({
      method: 'GET',
      path: '/users/me',
      token,
    }),

  updateProfile: (token: string, data: { name?: string; email?: string }) =>
    apiRequest<{ id: string; phoneNumber: string; name: string | null; email: string | null }>({
      method: 'PATCH',
      path: '/users/me',
      body: data,
      token,
    }),
};
