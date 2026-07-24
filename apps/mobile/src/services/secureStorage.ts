/**
 * Secure Storage wrapper — uses react-native-keychain for token storage.
 *
 * SECURITY: Tokens are stored in the device Keychain (iOS) / Keystore (Android),
 * NOT in AsyncStorage which is unencrypted.
 *
 * This abstraction allows easy testing and potential platform-specific overrides.
 */

// In a real RN project, this would import from react-native-keychain.
// For typecheck purposes, we provide the interface with a mock fallback.

interface SecureStorageAdapter {
  setItem(key: string, value: string): Promise<void>;
  getItem(key: string): Promise<string | null>;
  removeItem(key: string): Promise<void>;
  clearAll(): Promise<void>;
}

// Development fallback — in-memory storage for when keychain isn't available
const memoryStore: Record<string, string> = {};

const createKeychainAdapter = (): SecureStorageAdapter => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Keychain = require('react-native-keychain');

    return {
      async setItem(key: string, value: string): Promise<void> {
        await Keychain.setGenericPassword(key, value, { service: `resq_${key}` });
      },
      async getItem(key: string): Promise<string | null> {
        const result = await Keychain.getGenericPassword({ service: `resq_${key}` });
        if (result) {
          return result.password;
        }
        return null;
      },
      async removeItem(key: string): Promise<void> {
        await Keychain.resetGenericPassword({ service: `resq_${key}` });
      },
      async clearAll(): Promise<void> {
        await Promise.all([
          Keychain.resetGenericPassword({ service: 'resq_access_token' }),
          Keychain.resetGenericPassword({ service: 'resq_refresh_token' }),
        ]);
      },
    };
  } catch {
    // Fallback for development/testing without native modules
    return {
      async setItem(key: string, value: string): Promise<void> {
        memoryStore[key] = value;
      },
      async getItem(key: string): Promise<string | null> {
        return memoryStore[key] || null;
      },
      async removeItem(key: string): Promise<void> {
        delete memoryStore[key];
      },
      async clearAll(): Promise<void> {
        Object.keys(memoryStore).forEach((key) => delete memoryStore[key]);
      },
    };
  }
};

const adapter = createKeychainAdapter();

export const secureStorage = {
  setAccessToken: (token: string) => adapter.setItem('access_token', token),
  getAccessToken: () => adapter.getItem('access_token'),
  removeAccessToken: () => adapter.removeItem('access_token'),

  setRefreshToken: (token: string) => adapter.setItem('refresh_token', token),
  getRefreshToken: () => adapter.getItem('refresh_token'),
  removeRefreshToken: () => adapter.removeItem('refresh_token'),

  clearTokens: () => adapter.clearAll(),
};
