import React from 'react';
import { Alert, FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import api, { errorMessage } from '../../services/api';
import { useApi } from '../../hooks';
import { colors, EmptyView, ErrorView, Loading } from '../../components/ui';

interface NotificationRow {
  id: string;
  type: string;
  payload: string | { title?: string; message?: string } | null;
  readAt: string | null;
  createdAt: string;
}

function parsePayload(payload: NotificationRow['payload']): { title: string; message: string } {
  let value: any = payload;
  if (typeof payload === 'string') {
    try { value = JSON.parse(payload); } catch { value = { message: payload }; }
  }
  return { title: value?.title ?? 'Notification', message: value?.message ?? '' };
}

export default function NotificationsScreen() {
  const { data, setData, error, loading, refreshing, refresh, reload } = useApi<{ data: NotificationRow[] }>('/notifications');
  const rows = data?.data ?? [];
  const unread = rows.filter((n) => !n.readAt).length;

  const markRead = async (row: NotificationRow) => {
    if (row.readAt) return;
    const readAt = new Date().toISOString();
    setData((d) => (d ? { ...d, data: d.data.map((n) => (n.id === row.id ? { ...n, readAt } : n)) } : d));
    try {
      await api.patch(`/notifications/${row.id}/read`);
    } catch {
      void reload();
    }
  };

  const markAll = async () => {
    try {
      await api.patch('/notifications/mark-all-read');
      await reload();
    } catch (e) {
      Alert.alert('Notifications', errorMessage(e));
    }
  };

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      data={rows}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      ListHeaderComponent={
        unread > 0 ? (
          <TouchableOpacity onPress={markAll} style={{ alignSelf: 'flex-end', marginBottom: 12 }}>
            <Text style={{ color: colors.primary, fontWeight: 'bold' }}>Mark all as read ({unread})</Text>
          </TouchableOpacity>
        ) : null
      }
      ListEmptyComponent={<EmptyView message="You have no notifications." />}
      renderItem={({ item }) => {
        const { title, message } = parsePayload(item.payload);
        return (
          <TouchableOpacity
            onPress={() => markRead(item)}
            style={{ backgroundColor: item.readAt ? '#fff' : '#eef2ff', padding: 16, borderRadius: 12, marginBottom: 10, flexDirection: 'row' }}
          >
            {!item.readAt ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 6, marginRight: 10 }} /> : null}
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: 'bold' }}>{title}</Text>
              {message ? <Text style={{ marginTop: 4 }}>{message}</Text> : null}
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 6 }}>{new Date(item.createdAt).toLocaleString()}</Text>
            </View>
          </TouchableOpacity>
        );
      }}
    />
  );
}
