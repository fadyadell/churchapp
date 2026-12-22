import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../store/auth.store';
import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import { Loading } from '../components/ui';
import type { RootStackParamList } from './types';
import LessonsListScreen from '../screens/lessons/LessonsListScreen';
import LessonDetailScreen from '../screens/lessons/LessonDetailScreen';
import TasksListScreen from '../screens/tasks/TasksListScreen';
import TaskDetailScreen from '../screens/tasks/TaskDetailScreen';
import EventsListScreen from '../screens/events/EventsListScreen';
import LeaderboardScreen from '../screens/gamification/LeaderboardScreen';
import QRScannerScreen from '../screens/attendance/QRScannerScreen';
import ChildDetailScreen from '../screens/dashboards/ChildDetailScreen';
import ChangePasswordScreen from '../screens/profile/ChangePasswordScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { isLoading, user, hydrate } = useAuthStore();

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  if (isLoading) return <Loading />;

  if (!user) {
    return (
      <NavigationContainer>
        <AuthNavigator />
      </NavigationContainer>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerBackTitle: 'Back' }}>
        {user.forcePasswordChange ? (
          // A one-time password must be replaced before anything else.
          <Stack.Screen
            name="ChangePassword"
            component={ChangePasswordScreen}
            initialParams={{ forced: true }}
            options={{ title: 'Choose a new password' }}
          />
        ) : (
          <>
            <Stack.Screen name="Main" component={MainNavigator} options={{ headerShown: false }} />
            <Stack.Screen name="Lessons" component={LessonsListScreen} />
            <Stack.Screen name="LessonDetail" component={LessonDetailScreen} options={({ route }) => ({ title: route.params.title ?? 'Lesson' })} />
            <Stack.Screen name="Tasks" component={TasksListScreen} />
            <Stack.Screen name="TaskDetail" component={TaskDetailScreen} options={({ route }) => ({ title: route.params.title ?? 'Task' })} />
            <Stack.Screen name="Events" component={EventsListScreen} />
            <Stack.Screen name="Leaderboard" component={LeaderboardScreen} />
            <Stack.Screen name="QRScanner" component={QRScannerScreen} options={{ title: 'Scan QR code' }} />
            <Stack.Screen name="ChildDetail" component={ChildDetailScreen} options={({ route }) => ({ title: route.params.name ?? 'Child' })} />
            <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} options={{ title: 'Change password' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
