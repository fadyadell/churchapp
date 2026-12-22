import React from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import type { ScreenProps } from '../../navigation/types';
import { useApi } from '../../hooks';
import { Card, colors, EmptyView, ErrorView, Loading, Stat } from '../../components/ui';

interface AttendanceReport {
  profile: { totalXp: number; totalPoints: number; currentStreak: number; classes: { id: string; name: string }[] };
  summary: { total: number; present: number; late: number; absent: number; excused: number; attendanceRate: number };
  attendance: { id: string; date: string; status: string; notes?: string | null; className?: string | null }[];
}

const STATUS_COLOR: Record<string, string> = { present: '#059669', late: '#d97706', absent: '#dc2626', excused: '#6b7280' };

/** One child's attendance and progress, from the parent's account. */
export default function ChildDetailScreen({ route }: ScreenProps<'ChildDetail'>) {
  const { childId } = route.params;
  const { data, error, loading, refreshing, refresh, reload } = useApi<AttendanceReport>(
    `/parent/attendance?child=${encodeURIComponent(childId)}`,
  );

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!data) return null;

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      data={data.attendance}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      ListHeaderComponent={
        <View>
          <View style={{ flexDirection: 'row', marginBottom: 12, marginHorizontal: -4 }}>
            <Stat icon="checkmark-circle" color={colors.success} value={`${data.summary.attendanceRate}%`} label="Attendance" />
            <Stat icon="star" color="#f59e0b" value={`${data.profile.totalXp} XP`} label={`${data.profile.totalPoints} points`} />
            <Stat icon="flame" color="#ea580c" value={`${data.profile.currentStreak}`} label="Day streak" />
          </View>
          <Card>
            <Text style={{ fontWeight: 'bold', marginBottom: 4 }}>Classes</Text>
            <Text style={{ color: colors.muted }}>
              {data.profile.classes.length ? data.profile.classes.map((c) => c.name).join(', ') : 'Not in a class yet'}
            </Text>
            <Text style={{ color: colors.muted, marginTop: 8 }}>
              Present {data.summary.present} • Late {data.summary.late} • Absent {data.summary.absent} • Excused {data.summary.excused}
            </Text>
          </Card>
          <Text style={{ fontSize: 18, fontWeight: 'bold', marginVertical: 8 }}>Attendance history</Text>
        </View>
      }
      ListEmptyComponent={<EmptyView message="No attendance has been recorded yet." />}
      renderItem={({ item }) => (
        <Card style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: 'bold' }}>{item.date}</Text>
            {item.className ? <Text style={{ color: colors.muted, fontSize: 12 }}>{item.className}</Text> : null}
            {item.notes ? <Text style={{ color: colors.muted, fontSize: 12 }}>{item.notes}</Text> : null}
          </View>
          <Text style={{ color: STATUS_COLOR[item.status] ?? colors.text, fontWeight: 'bold', textTransform: 'capitalize' }}>{item.status}</Text>
        </Card>
      )}
    />
  );
}
