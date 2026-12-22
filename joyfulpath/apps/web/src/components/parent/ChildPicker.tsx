'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useLocale } from 'next-intl';
import { useApiData } from '@/hooks/useApiData';

export interface ParentChild {
  id: string;
  displayName: string;
  firstName: string;
  totalXp: number;
  totalPoints: number;
  currentStreak: number;
  badges: number;
  rewardsPending: number;
  level: { number: number; title: string; titleAr: string | null; minXp: number; maxXp: number };
}

/** The parent's children, and which one is selected (?child=, or the first child). */
export function useParentChildren() {
  const params = useSearchParams();
  const { data, loading, error } = useApiData<{ children: ParentChild[] }>('/parent/children');
  const children = data?.children ?? [];
  const requested = params.get('child');
  const selected = children.find((c) => c.id === requested) || children[0] || null;
  return { children, selected, loading, error };
}

/** Buttons to switch between children; hidden when there is only one. */
export function ChildPicker({ children, selectedId }: { children: ParentChild[]; selectedId?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  if (children.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {children.map((c) => (
        <button
          key={c.id}
          onClick={() => router.replace(`${pathname}?child=${c.id}`)}
          className={`px-4 py-2 rounded-full text-sm font-bold border transition-all ${
            c.id === selectedId
              ? 'bg-primary text-on-primary border-primary'
              : 'bg-surface-container-lowest border-outline-variant text-on-surface'
          }`}
        >
          {c.displayName}
        </button>
      ))}
    </div>
  );
}

/** Shown when the account has no children linked yet. */
export function NoChildren() {
  const isAr = useLocale() === 'ar';
  return (
    <p className="text-sm text-on-surface-variant">
      {isAr
        ? 'لا يوجد أبناء مرتبطون بحسابك بعد. اطلب من خادم الفصل ربط حسابك بأبنائك.'
        : "No children are linked to your account yet. Ask your child's servant to link them."}
    </p>
  );
}
