'use client';

import { useState, useEffect } from 'react';

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  first_name: string;
  last_name: string;
  display_name: string;
  avatar_url: string | null;
  role: 'admin' | 'instructor' | 'parent' | 'student' | 'priest';
  locale: string;
  total_xp: number;
  total_points: number;
  current_streak: number;
  longest_streak: number;
  active_title: string | null;
  active_avatar_frame: string | null;
  active_profile_theme: string | null;
  // camelCase copies, as the API returns them
  displayName: string;
  firstName: string;
  lastName: string;
}

// The login cookie is HttpOnly, so the browser can't read it. Ask the API who is signed in,
// once per page load, and share the answer between components.
let pending: Promise<any | null> | null = null;

export function fetchMe(force = false): Promise<any | null> {
  if (!pending || force) {
    pending = fetch('/api/users/me', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .catch(() => null);
  }
  return pending;
}

/** Call after a profile change so the next useUser() reads fresh data. */
export function refreshUser() {
  return fetchMe(true);
}

function toProfile(u: any): UserProfile {
  return {
    id: u.id,
    email: u.email ?? '',
    username: u.username,
    first_name: u.firstName ?? '',
    last_name: u.lastName ?? '',
    display_name: u.displayName ?? u.username,
    avatar_url: u.avatarUrl || null,
    role: u.role,
    locale: u.locale ?? 'ar',
    total_xp: u.totalXp ?? 0,
    total_points: u.totalPoints ?? 0,
    current_streak: u.currentStreak ?? 0,
    longest_streak: u.longestStreak ?? 0,
    active_title: null,
    active_avatar_frame: null,
    active_profile_theme: null,
    displayName: u.displayName ?? u.username,
    firstName: u.firstName ?? '',
    lastName: u.lastName ?? '',
  };
}

export function useUser() {
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchMe().then((me) => {
      if (!alive) return;
      if (me?.id) {
        setUser({ sub: me.id, role: me.role, username: me.username, email: me.email });
        setProfile(toProfile(me));
      }
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  return { user, profile, loading };
}
