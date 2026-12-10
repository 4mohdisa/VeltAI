// Row 10b · The Notifications group on Settings: one switch per category and the
// quiet hours. Reads and saves the Row 10a settings through the settings store;
// promotional is its own opt in and starts off. A saved change reschedules the
// device's reminders when notification permission is already granted. Quiet
// hours open a sheet with a start and an end, each saved as it changes.
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SettingsList, type SettingsRowProps } from '@/components/display/SettingsList';
import { showToast } from '@/components/display/toastStore';
import { Stepper } from '@/components/forms/Stepper';
import { BottomSheet } from '@/components/navigation/BottomSheet';
import { space } from '@/lib/design/tokens';
import { formatTime } from '@/lib/formatting';
import { rescheduleToday } from '@/lib/notifications/daily';
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  type LocalMinutes,
  type NotificationCategory,
  type NotificationSettings,
  type QuietHours,
} from '@/lib/notifications/types';
import { hydrateNotificationSettings, useSettingsStore } from '@/lib/settings/store';
import { recordFeatureUse } from '@/lib/feedback/featureUse';
import { queueSession } from '@/lib/offline/queue';

const CATEGORIES: { category: NotificationCategory; icon: string }[] = [
  { category: 'meal_reminder', icon: 'restaurant-outline' },
  { category: 'workout_reminder', icon: 'barbell-outline' },
  { category: 'streak_at_risk', icon: 'flame-outline' },
  { category: 'weekly_summary', icon: 'calendar-outline' },
  { category: 'promotional', icon: 'notifications-outline' },
];

const clock = (min: LocalMinutes) => formatTime(new Date(2000, 0, 1, 0, min));

const QUIET_STEP: LocalMinutes = 15;
const LAST_QUIET_TIME: LocalMinutes = 24 * 60 - QUIET_STEP;

export function NotificationSettingsList() {
  const { t } = useTranslation();
  const settings = useSettingsStore((s) => s.notifications);
  const setNotifications = useSettingsStore((s) => s.setNotifications);
  const quiet = settings.quietHours;
  // Times picked in the sheet but not saved, so an equal start and end can show its
  // error; null while the sheet is closed. The rest come from the store, or from the
  // default window when none is saved, so the first change saves a full one.
  const [draft, setDraft] = useState<Partial<QuietHours> | null>(null);
  const editing = draft && { ...(quiet ?? DEFAULT_NOTIFICATION_SETTINGS.quietHours), ...draft };

  // Until the saved settings are read the switches show defaults, so nothing saves yet.
  // A failed read still settles: the store reads again before it saves a change.
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    void hydrateNotificationSettings().finally(() => setLoaded(true));
  }, []);

  // The settings before the first change still being saved, and how many are. A refused
  // change puts these back, not the screen at its own tap, which may hold another change
  // still being saved.
  const beforeSaving = useRef<NotificationSettings | null>(null);
  const saving = useRef(0);

  // The daily schedule reschedules only when permission is already granted and never prompts.
  // A change the device does not store is undone and told, in the session it was made in.
  const save = (patch: Partial<NotificationSettings>) => {
    if (!loaded) return;
    const session = queueSession();
    beforeSaving.current ??= settings;
    saving.current += 1;
    void setNotifications(patch).then((isStored) => {
      const before = beforeSaving.current;
      saving.current -= 1;
      // A later change still saving writes this one too, so its result decides.
      if (saving.current > 0) return;
      beforeSaving.current = null;
      if (isStored || queueSession() !== session || !before) return;
      void setNotifications(before);
      void rescheduleToday();
      showToast({ message: t('notifications.saveFailed'), tone: 'error' });
    });
    recordFeatureUse('notifications');
    void rescheduleToday();
  };
  const patchFor = (category: NotificationCategory, on: boolean): Partial<NotificationSettings> =>
    category === 'promotional' ? { promotionalOptIn: on } : { enabled: { ...settings.enabled, [category]: on } };
  const toggle = (category: NotificationCategory, on: boolean) => save(patchFor(category, on));
  const setQuiet = (edge: keyof QuietHours, min: LocalMinutes) => {
    if (!editing) return;
    const next = { ...editing, [edge]: min };
    const isValid = next.start !== next.end;
    setDraft(isValid ? {} : { ...draft, [edge]: min });
    if (isValid) save({ quietHours: next });
  };
  const quietStepper = (edge: keyof QuietHours, hours: QuietHours) => (
    <Stepper
      label={t(`notifications.quietHours.${edge}`)}
      value={hours[edge]}
      max={LAST_QUIET_TIME}
      step={QUIET_STEP}
      wrap
      formatValue={clock}
      onChange={(min) => setQuiet(edge, min)}
      error={edge === 'end' && hours.start === hours.end ? t('notifications.quietHours.sameTime') : undefined}
      testID={`quiet-hours-${edge}`}
    />
  );

  const rows: SettingsRowProps[] = CATEGORIES.map(({ category, icon }) => ({
    icon,
    label: t(`notifications.${category}.label`),
    kind: 'toggle',
    switchValue: category === 'promotional' ? settings.promotionalOptIn : settings.enabled[category],
    disabled: !loaded,
    onToggle: (on) => toggle(category, on),
  }));
  rows.push({
    icon: 'moon-outline',
    label: t('notifications.quietHours.label'),
    value: quiet ? t('notifications.quietHours.value', { start: clock(quiet.start), end: clock(quiet.end) }) : undefined,
    onPress: () => setDraft({}),
    disabled: !loaded,
  });

  return (
    <>
      <SettingsList title={t('settings.notifications')} rows={rows} />
      <BottomSheet
        visible={editing !== null}
        onClose={() => setDraft(null)}
        title={t('notifications.quietHours.label')}
        testID="quiet-hours-sheet"
      >
        {editing ? (
          <View style={{ gap: space.xl }}>
            {quietStepper('start', editing)}
            {quietStepper('end', editing)}
          </View>
        ) : null}
      </BottomSheet>
    </>
  );
}
