/**
 * Secure Storage wrapper — uses expo-secure-store for token storage.
 *
 * SECURITY: Tokens are stored using the device's secure enclave
 * (Keychain on iOS, EncryptedSharedPreferences on Android),
 * NOT in plain AsyncStorage.
 */

import * as SecureStore from 'expo-secure-store';

const KEYS = {
  accessToken: 'resq_access_token',
  refreshToken: 'resq_refresh_token',
} as const;

export const secureStorage = {
  setAccessToken: async (token: string): Promise<void> => {
    await SecureStore.setItemAsync(KEYS.accessToken, token);
  },

  getAccessToken: async (): Promise<string | null> => {
    return await SecureStore.getItemAsync(KEYS.accessToken);
  },

  removeAccessToken: async (): Promise<void> => {
    await SecureStore.deleteItemAsync(KEYS.accessToken);
  },

  setRefreshToken: async (token: string): Promise<void> => {
    await SecureStore.setItemAsync(KEYS.refreshToken, token);
  },

  getRefreshToken: async (): Promise<string | null> => {
    return await SecureStore.getItemAsync(KEYS.refreshToken);
  },

  removeRefreshToken: async (): Promise<void> => {
    await SecureStore.deleteItemAsync(KEYS.refreshToken);
  },

  clearTokens: async (): Promise<void> => {
    await SecureStore.deleteItemAsync(KEYS.accessToken);
    await SecureStore.deleteItemAsync(KEYS.refreshToken);
  },
};
