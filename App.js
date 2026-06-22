import React, { useEffect, useRef, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';

import TodayScreen  from './src/screens/TodayScreen';
import AlarmsScreen from './src/screens/AlarmsScreen';
import MediaScreen  from './src/screens/MediaScreen';

import { getAlarms } from './src/utils/storage';
import { ensureNotificationsScheduled, requestNotificationPermissions } from './src/utils/notifications';

// ── Notification handler (foreground) ──────────────────────────────────────
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert:  true,
    shouldPlaySound:  true,
    shouldSetBadge:   false,
  }),
});

const Tab = createBottomTabNavigator();

export default function App() {
  const [autoPlay,    setAutoPlay]    = useState(false);
  const notifListener = useRef(null);
  const responseListener = useRef(null);
  const navigationRef    = useRef(null);

  useEffect(() => {
    bootstrap();

    // Listener: notification received while app is OPEN
    notifListener.current = Notifications.addNotificationReceivedListener(() => {
      // Nothing special needed; the notification body already shows chapters
    });

    // Listener: user TAPPED the notification
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      const data = response.notification.request.content.data;
      if (data?.source === 'alarm') {
        // Navigate to Media tab and auto-play
        navigationRef.current?.navigate('Media');
        setAutoPlay(true);
        setTimeout(() => setAutoPlay(false), 3000);
      }
    });

    return () => {
      notifListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);

  async function bootstrap() {
    await requestNotificationPermissions();
    const alarms = await getAlarms();
    await ensureNotificationsScheduled(alarms);
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <StatusBar style="light" backgroundColor="#0F0A1E" />
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle:      { backgroundColor: '#0F0A1E', elevation: 0, shadowOpacity: 0 },
          headerTintColor:  '#F3F4F6',
          headerTitleStyle: { fontWeight: '700', fontSize: 18 },
          tabBarStyle: {
            backgroundColor: '#0F0A1E',
            borderTopColor:  '#1A0F2E',
            borderTopWidth:  1,
            height:          62,
            paddingBottom:   8,
          },
          tabBarActiveTintColor:   '#7C3AED',
          tabBarInactiveTintColor: '#4B3080',
          tabBarIcon: ({ focused, color, size }) => {
            const icons = {
              Today:  focused ? 'book'          : 'book-outline',
              Alarms: focused ? 'alarm'         : 'alarm-outline',
              Media:  focused ? 'musical-notes' : 'musical-notes-outline',
            };
            return <Ionicons name={icons[route.name]} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen
          name="Today"
          component={TodayScreen}
          options={{ title: '📖 Today', headerTitle: "Today's Reading" }}
        />
        <Tab.Screen
          name="Alarms"
          component={AlarmsScreen}
          options={{ title: '⏰ Alarms', headerTitle: 'Alarm Settings' }}
        />
        <Tab.Screen
          name="Media"
          options={{ title: '🎵 Media', headerTitle: 'Alarm Media' }}
        >
          {() => <MediaScreen shouldAutoPlay={autoPlay} />}
        </Tab.Screen>
      </Tab.Navigator>
    </NavigationContainer>
  );
}
