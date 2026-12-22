import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, Text } from 'react-native';
import type { ScreenProps } from '../../navigation/types';
import api, { errorMessage } from '../../services/api';
import { useAuthStore } from '../../store/auth.store';
import { useApi } from '../../hooks';
import { Card, colors, ErrorView, Loading, PrimaryButton } from '../../components/ui';

interface LessonDetail {
  id: string;
  title: string;
  description?: string | null;
  content?: string | null;
  bibleReferences?: string | null;
  xpReward: number;
  pointsReward: number;
  attachments?: { id: string; fileName: string }[];
  class?: { name: string } | null;
}

export default function LessonDetailScreen({ route }: ScreenProps<'LessonDetail'>) {
  const { id } = route.params;
  const role = useAuthStore((s) => s.user?.role);
  const isStudent = role === 'student';
  const { data, error, loading, reload } = useApi<LessonDetail>(`/lessons/${id}`, { refetchOnFocus: false });
  const progressList = useApi<{ id: string; progress?: { status: string }[] }[]>(isStudent ? '/lessons' : null, { refetchOnFocus: false });
  const [completed, setCompleted] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const mine = progressList.data?.find((l) => l.id === id);
    if (mine?.progress?.some((p) => p.status === 'completed')) setCompleted(true);
  }, [progressList.data, id]);

  useEffect(() => {
    // Opening a lesson marks it started, so teachers can see who has begun.
    if (isStudent) api.post(`/lessons/${id}/start`).catch(() => undefined);
  }, [id, isStudent]);

  const complete = async () => {
    setSaving(true);
    try {
      await api.post(`/lessons/${id}/complete`);
      setCompleted(true);
      Alert.alert('Well done!', data ? `You finished "${data.title}".` : 'Lesson completed.');
    } catch (e) {
      Alert.alert('Could not complete the lesson', errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16 }}>
      <Card>
        <Text style={{ fontSize: 22, fontWeight: 'bold' }}>{data.title}</Text>
        {data.class?.name ? <Text style={{ color: colors.muted, marginTop: 4 }}>{data.class.name}</Text> : null}
        {data.bibleReferences ? <Text style={{ color: colors.primary, marginTop: 8 }}>{data.bibleReferences}</Text> : null}
        {data.description ? <Text style={{ marginTop: 12, color: colors.text }}>{data.description}</Text> : null}
      </Card>
      {data.content ? (
        <Card>
          <Text style={{ fontSize: 16, lineHeight: 24 }}>{data.content}</Text>
        </Card>
      ) : null}
      {data.attachments && data.attachments.length > 0 ? (
        <Card>
          <Text style={{ fontWeight: 'bold', marginBottom: 4 }}>Attachments</Text>
          {data.attachments.map((a) => (
            <Text key={a.id} style={{ color: colors.muted }}>• {a.fileName}</Text>
          ))}
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 8 }}>Open attachments on the JoyfulPath website.</Text>
        </Card>
      ) : null}
      {isStudent ? (
        completed ? (
          <Card style={{ alignItems: 'center' }}>
            <Text style={{ color: colors.success, fontWeight: 'bold' }}>You have completed this lesson.</Text>
          </Card>
        ) : (
          <PrimaryButton title={`Mark as complete (+${data.xpReward} XP)`} onPress={complete} loading={saving} />
        )
      ) : null}
    </ScrollView>
  );
}
