import React from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ScreenProps } from '../../navigation/types';
import { useApi } from '../../hooks';
import { colors, EmptyView, ErrorView, Loading } from '../../components/ui';

interface Lesson {
  id: string;
  title: string;
  description?: string | null;
  bibleReferences?: string | null;
  xpReward: number;
  status: string;
  progress?: { status: string; completedAt?: string | null }[];
}

export default function LessonsListScreen({ navigation }: ScreenProps<'Lessons'>) {
  const { data, error, loading, refreshing, refresh, reload } = useApi<Lesson[]>('/lessons');

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      data={data ?? []}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      ListEmptyComponent={<EmptyView message="No lessons yet." />}
      renderItem={({ item }) => {
        const completed = item.progress?.some((p) => p.status === 'completed') ?? false;
        return (
          <TouchableOpacity
            onPress={() => navigation.navigate('LessonDetail', { id: item.id, title: item.title })}
            style={{ backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center' }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: 'bold' }}>{item.title}</Text>
              {item.bibleReferences ? <Text style={{ color: colors.primary, fontSize: 12, marginTop: 2 }}>{item.bibleReferences}</Text> : null}
              {item.description ? <Text style={{ color: colors.muted, marginTop: 4 }} numberOfLines={2}>{item.description}</Text> : null}
              <Text style={{ color: colors.success, fontWeight: 'bold', marginTop: 8 }}>
                {completed ? 'Completed' : `+${item.xpReward} XP`}
                {item.status !== 'published' ? ` • ${item.status}` : ''}
              </Text>
            </View>
            <Ionicons name={completed ? 'checkmark-circle' : 'chevron-forward'} size={24} color={completed ? colors.success : '#9ca3af'} />
          </TouchableOpacity>
        );
      }}
    />
  );
}
