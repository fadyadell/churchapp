import React, { useRef, useState } from 'react';
import { Alert, Button, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import api, { errorMessage } from '../../services/api';
import { useAuthStore } from '../../store/auth.store';
import { useApi } from '../../hooks';
import { colors } from '../../components/ui';

const STUDENT_PREFIX = 'joyfulpath:student:';
const CLASS_PREFIX = 'joyfulpath:class:';

/**
 * Two kinds of QR code, the same as on the website:
 * - Staff scan a student's code ("joyfulpath:student:<id>", or a bare id) -> POST /attendance/scan.
 * - Students scan the code their teacher shows ("joyfulpath:class:<token>") -> POST /attendance/qr/scan.
 */
export default function QRScannerScreen() {
  const role = useAuthStore((s) => s.user?.role);
  const isStudent = role === 'student';
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  const [classId, setClassId] = useState<string | undefined>(undefined);
  const lastScan = useRef<{ code: string; at: number } | null>(null);
  const classes = useApi<{ id: string; name: string }[]>(isStudent ? null : '/classes', { refetchOnFocus: false });

  const done = (title: string, message: string) => {
    Alert.alert(title, message, [{ text: 'OK', onPress: () => setBusy(false) }]);
  };

  const handleScan = async ({ data }: { data: string }) => {
    const code = data.trim();
    // The camera reports the same code many times a second; ignore repeats for a few seconds.
    if (busy || (lastScan.current && lastScan.current.code === code && Date.now() - lastScan.current.at < 4000)) return;
    lastScan.current = { code, at: Date.now() };
    setBusy(true);
    try {
      if (isStudent) {
        if (!code.startsWith(CLASS_PREFIX)) {
          done('Not a class code', 'Scan the QR code your teacher shows for today\'s class.');
          return;
        }
        const res = await api.post('/attendance/qr/scan', { token: code.slice(CLASS_PREFIX.length) });
        done('Checked in', res.data?.message ?? 'Your attendance is recorded.');
      } else {
        if (code.startsWith(CLASS_PREFIX)) {
          done('That is a class code', 'Scan the student\'s own QR code.');
          return;
        }
        const studentId = code.startsWith(STUDENT_PREFIX) ? code.slice(STUDENT_PREFIX.length) : code;
        const res = await api.post('/attendance/scan', { studentId, ...(classId ? { classId } : {}) });
        const name = res.data?.student?.displayName ?? 'Student';
        done(res.data?.alreadyRecorded ? 'Already checked in' : 'Checked in', res.data?.alreadyRecorded ? `${name} was already marked today.` : `${name} is marked present.`);
      }
    } catch (e) {
      done('Could not check in', errorMessage(e));
    }
  };

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <View style={[styles.container, { padding: 24, backgroundColor: '#fff' }]}>
        <Text style={{ textAlign: 'center', marginBottom: 16 }}>
          JoyfulPath needs the camera to scan attendance QR codes.
        </Text>
        <Button onPress={requestPermission} title="Allow camera" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!isStudent && classes.data && classes.data.length > 1 ? (
        <ScrollView horizontal style={styles.picker} contentContainerStyle={{ padding: 8, gap: 8 }}>
          {[{ id: '', name: 'Student\'s class' }, ...classes.data].map((c) => {
            const selected = (classId ?? '') === c.id;
            return (
              <TouchableOpacity
                key={c.id || 'auto'}
                onPress={() => setClassId(c.id || undefined)}
                style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: selected ? colors.primary : '#fff' }}
              >
                <Text style={{ color: selected ? '#fff' : colors.text, fontWeight: 'bold' }}>{c.name}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}
      <CameraView
        style={styles.camera}
        facing="back"
        onBarcodeScanned={busy ? undefined : handleScan}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
      />
      <View style={styles.hint}>
        <Text style={styles.hintText}>
          {isStudent ? 'Point the camera at the class QR code.' : 'Point the camera at a student\'s QR code.'}
        </Text>
      </View>
      {busy ? (
        <View style={styles.overlay}>
          <Text style={styles.overlayText}>Checking…</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', backgroundColor: '#000' },
  camera: { flex: 1 },
  picker: { flexGrow: 0, backgroundColor: colors.background },
  hint: { position: 'absolute', bottom: 32, left: 16, right: 16, alignItems: 'center' },
  hintText: { color: '#fff', backgroundColor: 'rgba(0,0,0,0.6)', padding: 10, borderRadius: 8, overflow: 'hidden' },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  overlayText: { color: 'white', fontSize: 20, fontWeight: 'bold' },
});
