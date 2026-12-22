import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../store/auth.store';
import StudentDashboard from '../screens/dashboards/StudentDashboard';
import ParentDashboard from '../screens/dashboards/ParentDashboard';
import InstructorDashboard from '../screens/dashboards/InstructorDashboard';
import AdminDashboard from '../screens/dashboards/AdminDashboard';
import NotificationsScreen from '../screens/notifications/NotificationsScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import { colors } from '../components/ui';

const Tab = createBottomTabNavigator();

const ICONS: Record<string, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
  Home: ['home', 'home-outline'],
  Notifications: ['notifications', 'notifications-outline'],
  Profile: ['person', 'person-outline'],
};

function dashboardFor(role?: string) {
  switch (role) {
    case 'student': return StudentDashboard;
    case 'parent': return ParentDashboard;
    case 'instructor': return InstructorDashboard;
    default: return AdminDashboard; // admin and priest
  }
}

export default function MainNavigator() {
  const role = useAuthStore((s) => s.user?.role);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const [on, off] = ICONS[route.name] ?? ['ellipse', 'ellipse-outline'];
          return <Ionicons name={focused ? on : off} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: 'gray',
        headerTitleStyle: { fontWeight: 'bold' },
      })}
    >
      <Tab.Screen name="Home" component={dashboardFor(role)} options={{ title: 'JoyfulPath' }} />
      <Tab.Screen name="Notifications" component={NotificationsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
