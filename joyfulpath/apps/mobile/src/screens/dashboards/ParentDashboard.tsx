import React from 'react';
import { RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { displayNameOf, useAuthStore } from '../../store/auth.store';
import { useApi } from '../../hooks';
import { ActionGrid, colors, EmptyView, ErrorView, Loading } from '../../components/ui';

interface Child {
  id: string;
  displayName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  totalXp: number;
  totalPoints: number;
  currentStreak: number;
  badges: number;
  level: { number: number; title: string } | null;
}

export default function ParentDashboard() {
  const navigation = useNavigation();
  const user = useAuthStore((s) => s.user);
  const { data, error, loading, refreshing, refresh, reload } = useApi<{ children: Child[] }>('/parent/children');

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <View style={{ backgroundColor: colors.success, borderRadius: 16, padding: 24, marginBottom: 16 }}>
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 8 }}>
          Welcome, {displayNameOf(user, 'Parent')}!
        </Text>
        <Text style={{ color: '#ecfdf5', fontSize: 16 }}>Follow your children's progress and attendance.</Text>
      </View>

      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>Your children</Text>

      {loading && !data ? <Loading /> : null}
      {error && !data ? <ErrorView message={error} onRetry={reload} /> : null}
      {data && data.children.length === 0 ? (
        <EmptyView message="No children are linked to your account yet. Ask the church office to link them." />
      ) : null}
      {data?.children.map((child) => {
        const name = displayNameOf(child, 'Child');
        return (
          <TouchableOpacity
            key={child.id}
            onPress={() => navigation.navigate('ChildDetail', { childId: child.id, name })}
            style={{ backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center' }}
          >
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#d1fae5', alignItems: 'center', justifyContent: 'center', marginRight: 16 }}>
              <Ionicons name="person" size={24} color={colors.success} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: 'bold' }}>{name}</Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {child.level ? `Level ${child.level.number} (${child.level.title}) • ` : ''}{child.totalXp} XP • {child.currentStreak} day streak • {child.badges} badges
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color="#9ca3af" />
          </TouchableOpacity>
        );
      })}

      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12, marginTop: 8 }}>More</Text>
      <ActionGrid
        actions={[
          { title: 'Events', icon: 'calendar', color: '#3b82f6', bg: '#dbeafe', onPress: () => navigation.navigate('Events') },
          { title: 'Leaderboard', icon: 'trophy', color: '#ca8a04', bg: '#fef08a', onPress: () => navigation.navigate('Leaderboard') },
        ]}
      />
    </ScrollView>
  );
}
