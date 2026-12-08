// E3 · Account settings
// Email (read-only, from Clerk in production), editable display name, an initials
// avatar, and Delete Account in destructive red. Units moved to Preferences (E8) —
// this screen no longer carries a measurement toggle. (No "Change photo": a custom
// avatar needs the native image picker, deferred to a later build — an initials
// avatar is the v1, with no dead "coming soon" affordance.)
import { useRef, useState, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/navigation/Screen';
import { Avatar } from '@/components/display/Avatar';
import { Card } from '@/components/display/Card';
import { LoadFailedNotice } from '@/components/display/LoadFailedNotice';
import { SettingsList } from '@/components/display/SettingsList';
import { Button } from '@/components/forms/Button';
import { TextField } from '@/components/forms/TextField';
import { showToast } from '@/components/display/toastStore';
import { Text } from '@/components/primitives/Text';
import { color, space } from '@/lib/design/tokens';
import { useUserProfileRead } from '@/lib/data';
import { storeInSession } from '@/lib/data/session';
import { useUserStore } from '@/lib/data/userStore';
import { api } from '@/lib/api';
import { usePushOnce } from '@/lib/nav';
import { queueSession, subscribe } from '@/lib/offline/queue';

export default function AccountScreen() {
  const { t } = useTranslation();
  const { pushOnce } = usePushOnce();
  const { data: profile, isLoading, error, refetch } = useUserProfileRead();
  // The profile can land after mount; until the user types, the field follows it.
  const [draft, setName] = useState<string | null>(null);
  const name = draft ?? profile.name;
  const [saving, setSaving] = useState(false);

  // The typed name belongs to the session it was typed in: a new one starts from its
  // own saved name, and a save answered after it counts for nothing.
  const session = useSyncExternalStore(subscribe, queueSession);
  const [typedIn, setTypedIn] = useState(session);
  if (typedIn !== session) {
    setTypedIn(session);
    setName(null);
    setSaving(false);
  }
  const dirty = name.trim().length > 0 && name.trim() !== profile.name;

  // Persist the display name (AUDIT_REPORT.md M7). The store takes it only once the
  // server has: the store is not kept across launches, and the next profile read
  // would put the old name back. A failed save keeps the typed name to try again;
  // a save answered after the account changed, or failed after it, says nothing.
  // `saving` disables Save only on the next render, so a second tap in the same frame
  // would send the name again and show a second toast. Keyed by session, so a save left
  // over from the last one never holds up the next session's own.
  const sendingIn = useRef<number | null>(null);
  const save = async () => {
    if (sendingIn.current === session) return;
    sendingIn.current = session;
    setSaving(true);
    const sentIn = session;
    const next = name.trim();
    try {
      await storeInSession(api.profile.update({ display_name: next }), () => {
        useUserStore.getState().setProfile({ name: next });
        showToast({ message: t('settings.accountDetails.nameUpdated'), tone: 'success' });
      });
    } catch {
      showToast({ message: t('settings.accountDetails.nameNotSaved'), tone: 'error' });
    } finally {
      // The next session's own save may be running by now.
      if (queueSession() === sentIn) setSaving(false);
      if (sendingIn.current === sentIn) sendingIn.current = null;
    }
  };

  return (
    <Screen
      variant="floating"
      eyebrow={t('settings.accountEyebrow')}
      title={t('settings.account')}
      showBack contentStyle={{ gap: space.xl }}
      footer={<Button title={t('common.save')} onPress={save} disabled={!dirty || saving} loading={saving} />}
    >
      {!isLoading && error ? <LoadFailedNotice message={t('settings.accountDetails.loadFailed')} onRetry={refetch} /> : null}

      {/* Identity card — the design's elevated header. It shows only what the
          app actually knows: the avatar and the name being edited. Member-since
          and days-logged are in UI_PASS_GAPS.md (no source). */}
      <Card variant="elevated">
        <View style={{ alignItems: 'center', gap: space.md }}>
          <Avatar name={name} size={84} />
          {name.trim() ? (
            <Text variant="statMedium" color={color.label} numberOfLines={1}>
              {name}
            </Text>
          ) : null}
        </View>
      </Card>

      <TextField label={t('settings.accountDetails.displayName')} value={name} onChangeText={setName} autoCapitalize="words" />
      <View style={{ gap: space.xs }}>
        <SettingsList rows={[{ icon: 'mail-outline', label: t('settings.accountDetails.email'), value: profile.email, kind: 'plain' }]} />

        <SettingsList
          rows={[
            {
              icon: 'trash-outline',
              label: t('settings.accountDetails.deleteAccount'),
              destructive: true,
              onPress: () => pushOnce('/profile/delete-account'),
            },
          ]}
        />
      </View>
    </Screen>
  );
}
