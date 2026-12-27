'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle, Button } from '@/components/ui';

/** Bulk-create accounts from a .csv or .xlsx file (columns as in the users template). */
export function DataUploader() {
  const t = useTranslations('adminPages.widgets.uploader');
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<{ imported: number; failed: number; errors: any[]; credentials: any[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    setResult(null);
    setError(null);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/users/import', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || t('uploadFailed'));
      setResult(data);
      setFile(null);
    } catch (e: any) {
      setError(e?.message || t('uploadFailed'));
    } finally {
      setIsUploading(false);
    }
  };

  const downloadLogins = () => {
    if (!result?.credentials.length) return;
    const csv = 'username,temporaryPassword\n' + result.credentials.map((c) => `${c.username},${c.temporaryPassword}`).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'new-logins.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="border-secondary/20 shadow-sm bg-surface-container-lowest">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-bold flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-[18px]">upload_file</span>
          {t('title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-3">
          <div className="border-2 border-dashed border-outline-variant/60 rounded-lg p-4 text-center cursor-pointer hover:bg-surface-container transition-colors relative">
            <input
              type="file"
              accept=".csv,.xlsx"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
            {file ? (
              <p className="text-sm font-medium text-on-surface truncate">{file.name}</p>
            ) : (
              <div>
                <span className="material-symbols-outlined text-[24px] text-outline mb-1">cloud_upload</span>
                <p className="text-xs text-on-surface-variant">{t('dropHint')}</p>
              </div>
            )}
          </div>
          <Button variant="primary" size="sm" fullWidth disabled={!file || isUploading} onClick={handleUpload}>
            {isUploading ? t('uploading') : t('upload')}
          </Button>
          {error && <p className="text-xs text-error font-bold text-center">{error}</p>}
          {result && (
            <div className="text-xs space-y-1">
              <p className="text-green-600 font-bold">{t('result', { imported: result.imported, failed: result.failed })}</p>
              {result.errors.slice(0, 5).map((e, i) => (
                <p key={i} className="text-error">{t('rowError', { row: e.row, message: e.message })}</p>
              ))}
              {result.credentials.length > 0 && (
                <Button variant="outline" size="sm" onClick={downloadLogins}>
                  {t('downloadLogins')}
                </Button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
