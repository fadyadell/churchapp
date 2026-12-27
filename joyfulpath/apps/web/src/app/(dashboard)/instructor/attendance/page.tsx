'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, Button, PageTransition, StaggerContainer, StaggerItem, Input, QRScanner, type ScanResult } from '@/components/ui';
import { QRCodeSVG } from 'qrcode.react';
import { useTranslations } from 'next-intl';
import { useNotificationStore } from '@/stores/notifications.store';

export default function InstructorAttendancePage() {
  const t = useTranslations('instructorPages.attendance');
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const addToast = useNotificationStore(state => state.addToast);
  const [scanId, setScanId] = useState('');
  const [scanning, setScanning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    async function loadClasses() {
      try {
        const res = await fetch('/api/classes');
        if (res.ok) {
          const data = await res.json();
          const arr = Array.isArray(data) ? data : data.data || [];
          setClasses(arr);
          if (arr.length > 0) setSelectedClassId(arr[0].id);
        }
      } catch (err) {
        console.error('Failed to load classes:', err);
      } finally {
        setLoading(false);
      }
    }
    loadClasses();
  }, []);

  useEffect(() => {
    if (!selectedClassId) return;
    async function loadStudents() {
      setLoading(true);
      try {
        // Fetch students for the class
        const res = await fetch(`/api/students?classId=${selectedClassId}`);
        if (res.ok) {
          const data = await res.json();
          const arr = Array.isArray(data) ? data : data.data || [];
          setStudents(arr.map((s: any) => ({ ...s, status: null })));
        }
      } catch (err) {
        console.error('Failed to load students:', err);
      } finally {
        setLoading(false);
      }
    }
    loadStudents();
  }, [selectedClassId]);

  const generateQr = async () => {
    if (!selectedClassId) {
      addToast(t('selectClassFirst'), 'error');
      return;
    }
    try {
      const res = await fetch('/api/attendance/qr/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classId: selectedClassId })
      });
      if (res.ok) {
        const data = await res.json();
        setQrToken(data.token);
      } else {
        addToast(t('qrFailed'), 'error');
      }
    } catch (err) {
      addToast(t('qrFailed'), 'error');
    }
  };

  /** Mark one student present by their id or username (typed in, or read from their QR code). */
  const checkIn = async (raw: string) => {
    const code = raw.trim().replace(/^joyfulpath:student:/, '');
    const match = students.find((s) => s.id === code || s.username === code);
    const studentId = match?.id || code;
    const res = await fetch('/api/attendance/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, classId: selectedClassId }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || t('checkInFailed'));
    setStudents((prev) => prev?.map((s) => (s.id === studentId ? { ...s, status: data.record?.status || 'present' } : s)));
    return data;
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanId || !selectedClassId) {
      addToast(t('chooseClassAndId'), 'error');
      return;
    }
    setScanning(true);
    try {
      const data = await checkIn(scanId);
      addToast(data.alreadyRecorded ? t('alreadyCheckedIn') : t('checkInSuccess'), 'success');
      setScanId('');
    } catch (err: any) {
      addToast(err?.message || t('checkInError'), 'error');
    } finally {
      setScanning(false);
    }
  };

  const handleCameraScan = (result: ScanResult, raw: string) => {
    if (result.success || result.alreadyCheckedIn) {
      const code = raw.trim().replace(/^joyfulpath:student:/, '');
      setStudents((prev) => prev?.map((s) => (s.id === code ? { ...s, status: 'present' } : s)));
      addToast(result.success ? t('studentCheckedIn', { name: result.studentName }) : result.error, 'success');
    } else {
      addToast(result.error, 'error');
    }
  };

  const markStudent = (id: string, status: string) => {
    setStudents(prev => prev?.map(s => s.id === id ? { ...s, status } : s));
  };

  const saveAttendance = async () => {
    if (!selectedClassId) return;
    setIsSaving(true);
    try {
      const records = students.filter(s => s.status).map(s => ({
        studentId: s.id,
        status: s.status
      }));
      if (records.length === 0) {
        addToast(t('noneMarked'), 'error');
        return;
      }
      const res = await fetch('/api/attendance/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classId: selectedClassId,
          records
        })
      });
      const data = await res.json();
      if (res.ok) {
        addToast(t('saveSuccess'), 'success');
      } else {
        addToast(data.message || t('saveFailed'), 'error');
      }
    } catch (err) {
      addToast(t('genericError'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PageTransition className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <h1 className="text-2xl font-extrabold text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-primary" style={{ fontVariationSettings: "'FILL' 1" }}>fact_check</span>
          {t('title')}
        </h1>
        <div className="flex items-center gap-4">
          <select 
            value={selectedClassId} 
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="rounded-lg border border-outline-variant bg-surface-container-lowest px-4 py-2 text-on-surface outline-none"
          >
            <option value="">{t('selectClass')}</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <Button variant="primary" onClick={generateQr} icon="qr_code_2" disabled={!selectedClassId}>{t('generateQr')}</Button>
        </div>
      </div>

      <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StaggerItem className="md:col-span-2">
          <Card className="border border-outline-variant bg-surface-container-lowest shadow-card">
            <CardContent className="p-6 space-y-4">
              <div className="flex justify-between items-center border-b border-outline-variant pb-3">
                <h3 className="font-bold text-on-surface">{t('rosterToday')}</h3>
                <Button variant="success" size="sm" icon="save" onClick={saveAttendance} loading={isSaving}>{t('save')}</Button>
              </div>

              {loading ? (
                <div className="animate-pulse space-y-2">
                  <div className="h-12 bg-surface-container rounded-lg" />
                  <div className="h-12 bg-surface-container rounded-lg" />
                  <div className="h-12 bg-surface-container rounded-lg" />
                </div>
              ) : students.length === 0 ? (
                <div className="text-center py-8 text-on-surface-variant font-medium">
                  {selectedClassId ? t('noStudents') : t('chooseClassToView')}
                </div>
              ) : (
                <div className="divide-y divide-outline-variant">
                  {students?.map(student => (
                    <div key={student.id} className="flex justify-between items-center py-3">
                      <span className="font-medium text-on-surface">{student.displayName || student.firstName + ' ' + student.lastName}</span>
                      <div className="flex gap-2">
                        <Button onClick={() => markStudent(student.id, 'present')} variant={student.status === 'present' ? 'success' : 'ghost'} size="sm">{t('present')}</Button>
                        <Button onClick={() => markStudent(student.id, 'absent')} variant={student.status === 'absent' ? 'danger' : 'ghost'} size="sm">{t('absent')}</Button>
                        <Button onClick={() => markStudent(student.id, 'late')} variant={student.status === 'late' ? 'secondary' : 'ghost'} size="sm">{t('late')}</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </StaggerItem>

        <StaggerItem>
          <Card className="border border-outline-variant bg-surface-container-lowest text-center h-full shadow-card">
            <CardContent className="p-8">
              <h3 className="font-bold text-on-surface mb-4">{t('quickCheckIn')}</h3>
              
              <form onSubmit={handleScan} className="mb-6 space-y-3">
                <Input
                  placeholder={t('enterStudentId')}
                  value={scanId}
                  onChange={(e) => setScanId(e.target.value)}
                  disabled={scanning || !selectedClassId}
                />
                <Button type="submit" variant="secondary" fullWidth loading={scanning} icon="qr_code_scanner" disabled={!selectedClassId}>
                  {t('checkInId')}
                </Button>
              </form>

              {selectedClassId && (
                <div className="mb-6">
                  <p className="text-xs font-bold text-on-surface-variant mb-2">{t('scanWithCamera')}</p>
                  <QRScanner classId={selectedClassId} onResult={handleCameraScan} />
                </div>
              )}

              <div className="border-t border-outline-variant pt-6">
                {qrToken ? (
                  <div className="space-y-4 animate-[scale-in_0.3s_ease-out]">
                    <div className="bg-white mx-auto p-3 border-4 border-primary rounded-xl shadow-inner inline-block">
                      <QRCodeSVG value={`joyfulpath:class:${qrToken}`} size={180} />
                    </div>
                    <p className="text-xs text-on-surface-variant">{t('qrHint')}</p>
                    <Button variant="outline" size="sm" onClick={() => setQrToken(null)}>{t('close')}</Button>
                  </div>
                ) : (
                  <div className="py-4 text-on-surface-variant">
                    <span className="material-symbols-outlined text-[48px] mb-2 opacity-50">qr_code_scanner</span>
                    <p className="text-sm">{t('generateHint')}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </StaggerItem>
      </StaggerContainer>
    </PageTransition>
  );
}
