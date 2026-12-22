import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export const colors = {
  primary: '#4f46e5',
  text: '#111827',
  muted: '#6b7280',
  border: '#e5e7eb',
  background: '#f3f4f6',
  danger: '#dc2626',
  success: '#10b981',
};

export function Loading() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

/** Shown when a request fails, with a way to try again. */
export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={{ padding: 24, alignItems: 'center' }}>
      <Ionicons name="cloud-offline-outline" size={40} color={colors.muted} />
      <Text style={{ color: colors.text, textAlign: 'center', marginTop: 12 }}>{message}</Text>
      {onRetry ? (
        <TouchableOpacity onPress={onRetry} style={{ marginTop: 16, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.primary }}>
          <Text style={{ color: '#fff', fontWeight: 'bold' }}>Try again</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function EmptyView({ message }: { message: string }) {
  return (
    <View style={{ padding: 32, alignItems: 'center' }}>
      <Text style={{ color: colors.muted, textAlign: 'center' }}>{message}</Text>
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={[{ backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 }, style]}>
      {children}
    </View>
  );
}

export function PrimaryButton({ title, onPress, disabled, loading, color = colors.primary }: {
  title: string; onPress: () => void; disabled?: boolean; loading?: boolean; color?: string;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      style={{ backgroundColor: color, padding: 14, borderRadius: 8, alignItems: 'center', opacity: disabled || loading ? 0.6 : 1 }}
    >
      {loading ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 16 }}>{title}</Text>}
    </TouchableOpacity>
  );
}

export type Action = { title: string; icon: keyof typeof Ionicons.glyphMap; color: string; bg: string; onPress: () => void };

/** The grid of shortcut buttons on each dashboard. */
export function ActionGrid({ actions }: { actions: Action[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
      {actions.map((action) => (
        <TouchableOpacity
          key={action.title}
          onPress={action.onPress}
          accessibilityRole="button"
          style={{ width: '48%', backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, alignItems: 'center' }}
        >
          <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: action.bg, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <Ionicons name={action.icon} size={24} color={action.color} />
          </View>
          <Text style={{ fontWeight: 'bold', textAlign: 'center' }}>{action.title}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function Stat({ icon, color, value, label }: { icon: keyof typeof Ionicons.glyphMap; color: string; value: string; label: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#fff', padding: 16, borderRadius: 12, marginHorizontal: 4, alignItems: 'center' }}>
      <Ionicons name={icon} size={28} color={color} />
      <Text style={{ fontWeight: 'bold', marginTop: 8 }}>{value}</Text>
      <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>{label}</Text>
    </View>
  );
}

export function formatDate(value?: string | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}
