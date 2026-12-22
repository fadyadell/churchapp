import React from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ScreenProps } from '../../navigation/types';
import { useAuthStore } from '../../store/auth.store';
import { useApi } from '../../hooks';
import { colors, EmptyView, ErrorView, formatDate, Loading } from '../../components/ui';

export interface TaskItem {
  id: string;
  title: string;
  description?: string | null;
  taskType?: string | null;
  xpReward: number;
  pointsReward: number;
  dueDate?: string | null;
  allowLate?: boolean;
  status: string;
  submissions?: { id: string; status: string; content?: string | null; feedback?: string | null; submittedAt?: string }[];
}

export const SUBMISSION_LABEL: Record<string, { label: string; color: string }> = {
  pending: { label: 'Waiting for review', color: '#d97706' },
  submitted: { label: 'Waiting for review', color: '#d97706' },
  approved: { label: 'Approved', color: '#059669' },
  accepted: { label: 'Approved', color: '#059669' },
  rejected: { label: 'Not accepted', color: '#dc2626' },
  revise: { label: 'Needs changes', color: '#dc2626' },
};

/** Students see their tasks and where each submission stands; staff see their classes' tasks. */
export default function TasksListScreen({ navigation }: ScreenProps<'Tasks'>) {
  const isStudent = useAuthStore((s) => s.user?.role === 'student');
  const { data, error, loading, refreshing, refresh, reload } = useApi<TaskItem[]>('/tasks');

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      data={data ?? []}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      ListEmptyComponent={<EmptyView message="No tasks right now." />}
      renderItem={({ item }) => {
        const submission = item.submissions?.[0];
        const state = submission ? SUBMISSION_LABEL[submission.status] ?? { label: submission.status, color: colors.muted } : null;
        return (
          <TouchableOpacity
            onPress={() => navigation.navigate('TaskDetail', { id: item.id, title: item.title })}
            style={{ backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, flexDirection: 'row', alignItems: 'center' }}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: 'bold' }}>{item.title}</Text>
              {item.dueDate ? <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>Due {formatDate(item.dueDate)}</Text> : null}
              <Text style={{ marginTop: 6, fontWeight: 'bold', color: state?.color ?? colors.success }}>
                {isStudent ? (state ? state.label : `To do • +${item.xpReward} XP`) : `${item.submissions?.length ?? 0} submissions • +${item.xpReward} XP`}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#9ca3af" />
          </TouchableOpacity>
        );
      }}
    />
  );
}
