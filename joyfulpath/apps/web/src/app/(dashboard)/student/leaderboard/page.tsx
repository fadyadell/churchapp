'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, PageTransition } from '@/components/ui';
import { fetchMe } from '@/hooks/useUser';
import { apiClient } from '@/lib/apiClient';

interface Row {
  id: string;
  rank: number;
  name: string;
  xp: number;
  isMe: boolean;
}

function fullName(u: any) {
  return [u.firstName, u.lastName].filter(Boolean).join(' ') || u.displayName || u.username || '';
}

export default function StudentLeaderboardPage() {
  const t = useTranslations('studentPages.leaderboard');
  const [rows, setRows] = useState<Row[]>([]);
  const [scope, setScope] = useState<'class' | 'global'>('class');
  const [className, setClassName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const me = await fetchMe();
        const myId: string | undefined = me?.id;

        // The student's class: the first class they are a student member of.
        let classes: any[] = [];
        try {
          const data = await apiClient.get('/classes');
          classes = Array.isArray(data) ? data : data?.data || [];
        } catch {
          classes = [];
        }
        const myClass =
          classes.find((c) => (c.members || []).some((m: any) => m.userId === myId && m.role === 'student')) ||
          classes[0];

        let list: any[] = [];
        let usedScope: 'class' | 'global' = 'global';
        if (myClass?.id) {
          try {
            const entries = await apiClient.get(`/gamification/leaderboard/class/${myClass.id}`);
            // The class list includes the servants; rank only the children.
            const studentIds = new Set(
              (myClass.members || []).filter((m: any) => m.role === 'student').map((m: any) => m.userId),
            );
            list = (Array.isArray(entries) ? entries : []).filter(
              (u: any) => studentIds.size === 0 || studentIds.has(u.id),
            );
            usedScope = 'class';
          } catch {
            list = [];
          }
        }
        if (usedScope === 'global') {
          const entries = await apiClient.get('/gamification/leaderboard/global/xp');
          list = Array.isArray(entries) ? entries : [];
        }

        list.sort((a, b) => (b.totalXp ?? 0) - (a.totalXp ?? 0));
        if (!alive) return;
        setScope(usedScope);
        setClassName(usedScope === 'class' ? myClass?.name || '' : '');
        setRows(
          list.map((u, i) => ({
            id: u.id,
            rank: i + 1,
            name: fullName(u),
            xp: u.totalXp ?? 0,
            isMe: !!myId && u.id === myId,
          })),
        );
      } catch {
        if (alive) setError(true);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return (
    <PageTransition className="space-y-6 max-w-4xl mx-auto">
      <div className="text-center space-y-2 mb-8">
        <div className="w-24 h-24 bg-secondary/10 text-secondary rounded-full flex items-center justify-center mx-auto mb-4 glow-gold">
          <span className="material-symbols-outlined text-[48px]" style={{ fontVariationSettings: "'FILL' 1" }}>social_leaderboard</span>
        </div>
        <h1 className="text-3xl font-extrabold text-on-surface">
          {scope === 'class' ? t('classTitle') : t('globalTitle')}
        </h1>
        <p className="text-on-surface-variant">
          {scope === 'class' && className ? t('classSubtitle', { className }) : t('subtitle')}
        </p>
      </div>

      <Card className="border border-outline-variant bg-surface-container-lowest shadow-xl">
        <CardContent className="p-0">
          <div className="bg-surface-container py-4 px-6 border-b border-outline-variant flex justify-between font-bold text-sm text-on-surface-variant uppercase tracking-wider">
            <span className="w-16 text-center">{t('rank')}</span>
            <span className="flex-1">{t('student')}</span>
            <span className="w-32 text-end">{t('xp')}</span>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm font-bold text-on-surface-variant">{t('loading')}</div>
          ) : error ? (
            <div className="p-8 text-center text-sm font-bold text-error">{t('loadError')}</div>
          ) : rows.length === 0 ? (
            <div className="p-8 text-center text-sm font-bold text-on-surface-variant">{t('empty')}</div>
          ) : (
            <div className="divide-y divide-outline-variant/50">
              {rows.map((s) => (
                <div
                  key={s.id}
                  className={`flex justify-between items-center py-4 px-6 transition stagger-item ${s.isMe ? 'bg-primary/5' : 'hover:bg-surface-container/30'}`}
                >
                  <div className="w-16 flex justify-center">
                    {s.rank <= 3 ? (
                      <span
                        className={`material-symbols-outlined text-[32px] ${s.rank === 1 ? 'text-secondary glow-gold' : s.rank === 2 ? 'text-outline' : 'text-tertiary'}`}
                        style={{ fontVariationSettings: "'FILL' 1" }}
                        aria-label={String(s.rank)}
                      >
                        emoji_events
                      </span>
                    ) : (
                      <span className="font-black text-xl text-on-surface-variant">{s.rank}</span>
                    )}
                  </div>

                  <div className="flex-1 flex items-center gap-4 min-w-0">
                    <div className="w-10 h-10 shrink-0 rounded-full bg-primary text-on-primary flex items-center justify-center font-bold">
                      {s.name.charAt(0).toUpperCase()}
                    </div>
                    <span className={`font-bold text-lg truncate ${s.isMe ? 'text-primary' : 'text-on-surface'}`}>
                      {s.name}
                      {s.isMe && (
                        <span className="ms-2 text-xs font-black bg-primary/10 text-primary px-2 py-0.5 rounded-full align-middle">
                          {t('you')}
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="w-32 text-end">
                    <p className="font-black text-lg text-on-surface">
                      {t('xpValue', { xp: s.xp })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </PageTransition>
  );
}
