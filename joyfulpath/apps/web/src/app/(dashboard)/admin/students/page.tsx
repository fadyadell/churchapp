'use client';

import { useState, useCallback, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Button, Input } from '@/components/ui';
import { useNotificationStore } from '@/stores/notifications.store';
import { DataTable } from '@/components/ui/DataTable';
import Link from 'next/link';

interface Student {
  id: string;
  name: string;
  username: string;
  phone?: string;
  school?: string;
  totalXp: number;
  totalPoints: number;
  lastActive: string;
}

export default function AdminStudents() {
  const t = useTranslations('adminPages.students');
  const locale = useLocale();
  const dateLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const addToast = useNotificationStore(s => s.addToast);

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  // Advanced Search Filters
  const [filters, setFilters] = useState({
    name: '',
    phone: '',
    school: '',
    address: ''
  });

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({ ...filters, role: 'student', page: page.toString(), limit: limit.toString() }).toString();
      const res = await fetch(`/api/users?${queryParams}`);
      if (!res.ok) throw new Error('Failed to fetch');
      const json = await res.json();

      const items = Array.isArray(json) ? json : json.data;
      const totalCount = json.total || items.length;
      setTotalPages(Math.ceil(totalCount / limit) || 1);

      const mapped = items?.map((u: any) => ({
        id: u.id,
        name: u.displayName || `${u.firstName} ${u.lastName}`,
        username: u.username,
        phone: u.phone || '—',
        school: u.school || '—',
        totalXp: u.totalXp ?? 0,
        totalPoints: u.totalPoints ?? 0,
        lastActive: u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleDateString(dateLocale) : '—'
      }));
      setStudents(mapped);
    } catch (error) {
      addToast(t('loadFailed'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, page, addToast, t, dateLocale]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPage(1);
    setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const columns = [
    {
      key: 'name',
      header: t('name'),
      cell: (item: Student) => (
        <div className="flex flex-col">
          <Link href={`/admin/students/${item.id}`} className="font-bold text-primary hover:underline">
            {item.name}
          </Link>
          <span className="text-xs text-on-surface-variant">@{item.username}</span>
        </div>
      )
    },
    { key: 'phone', header: t('phone') },
    { key: 'school', header: t('school') },
    { key: 'totalXp', header: t('xp') },
    { key: 'totalPoints', header: t('points') },
    { key: 'lastActive', header: t('lastActive') },
  ];

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">{t('title')}</h1>
          <p className="text-on-surface-variant text-sm max-w-2xl">{t('description')}</p>
        </div>
        <div className="flex gap-3">
          <Link href="/admin/students/new">
            <Button variant="primary" className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">person_add</span>
              {t('addStudent')}
            </Button>
          </Link>
          <Link href="/admin/students/import">
            <Button variant="outline" className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px]">upload_file</span>
              {t('importExcel')}
            </Button>
          </Link>
        </div>
      </div>

      {/* Advanced Search Bar */}
      <div className="bg-surface-container-lowest p-4 rounded-xl shadow-card border border-outline-variant grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <label className="text-xs font-bold text-on-surface-variant mb-1 block">{t('name')}</label>
          <Input name="name" value={filters.name} onChange={handleFilterChange} placeholder={t('searchName')} />
        </div>
        <div>
          <label className="text-xs font-bold text-on-surface-variant mb-1 block">{t('phone')}</label>
          <Input name="phone" value={filters.phone} onChange={handleFilterChange} placeholder={t('searchPhone')} />
        </div>
        <div>
          <label className="text-xs font-bold text-on-surface-variant mb-1 block">{t('school')}</label>
          <Input name="school" value={filters.school} onChange={handleFilterChange} placeholder={t('searchSchool')} />
        </div>
        <div>
          <label className="text-xs font-bold text-on-surface-variant mb-1 block">{t('address')}</label>
          <Input name="address" value={filters.address} onChange={handleFilterChange} placeholder={t('searchAddress')} />
        </div>
      </div>

      {loading && students.length === 0 ? (
        <p className="text-sm text-on-surface-variant text-center py-8">{t('loading')}</p>
      ) : (
        <DataTable
          data={students}
          columns={columns}
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        />
      )}
    </div>
  );
}
