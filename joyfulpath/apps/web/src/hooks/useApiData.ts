'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/lib/apiClient';

/** Load JSON from the API (path relative to /api) and reload on demand. */
export function useApiData<T = any>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(!!path);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      setData(await apiClient.get(path));
      setError(null);
    } catch (e: any) {
      setError(e?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, error, reload, setData };
}

export interface MeChallenge {
  id: string;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  type: 'daily' | 'weekly' | 'seasonal';
  target: number;
  current: number;
  xpReward: number;
  pointsReward: number;
  isCompleted: boolean;
  claimed: boolean;
}

export interface MeActivity {
  id: string;
  action: 'xp_earned' | 'task_completed' | 'badge_unlocked' | 'level_gained';
  detail: string;
  detailAr: string;
  createdAt: string;
}

export interface MeSummary {
  user: { id: string; displayName: string };
  xp: number;
  points: number;
  streak: number;
  longestStreak: number;
  level: {
    number: number;
    title: string;
    titleAr: string | null;
    minXp: number;
    maxXp: number;
    nextLevel: { number: number; title: string; titleAr: string | null; minXp: number } | null;
  };
  activities: MeActivity[];
  challenges: MeChallenge[];
  badges: { earned: number; total: number };
}

export interface MeJourney {
  readingPlans: {
    id: string;
    title: string;
    description: string | null;
    durationDays: number;
    streak: number;
    completedDays: number;
    chapters: { day: number; reference: string; read: boolean }[];
  }[];
  memorizedVerses: { id: string; reference: string; text: string; isMastered: boolean; progress: number }[];
}

export const useMeSummary = () => useApiData<MeSummary>('/me/summary');
export const useMeJourney = () => useApiData<MeJourney>('/me/journey');
export const useMeChallenges = () => useApiData<MeChallenge[]>('/me/challenges');
