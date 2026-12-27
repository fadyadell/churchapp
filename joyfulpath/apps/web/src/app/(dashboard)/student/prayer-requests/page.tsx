'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, Button, PageTransition, HeroBanner, StaggerContainer, StaggerItem, Input } from '@/components/ui';
import { useNotificationStore } from '@/stores/notifications.store';
import { useLocale, useTranslations } from 'next-intl';

export default function StudentPrayerRequestsPage() {
  const [requestText, setRequestText] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [requests, setRequests] = useState<any[]>([]);
  const addToast = useNotificationStore(s => s.addToast);
  const t = useTranslations('studentPages.prayerRequests');
  const locale = useLocale();

  const fetchRequests = useCallback(async () => {
    try {
      const res = await fetch('/api/prayer-requests');
      if (res.ok) {
        const data = await res.json();
        // The list also has other children's public requests; this page shows only mine.
        setRequests((Array.isArray(data) ? data : []).filter((r: any) => r.isMine !== false));
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestText.trim()) return;

    try {
      const res = await fetch('/api/prayer-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body: requestText, isPrivate, type: 'prayer' })
      });
      if (res.ok) {
        addToast(t('submitSuccess'), 'success');
        setRequestText('');
        setIsPrivate(false);
        fetchRequests();
      } else {
        addToast(t('submitFailed'), 'error');
      }
    } catch (e) {
      console.error(e);
      addToast(t('submitFailed'), 'error');
    }
  };

  return (
    <PageTransition className="space-y-6">
      <HeroBanner
        title={t('title')}
        subtitle={t('subtitle')}
        icon={
          <span className="material-symbols-outlined text-secondary text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>
            volunteer_activism
          </span>
        }
      />

      <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <StaggerItem>
          <Card className="border border-outline-variant bg-surface-container-lowest h-full">
            <CardContent className="p-6">
              <h2 className="text-xl font-bold text-on-surface mb-4">{t('submitTitle')}</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <textarea 
                  required
                  rows={5} 
                  value={requestText}
                  onChange={e => setRequestText(e.target.value)}
                  className="w-full p-4 border border-outline-variant rounded-xl bg-surface-container-lowest focus:border-primary text-on-surface" 
                  placeholder={t('placeholder')}
                />
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="private" 
                    checked={isPrivate}
                    onChange={e => setIsPrivate(e.target.checked)}
                    className="w-4 h-4 text-primary accent-primary" 
                  />
                  <label htmlFor="private" className="text-sm text-on-surface-variant">{t('privateLabel')}</label>
                </div>
                <Button fullWidth variant="primary" type="submit">{t('submit')}</Button>
              </form>
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-on-surface">{t('myRequests')}</h2>
            {requests.length === 0 && (
              <p className="text-sm text-on-surface-variant">{t('empty')}</p>
            )}
            {requests?.map(req => (
              <Card key={req.id} className="border border-outline-variant bg-surface-container-lowest">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs text-on-surface-variant font-bold">
                      {new Date(req.createdAt).toLocaleDateString(locale)}
                    </span>
                    <div className="flex gap-2">
                      {req.isPrivate && <span className="text-[10px] font-bold bg-error/10 text-error px-2 py-0.5 rounded uppercase">{t('private')}</span>}
                      {req.isAddressed && (
                        <span className="text-xs font-bold text-success flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span> {t('answered')}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-on-surface italic">&ldquo;{req.body ?? req.content}&rdquo;</p>
                  
                  {req.responses && req.responses.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-outline-variant/50">
                      <p className="text-xs font-bold text-primary mb-1">{t('servantResponse')}</p>
                      <p className="text-sm text-on-surface-variant bg-surface-container p-2 rounded">
                        &ldquo;{req.responses[0].message}&rdquo;
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </StaggerItem>
      </StaggerContainer>
    </PageTransition>
  );
}
