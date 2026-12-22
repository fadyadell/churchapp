import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput } from 'react-native';
import type { ScreenProps } from '../../navigation/types';
import api, { errorMessage } from '../../services/api';
import { useAuthStore } from '../../store/auth.store';
import { useApi } from '../../hooks';
import { Card, colors, ErrorView, formatDate, Loading, PrimaryButton } from '../../components/ui';
import { SUBMISSION_LABEL, TaskItem } from './TasksListScreen';

/** A task's details; students write and send their answer here. */
export default function TaskDetailScreen({ route, navigation }: ScreenProps<'TaskDetail'>) {
  const { id } = route.params;
  const isStudent = useAuthStore((s) => s.user?.role === 'student');
  // The list carries the student's own submission; the single-task route does not.
  const { data, error, loading, reload } = useApi<TaskItem[]>('/tasks', { refetchOnFocus: false });
  const task = data?.find((t) => t.id === id);
  const submission = task?.submissions?.[0];
  const [answer, setAnswer] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (submission?.content) setAnswer(submission.content);
  }, [submission?.content]);

  const locked = submission ? ['approved', 'accepted'].includes(submission.status) : false;
  const overdue = !!task?.dueDate && new Date(task.dueDate).getTime() < Date.now();

  const submit = async () => {
    if (!answer.trim()) {
      Alert.alert('Your answer is empty', 'Write your answer before sending it.');
      return;
    }
    setSending(true);
    try {
      await api.post(`/tasks/${id}/submit`, { content: answer.trim() });
      Alert.alert('Sent', 'Your teacher will review your answer.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (e) {
      Alert.alert('Could not send your answer', errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;
  if (!task) return <ErrorView message="This task is no longer available." />;

  const state = submission ? SUBMISSION_LABEL[submission.status] ?? { label: submission.status, color: colors.muted } : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: 16 }}>
        <Card>
          <Text style={{ fontSize: 20, fontWeight: 'bold' }}>{task.title}</Text>
          {task.dueDate ? <Text style={{ color: overdue ? colors.danger : colors.muted, marginTop: 4 }}>Due {formatDate(task.dueDate)}</Text> : null}
          {task.description ? <Text style={{ marginTop: 12, fontSize: 16, lineHeight: 22 }}>{task.description}</Text> : null}
          <Text style={{ color: colors.success, fontWeight: 'bold', marginTop: 12 }}>+{task.xpReward} XP • +{task.pointsReward} points</Text>
        </Card>

        {state ? (
          <Card>
            <Text style={{ fontWeight: 'bold', color: state.color }}>{state.label}</Text>
            {submission?.feedback ? <Text style={{ marginTop: 6 }}>Teacher's note: {submission.feedback}</Text> : null}
          </Card>
        ) : null}

        {isStudent ? (
          locked ? null : (
            <>
              <Text style={{ fontWeight: 'bold', marginBottom: 8 }}>Your answer</Text>
              <TextInput
                value={answer}
                onChangeText={setAnswer}
                multiline
                placeholder="Write your answer here"
                style={{ backgroundColor: '#fff', borderRadius: 12, padding: 16, minHeight: 140, textAlignVertical: 'top', marginBottom: 16, borderWidth: 1, borderColor: colors.border }}
              />
              <PrimaryButton title={submission ? 'Send again' : 'Send answer'} onPress={submit} loading={sending} />
            </>
          )
        ) : (
          <Card><Text style={{ color: colors.muted }}>Review submissions on the JoyfulPath website.</Text></Card>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
