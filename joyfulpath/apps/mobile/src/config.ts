import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Where the app finds the JoyfulPath API (the NestJS backend, which listens on port 3001
 * and serves everything under /api).
 *
 * Set it per build with EXPO_PUBLIC_API_URL (for example in eas.json or a .env file),
 * or with "extra.apiUrl" in app.json. The value can be the server root
 * (https://api.example.org) or already end in /api.
 *
 * In development, with nothing set, the app talks to the API on the computer running it:
 * 10.0.2.2 is that computer as seen from the Android emulator. On a real phone, set
 * EXPO_PUBLIC_API_URL to the computer's LAN address, e.g. http://192.168.1.20:3001.
 */
function normalise(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '');
  return /\/api$/.test(trimmed) ? trimmed : `${trimmed}/api`;
}

function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return normalise(fromEnv);
  const fromConfig = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl;
  if (fromConfig) return normalise(fromConfig);
  if (!__DEV__) {
    console.warn('EXPO_PUBLIC_API_URL is not set; this release build cannot reach the API.');
  }
  return Platform.OS === 'android' ? 'http://10.0.2.2:3001/api' : 'http://localhost:3001/api';
}

export const API_URL = resolveApiUrl();
