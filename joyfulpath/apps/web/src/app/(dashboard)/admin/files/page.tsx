'use client';

import { useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Card, CardContent, Button } from '@/components/ui';
import { useNotificationStore } from '@/stores/notifications.store';

type FileTab = 'images' | 'documents' | 'media';

interface UploadedFile {
  id: string;
  url: string;
  filename: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

const tabOf = (mime: string): FileTab =>
  mime.startsWith('image/') ? 'images' : mime.startsWith('audio/') || mime.startsWith('video/') ? 'media' : 'documents';

/**
 * Uploads go to POST /api/files/upload. The API has no endpoint that lists stored files,
 * so this page only shows the files uploaded during this visit.
 */
export default function AdminFileManager() {
  const tFiles = useTranslations('files');
  const t = useTranslations('adminPages.files');
  const locale = useLocale();
  const numLocale = locale === 'ar' ? 'ar-EG' : 'en-US';
  const addToast = useNotificationStore((s) => s.addToast);
  const [activeTab, setActiveTab] = useState<FileTab>('images');
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = files.filter((f) => tabOf(f.mimeType) === activeTab);

  const formatSize = (bytes: number) =>
    bytes >= 1024 * 1024
      ? t('sizeMb', { size: (bytes / (1024 * 1024)).toLocaleString(numLocale, { maximumFractionDigits: 1 }) })
      : t('sizeKb', { size: Math.max(1, Math.round(bytes / 1024)).toLocaleString(numLocale) });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/files/upload', { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || t('uploadFailed'));
      const saved: UploadedFile = { ...data, uploadedAt: new Date().toISOString() };
      setFiles((prev) => [saved, ...prev]);
      setActiveTab(tabOf(saved.mimeType));
      addToast(t('uploadSuccess'), 'success');
    } catch (err: any) {
      addToast(err?.message || t('uploadFailed'), 'error');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const tabs: { id: FileTab; icon: string; label: string }[] = [
    { id: 'images', icon: 'image', label: tFiles('images') },
    { id: 'documents', icon: 'description', label: tFiles('documents') },
    { id: 'media', icon: 'movie', label: t('media') },
  ];

  return (
    <div className="space-y-6 animate-[slide-up_0.4s_ease-out]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-on-surface">{tFiles('title')}</h1>
          <p className="text-on-surface-variant text-sm mt-1">{tFiles('description')}</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept="image/jpeg,image/png,image/webp,application/pdf,audio/mpeg,audio/mp4,video/mp4"
          onChange={handleUpload}
        />
        <Button variant="primary" icon="upload" loading={uploading} onClick={() => inputRef.current?.click()}>
          {tFiles('uploadFile')}
        </Button>
      </div>

      <div className="flex border-b border-outline-variant">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 px-6 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">{tab.icon}</span> {tab.label}
          </button>
        ))}
      </div>

      <Card className="border border-outline-variant bg-surface-container-lowest shadow-sm">
        <CardContent className="p-0">
          <div className="divide-y divide-outline-variant/60">
            {filtered.length === 0 ? (
              <div className="p-12 text-center text-on-surface-variant space-y-1">
                <p className="font-bold">{tFiles('noFiles')}</p>
                <p className="text-xs">{t('sessionOnly')}</p>
              </div>
            ) : (
              filtered.map((file) => (
                <div key={file.id} className="flex items-center justify-between p-4 hover:bg-surface-container transition-colors">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-[20px]">
                        {tabOf(file.mimeType) === 'images' ? 'image' : tabOf(file.mimeType) === 'media' ? 'movie' : 'description'}
                      </span>
                    </div>
                    <div>
                      <p className="font-bold text-sm text-on-surface">{file.filename}</p>
                      <p className="text-xs text-on-surface-variant">
                        {formatSize(file.size)} • {new Date(file.uploadedAt).toLocaleDateString(numLocale)}
                      </p>
                    </div>
                  </div>
                  <a href={file.url} target="_blank" rel="noopener noreferrer">
                    <Button variant="ghost" size="sm" icon="download">{tFiles('download')}</Button>
                  </a>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
