'use client';

import { useState, useRef } from 'react';
import { useParams } from 'next/navigation';
import { Button } from '@/components/ui';
import { useNotificationStore } from '@/stores/notifications.store';
import * as xlsx from 'xlsx';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

export default function ImportStudentsPage() {
  const params = useParams();
  const classId = params.classId as string;
  const t = useTranslations('instructorPages.importStudents');

  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<any>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [results, setResults] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addToast = useNotificationStore(s => s.addToast);

  const handleDownloadTemplate = () => {
    // Header row only. These column names are what the server's import reads
    // (apps/api students.service parseExcelFile), so they stay the same in every language.
    // Leave Password empty: each child then gets a temporary password.
    const ws = xlsx.utils.aoa_to_sheet([[
      'Student Name',
      'Username',
      'Password',
      'Year',
      'Date of Birth',
      'Phone',
      'Address',
      'Mother Name',
      'Mother Phone',
      'Father Name',
      'Father Phone',
      'Siblings',
    ]]);

    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, t('templateSheet'));
    xlsx.writeFile(wb, 'student_import_template.xlsx');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;
    
    if (!selectedFile.name.endsWith('.xlsx')) {
      addToast(t('invalidFile'), 'error');
      return;
    }
    setFile(selectedFile);
    await uploadForPreview(selectedFile);
  };

  const uploadForPreview = async (selectedFile: File) => {
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const res = await fetch('/api/students/import/preview', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
         const error = await res.json();
         throw new Error(error.message || t('previewFailed'));
      }

      const data = await res.json();
      setPreviewData(data);
      addToast(t('previewSuccess'), 'success');
    } catch (err: any) {
      addToast(err.message, 'error');
    } finally {
      setIsUploading(false);
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const executeImport = async () => {
    if (!previewData || !previewData.validRows.length) return;
    setIsExecuting(true);
    try {
      const res = await fetch('/api/students/import/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          validRows: previewData.validRows,
          classId: classId
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || t('executeFailed'));
      }

      const data = await res.json();
      setResults(data);
      addToast(t('executeSuccess'), 'success');
    } catch (err: any) {
      addToast(err.message, 'error');
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out] pb-12">
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">{t('title')}</h1>
          <p className="text-on-surface-variant text-sm max-w-2xl">{t('subtitle')}</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleDownloadTemplate} className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">download</span>
            {t('downloadTemplate')}
          </Button>
        </div>
      </div>

      {!previewData && !results && (
        <div className="bg-surface-container-lowest p-12 rounded-xl border-2 border-dashed border-outline-variant flex flex-col items-center justify-center gap-4">
           <span className="material-symbols-outlined text-4xl text-on-surface-variant/50">upload_file</span>
           <div className="text-center">
              <h3 className="font-bold text-on-surface">{t('uploadTitle')}</h3>
              <p className="text-sm text-on-surface-variant">{t('supportedFormats')}</p>
           </div>
           <input 
              type="file" 
              accept=".xlsx" 
              ref={fileInputRef}
              onChange={handleFileChange}
              className="hidden" 
              id="file-upload"
           />
           <Button 
              variant="primary" 
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
           >
              {isUploading ? t('uploading') : t('browse')}
           </Button>
        </div>
      )}

      {previewData && !results && (
        <div className="space-y-6">
          <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline-variant shadow-sm flex flex-col gap-4">
            <h2 className="text-xl font-bold text-on-surface">{t('previewTitle')}</h2>
            <div className="flex gap-4 items-center flex-wrap">
               <div className="bg-success/10 text-success px-4 py-2 rounded-lg font-bold">
                  {t('validRows', { count: previewData.validCount })}
               </div>
               <div className="bg-error/10 text-error px-4 py-2 rounded-lg font-bold">
                  {t('invalidRows', { count: previewData.invalidCount })}
               </div>
            </div>

            {previewData.invalidCount > 0 && (
              <div className="bg-error/5 border border-error/20 rounded-lg p-4 mt-2 text-end">
                <h3 className="font-bold text-error mb-2">{t('errorsFound')}</h3>
                <ul className="text-sm text-error space-y-1 list-disc pe-5">
                  {previewData.invalidRows.map((r: any, i: number) => (
                    <li key={i}>
                      {t('rowError', { row: r.index, errors: r.errors.join(t('listSeparator')) })}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex gap-4 mt-4">
               <Button variant="outline" onClick={() => setPreviewData(null)}>{t('cancel')}</Button>
               <Button 
                 variant="primary" 
                 disabled={isExecuting || previewData.validCount === 0}
                 onClick={executeImport}
               >
                 {isExecuting ? t('executing') : t('execute')}
               </Button>
            </div>
          </div>
        </div>
      )}

      {results && (
        <div className="space-y-6">
           <div className="bg-surface-container-lowest p-8 rounded-xl border border-outline-variant shadow-sm flex flex-col items-center justify-center gap-4">
              <span className="material-symbols-outlined text-5xl text-success">check_circle</span>
              <div className="text-center">
                 <h2 className="text-2xl font-bold text-on-surface">{t('doneTitle')}</h2>
                 <p className="text-on-surface-variant">{t('doneSummary', { successful: results.successful, failed: results.failed })}</p>
                 {results.errors && results.errors.length > 0 && (
                    <div className="text-error text-sm mt-2 max-h-32 overflow-y-auto border border-error/20 rounded p-4 text-end bg-error/5">
                      {results.errors?.map((r: any, i: number) => <div key={i}>{r.error}</div>)}
                    </div>
                 )}
              </div>
              
              <div className="mt-4 flex gap-4">
                 <Link href={`/instructor/students/${classId}`}>
                   <Button variant="outline">
                      {t('backToList')}
                   </Button>
                 </Link>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
