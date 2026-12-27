'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { QRDisplay } from '@/components/attendance/QRDisplay';
import { QRScanner } from '@/components/attendance/QRScanner';
import { Button } from '@/components/ui';

/** Show my code to a servant, or scan the class code that the servant shows. */
export default function StudentQRPage() {
  const t = useTranslations('studentPages.qr');
  const [mode, setMode] = useState<'show' | 'scan'>('show');
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] gap-6">
      <div className="flex gap-2">
        <Button variant={mode === 'show' ? 'primary' : 'outline'} size="sm" icon="qr_code_2" onClick={() => setMode('show')}>
          {t('myCode')}
        </Button>
        <Button variant={mode === 'scan' ? 'primary' : 'outline'} size="sm" icon="qr_code_scanner" onClick={() => setMode('scan')}>
          {t('scanClassCode')}
        </Button>
      </div>
      {mode === 'show' ? <QRDisplay /> : <QRScanner onScanSuccess={() => setMode('show')} />}
    </div>
  );
}
