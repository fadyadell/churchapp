import React from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { displayNameOf, useAuthStore } from '../../store/auth.store';
import { useApi } from '../../hooks';
import { ActionGrid, Card, colors, ErrorView, Loading, Stat } from '../../components/ui';

interface DashboardStats {
  totalStudents: number;
  activeUsers: number;
  attendanceRate: number;
  totalLessons: number;
}

/** Dashboard for admins and priests: real numbers from the API, plus shortcuts. */
export default function AdminDashboard() {
  const navigation = useNavigation();
  const user = useAuthStore((s) => s.user);
  const { data, error, loading, refreshing, refresh, reload } = useApi<DashboardStats>('/analytics/dashboard');
  const isPriest = user?.role === 'priest';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
    >
      <View style={{ backgroundColor: '#111827', borderRadius: 16, padding: 24, marginBottom: 16 }}>
        <Text style={{ color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 8 }}>
          Welcome, {displayNameOf(user, isPriest ? 'Father' : 'Admin')}!
        </Text>
        <Text style={{ color: '#9ca3af', fontSize: 16 }}>Overview of the Sunday School</Text>
      </View>

      {loading && !data ? <Loading /> : null}
      {error && !data ? <ErrorView message={error} onRetry={reload} /> : null}
      {data ? (
        <>
          <View style={{ flexDirection: 'row', marginBottom: 8, marginHorizontal: -4 }}>
            <Stat icon="people" color={colors.primary} value={`${data.totalStudents}`} label="Students" />
            <Stat icon="pulse" color={colors.success} value={`${data.activeUsers}`} label="Active users" />
          </View>
          <View style={{ flexDirection: 'row', marginBottom: 16, marginHorizontal: -4 }}>
            <Stat icon="checkmark-circle" color="#059669" value={`${data.attendanceRate}%`} label="Attendance" />
            <Stat icon="book" color="#2563eb" value={`${data.totalLessons}`} label="Lessons" />
          </View>
        </>
      ) : null}

      <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 12 }}>Actions</Text>
      <ActionGrid
        actions={[
          { title: 'Take attendance', icon: 'qr-code', color: '#10b981', bg: '#d1fae5', onPress: () => navigation.navigate('QRScanner') },
          { title: 'Events', icon: 'calendar', color: '#2563eb', bg: '#dbeafe', onPress: () => navigation.navigate('Events') },
          { title: 'Lessons', icon: 'book', color: '#3b82f6', bg: '#dbeafe', onPress: () => navigation.navigate('Lessons') },
          { title: 'Leaderboard', icon: 'trophy', color: '#ca8a04', bg: '#fef08a', onPress: () => navigation.navigate('Leaderboard') },
        ]}
      />
      <Card>
        <Text style={{ color: colors.muted }}>
          Users, classes, approvals and reports are managed on the JoyfulPath website.
        </Text>
      </Card>
    </ScrollView>
  );
}
