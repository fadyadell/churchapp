'use client';

import { useState, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, Button, PageTransition, HeroBanner, StaggerContainer, StaggerItem } from '@/components/ui';
import { useUser } from '@/hooks/useUser';
import { useNotificationStore } from '@/stores/notifications.store';
import { EventCard } from '@/components/domain/events/EventCard';

export default function StudentEventsPage() {
  const { profile, loading: userLoading } = useUser();
  const t = useTranslations('studentPages.events');
  const locale = useLocale();
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(true);
  const [nowTs, setNowTs] = useState(0);
  const addToast = useNotificationStore(state => state.addToast);
  const [events, setEvents] = useState<any[]>([]);
  const [registeredEvents, setRegisteredEvents] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadEvents() {
      try {
        const [eventsRes, rsvpRes] = await Promise.all([
          fetch('/api/events'),
          profile?.id ? fetch(`/api/events/rsvp?userId=${profile.id}`) : Promise.resolve(null)
        ]);

        if (eventsRes.ok) {
          const data = await eventsRes.json();
          setEvents(Array.isArray(data) ? data : data.data || []);
        }

        if (rsvpRes && rsvpRes.ok) {
          const rsvpData = await rsvpRes.json();
          setRegisteredEvents(rsvpData.registeredEvents || []);
        }
      } catch (err) {
        console.error('Failed to load events:', err);
      } finally {
        setLoading(false);
      }
    }

    if (profile !== undefined) {
      loadEvents();
    }
  }, [profile]);

  // Announcements for the whole church plus the student's own class.
  useEffect(() => {
    if (!profile?.id) {
      if (!userLoading) setAnnouncementsLoading(false);
      return;
    }
    let alive = true;
    (async () => {
      try {
        let classId = '';
        const classesRes = await fetch('/api/classes');
        if (classesRes.ok) {
          const data = await classesRes.json();
          const classes: any[] = Array.isArray(data) ? data : data?.data || [];
          const mine = classes.find((c) => (c.members || []).some((m: any) => m.userId === profile.id)) || classes[0];
          classId = mine?.id || '';
        }
        const res = await fetch(classId ? `/api/announcements?classId=${encodeURIComponent(classId)}` : '/api/announcements');
        if (res.ok && alive) {
          const data = await res.json();
          const now = Date.now();
          const list: any[] = (Array.isArray(data) ? data : data?.data || []).filter(
            (a: any) => !a.deletedAt && (!a.expiresAt || new Date(a.expiresAt).getTime() > now),
          );
          list.sort((a, b) => Number(!!b.isPinned) - Number(!!a.isPinned));
          setNowTs(now);
          setAnnouncements(list);
        }
      } catch (err) {
        console.error('Failed to load announcements:', err);
      } finally {
        if (alive) setAnnouncementsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [profile, userLoading]);

  const timeAgo = (iso: string) => {
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
    const diffSec = Math.round((new Date(iso).getTime() - nowTs) / 1000);
    const abs = Math.abs(diffSec);
    if (abs < 60) return rtf.format(diffSec, 'second');
    if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
    if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
    if (abs < 86400 * 30) return rtf.format(Math.round(diffSec / 86400), 'day');
    return new Date(iso).toLocaleDateString(locale);
  };

  const handleRSVP = async (eventId: string, isRegistered: boolean) => {
    if (!profile?.id) return;

    try {
      const action = isRegistered ? 'cancel' : 'rsvp';
      const res = await fetch('/api/events/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, userId: profile.id, action })
      });

      const data = await res.json();
      if (res.ok && data.success) {
        addToast(isRegistered ? t('rsvpCancelled') : t('rsvpDone'), 'success');
        if (isRegistered) {
          setRegisteredEvents(prev => prev?.filter(id => id !== eventId));
        } else {
          setRegisteredEvents(prev => [...prev, eventId]);
        }
      } else {
        addToast(data.message || data.error || t('rsvpFailed'), 'error');
      }
    } catch (err) {
      addToast(t('rsvpFailed'), 'error');
    }
  };

  const typeColors: Record<string, string> = {
    social: 'bg-secondary/10 text-secondary',
    study: 'bg-primary/10 text-primary',
    service: 'bg-success/10 text-success',
  };

  return (
    <PageTransition className="space-y-6">
      <HeroBanner
        title={t('title')}
        subtitle={t('subtitle')}
        icon={
          <span className="material-symbols-outlined text-secondary text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            event
          </span>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <h2 className="text-xl font-bold text-on-surface">{t('upcoming')}</h2>
          
          {loading ? (
             <div className="animate-pulse space-y-4">
               <div className="h-24 bg-surface-container rounded-xl" />
               <div className="h-24 bg-surface-container rounded-xl" />
             </div>
          ) : events.length === 0 ? (
            <div className="text-center py-8 text-on-surface-variant font-medium">
              {t('noEvents')}
            </div>
          ) : (
            <StaggerContainer className="space-y-4">
              {events?.map(ev => {
                const isRegistered = registeredEvents.includes(ev.id);
                return (
                  <StaggerItem key={ev.id}>
                    <EventCard 
                      event={ev} 
                      isRegistered={isRegistered} 
                      onAction={() => handleRSVP(ev.id, isRegistered)}
                      actionLabel={isRegistered ? t('cancelRsvp') : t('rsvpNow')}
                      actionVariant={isRegistered ? 'outline' : 'primary'}
                    />
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold text-on-surface">{t('latestAnnouncements')}</h2>
          <Card className="border border-outline-variant bg-surface-container-lowest shadow-card">
            <CardContent className="p-4 space-y-4">
              {announcementsLoading ? (
                <div className="animate-pulse space-y-3">
                  <div className="h-12 bg-surface-container rounded-xl" />
                  <div className="h-12 bg-surface-container rounded-xl" />
                </div>
              ) : announcements.length === 0 ? (
                <p className="text-sm text-center py-4 text-on-surface-variant font-medium">{t('noAnnouncements')}</p>
              ) : (
                announcements.slice(0, 5).map((a, idx) => {
                  const author = [a.author?.firstName, a.author?.lastName].filter(Boolean).join(' ');
                  const when = a.publishedAt || a.createdAt;
                  return (
                    <div key={a.id} className={idx < Math.min(announcements.length, 5) - 1 ? 'border-b border-outline-variant/50 pb-4' : ''}>
                      <div className="flex items-center gap-2 mb-2">
                        <div className={`w-8 h-8 shrink-0 rounded-full flex items-center justify-center ${a.priority === 'high' || a.priority === 'urgent' ? 'bg-error/15 text-error' : idx % 2 ? 'bg-secondary/20 text-secondary' : 'bg-primary/20 text-primary'}`}>
                          <span className="material-symbols-outlined text-[16px]">{a.isPinned ? 'push_pin' : 'campaign'}</span>
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-on-surface">{a.title}</h4>
                          <p suppressHydrationWarning className="text-[10px] text-on-surface-variant">
                            {author ? t('byAuthor', { author, time: when ? timeAgo(when) : '' }) : when ? timeAgo(when) : ''}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm text-on-surface-variant whitespace-pre-line">{a.content}</p>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </PageTransition>
  );
}
