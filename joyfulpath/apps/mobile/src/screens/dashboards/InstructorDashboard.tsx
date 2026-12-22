import React from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { displayNameOf, useAuthStore } from '../../store/auth.store';
import { useApi } from '../../hooks';
import { ActionGrid, Card, colors, EmptyView, ErrorView, Loading } from '../../components/ui';

interface ClassItem {
  id: string;
  name: string;
  members?: { role: string }[];
}

export default function InstructorDashboard() {
  const navigation = useNavigation();
  const user = useAuthStore((s) => s.user);
  const { data, error, loading, refreshing, refresh, reload } = useApi<ClassItem[]>('/classes');

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <View style={{ backgroundColor: '#f59e0b', borderRadius: 16, padding: 24, marginBottom: 16 }}>
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 8 }}>
          Welcome, {displayNameOf(user, 'Instructor')}!
        </Text>
        <Text style={{ color: '#fef3c7', fontSize: 16 }}>Take attendance and follow your classes.</Text>
      </View>

      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>Actions</Text>
      <ActionGrid
        actions={[
          { title: 'Take attendance', icon: 'qr-code', color: '#10b981', bg: '#d1fae5', onPress: () => navigation.navigate('QRScanner') },
          { title: 'Lessons', icon: 'book', color: '#3b82f6', bg: '#dbeafe', onPress: () => navigation.navigate('Lessons') },
          { title: 'Tasks', icon: 'document-text', color: '#8b5cf6', bg: '#ede9fe', onPress: () => navigation.navigate('Tasks') },
          { title: 'Events', icon: 'calendar', color: '#2563eb', bg: '#dbeafe', onPress: () => navigation.navigate('Events') },
          { title: 'Leaderboard', icon: 'trophy', color: '#ca8a04', bg: '#fef08a', onPress: () => navigation.navigate('Leaderboard') },
        ]}
      />

      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>My classes</Text>
      {loading && !data ? <Loading /> : null}
      {error && !data ? <ErrorView message={error} onRetry={reload} /> : null}
      {data && data.length === 0 ? <EmptyView message="You have no classes yet." /> : null}
      {data?.map((c) => (
        <Card key={c.id}>
          <Text style={{ fontWeight: 'bold' }}>{c.name}</Text>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
            {(c.members ?? []).filter((m) => m.role === 'student').length} students
          </Text>
        </Card>
      ))}
    </ScrollView>
  );
}
