import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getReadingForDate, formatReadingForNotification, toDateKey } from '../data/readingPlan';

// ── Permission ───────────────────────────────────────────────────────────────

export async function requestNotificationPermissions() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('bible-alarm', {
      name: 'Bible Reading Alarms',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#7C3AED',
      sound: 'default',
      enableVibrate: true,
      showBadge: true,
    });
  }
  const { status } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true },
  });
  return status === 'granted';
}

// ── Schedule ─────────────────────────────────────────────────────────────────

/**
 * Schedules individual per-day notifications for the next `daysAhead` days,
 * for every enabled alarm.  Any previous notifications are cancelled first.
 *
 * @param {Array}  alarms    Array from storage.getAlarms()
 * @param {number} daysAhead How many future days to schedule (default 90)
 */
export async function scheduleAlarmNotifications(alarms, daysAhead = 90) {
  await Notifications.cancelAllScheduledNotificationsAsync();

  const enabledAlarms = alarms.filter(a => a.enabled);
  if (enabledAlarms.length === 0) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < daysAhead; i++) {
    const day = new Date(today);
    day.setDate(today.getDate() + i);

    const reading = getReadingForDate(day);
    const body    = reading
      ? formatReadingForNotification(reading)
      : "Open the app to see today's Bible reading.";

    for (const alarm of enabledAlarms) {
      const trigger = new Date(day);
      trigger.setHours(alarm.hour, alarm.minute, 0, 0);

      // Skip if the trigger is in the past
      if (trigger <= new Date()) continue;

      await Notifications.scheduleNotificationAsync({
        content: {
          title: '📖 Bible Reading Time',
          body,
          sound: 'default',
          data: {
            source:    'alarm',
            dateKey:   toDateKey(day),
            openMedia: true,
          },
        },
        trigger: { date: trigger },
      });
    }
  }
}

/** Cancel every scheduled notification for this app. */
export async function cancelAllAlarmNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/** Returns how many notifications are currently scheduled. */
export async function getScheduledCount() {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  return all.length;
}

/**
 * Call this when the app is opened to ensure we always have at least 30 days
 * of notifications queued up. Re-schedules quietly in the background.
 */
export async function ensureNotificationsScheduled(alarms) {
  const count = await getScheduledCount();
  const enabledCount = alarms.filter(a => a.enabled).length;
  // If fewer than 30 days × number of alarms remain, reschedule
  if (enabledCount > 0 && count < enabledCount * 30) {
    await scheduleAlarmNotifications(alarms, 90);
  }
}
