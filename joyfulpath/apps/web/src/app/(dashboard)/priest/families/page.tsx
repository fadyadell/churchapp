'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, SearchBar } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';

function Parent({ label, p }: { label: string; p: any }) {
  if (!p) return null;
  return (
    <p className="text-xs">
      <span className="text-on-surface-variant">{label}: </span>
      <span className="font-bold">{p.displayName}</span>
      {p.phone && (
        <a href={`tel:${p.phone}`} className="ms-2 text-primary font-bold" dir="ltr">{p.phone}</a>
      )}
    </p>
  );
}

export default function PriestFamiliesPage() {
  const t = useTranslations('priestPages.families');
  const [search, setSearch] = useState('');
  const { data, loading, error } = useApiData<any[]>(`/families${search ? `?search=${encodeURIComponent(search)}` : ''}`);
  const families = data ?? [];

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <h1 className="text-2xl font-extrabold text-on-surface">{t('title')}</h1>
      <SearchBar placeholder={t('searchPlaceholder')} onSearch={setSearch} />
      {error && <p className="text-sm text-error font-bold">{error}</p>}
      {!loading && families.length === 0 && <p className="text-sm text-on-surface-variant">{t('empty')}</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {families.map((f) => (
          <Card key={f.id} className="border border-outline-variant bg-surface-container-lowest">
            <CardContent className="p-5 space-y-3">
              <h3 className="font-extrabold text-on-surface">{f.name}</h3>
              <div className="space-y-1">
                <Parent label={t('father')} p={f.father} />
                <Parent label={t('mother')} p={f.mother} />
              </div>
              <div className="border-t border-outline-variant/40 pt-3 space-y-2">
                {f.children.length === 0 && <p className="text-xs text-on-surface-variant">{t('noChildren')}</p>}
                {f.children.map((c: any) => (
                  <div key={c.id} className="flex justify-between text-sm gap-2">
                    <span className="font-bold">{c.displayName}</span>
                    <span className="text-xs text-on-surface-variant">
                      {c.classes.map((k: any) => k.name).join(t('listSeparator')) || '—'} · {c.attendanceRate === null ? t('noAttendance') : t('attendance', { rate: c.attendanceRate })}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
