import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import api, { API_URL, errorMessage } from '../../services/api';
import { displayNameOf, Role, useAuthStore } from '../../store/auth.store';
import { useApi } from '../../hooks';
import { Card, colors, ErrorView, Loading, PrimaryButton } from '../../components/ui';

interface Me {
  id: string;
  username: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  displayName?: string | null;
  phone?: string | null;
  role: Role;
  totalXp?: number;
  totalPoints?: number;
}

const ROLE_LABEL: Record<string, string> = { admin: 'Admin', priest: 'Priest', instructor: 'Instructor', parent: 'Parent', student: 'Student' };

function Field({ label, value, onChangeText, keyboardType }: {
  label: string; value: string; onChangeText: (v: string) => void; keyboardType?: 'default' | 'email-address' | 'phone-pad';
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={{ color: colors.muted, marginBottom: 4 }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
        style={{ borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, backgroundColor: '#f9fafb' }}
      />
    </View>
  );
}

export default function ProfileScreen() {
  const navigation = useNavigation();
  const { logout, updateUser } = useAuthStore();
  const { data, error, loading, refreshing, refresh, reload, setData } = useApi<Me>('/users/me');
  const [form, setForm] = useState({ firstName: '', lastName: '', displayName: '', email: '', phone: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) {
      setForm({
        firstName: data.firstName ?? '',
        lastName: data.lastName ?? '',
        displayName: data.displayName ?? '',
        email: data.email ?? '',
        phone: data.phone ?? '',
      });
    }
  }, [data]);

  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const save = async () => {
    if (!data) return;
    if (!form.firstName.trim() || !form.lastName.trim()) {
      Alert.alert('Profile', 'First and last name are required.');
      return;
    }
    setSaving(true);
    try {
      const body = {
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        displayName: form.displayName.trim() || null,
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
      };
      const res = await api.patch<Me>(`/users/${data.id}`, body);
      setData(res.data);
      await updateUser({ firstName: res.data.firstName, lastName: res.data.lastName, displayName: res.data.displayName, email: res.data.email });
      Alert.alert('Profile', 'Your changes are saved.');
    } catch (e) {
      Alert.alert('Could not save', errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert('Sign out', 'Do you want to sign out of JoyfulPath on this phone?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  if (loading && !data) return <Loading />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.background }}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        {error && !data ? <ErrorView message={error} onRetry={reload} /> : null}
        {data ? (
          <>
            <Card style={{ alignItems: 'center' }}>
              <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: '#e0e7ff', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                <Ionicons name="person" size={36} color={colors.primary} />
              </View>
              <Text style={{ fontSize: 20, fontWeight: 'bold' }}>{displayNameOf(data)}</Text>
              <Text style={{ color: colors.muted }}>@{data.username} • {ROLE_LABEL[data.role] ?? data.role}</Text>
              {data.role === 'student' ? (
                <Text style={{ color: colors.success, marginTop: 4, fontWeight: 'bold' }}>{data.totalXp ?? 0} XP • {data.totalPoints ?? 0} points</Text>
              ) : null}
            </Card>

            <Card>
              <Text style={{ fontSize: 16, fontWeight: 'bold', marginBottom: 12 }}>Your details</Text>
              <Field label="First name" value={form.firstName} onChangeText={set('firstName')} />
              <Field label="Last name" value={form.lastName} onChangeText={set('lastName')} />
              <Field label="Display name" value={form.displayName} onChangeText={set('displayName')} />
              <Field label="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" />
              <Field label="Phone" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
              <PrimaryButton title="Save changes" onPress={save} loading={saving} />
            </Card>
          </>
        ) : null}

        <TouchableOpacity onPress={() => navigation.navigate('ChangePassword')} style={{ backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="key-outline" size={22} color={colors.text} />
          <Text style={{ flex: 1, marginLeft: 12, fontWeight: 'bold' }}>Change password</Text>
          <Ionicons name="chevron-forward" size={22} color="#9ca3af" />
        </TouchableOpacity>
        <TouchableOpacity onPress={confirmLogout} style={{ backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="log-out-outline" size={22} color={colors.danger} />
          <Text style={{ flex: 1, marginLeft: 12, fontWeight: 'bold', color: colors.danger }}>Sign out</Text>
        </TouchableOpacity>
        <Text style={{ color: colors.muted, fontSize: 11, textAlign: 'center', marginTop: 8 }}>Server: {API_URL}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
