import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, TouchableOpacity } from 'react-native';
import type { ScreenProps } from '../../navigation/types';
import api, { errorMessage } from '../../services/api';
import { useAuthStore } from '../../store/auth.store';
import { Card, colors, PrimaryButton } from '../../components/ui';

const inputStyle = { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 12, backgroundColor: '#f9fafb', marginBottom: 12 } as const;

/** Change the password. With a one-time password (forced), the current one is not asked for. */
export default function ChangePasswordScreen({ route, navigation }: ScreenProps<'ChangePassword'>) {
  const forced = !!route.params?.forced;
  const { setToken, updateUser, logout } = useAuthStore();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!forced && !current) return Alert.alert('Change password', 'Enter your current password.');
    if (next.length < 8) return Alert.alert('Change password', 'The new password needs at least 8 characters.');
    if (next !== confirm) return Alert.alert('Change password', 'The two new passwords do not match.');
    setSaving(true);
    try {
      const res = await api.post('/auth/change-password', forced ? { password: next } : { password: next, currentPassword: current });
      if (res.data?.access_token) await setToken(res.data.access_token);
      await updateUser({ forcePasswordChange: false });
      Alert.alert('Password changed', 'Use your new password next time you sign in.');
      if (!forced) navigation.goBack();
    } catch (e) {
      Alert.alert('Could not change the password', errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16 }}>
        <Card>
          {forced ? (
            <Text style={{ marginBottom: 16 }}>
              You signed in with a one-time password. Choose your own password to continue.
            </Text>
          ) : (
            <TextInput placeholder="Current password" secureTextEntry value={current} onChangeText={setCurrent} style={inputStyle} />
          )}
          <TextInput placeholder="New password (at least 8 characters)" secureTextEntry value={next} onChangeText={setNext} style={inputStyle} />
          <TextInput placeholder="New password again" secureTextEntry value={confirm} onChangeText={setConfirm} style={inputStyle} />
          <PrimaryButton title="Save new password" onPress={save} loading={saving} />
        </Card>
        {forced ? (
          <TouchableOpacity onPress={() => void logout()} style={{ alignItems: 'center', marginTop: 8 }}>
            <Text style={{ color: colors.danger }}>Sign out</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
