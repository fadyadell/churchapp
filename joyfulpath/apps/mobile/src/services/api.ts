import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_URL } from '../config';

export { API_URL };

export const TOKEN_KEY = 'auth_token';

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  try {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch (error) {
    console.error('Could not read the saved sign-in', error);
  }
  return config;
});

type UnauthorizedHandler = () => void;
let onUnauthorized: UnauthorizedHandler | null = null;

/** The auth store registers this so an expired or revoked session signs the user out. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url: string = error.config?.url ?? '';
    // A wrong password on the login form is a 401 too; that one is not a lost session.
    if (error.response?.status === 401 && !url.startsWith('/auth/login') && onUnauthorized) {
      onUnauthorized();
    }
    return Promise.reject(error);
  },
);

/** A readable message from an API error (Nest returns a string or a list of strings). */
export function errorMessage(error: any, fallback = 'Something went wrong. Please try again.'): string {
  const message = error?.response?.data?.message;
  if (Array.isArray(message)) return message.join('\n');
  if (typeof message === 'string' && message) return message;
  if (error?.code === 'ECONNABORTED' || error?.message === 'Network Error') {
    return `Cannot reach the server at ${API_URL}.`;
  }
  return fallback;
}

export default api;
