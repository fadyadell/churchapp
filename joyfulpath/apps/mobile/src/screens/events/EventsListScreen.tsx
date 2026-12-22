import React, { useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { errorMessage } from '../../services/api';
import { useApi } from '../../hooks';
import { colors, EmptyView, ErrorView, formatDate, Loading } from '../../components/ui';

interface EventItem {
  id: string;
  title: string;
  description?: string | null;
  type?: string | null;
  date: string;
  time?: string | null;
  endTime?: string | null;
  location?: string | null;
  maxCapacity?: number | null;
  currentRsvp: number;
}

export default function EventsListScreen() {
  const events = useApi<EventItem[]>('/events');
  const mine = useApi<{ registeredEvents: string[] }>('/events/rsvp');
  const [busy, setBusy] = useState<string | null>(null);
  const registered = new Set(mine.data?.registeredEvents ?? []);

  const toggle = async (event: EventItem) => {
    const going = registered.has(event.id);
    setBusy(event.id);
    try {
      const res = going ? await api.delete(`/events/${event.id}/rsvp`) : await api.post(`/events/${event.id}/rsvp`);
      if (res.data?.message) Alert.alert(event.title, res.data.message);
      await Promise.all([events.reload(), mine.reload()]);
    } catch (e) {
      Alert.alert(event.title, errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  if (events.loading && !events.data) return <Loading />;
  if (events.error && !events.data) return <ErrorView message={events.error} onRetry={events.reload} />;

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16 }}
      data={events.data ?? []}
      keyExtractor={(item) => item.id}
      refreshControl={<RefreshControl refreshing={events.refreshing} onRefresh={() => { void events.refresh(); void mine.reload(); }} />}
      ListEmptyComponent={<EmptyView message="No upcoming events." />}
      renderItem={({ item }) => {
        const going = registered.has(item.id);
        const full = !!item.maxCapacity && item.currentRsvp >= item.maxCapacity && !going;
        return (
          <View style={{ backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12 }}>
            <Text style={{ fontSize: 16, fontWeight: 'bold' }}>{item.title}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
              <Ionicons name="calendar-outline" size={16} color={colors.muted} />
              <Text style={{ color: colors.muted, marginLeft: 8 }}>
                {formatDate(item.date)}{item.time ? `, ${item.time}${item.endTime ? `–${item.endTime}` : ''}` : ''}
              </Text>
            </View>
            {item.location ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                <Ionicons name="location-outline" size={16} color={colors.muted} />
                <Text style={{ color: colors.muted, marginLeft: 8 }}>{item.location}</Text>
              </View>
            ) : null}
            {item.description ? <Text style={{ marginTop: 8 }}>{item.description}</Text> : null}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {item.currentRsvp}{item.maxCapacity ? ` / ${item.maxCapacity}` : ''} going
              </Text>
              <TouchableOpacity
                disabled={busy === item.id || full}
                onPress={() => toggle(item)}
                style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8, backgroundColor: going ? '#fee2e2' : full ? colors.border : colors.primary, opacity: busy === item.id ? 0.6 : 1 }}
              >
                <Text style={{ fontWeight: 'bold', color: going ? colors.danger : full ? colors.muted : '#fff' }}>
                  {going ? 'Cancel sign-up' : full ? 'Full' : 'Sign up'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        );
      }}
    />
  );
}
