'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, SearchBar } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';

export default function PriestStudentsPage() {
  const [search, setSearch] = useState('');
  const { data, loading, error } = useApiData<any>(`/students?take=500${search ? `&search=${encodeURIComponent(search)}` : ''}`);
  const students: any[] = data?.data ?? [];

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div>
        <h1 className="text-2xl font-extrabold text-on-surface">المخدومين</h1>
        <p className="text-sm text-on-surface-variant mt-1">{data ? `${data.total} مخدوم` : ''}</p>
      </div>
      <SearchBar placeholder="ابحث بالاسم أو اسم المستخدم" onSearch={setSearch} />
      {error && <p className="text-sm text-error font-bold">{error}</p>}
      <Card className="border border-outline-variant bg-surface-container-lowest">
        <CardContent className="p-0 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-on-surface-variant">
              <tr className="border-b border-outline-variant">
                <th className="text-start p-3">الاسم</th>
                <th className="text-start p-3">المستوى</th>
                <th className="text-start p-3">XP</th>
                <th className="text-start p-3">آخر نشاط</th>
              </tr>
            </thead>
            <tbody>
              {!loading && students.length === 0 && (
                <tr><td colSpan={4} className="p-4 text-on-surface-variant">لا يوجد مخدومين</td></tr>
              )}
              {students.map((s) => (
                <tr key={s.id} className="border-b border-outline-variant/40 hover:bg-surface-container-low">
                  <td className="p-3">
                    <Link href={`/admin/students/${s.id}`} className="font-bold text-primary hover:underline">{s.displayName}</Link>
                    <p className="text-xs text-on-surface-variant">@{s.username}</p>
                  </td>
                  <td className="p-3">{s.currentLevel?.levelNumber ?? 1}</td>
                  <td className="p-3 font-bold">{s.totalXp}</td>
                  <td className="p-3 text-on-surface-variant">{s.lastActiveAt ? new Date(s.lastActiveAt).toLocaleDateString('ar-EG') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
