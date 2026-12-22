import { create } from 'zustand';

/**
 * UI-only state. Everything the app shows about a person (XP, points, challenges, prayers,
 * reading plans, verses) comes from the API, never from this browser.
 */
interface AppState {
  isMobileSidebarOpen: boolean;
  /** Toggle, or pass true/false to open or close. */
  toggleMobileSidebar: (open?: boolean) => void;
}

export const useAppStore = create<AppState>()((set) => ({
  isMobileSidebarOpen: false,
  toggleMobileSidebar: (open) =>
    set((s) => ({ isMobileSidebarOpen: typeof open === 'boolean' ? open : !s.isMobileSidebarOpen })),
}));

// Old builds kept fake XP, prayers and challenges in this key. Remove it once.
if (typeof window !== 'undefined') {
  try {
    window.localStorage.removeItem('joyfulpath-app-storage');
  } catch {
    /* storage may be blocked */
  }
}
