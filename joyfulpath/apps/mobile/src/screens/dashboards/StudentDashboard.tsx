import React from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { displayNameOf, useAuthStore } from '../../store/auth.store';
import { useApi } from '../../hooks';
import { ActionGrid, Card, colors, ErrorView, Loading, Stat } from '../../components/ui';

interface Summary {
  user: { displayName?: string | null };
  xp: number;
  points: number;
  streak: number;
  longestStreak: number;
  level: { number: number; title: string; minXp: number; maxXp: number | null; nextLevel?: { number: number; title: string; minXp: number } | null } | null;
  activities: { id: string; detail: string; xp?: number | null; createdAt: string }[];
}

export default function StudentDashboard() {
  const navigation = useNavigation();
  const user = useAuthStore((s) => s.user);
  const { data, error, loading, refreshing, refresh, reload } = useApi<Summary>('/me/summary');

  if (loading && !data) return <Loading />;

  const level = data?.level;
  const next = level?.nextLevel;
  const span = next ? next.minXp - (level?.minXp ?? 0) : 0;
  const progress = data && next && span > 0 ? Math.min(100, Math.max(0, ((data.xp - (level?.minXp ?? 0)) / span) * 100)) : 100;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <View style={{ backgroundColor: colors.primary, borderRadius: 16, padding: 24, marginBottom: 16 }}>
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 8 }}>
          Welcome, {data?.user?.displayName || displayNameOf(user, 'friend')}!
        </Text>
        <Text style={{ color: '#e0e7ff', fontSize: 16 }}>
          {data && next
            ? `${Math.max(0, next.minXp - data.xp)} more XP to reach level ${next.number}: ${next.title}.`
            : data && level
              ? `You are at the top level: ${level.title}.`
              : 'Keep learning to earn XP.'}
        </Text>
      </View>

      {error && !data ? <ErrorView message={error} onRetry={reload} /> : null}

      {data ? (
        <>
          <View style={{ flexDirection: 'row', marginBottom: 16, marginHorizontal: -4 }}>
            <Stat icon="flame" color="#f59e0b" value={`${data.streak} ${data.streak === 1 ? 'day' : 'days'}`} label="Streak" />
            <Stat icon="star" color={colors.success} value={`${data.xp} XP`} label={`${data.points} points`} />
            <Stat icon="ribbon" color={colors.primary} value={level ? `Level ${level.number}` : 'No level'} label={level?.title ?? ''} />
          </View>

          {level ? (
            <Card>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={{ fontWeight: 'bold' }}>Level progress</Text>
                <Text style={{ color: colors.muted, fontSize: 12 }}>
                  {next ? `${data.xp} / ${next.minXp} XP` : `${data.xp} XP`}
                </Text>
              </View>
              <View style={{ height: 12, backgroundColor: colors.border, borderRadius: 6, overflow: 'hidden' }}>
                <View style={{ height: '100%', width: `${progress}%`, backgroundColor: colors.primary }} />
              </View>
            </Card>
          ) : null}
        </>
      ) : null}

      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12, marginTop: 8 }}>Quick actions</Text>
      <ActionGrid
        actions={[
          { title: 'Lessons', icon: 'book', color: '#4f46e5', bg: '#e0e7ff', onPress: () => navigation.navigate('Lessons') },
          { title: 'My tasks', icon: 'checkbox', color: '#ea580c', bg: '#ffedd5', onPress: () => navigation.navigate('Tasks') },
          { title: 'Events', icon: 'calendar', color: '#2563eb', bg: '#dbeafe', onPress: () => navigation.navigate('Events') },
          { title: 'Leaderboard', icon: 'trophy', color: '#ca8a04', bg: '#fef08a', onPress: () => navigation.navigate('Leaderboard') },
          { title: 'Check in to class', icon: 'qr-code', color: '#059669', bg: '#d1fae5', onPress: () => navigation.navigate('QRScanner') },
        ]}
      />

      {data && data.activities.length > 0 ? (
        <>
          <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>Recent activity</Text>
          {data.activities.slice(0, 5).map((a) => (
            <Card key={a.id} style={{ paddingVertical: 12 }}>
              <Text>{a.detail}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>{new Date(a.createdAt).toLocaleString()}</Text>
            </Card>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}
