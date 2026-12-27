'use client';

import { useCallback, useState } from 'react';
import { useTranslations } from 'next-intl';
import { QRScanner, type ScanResult } from '@/components/ui';
import { useApiData } from '@/hooks/useApiData';

/** Quick check-in: pick a class, then scan each student's personal QR code. */
export default function AdminQRPage() {
  const tQr = useTranslations('qr');
  const t = useTranslations('adminPages.qr');
  const { data } = useApiData<any>('/classes');
  const classes: any[] = Array.isArray(data) ? data : data?.data || [];
  const [classId, setClassId] = useState('');
  const [log, setLog] = useState<{ text: string; ok: boolean }[]>([]);

  const onResult = useCallback((result: ScanResult) => {
    setLog((prev) => [
      result.success
        ? { text: `${result.studentName} ✓`, ok: true }
        : { text: result.error, ok: !!result.alreadyCheckedIn },
      ...prev.slice(0, 19),
    ]);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-black text-on-surface">{tQr('scanAttendance')}</h2>
        <p className="text-on-surface-variant font-medium mt-1">{tQr('scanDescription')}</p>
      </div>
      <select
        value={classId}
        onChange={(e) => setClassId(e.target.value)}
        className="w-full max-w-sm h-11 px-3 rounded-xl border border-outline-variant bg-surface-container text-sm font-bold"
      >
        <option value="">{classes.length ? t('chooseClass') : t('loadingClasses')}</option>
        {classes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <QRScanner classId={classId || undefined} onResult={onResult} />
      <ul className="w-full max-w-sm space-y-1">
        {log.map((l, i) => (
          <li key={i} className={`text-xs font-bold ${l.ok ? 'text-success' : 'text-error'}`}>
            {l.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
