import { create } from 'zustand';
import { authApi, userApi } from '../services/api';
import { secureStorage } from '../services/secureStorage';

interface UserState {
  id: string | null;
  phoneNumber: string | null;
  name: string | null;
  email: string | null;
}

interface AuthState {
  // State
  isAuthenticated: boolean;
  isLoading: boolean;
  user: UserState;
  accessToken: string | null;
  error: string | null;

  // Actions
  checkSession: () => Promise<void>;
  requestOtp: (phoneNumber: string, countryCode: string) => Promise<boolean>;
  verifyOtp: (phoneNumber: string, countryCode: string, otp: string) => Promise<boolean>;
  updateProfile: (data: { name?: string; email?: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  isAuthenticated: false,
  isLoading: true,
  user: { id: null, phoneNumber: null, name: null, email: null },
  accessToken: null,
  error: null,

  /**
   * Check for existing valid session on app start.
   * Attempts to refresh tokens if access token exists.
   */
  checkSession: async () => {
    set({ isLoading: true, error: null });
    try {
      const refreshToken = await secureStorage.getRefreshToken();

      if (!refreshToken) {
        set({ isAuthenticated: false, isLoading: false });
        return;
      }

      // Try to refresh the access token
      const result = await authApi.refresh(refreshToken);

      if (result.success && result.data) {
        await secureStorage.setAccessToken(result.data.accessToken);
        await secureStorage.setRefreshToken(result.data.refreshToken);

        // Fetch user profile
        const profileResult = await userApi.getProfile(result.data.accessToken);
        if (profileResult.success && profileResult.data) {
          set({
            isAuthenticated: true,
            isLoading: false,
            accessToken: result.data.accessToken,
            user: {
              id: profileResult.data.id,
              phoneNumber: profileResult.data.phoneNumber,
              name: profileResult.data.name,
              email: profileResult.data.email,
            },
          });
          return;
        }
      }

      // Refresh failed — clear tokens and require login
      await secureStorage.clearTokens();
      set({ isAuthenticated: false, isLoading: false });
    } catch {
      await secureStorage.clearTokens();
      set({ isAuthenticated: false, isLoading: false });
    }
  },

  /**
   * Request OTP for phone number.
   */
  requestOtp: async (phoneNumber, countryCode) => {
    set({ error: null });
    const result = await authApi.requestOtp(phoneNumber, countryCode);

    if (!result.success) {
      set({ error: result.error?.message || 'Failed to send OTP' });
      return false;
    }

    return true;
  },

  /**
   * Verify OTP and complete login.
   */
  verifyOtp: async (phoneNumber, countryCode, otp) => {
    set({ error: null, isLoading: true });

    const result = await authApi.verifyOtp(phoneNumber, countryCode, otp);

    if (!result.success || !result.data) {
      set({
        error: result.error?.message || 'OTP verification failed',
        isLoading: false,
      });
      return false;
    }

    // Store tokens securely
    await secureStorage.setAccessToken(result.data.accessToken);
    await secureStorage.setRefreshToken(result.data.refreshToken);

    set({
      isAuthenticated: true,
      isLoading: false,
      accessToken: result.data.accessToken,
      user: {
        id: result.data.user.id,
        phoneNumber: result.data.user.phoneNumber,
        name: result.data.user.name,
        email: result.data.user.email,
      },
    });

    return true;
  },

  /**
   * Update user profile.
   */
  updateProfile: async (data) => {
    const { accessToken } = get();
    if (!accessToken) return false;

    set({ error: null });
    const result = await userApi.updateProfile(accessToken, data);

    if (!result.success || !result.data) {
      set({ error: result.error?.message || 'Failed to update profile' });
      return false;
    }

    set({
      user: {
        id: result.data.id,
        phoneNumber: result.data.phoneNumber,
        name: result.data.name,
        email: result.data.email,
      },
    });

    return true;
  },

  /**
   * Logout — clears session both locally and server-side.
   */
  logout: async () => {
    const refreshToken = await secureStorage.getRefreshToken();

    if (refreshToken) {
      // Invalidate server-side session
      await authApi.logout(refreshToken);
    }

    // Clear local secure storage
    await secureStorage.clearTokens();

    set({
      isAuthenticated: false,
      isLoading: false,
      accessToken: null,
      user: { id: null, phoneNumber: null, name: null, email: null },
      error: null,
    });
  },

  clearError: () => set({ error: null }),
}));
