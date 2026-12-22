'use client';

import Link from 'next/link';
import { PageTransition } from '@/components/ui';
import { DataUploader } from '@/components/admin/dashboard/DataUploader';
import { useApiData } from '@/hooks/useApiData';

function Kpi({ label, value, icon, href }: { label: string; value: string | number; icon: string; href?: string }) {
  const body = (
    <div className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant shadow-card flex flex-col gap-2 h-full">
      <div className="flex justify-between items-center text-on-surface-variant">
        <span className="text-xs font-bold tracking-widest uppercase">{label}</span>
        <span className="material-symbols-outlined text-primary">{icon}</span>
      </div>
      <div className="text-2xl font-bold text-primary">{value}</div>
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default function AdminDashboard() {
  const { data: totals } = useApiData<any>('/analytics/dashboard');
  const { data: insights } = useApiData<any>('/analytics/insights');
  const { data: approvals } = useApiData<any>('/admin/approvals');
  const { data: recent } = useApiData<any>('/users?limit=6&sortBy=createdAt&sortDesc=true');

  const trend: { week: string; value: number }[] = insights?.attendanceTrend ?? [];
  const pending: number = approvals?.users?.length ?? 0;
  const newest: any[] = recent?.data ?? [];
  const n = (v: any) => (typeof v === 'number' ? v.toLocaleString('ar-EG') : '…');

  return (
    <PageTransition className="space-y-8 pb-20 md:pb-0">
      <div>
        <h1 className="text-3xl md:text-5xl font-extrabold text-primary font-display-lg-mobile md:font-display-lg">المركز الإداري</h1>
        <p className="text-on-surface-variant text-lg">مرحباً بك في لوحة تحكم نوصل و نوصل للسماء</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Kpi label="إجمالي المخدومين" value={n(totals?.totalStudents)} icon="group" href="/admin/students" />
        <Kpi label="نشطون آخر ٧ أيام" value={n(totals?.activeUsers)} icon="bolt" />
        <Kpi label="نسبة الحضور" value={typeof totals?.attendanceRate === 'number' ? `${totals.attendanceRate}%` : '…'} icon="event_available" href="/admin/attendance" />
        <Kpi label="بانتظار الموافقة" value={n(pending)} icon="how_to_reg" href="/admin/approvals" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-surface-container-lowest rounded-xl border border-outline-variant shadow-card p-6 flex flex-col">
          <h3 className="text-xl font-bold text-on-surface mb-6">الحضور الأسبوعي (آخر ٨ أسابيع)</h3>
          <div className="flex items-end gap-3 h-56">
            {trend.length === 0 && <p className="text-sm text-on-surface-variant">لا يوجد حضور مسجل بعد</p>}
            {trend.map((w) => (
              <div key={w.week} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-xs font-bold text-on-surface-variant">{w.value}%</span>
                <div className="w-full rounded-t-lg bg-primary/80" style={{ height: `${Math.max(2, w.value)}%` }} />
                <span className="text-xs text-outline">{w.week}</span>
              </div>
            ))}
          </div>
        </div>
        <DataUploader />
      </div>

      <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-card p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-on-surface">أحدث الحسابات</h3>
          <Link href="/admin/users" className="text-sm font-bold text-primary">عرض الكل</Link>
        </div>
        <div className="divide-y divide-outline-variant/50">
          {newest.length === 0 && <p className="text-sm text-on-surface-variant py-2">لا توجد حسابات بعد</p>}
          {newest.map((u) => (
            <div key={u.id} className="py-3 flex justify-between text-sm">
              <span className="font-bold">{u.displayName}</span>
              <span className="text-on-surface-variant">
                {u.role} · {u.accountStatus === 'pending' ? 'بانتظار الموافقة' : new Date(u.createdAt).toLocaleDateString('ar-EG')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </PageTransition>
  );
}
