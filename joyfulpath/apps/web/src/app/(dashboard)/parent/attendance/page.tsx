'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';

import { Card, CardContent, CardHeader, CardTitle, Button } from '@/components/ui';
import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { NoChildren } from '@/components/parent/ChildPicker';

export default function ParentAttendance() {
  const searchParams = useSearchParams();
  const childId = searchParams.get('child');
  const currentLocale = useLocale();
  const t = useTranslations('parentPages.attendance');
  const tc = useTranslations('parentPages.common');
  const dateFmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString(currentLocale === 'ar' ? 'ar-EG' : 'en-US');


  const [childProfile, setChildProfile] = useState<any>(null);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [noChildren, setNoChildren] = useState(false);

  useEffect(() => {
    async function loadAttendanceData() {
      if (!childId) {
        // No child chosen: use the first child linked to this account.
        const kids = await fetch('/api/parent/children').then((r) => (r.ok ? r.json() : { children: [] }));
        if (kids.children?.[0]) window.location.replace(`${window.location.pathname}?child=${kids.children[0].id}`);
        else {
          setNoChildren(true);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(`/api/parent/attendance?child=${childId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.profile) setChildProfile({ display_name: data.profile.displayName });
          
          if (data.attendance && data.attendance.length > 0) {
            setAttendance(data.attendance);
          }
        }
      } catch (e) {
        console.error('Failed to load attendance', e);
      }
      setLoading(false);
    }

    loadAttendanceData();
  }, [childId]);

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div className="flex items-center gap-4">
        <Link href="/parent/dashboard">
          <Button variant="ghost" size="sm" className="rounded-full" aria-label={tc('back')}>
            <span className="material-symbols-outlined">arrow_back</span>
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">
            {t('title')}
          </h1>
          <p className="text-on-surface-variant text-sm mt-1">
            {t('subtitle', { name: childProfile?.display_name || '' })}
          </p>
        </div>
      </div>

      {loading ? (
        <Card className="animate-pulse h-64 bg-surface-container" />
      ) : noChildren ? (
        <NoChildren />
      ) : (
        <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse text-sm">
                <thead>
                  <tr className="border-b border-outline-variant/60 text-outline text-xs uppercase font-black">
                    <th className="px-6 py-4 text-start">{t('date')}</th>
                    <th className="px-6 py-4 text-start">{t('status')}</th>
                    <th className="px-6 py-4 text-start">{t('remarks')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40">
                  {attendance.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-6 py-8 text-center text-on-surface-variant">{t('empty')}</td>
                    </tr>
                  )}
                  {attendance?.map((record) => (
                    <tr key={record.id} className="hover:bg-surface-container-low/40 transition duration-150">
                      <td className="px-6 py-4 font-bold text-on-surface">{dateFmt(record.date)}</td>
                      <td className="px-6 py-4">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-black capitalize ${
                            record.status === 'present'
                              ? 'bg-tertiary/10 text-tertiary border border-tertiary/20'
                              : record.status === 'absent'
                              ? 'bg-error/10 text-on-error-container border border-error/20'
                              : 'bg-secondary-container/20 text-on-secondary-container border border-secondary-container/40'
                          }`}
                        >
                          {['present', 'absent', 'late', 'excused'].includes(record.status) ? t(`statuses.${record.status}`) : record.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-on-surface-variant font-medium">{record.notes || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
