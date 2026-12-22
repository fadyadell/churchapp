import React, { useState } from 'react';
import { FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { useAuthStore } from '../../store/auth.store';
import { useApi } from '../../hooks';
import { colors, EmptyView, ErrorView, Loading } from '../../components/ui';

type Board = 'xp' | 'points' | 'streak';

interface Row {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  totalXp: number;
  totalPoints: number;
  currentStreak: number;
  rank: number;
}

const BOARDS: { key: Board; label: string }[] = [
  { key: 'xp', label: 'XP' },
  { key: 'points', label: 'Points' },
  { key: 'streak', label: 'Streak' },
];

export default function LeaderboardScreen() {
  const [board, setBoard] = useState<Board>('xp');
  const myId = useAuthStore((s) => s.user?.id);
  const { data, error, loading, refreshing, refresh, reload } = useApi<Row[]>(`/gamification/leaderboard/global/${board}`);

  const value = (row: Row) =>
    board === 'xp' ? `${row.totalXp} XP` : board === 'points' ? `${row.totalPoints} pts` : `${row.currentStreak} days`;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: 'row', padding: 16, paddingBottom: 0, gap: 8 }}>
        {BOARDS.map((b) => (
          <TouchableOpacity
            key={b.key}
            onPress={() => setBoard(b.key)}
            style={{ flex: 1, paddingVertical: 8, borderRadius: 20, alignItems: 'center', backgroundColor: board === b.key ? colors.primary : '#fff' }}
          >
            <Text style={{ fontWeight: 'bold', color: board === b.key ? '#fff' : colors.text }}>{b.label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {loading && !data ? (
        <Loading />
      ) : error && !data ? (
        <ErrorView message={error} onRetry={reload} />
      ) : (
        <FlatList
          contentContainerStyle={{ padding: 16 }}
          data={data ?? []}
          keyExtractor={(item) => item.id}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
          ListEmptyComponent={<EmptyView message="No students on the leaderboard yet." />}
          renderItem={({ item }) => {
            const me = item.id === myId;
            return (
              <View style={{ backgroundColor: me ? '#e0e7ff' : '#fff', padding: 14, borderRadius: 12, marginBottom: 10, flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: 18, fontWeight: 'bold', width: 40, color: item.rank <= 3 ? '#f59e0b' : colors.muted }}>#{item.rank}</Text>
                <Text style={{ flex: 1, fontSize: 16, fontWeight: me ? 'bold' : 'normal' }}>
                  {[item.firstName, item.lastName].filter(Boolean).join(' ') || 'Student'}{me ? ' (you)' : ''}
                </Text>
                <Text style={{ fontWeight: 'bold', color: colors.primary }}>{value(item)}</Text>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}
