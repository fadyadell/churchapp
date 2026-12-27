'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, SearchBar } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';

export default function PriestStudentsPage() {
  const t = useTranslations('priestPages.students');
  const locale = useLocale();
  const dateLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const [search, setSearch] = useState('');
  const { data, loading, error } = useApiData<any>(`/students?take=500${search ? `&search=${encodeURIComponent(search)}` : ''}`);
  const students: any[] = data?.data ?? [];

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div>
        <h1 className="text-2xl font-extrabold text-on-surface">{t('title')}</h1>
        <p className="text-sm text-on-surface-variant mt-1">{data ? t('count', { count: data.total }) : ''}</p>
      </div>
      <SearchBar placeholder={t('searchPlaceholder')} onSearch={setSearch} />
      {error && <p className="text-sm text-error font-bold">{error}</p>}
      <Card className="border border-outline-variant bg-surface-container-lowest">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-on-surface-variant">
              <tr className="border-b border-outline-variant">
                <th className="text-start p-3">{t('colName')}</th>
                <th className="text-start p-3">{t('colLevel')}</th>
                <th className="text-start p-3">{t('colXp')}</th>
                <th className="text-start p-3">{t('colLastActive')}</th>
              </tr>
            </thead>
            <tbody>
              {!loading && students.length === 0 && (
                <tr><td colSpan={4} className="p-4 text-on-surface-variant">{t('empty')}</td></tr>
              )}
              {students.map((s) => (
                <tr key={s.id} className="border-b border-outline-variant/40 hover:bg-surface-container-low">
                  <td className="p-3">
                    <Link href={`/admin/students/${s.id}`} className="font-bold text-primary hover:underline">{s.displayName}</Link>
                    <p className="text-xs text-on-surface-variant">@{s.username}</p>
                  </td>
                  <td className="p-3">{s.currentLevel?.levelNumber ?? 1}</td>
                  <td className="p-3 font-bold">{s.totalXp}</td>
                  <td className="p-3 text-on-surface-variant">{s.lastActiveAt ? new Date(s.lastActiveAt).toLocaleDateString(dateLocale) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
