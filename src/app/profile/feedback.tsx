// Help and feedback (PHASE3_ROWS.md row 10, PHASE4_ROWS.md row 14a). A category,
// a message, and an opt-in switch for the app version and device model; then a
// feature rating, which the same switch covers, and My feedback. Sends only what
// is shown here: no logs, headers, tokens or email.
import { useRef, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import * as Device from 'expo-device';

import { Screen } from '@/components/navigation/Screen';
import { SettingsList } from '@/components/display/SettingsList';
import { showToast } from '@/components/display/toastStore';
import { FeatureRatingForm } from '@/components/feedback/FeatureRatingForm';
import { MyFeedback } from '@/components/feedback/MyFeedback';
import { Button } from '@/components/forms/Button';
import { SegmentedField } from '@/components/forms/SegmentedField';
import { TextField } from '@/components/forms/TextField';
import { api, type FeedbackCategory, type FeedbackDeviceFields, type FeedbackItem } from '@/lib/api';
import { VERSION_LABEL } from '@/lib/appVersion';
import { useApi } from '@/lib/data/gymSchedule';
import { isText, listOf, orNull, withFields } from '@/lib/data/gymShapes';
import { isSaved, readInSession, storeInSession } from '@/lib/data/session';
import { space } from '@/lib/design/tokens';
import { FEEDBACK_CATEGORY_KEY, MAX_FEEDBACK_TEXT } from '@/lib/feedback/copy';
import { FEATURE_KEYS } from '@/lib/feedback/features';
import { closeOrFallback } from '@/lib/nav';
import { queueSession, subscribe } from '@/lib/offline/queue';
import { useSettingsStore } from '@/lib/settings/store';

const MAX_FIELD = 64;
const CATEGORIES: FeedbackCategory[] = ['bug', 'idea', 'account', 'other'];

const isItem = withFields({ id: isText, created_at: isText });
const isMessage = withFields({ kind: (v) => v === 'message', category: isText, message: isText });
const isRating = withFields({
  kind: (v) => v === 'feature_rating',
  feature: isText,
  rating: isText,
  message: orNull(isText),
});
const isFeedbackItems = listOf((v) => isItem(v) && (isMessage(v) || isRating(v)));

// What is typed, chosen and sent belongs to the session it was typed in: a new one starts
// afresh, and a reply that comes after it counts for nothing.
export default function FeedbackScreen() {
  const session = useSyncExternalStore(subscribe, queueSession);
  return <FeedbackForms key={session} session={session} />;
}

function FeedbackForms({ session }: { session: number }) {
  const { t } = useTranslation();
  const [category, setCategory] = useState<FeedbackCategory | ''>('');
  const [message, setMessage] = useState('');
  const [includeDevice, setIncludeDevice] = useState(false);
  const [sending, setSending] = useState(false);
  const askForFeedback = useSettingsStore((s) => s.askForFeedback);
  const setAskForFeedback = useSettingsStore((s) => s.setAskForFeedback);
  const dontAskAgain = useSettingsStore((s) => s.dontAskAgain);
  const setFeatureDontAskAgain = useSettingsStore((s) => s.setFeatureDontAskAgain);

  const mine = useApi<FeedbackItem[]>(() => api.feedback.list(), [], [], isFeedbackItems);

  const deviceFields: FeedbackDeviceFields = includeDevice
    ? {
        app_version: VERSION_LABEL.slice(0, MAX_FIELD),
        device_model: (Device.modelName ?? '').slice(0, MAX_FIELD),
      }
    : {};
  const trimmed = message.trim();
  const canSend = category !== '' && trimmed.length > 0 && !sending;

  // `sending` shows on the next render only, so a second tap in the same frame would post
  // the report again and go back twice. The screen is keyed by session, so it starts clear.
  const sendingRef = useRef(false);
  const send = async () => {
    if (!canSend || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    try {
      const request = api.feedback.post({ category, message: trimmed, ...deviceFields });
      await storeInSession(readInSession(request, isSaved), () => {
        showToast({ message: t('feedback.sent'), tone: 'success' });
        // Opened with nothing behind it (a link, a restored app), a sent report still leaves the form.
        closeOrFallback('/profile');
      });
    } catch {
      showToast({ message: t('feedback.error'), tone: 'error' });
    } finally {
      sendingRef.current = false;
      if (queueSession() === session) setSending(false);
    }
  };

  return (
    <Screen variant="floating" eyebrow={t('settings.supportEyebrow')} title={t('feedback.title')} showBack contentStyle={{ gap: space.xl }}>
      <SegmentedField
        label={t('feedback.categoryLabel')}
        options={CATEGORIES.map((value) => ({ value, label: t(FEEDBACK_CATEGORY_KEY[value]) }))}
        value={category}
        onChange={setCategory}
        variant="inset"
        compact
      />
      <TextField
        label={t('feedback.messageLabel')}
        placeholder={t('feedback.messagePlaceholder')}
        helper={t('feedback.counter', { count: message.length })}
        value={message}
        onChangeText={setMessage}
        maxLength={MAX_FEEDBACK_TEXT}
        multiline
      />
      <SettingsList
        rows={[
          {
            icon: 'phone-portrait-outline',
            label: t('feedback.includeDevice'),
            accessibilityHint: t('feedback.includeDeviceHint'),
            kind: 'toggle',
            switchValue: includeDevice,
            onToggle: setIncludeDevice,
          },
        ]}
      />
      <Button
        title={t('feedback.send')}
        loading={sending}
        disabled={!canSend}
        onPress={() => void send()}
      />
      {/* Read without the loading state: the list held stays up, also when this read fails. */}
      <FeatureRatingForm deviceFields={deviceFields} onSent={mine.revalidate} />
      <SettingsList
        footer={t('feedback.askForFeedbackHelper')}
        rows={[
          {
            icon: 'chatbubble-ellipses-outline',
            label: t('feedback.askForFeedback'),
            kind: 'toggle',
            switchValue: askForFeedback,
            onToggle: setAskForFeedback,
          },
        ]}
      />
      <SettingsList
        title={t('feedback.dontAskTitle')}
        rows={FEATURE_KEYS.map((feature) => ({
          label: t(`feedback.features.${feature}`),
          kind: 'toggle',
          switchValue: dontAskAgain.includes(feature),
          onToggle: (value: boolean) => setFeatureDontAskAgain(feature, value),
          disabled: !askForFeedback,
        }))}
      />
      <MyFeedback items={mine.data} loading={mine.loading} isError={mine.isError} onRetry={mine.refetch} />
    </Screen>
  );
}
