import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import api, { TOKEN_KEY, setUnauthorizedHandler } from '../services/api';

export type Role = 'admin' | 'priest' | 'instructor' | 'parent' | 'student';

/** What the app keeps about the signed-in person (from /auth/login and /users/me). */
export interface User {
  id: string;
  role: Role;
  displayName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  username?: string;
  email?: string | null;
  avatarUrl?: string | null;
  forcePasswordChange?: boolean;
}

const USER_KEY = 'user_data';

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (user: User, token: string) => Promise<void>;
  setToken: (token: string) => Promise<void>;
  updateUser: (patch: Partial<User>) => Promise<void>;
  logout: () => Promise<void>;
  hydrate: () => Promise<void>;
}

export function displayNameOf(user: Partial<User> | null | undefined, fallback = ''): string {
  if (!user) return fallback;
  const full = [user.firstName, user.lastName].filter(Boolean).join(' ');
  return user.displayName || full || user.username || fallback;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  login: async (user, token) => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    set({ user, token });
  },
  setToken: async (token) => {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    set({ token });
  },
  updateUser: async (patch) => {
    const current = get().user;
    if (!current) return;
    const user = { ...current, ...patch };
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
    set({ user });
  },
  logout: async () => {
    // The API keeps no server-side session for bearer tokens, so signing out is local.
    set({ user: null, token: null });
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
  },
  hydrate: async () => {
    try {
      const token = await SecureStore.getItemAsync(TOKEN_KEY);
      const userData = await SecureStore.getItemAsync(USER_KEY);
      if (!token || !userData) {
        set({ isLoading: false });
        return;
      }
      set({ user: JSON.parse(userData), token });
      // Tokens last two hours. Swap the saved one for a fresh one, and pick up profile
      // changes; if the server refuses, the 401 handler signs the user out.
      try {
        const refreshed = await api.get('/auth/refresh');
        if (refreshed.data?.access_token) await get().setToken(refreshed.data.access_token);
        const me = await api.get('/users/me');
        await get().updateUser({
          displayName: me.data.displayName,
          firstName: me.data.firstName,
          lastName: me.data.lastName,
          username: me.data.username,
          email: me.data.email,
          avatarUrl: me.data.avatarUrl,
          forcePasswordChange: me.data.forcePasswordChange,
        });
      } catch {
        // Offline: keep the saved session; screens show their own errors.
      }
    } catch {
      // Unreadable secure storage: start signed out.
    } finally {
      set({ isLoading: false });
    }
  },
}));

setUnauthorizedHandler(() => {
  if (useAuthStore.getState().user) {
    void useAuthStore.getState().logout();
  }
});
