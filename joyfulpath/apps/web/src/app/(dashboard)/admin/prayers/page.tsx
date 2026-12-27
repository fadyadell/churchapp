'use client';

import { useState, useMemo, useCallback } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, CardTitle, Button, Input, SearchBar } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';
import { apiClient } from '@/lib/apiClient';
import { useNotificationStore } from '@/stores/notifications.store';

export default function InstructorPrayers() {
  const tNav = useTranslations('nav');
  const tCommon = useTranslations('common');
  const t = useTranslations('adminPages.prayers');
  const locale = useLocale();
  const dateLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const { data, reload } = useApiData<any[]>('/prayer-requests');
  const prayers = data ?? [];
  const addToast = useNotificationStore(s => s.addToast);

  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'private'>('all');
  const [responseTexts, setResponseTexts] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  // Filter logic
  const filteredPrayers = useMemo(() => {
    return prayers?.filter((p) => {
      if (activeTab === 'pending' && p.response) return false;
      if (activeTab === 'private' && !p.isPrivate) return false;

      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          (p.studentName || '').toLowerCase().includes(q) ||
          (p.content || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [prayers, activeTab, searchQuery]);

  const handleResponseSubmit = useCallback(async (id: string, e: React.FormEvent) => {
    e.preventDefault();
    const text = responseTexts[id];
    if (!text?.trim()) return;
    try {
      await apiClient.patch(`/prayer-requests/${id}`, { response: text.trim() });
      setResponseTexts((prev) => ({ ...prev, [id]: '' }));
      addToast(t('responseSent'), 'success');
      reload();
    } catch (err: any) {
      addToast(err?.message || tCommon('error'), 'error');
    }
  }, [responseTexts, addToast, reload, tCommon, t]);

  const handleTextChange = useCallback((id: string, text: string) => {
    setResponseTexts((prev) => ({ ...prev, [id]: text }));
  }, []);

  const handleMarkPrayed = useCallback(async (id: string) => {
    try {
      await apiClient.post(`/prayer-requests/${id}/amen`);
      addToast(t('markedPrayed'), 'success');
      reload();
    } catch (err: any) {
      addToast(err?.message || tCommon('error'), 'error');
    }
  }, [addToast, reload, tCommon, t]);

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">
          {tNav('prayers')}
        </h1>
        <p className="text-on-surface-variant text-sm max-w-2xl">
          {t('description')}
        </p>
      </div>

      {/* Search Bar & Tabs */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="flex gap-2 p-1 bg-surface-container-low rounded-2xl border border-outline-variant/50 w-fit">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
              activeTab === 'all'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            {t('tabAll')}
          </button>
          <button
            onClick={() => setActiveTab('pending')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
              activeTab === 'pending'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            {t('tabPending')}
          </button>
          <button
            onClick={() => setActiveTab('private')}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-all duration-200 ${
              activeTab === 'private'
                ? 'bg-primary text-on-primary shadow-sm'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            {t('tabPrivate')}
          </button>
        </div>

        <SearchBar
          onSearch={handleSearch}
          placeholder={t('searchPlaceholder')}
          resultCount={filteredPrayers.length}
          totalCount={prayers.length}
          className="w-full sm:w-80"
        />
      </div>

      {/* Prayer List */}
      <div className="grid grid-cols-1 gap-4">
        {filteredPrayers?.map((prayer) => (
          <Card key={prayer.id} className="border border-outline-variant bg-surface-container-lowest shadow-sm">
            <CardContent className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary">
                    {(prayer.studentName || '?')[0]}
                  </div>
                  <div>
                    <CardTitle className="text-base font-black text-on-surface">
                      {prayer.studentName}
                    </CardTitle>
                    <p className="text-xs text-outline">{new Date(prayer.createdAt).toLocaleString(dateLocale, { dateStyle: 'medium', timeStyle: 'short' })}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {prayer.isPrivate && (
                    <span className="text-[10px] font-black bg-purple-100 text-purple-700 px-2.5 py-1 rounded-full">
                      {t('private')}
                    </span>
                  )}
                  {prayer.prayedCount > 0 && (
                    <span className="text-[10px] font-black bg-green-100 text-green-700 px-2.5 py-1 rounded-full">
                      {t('prayedFor', { count: prayer.prayedCount })}
                    </span>
                  )}
                </div>
              </div>

              <p className="text-sm text-on-surface font-medium leading-relaxed bg-surface-container-low p-4 rounded-xl border border-outline-variant/40">
                {prayer.content}
              </p>

              {/* Response Section */}
              {prayer.response ? (
                <div className="space-y-1.5 ps-4 border-s-2 border-primary">
                  <p className="text-xs font-bold text-primary">{t('servantResponse')}</p>
                  <p className="text-xs text-on-surface-variant italic">{prayer.response}</p>
                </div>
              ) : (
                <form onSubmit={(e) => handleResponseSubmit(prayer.id, e)} className="space-y-3 pt-2">
                  <Input
                    placeholder={t('responsePlaceholder')}
                    value={responseTexts[prayer.id] || ''}
                    onChange={(e) => handleTextChange(prayer.id, e.target.value)}
                  />
                  <div className="flex gap-2 justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleMarkPrayed(prayer.id)}
                    >
                      {t('markPrayed')}
                    </Button>
                    <Button type="submit" variant="primary" size="sm">
                      {t('sendResponse')}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>
        ))}

        {filteredPrayers.length === 0 && (
          <div className="text-center py-16 bg-surface-container-lowest border border-outline-variant/60 rounded-2xl">
            <span className="material-symbols-outlined text-[48px] text-outline">volunteer_activism</span>
            <p className="text-on-surface-variant text-sm font-bold mt-2">{t('empty')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
