// Row 10 · Reschedules Lume's reminders at most once per local day. Reads the
// permission through device.ts and never prompts. If applySchedule rejects, the
// call rejects without a new day key, so the next call tries again.
// startDailySchedule is the one call the root layout makes: now and on every foreground.
import { AppState } from 'react-native';

import { deviceTimeZone } from '@/lib/api';
import { fetchWeekLogs } from '@/lib/data/hooks';
import { queueAccount, queueSession } from '@/lib/offline/queue';
import { hydrateNotificationSettings, useSettingsStore } from '@/lib/settings/store';
import { deleteItem, getItem, setItem, STORAGE_KEYS } from '@/lib/storage/secureStore';
import { applySchedule, clearReminders, notificationPermission } from './device';
import { localMealTimes } from './mealTimes';
import { scheduleNotifications } from './schedule';
import type { MealLogTimes, NotificationSettings } from './types';

export type DailyScheduleInput = {
  now: Date;
  timeZone: string;
  settings: NotificationSettings;
  mealLogTimes: MealLogTimes;
  lastDayKey: string | null;
};

/** The zone reminders are planned in: the device's, or UTC when it can't be read. */
const notificationTimeZone = (): string => deviceTimeZone() ?? 'UTC';

/** The local date in the zone as YYYY-MM-DD (en-CA formats dates that way). */
const dayKey = (now: Date, timeZone: string) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(now);

/** For the session going on now: true once it has ended or the account has changed. */
function watchSession(): () => boolean {
  const startedIn = queueSession();
  return () => queueSession() !== startedIn;
}

/** Returns the day key for `now`; schedules only on a new day with permission granted,
 *  and in the session that asked. One that ends meanwhile leaves no reminders. */
export async function ensureDailySchedule(input: DailyScheduleInput): Promise<string> {
  const { now, timeZone, settings, mealLogTimes, lastDayKey } = input;
  const hasLeft = watchSession();
  const key = dayKey(now, timeZone);
  if (key === lastDayKey) return key;
  if ((await notificationPermission()) && !hasLeft()) {
    await applySchedule(scheduleNotifications(now, timeZone, settings, mealLogTimes));
    if (hasLeft()) await clearReminders();
  }
  return key;
}

let running: Promise<void> | null = null;
// The session that asked to reschedule, while no run has started since.
let changedIn: number | null = null;
const isChanged = () => changedIn === queueSession();

/** Loads the saved settings and day key, then runs ensureDailySchedule. The day key
 *  is saved only when no change came meanwhile. Stops when its session ends: the settings
 *  and the day key are cleared then. */
async function runOnce(): Promise<void> {
  const hasLeft = watchSession();
  if (isChanged()) {
    changedIn = null;
    await deleteItem(STORAGE_KEYS.notificationDayKey);
    if (hasLeft()) return;
  }
  if (!(await hydrateNotificationSettings()) || hasLeft()) return;
  const timeZone = notificationTimeZone();
  // A failed read (offline, signed out) falls back to the default meal times.
  const logs = await fetchWeekLogs().then((days) => days.flat(), () => []);
  const lastDayKey = await getItem(STORAGE_KEYS.notificationDayKey);
  if (hasLeft()) return;
  const key = await ensureDailySchedule({
    now: new Date(),
    timeZone,
    settings: useSettingsStore.getState().notifications,
    mealLogTimes: localMealTimes(logs, timeZone),
    lastDayKey,
  });
  if (!hasLeft() && !isChanged()) await setItem(STORAGE_KEYS.notificationDayKey, key);
}

/** Runs once, and again for a change made, or an account signed in, during a run. The day key is saved only after
 *  a successful run, so a failed schedule, or settings that could not be read, retries on
 *  the next call. Overlapping calls share one run. Never throws. */
export function runDailySchedule(): Promise<void> {
  running ??= (async () => {
    let account: string | undefined;
    do {
      account = queueAccount();
      await runOnce().catch(() => undefined);
    } while (isChanged() || (queueAccount() ?? account) !== account);
    running = null;
  })();
  return running;
}

/** Reschedules today even if today already ran, e.g. after a settings change. */
export function rescheduleToday(): Promise<void> {
  changedIn = queueSession();
  return runDailySchedule();
}

/** Runs runDailySchedule now and each time the app becomes active. Returns the unsubscribe. */
export function startDailySchedule(): () => void {
  void runDailySchedule();
  const sub = AppState.addEventListener('change', (next) => {
    if (next === 'active') void runDailySchedule();
  });
  return () => sub.remove();
}
